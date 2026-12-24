import { createFetcher, fetcher } from "@gorth-com/primitive/utils/fetcher";
import { createFetcher as createTransport, requester } from "@gorth-com/structure/utils/requester";
import { toWebResponse } from "@gorth-com/structure/utils/response";
import { forwardRouteRequest } from "@gorth-com/principle/modules/http/route-forwarding";
import { expect, it, vi } from "vitest";

it("preserves same-origin cookies and data unwrapping", async () => {
  const transport = vi.fn(async () => Response.json({ data: { saved: true } }));
  await expect(fetcher({
    url: "https://sso.example/internal/admin/oauth/client",
    credentials: "include",
    customFetchImpl: transport,
    toast: false,
  })).resolves.toEqual({ saved: true });
  expect(transport).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ credentials: "include" }),
  );
});

it("returns a 401 without a refresh or login request", async () => {
  const transport = vi.fn(async () =>
    Response.json({ error: "unauthorized" }, { status: 401 }),
  );
  const { fetcher } = createFetcher({ defaults: { customFetchImpl: transport } });
  await expect(fetcher({
    url: "https://sso.example/admin/user",
    toast: false,
  })).rejects.toMatchObject({ status: 401 });
  expect(transport).toHaveBeenCalledTimes(1);
});

it("preserves server bearer, credential and redirect policies", async () => {
  const transport = vi.fn(async () => new Response(null, { status: 204 }));
  const request = createTransport({
    credentials: "omit",
    redirect: "error",
    customFetchImpl: transport,
  });
  const response = await request({
    url: "https://media.test/media/upload",
    method: "POST",
    headers: { Authorization: "Bearer fixture-only" },
  });
  expect(transport).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      credentials: "omit",
      redirect: "error",
      headers: new Headers({ Authorization: "Bearer fixture-only" }),
    }),
  );
  expect(await toWebResponse(response).text()).toBe("");
});

it("preserves the media payload and upstream error status in requester", async () => {
  const url = "https://media.test/media/upload";
  const data = { asset: { id: "fixture" } };
  await expect(requester({
    url,
    customFetchImpl: async () => Response.json(data, { status: 201 }),
  })).resolves.toMatchObject({ status: 201, data });
  await expect(requester({
    url,
    customFetchImpl: async () => Response.json({ error: "private" }, { status: 503 }),
  })).rejects.toMatchObject({ status: 503, message: "Request failed" });
});

it("decodes accepted problem JSON, text and binary by content type", async () => {
  const url = "https://media.test/media/upload";
  const problem = { title: "Unavailable" };
  await expect(requester({
    url,
    acceptStatus: (status) => status === 503,
    customFetchImpl: async () => Response.json(problem, {
      status: 503,
      headers: { "Content-Type": "application/problem+json; charset=utf-8" },
    }),
  })).resolves.toMatchObject({ status: 503, data: problem });
  await expect(requester({
    url,
    customFetchImpl: async () => new Response("123", {
      headers: { "Content-Type": "text/plain" },
    }),
  })).resolves.toMatchObject({ data: "123" });
  const { data } = await requester<Blob>({
    url,
    customFetchImpl: async () => new Response(Uint8Array.of(0, 255), {
      headers: { "Content-Type": "application/octet-stream" },
    }),
  });
  expect(new Uint8Array(await data.arrayBuffer())).toEqual(Uint8Array.of(0, 255));
});

it("preserves a proxy response stream, status and separate Set-Cookie headers", async () => {
  const upstream = new Response("upstream", {
    status: 307,
    headers: [
      ["Location", "/next"],
      ["Set-Cookie", "first=1"],
      ["Set-Cookie", "second=2"],
      ["Connection", "x-hop"],
      ["x-hop", "remove"],
    ],
  });
  const response = toWebResponse(await forwardRouteRequest({
    url: new URL("https://media.test/media/upload"),
    method: "GET",
    headers: new Headers(),
  }, { noStore: true, transport: async () => upstream }));
  expect(upstream.bodyUsed).toBe(false);
  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("/next");
  expect(response.headers.getSetCookie()).toEqual(["first=1", "second=2"]);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.has("x-hop")).toBe(false);
  await expect(response.text()).resolves.toBe("upstream");
});
