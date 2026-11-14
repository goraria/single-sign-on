import { expect, it } from "vitest"
import { oauthClient } from "@/database/schema"
import {
  adminGrantTypeListSchema,
  adminResponseTypeListSchema,
} from "@/schemas/admin"

it("uses native text arrays for client grants and responses", () => {
  // Drizzle 1.0 represents arrays using dimensions on the base column.
  expect(oauthClient.grantTypes.getSQLType()).toBe("text")
  expect(oauthClient.responseTypes.getSQLType()).toBe("text")
  expect(oauthClient.grantTypes.dimensions).toBe(1)
  expect(oauthClient.responseTypes.dimensions).toBe(1)
  expect(oauthClient.grantTypes.notNull).toBe(false)
  expect(oauthClient.responseTypes.notNull).toBe(false)
})

it("keeps validation for currently supported protocol values at the API boundary", () => {
  expect(
    adminGrantTypeListSchema.parse([
      "authorization_code",
      "refresh_token",
      "client_credentials",
    ])
  ).toHaveLength(3)
  expect(adminResponseTypeListSchema.parse(["code"])).toEqual(["code"])
  expect(
    adminGrantTypeListSchema.safeParse(["unsupported-grant"]).success
  ).toBe(false)
  expect(adminResponseTypeListSchema.safeParse(["token"]).success).toBe(false)
})
