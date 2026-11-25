import { Hono } from "hono";
import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  directory: vi.fn(),
  fetcher: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/utils/environment", () => ({ isProduction: true }));
vi.mock("@/services/application-directory", () => ({
  rawGetApplicationDirectory: state.directory,
}));
vi.mock("@gorth-com/structure/modules/http", () => ({
  createFetcher: () => state.fetcher,
}));

import { isServiceHealthPath, serviceHealthRoute } from "@/routes/shared";

const app = new Hono().route("/", serviceHealthRoute);
const healthServices = [
  "notify",
  "resource",
  "discovery",
  "payment",
  "billing",
  "media",
  "insight",
  "commerce",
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
  state.fetcher.mockResolvedValue({
    status: 200,
    data: '{"status":"ok","details":{"ready":true}}',
    headers: { "content-type": "application/json" },
  });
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
    expect(options.maxRedirects).toBe(0);
    expect(state.directory).toHaveBeenCalledWith("production");
  },
);

it("preserves HTTP errors and serves non-JSON upstream bodies as inert text", async () => {
  state.fetcher.mockResolvedValue({
    status: 503,
    data: "<h1>Unavailable</h1>",
    headers: { "content-type": "text/html" },
  });
  const response = await app.request("/external/notify/health");
  expect(response.status).toBe(503);
  expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
  expect(await response.text()).toBe("<h1>Unavailable</h1>");
});

it("distinguishes unregistered services and an unavailable upstream", async () => {
  state.directory.mockResolvedValueOnce({ services: {} });
  expect((await app.request("/external/notify/health")).status).toBe(503);
  expect(state.fetcher).not.toHaveBeenCalled();
  state.fetcher.mockRejectedValueOnce(new Error("connection refused"));
  expect((await app.request("/external/notify/health")).status).toBe(502);
  expect((await app.request("/external/unknown/health")).status).toBe(404);
  expect(isServiceHealthPath("/external/unknown/health")).toBe(false);
  expect(isServiceHealthPath("/external/notify/health/")).toBe(false);
});
