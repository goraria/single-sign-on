import { expect, it } from "vitest"
import { buildApplicationDirectory } from "@/modules/structure/application-directory"
const client = (changes: Record<string, unknown> = {}) => ({
  clientId: "reader-prod",
  uri: "https://reader.fixture.test",
  disabled: false,
  referenceId: "sso-administration",
  scopes: ["openid", "reader:read", "reader:write"],
  metadata: { environment: "production" },
  ...changes,
})
const resource = (changes: Record<string, unknown> = {}) => ({
  identifier: "https://payment.fixture.test",
  disabled: false,
  metadata: { application: "shared-payment-gateway" },
  ...changes,
})
const directory = (clients = [client()], resources = [resource()]) =>
  buildApplicationDirectory(
    clients,
    resources,
    "production",
    "https://sso.fixture.test"
  )
it("projects managed OAuth homepages and audiences without credentials, private metadata or grants", () => {
  expect(directory()).toMatchObject({
    issuer: "https://sso.fixture.test/auth",
    environment: "production",
    applications: {
      reader: {
        origin: "https://reader.fixture.test",
        clientIds: ["reader-prod"],
      },
    },
    services: {
      payment: {
        origin: "https://payment.fixture.test",
        audience: "https://payment.fixture.test",
      },
    },
  })
  expect(JSON.stringify(directory())).not.toContain("reader:write")
})
it("projects only enabled managed clients bound to the service for the selected environment", () => {
  const payment = "https://payment.fixture.test"
  const result = buildApplicationDirectory(
    [
      client(),
      client({ clientId: "unbound" }),
      client({ clientId: "disabled", disabled: true }),
      client({ clientId: "local", metadata: { environment: "local" } }),
      client({
        clientId: "code-only",
        grantTypes: ["authorization_code"],
        clientCredentialsScopes: ["stale:machine:scope"],
      }),
      client({ clientId: "unmanaged", referenceId: null }),
      client({
        clientId: "machine",
        uri: null,
        grantTypes: ["client_credentials"],
        clientCredentialsScopes: ["private:machine:scope"],
      }),
      client({
        clientId: "disabled-machine",
        disabled: true,
        grantTypes: ["client_credentials"],
        clientCredentialsScopes: ["private:machine:scope"],
      }),
    ],
    [resource(), resource({
      identifier: "https://billing.fixture.test",
      metadata: { application: "shared-billing-subscription" },
      disabled: true,
    })],
    "production",
    "https://sso.fixture.test",
    [
      ...["reader-prod", "disabled", "local", "code-only", "unmanaged", "machine", "disabled-machine"].map((clientId) => ({
        clientId, resourceId: payment,
      })),
      { clientId: "unbound", resourceId: "https://billing.fixture.test" },
      { clientId: "unbound", resourceId: "http://localhost:5055" },
    ]
  )
  expect(result.services.payment?.clientBindings).toEqual({
    "reader-prod": "reader",
    "code-only": "reader",
    local: "reader",
  })
  expect(result.services.payment?.machineClientIds).toEqual(["machine"])
  expect(JSON.stringify(result)).not.toContain("private:machine:scope")
  expect(result.services).not.toHaveProperty("billing")
})
it("restricts the SSO delegation identity to its registered Media binding", () => {
  const media = "https://media.fixture.test"
  const payment = "https://payment.fixture.test"
  const identity = (clientId: string) => client({
    clientId,
    scopes: ["sso:read", "sso:write"],
  })
  const result = buildApplicationDirectory(
    [identity("gorth-single-sign-on"), identity("unrelated-client")],
    [resource(), resource({
      identifier: media,
      metadata: { application: "shared-media-storage" },
    })],
    "production",
    "https://sso.fixture.test",
    [
      { clientId: "gorth-single-sign-on", resourceId: payment },
      { clientId: "gorth-single-sign-on", resourceId: media },
      { clientId: "unrelated-client", resourceId: media },
    ]
  )
  expect(result.services.payment?.clientBindings).toEqual({})
  expect(result.services.media?.clientBindings).toEqual({ "gorth-single-sign-on": "sso" })
})
it("uses only exact audience bindings for local app sessions and machine grants", () => {
  const notify = "https://notify.fixture.test"
  const payment = "https://payment.fixture.test"
  const localChat = (clientId: string, changes: Record<string, unknown> = {}) =>
    client({
      clientId,
      uri: null,
      scopes: ["openid", "chat:read", "chat:write"],
      grantTypes: ["authorization_code", "client_credentials"],
      clientCredentialsScopes: ["chat:insight:publish"],
      metadata: { environment: "local" },
      ...changes,
    })
  const localNotify = "http://localhost:5052"
  const resources = [
    resource(),
    ...[notify, localNotify].map((identifier) => resource({
      identifier,
      metadata: { application: "shared-notification-center" },
    })),
  ]
  const bindings = [
    { clientId: "bound", resourceId: notify },
    { clientId: "bound", resourceId: localNotify },
    { clientId: "disabled-chat", resourceId: notify },
  ]
  const clients = [
    localChat("bound"),
    localChat("unbound"),
    localChat("disabled-chat", { disabled: true }),
  ]
  const result = buildApplicationDirectory(
    clients,
    resources,
    "production",
    "https://sso.fixture.test",
    bindings,
  )
  expect(result.services.notify?.clientBindings).toEqual({ bound: "chat" })
  expect(result.services.notify?.machineClientIds).toEqual(["bound"])
  expect(result.services.payment?.clientBindings).toEqual({})
  expect(result.services.payment?.machineClientIds).toEqual([])
  expect(result.applications).not.toHaveProperty("chat")
  const local = buildApplicationDirectory(clients, resources, "local", result.issuer, bindings)
  expect(local.services.notify).toMatchObject({
    audience: localNotify,
    clientBindings: { bound: "chat" },
    machineClientIds: ["bound"],
  })
})
it.each([
  { disabled: true },
  { referenceId: "unmanaged" },
  { uri: null },
  { metadata: { environment: "local" } },
  { uri: "http://localhost:3032" },
  { uri: "https://reader.fixture.test/private" },
  { uri: "https://127.0.0.1" },
  { uri: "https://username:password@reader.fixture.test" },
  { scopes: ["reader:read", "social:read"] },
])(
  "does not publish untrusted, ambiguous, wrong-environment or invalid app registrations: %j",
  (changes) => {
    expect(directory([client(changes)]).applications).not.toHaveProperty(
      "reader"
    )
  }
)
it("fails closed on conflicting origins rather than selecting an arbitrary registration", () => {
  expect(() =>
    directory([
      client(),
      client({ clientId: "reader-other", uri: "https://other.fixture.test" }),
    ])
  ).toThrow("ambiguous_directory_registration")
  expect(() =>
    directory(
      [],
      [resource(), resource({ identifier: "https://other.fixture.test" })]
    )
  ).toThrow("ambiguous_directory_registration")
})
it("keeps disabled resources and wrong-environment service origins out of the directory", () => {
  expect(directory([], [resource({ disabled: true })]).services).toEqual({})
  expect(
    directory([], [resource({ identifier: "http://localhost:5055" })]).services
  ).toEqual({})
  expect(
    directory([], [resource({ identifier: "https://payment.fixture.test/" })]).services
  ).toEqual({})
})
it("uses the local client only when local is requested and merges identical-origin aliases", () => {
  const result = buildApplicationDirectory(
    [
      client(),
      client({
        clientId: "reader-local",
        uri: "http://localhost:3032",
        metadata: { environment: "local" },
      }),
    ],
    [resource({ identifier: "http://localhost:5055" })],
    "local",
    "https://sso.fixture.test"
  )
  expect(result.applications.reader).toEqual({
    origin: "http://localhost:3032",
    clientIds: ["reader-local"],
  })
  expect(result.services.payment?.audience).toBe("http://localhost:5055")
  expect(
    directory([client(), client({ clientId: "reader-alias" })]).applications
      .reader?.clientIds
  ).toEqual(["reader-alias", "reader-prod"])
})
