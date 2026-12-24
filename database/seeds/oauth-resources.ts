import {
  discoveryIndexScopes,
  notificationPublishScopes,
} from "@/database/seeds/oauth-service-scopes"
import type { OAuthResourceSeed } from "@/utils/interface"

export const chatResourceUrl = "http://localhost:3030"
export const videoResourceUrl = "http://localhost:3031"
export const readerResourceUrl = "http://localhost:3032"
export const socialResourceUrl = "http://localhost:3033"
export const taskResourceUrl = "http://localhost:3034"
export const marketplaceResourceUrl = "http://localhost:3035"
export const hospitalityResourceUrl = "http://localhost:3037"
export const resourceInteractionResourceUrl = "http://localhost:5053"
export const notificationCenterResourceUrl = "http://localhost:5052"
export const mediaStorageResourceUrl = "http://localhost:5057"
export const paymentGatewayResourceUrl = "http://localhost:5055"
export const billingSubscriptionResourceUrl = "http://localhost:5056"
export const discoveryEngineResourceUrl = "http://localhost:5054"
export const insightGovernanceResourceUrl = "http://localhost:5058"

const serviceAdminScopes = ["service:sso:read", "service:sso:write"]
const accessTokenTtl = 60 * 10
const oidcScopes = ["openid", "profile", "email", "offline_access"]
const hospitalityScopes = ["hospitality:read", "hospitality:write"]

export const oauthResourceSeeds = [
  {
    identifier: chatResourceUrl,
    name: "Gorth Chat API",
    accessTokenTtl,
    allowedScopes: [...oidcScopes, "chat:read", "chat:write"],
    metadata: {
      application: "chat",
      managedBy: "database-seed",
    },
  },
  {
    identifier: videoResourceUrl,
    name: "Gorth Video API",
    accessTokenTtl,
    allowedScopes: [...oidcScopes, "video:read", "video:write"],
    metadata: {
      application: "video",
      managedBy: "database-seed",
    },
  },
  {
    identifier: readerResourceUrl,
    name: "Gorth Reader API",
    accessTokenTtl,
    allowedScopes: [...oidcScopes, "reader:read", "reader:write"],
    metadata: {
      application: "reader",
      managedBy: "database-seed",
    },
  },
  {
    identifier: socialResourceUrl,
    name: "Gorth Social API",
    accessTokenTtl,
    allowedScopes: [...oidcScopes, "social:read", "social:write"],
    metadata: {
      application: "social",
      managedBy: "database-seed",
    },
  },
  {
    identifier: taskResourceUrl,
    name: "Gorth Task API",
    accessTokenTtl,
    allowedScopes: [...oidcScopes, "task:read", "task:write"],
    metadata: {
      application: "task",
      managedBy: "database-seed",
    },
  },
  {
    identifier: marketplaceResourceUrl,
    name: "Gorth Marketplace API",
    accessTokenTtl,
    allowedScopes: [...oidcScopes, "marketplace:read", "marketplace:write"],
    metadata: {
      application: "marketplace",
      managedBy: "database-seed",
    },
  },
  {
    identifier: hospitalityResourceUrl,
    name: "Gorth Hospitality API",
    accessTokenTtl,
    allowedScopes: [...oidcScopes, ...hospitalityScopes],
    metadata: {
      application: "hospitality",
      environment: "local",
      managedBy: "database-seed",
    },
  },
  {
    identifier: resourceInteractionResourceUrl,
    name: "Gorth Resource Interaction API",
    accessTokenTtl,
    allowedScopes: [
      ...serviceAdminScopes,
      "video:resource:read",
      ...oidcScopes,
      "chat:read",
      "chat:write",
      "video:read",
      "video:write",
      "reader:read",
      "reader:write",
      "social:read",
      "social:write",
      "task:read",
      "task:write",
      "marketplace:read",
      "marketplace:write",
      ...hospitalityScopes,
    ],
    metadata: {
      application: "shared-resource-interaction",
      serviceKey: "resource",
      environment: "local",
      managedBy: "database-seed",
    },
  },
  {
    identifier: notificationCenterResourceUrl,
    name: "Gorth Notification Center API",
    accessTokenTtl,
    allowedScopes: [
      ...serviceAdminScopes,
      "restaurant:notification:publish",
      ...notificationPublishScopes,
      ...oidcScopes,
      "chat:read",
      "chat:write",
      "video:read",
      "video:write",
      "reader:read",
      "reader:write",
      "social:read",
      "social:write",
      "task:read",
      "task:write",
      "marketplace:read",
      "marketplace:write",
      ...hospitalityScopes,
    ],
    metadata: {
      application: "shared-notification-center",
      serviceKey: "notify",
      environment: "local",
      managedBy: "database-seed",
    },
  },
  {
    identifier: mediaStorageResourceUrl,
    name: "Gorth Media Storage API",
    accessTokenTtl,
    allowedScopes: [
      ...serviceAdminScopes,
      "sso:read",
      "sso:write",
      ...oidcScopes,
      "video:read",
      "video:write",
      "reader:read",
      "reader:write",
      "social:read",
      "social:write",
      "marketplace:read",
      "marketplace:write",
      ...hospitalityScopes,
    ],
    metadata: {
      application: "shared-media-storage",
      serviceKey: "media",
      environment: "local",
      managedBy: "database-seed",
    },
  },
  {
    identifier: paymentGatewayResourceUrl,
    name: "Gorth Payment Gateway API",
    accessTokenTtl,
    allowedScopes: [...serviceAdminScopes, ...oidcScopes, "marketplace:read", "marketplace:write", ...hospitalityScopes],
    metadata: {
      application: "shared-payment-gateway",
      serviceKey: "payment",
      environment: "local",
      managedBy: "database-seed",
    },
  },
  {
    identifier: billingSubscriptionResourceUrl,
    name: "Gorth Billing Subscription API",
    accessTokenTtl,
    allowedScopes: [...serviceAdminScopes, ...oidcScopes, "marketplace:read", "marketplace:write", ...hospitalityScopes],
    metadata: {
      application: "shared-billing-subscription",
      serviceKey: "billing",
      environment: "local",
      managedBy: "database-seed",
    },
  },
  {
    identifier: discoveryEngineResourceUrl,
    name: "Gorth Discovery API",
    accessTokenTtl,
    allowedScopes: [
      ...serviceAdminScopes,
      "restaurant:discovery:write",
      ...discoveryIndexScopes,
      ...oidcScopes,
      "chat:read",
      "chat:write",
      "video:read",
      "video:write",
      "reader:read",
      "reader:write",
      "social:read",
      "social:write",
      "task:read",
      "task:write",
      "marketplace:read",
      "marketplace:write",
      ...hospitalityScopes,
    ],
    metadata: {
      application: "shared-discovery-engine",
      serviceKey: "discovery",
      environment: "local",
      managedBy: "database-seed",
    },
  },
  {
    identifier: insightGovernanceResourceUrl,
    name: "Gorth Insight Governance API",
    accessTokenTtl,
    allowedScopes: [
      ...serviceAdminScopes,
      "video:insight:policy",
      "video:insight:publish",
      ...oidcScopes,
      "chat:read",
      "chat:write",
      "video:read",
      "video:write",
      "reader:read",
      "reader:write",
      "social:read",
      "social:write",
      "task:read",
      "task:write",
      "marketplace:read",
      "marketplace:write",
      ...hospitalityScopes,
    ],
    metadata: {
      application: "shared-insight-governance",
      serviceKey: "insight",
      environment: "local",
      managedBy: "database-seed",
    },
  },
  {
    identifier: "http://localhost:5059",
    name: "Gorth Commerce API",
    accessTokenTtl,
    allowedScopes: [
      ...serviceAdminScopes,
      ...oidcScopes,
      "marketplace:read", "marketplace:write",
      "restaurant:read", "restaurant:write",
      ...hospitalityScopes,
      "commerce:payment:sync",
    ],
    metadata: {
      application: "shared-commerce-business",
      serviceKey: "commerce",
      environment: "local",
      managedBy: "database-seed",
    },
  },
] satisfies OAuthResourceSeed[]

