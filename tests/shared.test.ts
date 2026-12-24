import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { Hono } from "hono";
import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  dns: vi.fn(),
  directory: vi.fn(),
  fetcher: vi.fn(),
  https: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/services/application-directory", () => ({
  rawGetApplicationDirectory: state.directory,
}));
vi.mock("@gorth-com/structure/utils/requester", () => ({
  createFetcher: () => state.fetcher,
}));
vi.mock("node:dns/promises", () => ({ lookup: state.dns }));
vi.mock("node:https", () => ({ request: state.https }));

import { fetchPlatformServiceHealth } from "@/modules/principle/platform-service-transport";
import { isServiceHealthPath, serviceHealthRoute, sharedRoute } from "@/routes/shared";

const app = new Hono()
  .route("/", serviceHealthRoute)
  .route("/internal/demo", sharedRoute);
const healthServices = [
  "notify",
  "resource",
  "discovery",
  "payment",
  "billing",
  "media",
  "insight",
  "commerce",
  "new-service",
];

beforeEach(() => {
  vi.resetAllMocks();
  state.directory.mockResolvedValue({
    services: Object.fromEntries(
      healthServices.map((service) => [
        service,
        { origin: `https://${service}.example.test` },
      ]),
    ),
  });
  state.fetcher.mockResolvedValue(new Response('{"status":"ok","details":{"ready":true}}', { status: 200, headers: { "content-type": "application/json" } }));
});

it.each(healthServices)(
  "routes the public %s check to its registered health endpoint without credentials",
  async (service) => {
    const path = `/external/${service}/health`;
    expect(isServiceHealthPath(path)).toBe(true);
    const response = await app.request(path, {
      headers: { Authorization: "Bearer fixture", Cookie: "fixture=private" },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      details: { ready: true },
    });
    const options = state.fetcher.mock.lastCall?.[0];
    expect(options.url.href).toBe(`https://${service}.example.test/health`);
    expect(options.headers).toBeUndefined();
    expect(options.maxResponseBytes).toBe(64 * 1024);
    expect(options.customFetchImpl).toBe(fetchPlatformServiceHealth);
    expect(state.directory).toHaveBeenCalledWith("production");
  },
);

it("preserves HTTP errors and serves non-JSON upstream bodies as inert text", async () => {
  state.fetcher.mockResolvedValue(new Response("<h1>Unavailable</h1>", { status: 503, headers: { "content-type": "text/html" } }));
  const response = await app.request("/external/notify/health");
  expect(response.status).toBe(503);
  expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
  expect(await response.text()).toBe("<h1>Unavailable</h1>");
});

it("distinguishes unregistered services and an unavailable upstream", async () => {
  state.directory.mockResolvedValueOnce({ services: {} });
  expect((await app.request("/external/notify/health")).status).toBe(404);
  expect(state.fetcher).not.toHaveBeenCalled();
  state.fetcher.mockRejectedValueOnce(new Error("connection refused"));
  expect((await app.request("/external/notify/health")).status).toBe(502);
  expect((await app.request("/external/unknown/health")).status).toBe(404);
  expect((await app.request("/external/constructor/health")).status).toBe(404);
  expect(isServiceHealthPath("/external/unknown/health")).toBe(true);
  expect(isServiceHealthPath("/external/not_valid/health")).toBe(false);
  expect(isServiceHealthPath("/external/notify/health/")).toBe(false);
});

it("lists registered service keys without probing their URLs", async () => {
  const response = await app.request("/internal/demo/service");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual([...healthServices].sort());
  expect(state.fetcher).not.toHaveBeenCalled();
});

it("does not connect to a private IP resolved for a registered service", async () => {
  state.dns.mockResolvedValue([{ address: "127.0.0.1", family: 4 }]);
  await expect(fetchPlatformServiceHealth("https://notify.example.test/health"))
    .rejects.toThrow("platform_service_network_not_allowed");
  expect(state.https).not.toHaveBeenCalled();
});

it("pins the vetted IP and does not follow a health endpoint redirect", async () => {
  state.dns.mockResolvedValue([{ address: "1.1.1.1", family: 4 }]);
  state.https.mockImplementation((_options, onResponse) => {
    const request = new EventEmitter();
    return Object.assign(request, {
      end() {
        onResponse(Object.assign(Readable.from(["Redirecting"]), {
          statusCode: 302,
          headers: { location: "http://localhost/", "content-type": "text/plain" },
        }));
      },
    });
  });

  const response = await fetchPlatformServiceHealth("https://notify.example.test/health");
  expect(response.status).toBe(302);
  expect(await response.text()).toBe("Redirecting");
  expect(response.headers.has("location")).toBe(false);
  expect(state.https).toHaveBeenCalledTimes(1);
  expect(state.https.mock.lastCall?.[0]).toMatchObject({
    hostname: "1.1.1.1",
    servername: "notify.example.test",
    rejectUnauthorized: true,
    path: "/health",
  });
  expect(state.https.mock.lastCall?.[0].headers).not.toHaveProperty("authorization");
});
