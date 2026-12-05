import { createFetcher, fetcher } from "@gorth-com/primitive/utils/fetcher";
import { createFetcher as createTransport, toWebResponse } from "@gorth-com/structure/modules/http";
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