export const oauthBindingSeeds = [
  {
    clientId: "gorth-interactive-messaging-portal",
    resourceIds: [
      chatResourceUrl,
      resourceInteractionResourceUrl,
      notificationCenterResourceUrl,
      discoveryEngineResourceUrl,
    ],
  },
  {
    clientId: "gorth-video-streaming-platform",
    resourceIds: [
      videoResourceUrl,
      resourceInteractionResourceUrl,
      notificationCenterResourceUrl,
      mediaStorageResourceUrl,
      discoveryEngineResourceUrl,
    ],
  },
  {
    clientId: "gorth-content-reader-platform",
    resourceIds: [
      readerResourceUrl,
      resourceInteractionResourceUrl,
      notificationCenterResourceUrl,
      mediaStorageResourceUrl,
      discoveryEngineResourceUrl,
    ],
  },
  {
    clientId: "gorth-social-networking-portal",
    resourceIds: [
      socialResourceUrl,
      resourceInteractionResourceUrl,
      notificationCenterResourceUrl,
      mediaStorageResourceUrl,
      discoveryEngineResourceUrl,
    ],
  },
  {
    clientId: "gorth-task-productivity-suite",
    resourceIds: [
      taskResourceUrl,
      resourceInteractionResourceUrl,
      notificationCenterResourceUrl,
      discoveryEngineResourceUrl,
    ],
  },
  {
    clientId: "gorth-online-marketplace-solution",
    resourceIds: [
      marketplaceResourceUrl,
      resourceInteractionResourceUrl,
      notificationCenterResourceUrl,
      mediaStorageResourceUrl,
      paymentGatewayResourceUrl,
      billingSubscriptionResourceUrl,
      discoveryEngineResourceUrl,
    ],
  },
] as const
