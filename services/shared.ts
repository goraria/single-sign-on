import "server-only";
import { createFetcher as createTransport } from "@gorth-com/structure/utils/requester";
import { HTTPException } from "hono/http-exception";
import {
  fetchPlatformServiceHealth,
  platformServiceHealthResponseLimit,
} from "@/modules/principle/platform-service-transport";
import { rawGetApplicationDirectory } from "@/services/application-directory";

const serviceTransport = createTransport({ credentials: "omit", redirect: "manual" });

export async function rawListHealthServices() {
  const { services } = await rawGetApplicationDirectory("production");
  return Object.keys(services).sort();
}

export async function rawCheckHealth(service: string) {
  const { services } = await rawGetApplicationDirectory("production");
  if (!Object.hasOwn(services, service))
    throw new HTTPException(404, { message: "service_not_registered" });
  const registration = services[service];

  try {
    const response = await serviceTransport({
      url: new URL("/health", registration.origin),
      method: "GET",
      timeout: 5_000,
      maxResponseBytes: platformServiceHealthResponseLimit,
      customFetchImpl: fetchPlatformServiceHealth,
    });
    return { status: response.status, headers: response.headers, body: await response.text() };
  } catch {
    throw new HTTPException(502, { message: "service_unreachable" });
  }
}
