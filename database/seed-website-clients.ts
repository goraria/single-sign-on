import { and, desc, eq, isNull, or, arrayContains, sql } from "drizzle-orm"
import { betterAuth } from "better-auth"
import { memoryAdapter } from "better-auth/adapters/memory"
import { generateRandomString } from "better-auth/crypto"
import { jwt } from "better-auth/plugins/jwt"
import { oauthProvider } from "@better-auth/oauth-provider"
import { database, pool } from "@/database"
import { oauthBinding, oauthClient, oauthResource, oauthScopeRevision } from "@/database/schema"
import seeds from "@/database/seeds/oauth-clients.json"
import { assertOAuthClientEnvironment } from "@/schemas/oauth-client-policy"
import { allowLocalAppRedirect } from "@/utils/formatter"

const websites = ["gorth-browser-website", "gorth-launcher-website"]
const nextClients = [
  "gorth-task-productivity-suite-local",
  "gorth-video-streaming-platform",
  "gorth-content-reader-platform",
  "gorth-social-networking-portal",
  "gorth-task-productivity-suite",
  "gorth-online-marketplace-solution",
  "gorth-restaurant-chain-management",
  "gorth-hospitality-group-management",
]

// Offline only. Let the installed provider validate metadata and produce its
// stored credential. No listener, production sessions or plaintext exports.
// An administrator rotates the initial secret in SSO before configuring the app.
async function prepareCredential(client: typeof seeds[number], origin: string) {
  const memory = {
    oauthClient: [] as { clientSecret?: string }[], oauthResource: [], oauthClientResource: [],
    user: [], account: [], session: [], verification: [], jwks: [],
  }
  const issuer = betterAuth({
    baseURL: "https://seed.invalid",
    secret: generateRandomString(48),
    logger: { disabled: true },
    database: memoryAdapter(memory),
    plugins: [
      jwt(),
      oauthProvider({
        loginPage: "/sign-in",
        consentPage: "/consent",
        allowInsecureRedirectUri: allowLocalAppRedirect,
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        generateClientId: () => client.client_id,
        scopes: client.scopes,
        clientRegistrationAllowedScopes: client.scopes,
      }),
    ],
  })
  await issuer.api.registerOAuthClient({
    body: {
      client_name: client.name,
      client_uri: origin,
      application_type: "web",
      redirect_uris: client.redirect_uris,
      post_logout_redirect_uris: client.post_logout_redirect_uris,
      ...(client.backchannel_logout_uri ? {
        backchannel_logout_uri: client.backchannel_logout_uri,
        backchannel_logout_session_required: true,
      } : {}),
      token_endpoint_auth_method: "client_secret_basic",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      scope: client.scopes.join(" "),
    },
  })
  const rows = memory.oauthClient
  if (rows.length !== 1 || !rows[0].clientSecret) throw new Error("credential")
  return rows[0].clientSecret
}

