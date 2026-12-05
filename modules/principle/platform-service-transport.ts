import "server-only";

import { parseExternalHttpsUrl } from "@gorth-com/principle/modules/http/external-https";
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { BlockList } from "node:net";

const blocked = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) blocked.addSubnet(address, prefix);

const globalIPv6 = new BlockList();
globalIPv6.addSubnet("2000::", 3, "ipv6");
for (const [address, prefix] of [
  ["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20],
] as const) blocked.addSubnet(address, prefix, "ipv6");

export const platformServiceResponseLimit = 256 * 1024;
export const platformServiceHealthResponseLimit = 64 * 1024;

// The registry origin is editable. Pin the validated public IP for this
// outbound request, and verify TLS for the registered hostname.
async function fetchRegisteredPlatformService(
  outgoing: Request,
  maxResponseBytes: number,
  preserveErrorBody: boolean,
) {
  const target = parseExternalHttpsUrl(outgoing.url);
  const addresses = await lookup(target.hostname, { all: true });
  outgoing.signal.throwIfAborted();
  const address = addresses[0];
  if (!address || !addresses.every(({ address, family }) =>
    family === 4
      ? !blocked.check(address)
      : family === 6 && globalIPv6.check(address, "ipv6") && !blocked.check(address, "ipv6")
  )) throw new Error("platform_service_network_not_allowed");

  const body = outgoing.body ? Buffer.from(await outgoing.arrayBuffer()) : undefined;
  const authorization = outgoing.headers.get("authorization");
  return new Promise<Response>((resolve, reject) => {
    const upstream = request({
      protocol: "https:",
      hostname: address.address,
      port: target.port || 443,
      servername: target.hostname,
      rejectUnauthorized: true,
      path: target.pathname + target.search,
      method: outgoing.method,
      agent: false,
      signal: outgoing.signal,
      headers: {
        host: target.host,
        accept: "application/json",
        "accept-encoding": "identity",
        ...(authorization && { authorization }),
        ...(body && { "content-type": "application/json", "content-length": body.length }),
      },
    }, async (incoming) => {
      const status = incoming.statusCode ?? 502;
      if (status < 200 || status === 204 || status === 205 || status === 304 ||
          (!preserveErrorBody && status >= 300)) {
        incoming.destroy();
        resolve(new Response(null, { status: status < 200 ? 502 : status }));
        return;
      }
      try {
        let length = 0;
        const chunks: Buffer[] = [];
        for await (const chunk of incoming) {
          const bytes = Buffer.from(chunk);
          length += bytes.length;
          if (length > maxResponseBytes) throw new Error("platform_service_response_too_large");
          chunks.push(bytes);
        }
        resolve(new Response(Buffer.concat(chunks), {
          status,
          headers: { "content-type": incoming.headers["content-type"] ?? "" },
        }));
      } catch (error) {
        incoming.destroy();
        reject(error);
      }
    });
    upstream.on("error", reject);
    upstream.end(body);
  });
}

export const fetchPlatformService: typeof fetch = (input, init) =>
  fetchRegisteredPlatformService(new Request(input, init), platformServiceResponseLimit, false);

export const fetchPlatformServiceHealth: typeof fetch = (input, init) =>
  fetchRegisteredPlatformService(new Request(input, init), platformServiceHealthResponseLimit, true);
