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
  metadata: { serviceKey: "payment", environment: "production" },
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
      metadata: { serviceKey: "billing", environment: "production" },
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
it("projects enabled Hospitality clients only on explicitly bound service audiences", () => {
  const commerce = "https://commerce.fixture.test"
  const payment = "https://payment.fixture.test"
  const hospitality = (clientId: string, changes: Record<string, unknown> = {}) => client({
    clientId,
    uri: "http://localhost:3037",
    scopes: ["hospitality:read", "hospitality:write"],
    metadata: { environment: "local", commerceApplication: "hospitality" },
    ...changes,
  })
  const result = buildApplicationDirectory(
    [
      hospitality("hotel-allowed"),
      hospitality("hotel-unbound"),
      hospitality("hotel-disabled", { disabled: true }),
      hospitality("hotel-wrong-scope", { scopes: ["reader:read"] }),
    ],
    [resource(), resource({ identifier: commerce, metadata: { serviceKey: "commerce", environment: "production" } })],
    "production",
    "https://sso.fixture.test",
    [
      { clientId: "hotel-allowed", resourceId: commerce },
      { clientId: "hotel-disabled", resourceId: commerce },
      { clientId: "hotel-wrong-scope", resourceId: commerce },
      { clientId: "hotel-unbound", resourceId: payment },
    ],
  )
  expect(result.services.commerce?.clientBindings).toEqual({ "hotel-allowed": "hospitality" })
  expect(result.services.payment?.clientBindings).toEqual({ "hotel-unbound": "hospitality" })
  expect(result.applications).not.toHaveProperty("hospitality")
})

it("restricts the SSO delegation identity to its registered Media binding", () => {
  const media = "https://media.fixture.test"
  const payment = "https://payment.fixture.test"
  const identity = (clientId: string) => client({
    clientId,
    scopes: ["openid", "profile", "email", "sso:read", "sso:write"],
  })
  const result = buildApplicationDirectory(
    [identity("configured-sso"), identity("gorth-single-sign-on")],
    [resource(), resource({
      identifier: media,
      allowedScopes: ["openid", "profile", "email", "sso:read", "sso:write"],
      metadata: { serviceKey: "media", environment: "production" },
    })],
    "production",
    "https://sso.fixture.test",
    [
      { clientId: "configured-sso", resourceId: payment },
      { clientId: "configured-sso", resourceId: media },
      { clientId: "gorth-single-sign-on", resourceId: media },
    ],
    "configured-sso",
  )
  expect(result.services.payment?.clientBindings).toEqual({})
  expect(result.services.media?.clientBindings).toEqual({ "configured-sso": "sso" })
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
      metadata: { serviceKey: "notify", environment: identifier === localNotify ? "local" : "production" },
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
    [resource({ identifier: "http://localhost:5055", metadata: { serviceKey: "payment", environment: "local" } })],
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

it("publishes a new service key without a built-in application mapping", () => {
  const result = directory([], [
    resource({ identifier: "https://inventory.fixture.test", metadata: {
      serviceKey: "inventory",
      environment: "production",
      privateField: "not public",
    } }),
    resource({ identifier: "https://unpublished.fixture.test", metadata: {
      application: "shared-notification-center",
      environment: "production",
    } }),
    resource({ identifier: "https://wrong-environment.fixture.test", metadata: {
      serviceKey: "wrong-environment",
      environment: "local",
    } }),
  ])
  expect(Object.keys(result.services)).toEqual(["inventory"])
  expect(result.services.inventory?.audience).toBe("https://inventory.fixture.test")
  expect(JSON.stringify(result.services)).not.toContain("privateField")
})

it("publishes a new Commerce namespace only for its exact resource binding", () => {
  const commerce = "https://commerce.fixture.test"
  const result = buildApplicationDirectory(
    [
      client({ clientId: "partner-live", scopes: ["partner:read"] }),
      client({ clientId: "partner-unbound", scopes: ["partner:read"] }),
      client({
        clientId: "partner-mismatch",
        scopes: ["partner:read"],
        metadata: { environment: "production", commerceApplication: "other" },
      }),
    ],
    [resource({ identifier: commerce, metadata: { serviceKey: "commerce", environment: "production" } })],
    "production",
    "https://sso.fixture.test",
    [
      { clientId: "partner-live", resourceId: commerce },
      { clientId: "partner-mismatch", resourceId: commerce },
    ],
  )
  expect(result.services.commerce?.clientBindings).toEqual({ "partner-live": "partner" })
})

it("checks machine scopes independently and excludes DPoP-only audiences", () => {
  const project = (allowedScopes: string[], dpopBoundAccessTokensRequired = false) =>
    buildApplicationDirectory(
      [client({ grantTypes: ["authorization_code", "client_credentials"], clientCredentialsScopes: ["reader:dispatch"] })],
      [resource({ allowedScopes, dpopBoundAccessTokensRequired })],
      "production", "https://sso.fixture.test",
      [{ clientId: "reader-prod", resourceId: resource().identifier }],
    ).services.payment
  const scopes = ["openid", "profile", "email", "offline_access", "reader:read", "reader:write"]
  expect(project(scopes).clientBindings).toEqual({ "reader-prod": "reader" })
  expect(project(["reader:dispatch"]).machineClientIds).toEqual(["reader-prod"])
  expect(project(["reader:dispatch"], true).machineClientIds).toEqual([])
  for (const entry of [project(scopes.slice(0, -1)), project(scopes.slice(1)), project([]), project(scopes, true)]) {
    expect(entry.clientBindings).toEqual({})
    expect(entry.machineClientIds).toEqual([])
  }
})
