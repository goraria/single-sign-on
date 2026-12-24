import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { oauthResourceSeeds } from "@/database/seeds/oauth-resources"
import {
  discoveryIndexScopes,
  notificationPublishScopes,
  serviceMachineScopes,
} from "@/database/seeds/oauth-service-scopes"

it("declares dedicated machine scopes only on their owning resource", () => {
  expect(serviceMachineScopes).toHaveLength(14)
  expect(notificationPublishScopes).toContain("hospitality:notification:publish")
  expect(discoveryIndexScopes).toContain("hospitality:discovery:write")
  for (const scope of notificationPublishScopes) {
    expect(
      oauthResourceSeeds.find(
        (row) => row.identifier === "http://localhost:5052"
      )!.allowedScopes
    ).toContain(scope)
    expect(
      oauthResourceSeeds.find(
        (row) => row.identifier === "http://localhost:5054"
      )!.allowedScopes
    ).not.toContain(scope)
  }
  for (const scope of discoveryIndexScopes)
    expect(
      oauthResourceSeeds.find(
        (row) => row.identifier === "http://localhost:5054"
      )!.allowedScopes
    ).toContain(scope)
})
it("does not grant new machine privileges to existing public clients", () => {
  const clients = JSON.parse(
    readFileSync(
      new URL("../database/seeds/oauth-clients.json", import.meta.url),
      "utf8"
    )
  )
  for (const client of clients)
    for (const scope of serviceMachineScopes) {
      expect(client.client_credentials_scopes ?? []).not.toContain(scope)
      expect(client.scopes ?? []).not.toContain(scope)
    }
})

it("seeds management scopes on the eight services only", () => {
  const services = oauthResourceSeeds.filter((row) => "serviceKey" in row.metadata)
  expect(services).toHaveLength(8)
  for (const row of oauthResourceSeeds) {
    for (const scope of ["service:sso:read", "service:sso:write"])
      expect(row.allowedScopes.includes(scope)).toBe("serviceKey" in row.metadata)
  }
  expect(services.find((row) => row.identifier.endsWith(":5057"))?.allowedScopes)
    .toEqual(expect.arrayContaining(["openid", "email", "profile", "sso:read", "sso:write"]))
  expect(services.find((row) => row.identifier.endsWith(":5058"))?.allowedScopes)
    .toContain("video:insight:publish")
})
