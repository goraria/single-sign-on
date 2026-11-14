import axios, {
  AxiosError,
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from "@gorth-io/structure/cores/axios"
import { caller, callerClient } from "@gorth-io/primitive/utils/caller"
import { createFetcher, toWebResponse } from "@gorth-io/structure/modules/http"
import { afterEach, expect, it, vi } from "vitest"

const originalAdapter = callerClient.defaults.adapter
afterEach(() => {
  callerClient.defaults.adapter = originalAdapter
})

it("preserves same-origin cookies and data unwrapping through the installed caller", async () => {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    data: { data: { saved: true } },
    status: 200,
    statusText: "OK",
    headers: {},
  }))
  callerClient.defaults.adapter = adapter
  expect(
    await caller({ url: "/admin/sso-application", method: "GET", toast: false })
  ).toEqual({ saved: true })
  expect(adapter.mock.calls[0][0]).toMatchObject({
    url: "/admin/sso-application",
    withCredentials: true,
  })
})

it("returns a 401 without inventing an SSO refresh/login request", async () => {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
    throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, {
      config,
      data: { error: "unauthorized" },
      status: 401,
      statusText: "Unauthorized",
      headers: {},
    })
  })
  callerClient.defaults.adapter = adapter
  await expect(
    caller({ url: "/admin/user", toast: false })
  ).rejects.toMatchObject({ status: 401 })
  expect(adapter).toHaveBeenCalledTimes(1)
})

it("forwards a server bearer without cookies or automatic redirects at the Media boundary", async () => {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    data: { id: "asset" },
    status: 200,
    statusText: "OK",
    headers: {},
  }))
  const fetcher = createFetcher(
    axios.create({ adapter, withCredentials: false })
  )
  await fetcher({
    url: "https://media.test/media/upload",
    method: "POST",
    headers: { Authorization: "Bearer fixture-only" },
    maxRedirects: 0,
  })
  expect(adapter.mock.calls[0][0]).toMatchObject({
    withCredentials: false,
    maxRedirects: 0,
  })
  expect(adapter.mock.calls[0][0].headers.get("Authorization")).toBe(
    "Bearer fixture-only"
  )
  const response = toWebResponse({
    config: { headers: new AxiosHeaders() },
    data: null,
    status: 204,
    statusText: "No Content",
    headers: {},
  })
  expect(await response.text()).toBe("")
})