async function registerWebsiteClients() {
  const apply = process.argv.includes("--apply")
  const fillLocalHomepages = process.argv.includes("--fill-local-homepages")
  const ids = fillLocalHomepages ? [] : process.argv.includes("--include-next") ? [...websites, ...nextClients] : websites
  const plans = await Promise.all(ids.map(async (id) => {
    const client = seeds.find((item) => item.client_id === id)
    if (!client?.uri || client.public || client.token_endpoint_auth_method !== "client_secret_basic" ||
        !client.require_pkce || client.application_type !== "web" || client.client_secret ||
        client.redirect_uris.length !== 1 || client.redirect_uris[0] !== client.uri + "/auth/callback/gorth")
      throw new Error("metadata")
    const origin = client.uri
    const environment = client.metadata.environment === "local" ? "local" : "production"
    assertOAuthClientEnvironment({
      environment, homepageUrl: origin, redirectUris: client.redirect_uris,
      postLogoutRedirectUris: client.post_logout_redirect_uris,
      backchannelLogoutUri: client.backchannel_logout_uri,
      tokenEndpointAuthMethod: "client_secret_basic", requirePKCE: true,
    })
    return { client, origin, environment, digest: await prepareCredential(client, origin) }
  }))

  return database.transaction(async (tx) => {
    const [published] = await tx.select({ scopes: oauthScopeRevision.scopes }).from(oauthScopeRevision)
      .orderBy(desc(oauthScopeRevision.revision)).limit(1)
    const changes: string[] = []
    for (const { client, origin, environment, digest } of plans) {
      const id = client.client_id
      const website = websites.includes(id)
      const namespace = client.scopes.find((scope) => scope.endsWith(":read"))?.split(":")[0]
      if (!published || !client.scopes.every((scope) => published.scopes.includes(scope)) ||
          (!website && !namespace)) throw new Error("scopes")
      const matches = await tx.select({
        id: oauthClient.clientId, origin: oauthClient.uri, redirects: oauthClient.redirectUris,
        owner: oauthClient.referenceId, method: oauthClient.tokenEndpointAuthMethod,
        public: oauthClient.public, pkce: oauthClient.requirePKCE, type: oauthClient.applicationType,
        hasSecret: sql<boolean>`${oauthClient.clientSecret} is not null`,
      }).from(oauthClient).where(or(eq(oauthClient.clientId, id), arrayContains(oauthClient.redirectUris, client.redirect_uris)))
      const [existing] = matches
      if (existing) {
        if (matches.length !== 1 || existing.id !== id || existing.origin !== origin ||
            existing.owner !== client.reference_id || existing.type !== "web" || !existing.pkce ||
            existing.redirects.length !== 1 || existing.redirects[0] !== client.redirect_uris[0])
          throw new Error("conflict")
        if (existing.method === "client_secret_basic" && !existing.public && existing.hasSecret) continue
        if (!website || existing.method !== "none" || !existing.public || existing.hasSecret)
          throw new Error("conflict")
        changes.push("convert " + id)
        if (apply) await tx.update(oauthClient).set({
          tokenEndpointAuthMethod: "client_secret_basic", public: false,
          clientSecret: digest, updatedAt: new Date(),
        }).where(eq(oauthClient.clientId, id))
        continue
      }

      if (!website) {
        const [resource] = await tx.select().from(oauthResource).where(eq(oauthResource.identifier, origin))
        if (resource && (resource.disabled || resource.dpopBoundAccessTokensRequired ||
            !client.scopes.every((scope) => resource.allowedScopes?.includes(scope))))
          throw new Error("resource")
        if (!resource) {
          changes.push("resource " + origin)
          if (apply) await tx.insert(oauthResource).values({
            identifier: origin, name: client.name + " API", accessTokenTtl: 600,
            allowedScopes: client.scopes, metadata: { environment, application: namespace },
          })
        }
      }
      changes.push("create " + id)
      if (!apply) continue
      await tx.insert(oauthClient).values({
        clientId: id, clientSecret: digest, name: client.name, uri: origin,
        disabled: client.disabled, public: false, requirePKCE: true,
        skipConsent: client.skip_consent, enableEndSession: true, applicationType: "web",
        tokenEndpointAuthMethod: "client_secret_basic", grantTypes: client.grant_types,
        responseTypes: client.response_types, scopes: client.scopes,
        redirectUris: client.redirect_uris, postLogoutRedirectUris: client.post_logout_redirect_uris,
        backchannelLogoutUri: client.backchannel_logout_uri,
        backchannelLogoutSessionRequired: client.backchannel_logout_session_required,
        referenceId: client.reference_id, metadata: { ...client.metadata, application: namespace },
      })
      if (!website) await tx.insert(oauthBinding).values({ clientId: id, resourceId: origin })
    }
    if (fillLocalHomepages) {
      for (const [id, port] of [
        ["gorth-interactive-messaging-portal-local", 3030],
        ["gorth-video-streaming-platform-local", 3031],
        ["gorth-browser-website-local", 5503],
        ["gorth-launcher-website-local", 5504],
      ] as const) {
        const uri = "http://localhost:" + port
        const [row] = await tx.select({
          uri: oauthClient.uri, redirects: oauthClient.redirectUris,
          owner: oauthClient.referenceId, metadata: oauthClient.metadata,
        }).from(oauthClient).where(eq(oauthClient.clientId, id))
        if (!row || row.uri !== null) continue
        if (row.owner !== "sso-administration" || row.redirects.length !== 1 ||
            row.redirects[0] !== uri + "/auth/callback/gorth" ||
            (row.metadata as { environment?: string } | null)?.environment !== "local")
          throw new Error("conflict")
        changes.push("homepage " + id)
        if (apply) await tx.update(oauthClient).set({ uri })
          .where(and(eq(oauthClient.clientId, id), isNull(oauthClient.uri)))
      }
    }
    return changes
  }, { isolationLevel: "serializable", accessMode: apply ? "read write" : "read only" })
}

registerWebsiteClients()
  .then((changes) => console.info(process.argv.includes("--apply") ? "Committed" : "Preview", changes))
  .catch((error: unknown) => {
    const reason = error instanceof Error && ["metadata", "scopes", "conflict", "resource", "credential"].includes(error.message)
      ? error.message : "check provider and database configuration"
    console.error("Website registration failed", reason)
    process.exitCode = 1
  })
  .finally(() => pool.end())
