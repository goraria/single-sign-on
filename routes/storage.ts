import { Hono } from "hono"
import { actGetAvatar } from "@/controllers/avatar"
import { actUploadAvatar } from "@/controllers/avatar-upload"
import {
  actCompleteAvatarUpload,
  actCancelAvatarUpload,
} from "@/controllers/avatar-upload-state"
import { actGetStorageCredential } from "@/controllers/storage-credential"
import { httpEndpointFallback } from "@/middlewares/http"

const avatar = new Hono()
avatar.get("/avatar/:id", (c) => actGetAvatar(c.req.param("id")))
avatar.all("/avatar/:id", httpEndpointFallback("GET"))

const route = new Hono()
route.post("/avatar", (c) => actUploadAvatar(c.req.raw))
route.all("/avatar", httpEndpointFallback("POST"))
route.post("/avatar/upload/:id", (c) =>
  actCompleteAvatarUpload(c.req.raw, c.req.param("id"))
)
route.delete("/avatar/upload/:id", (c) =>
  actCancelAvatarUpload(c.req.raw, c.req.param("id"))
)
route.all("/avatar/upload/:id", httpEndpointFallback("POST", "DELETE"))
route.route("/", avatar)
route.post("/credential", (c) => actGetStorageCredential(c.req.raw))
route.all("/credential", httpEndpointFallback("POST"))

const legacyCredential = new Hono()
legacyCredential.post("/credential", (c) => actGetStorageCredential(c.req.raw))
legacyCredential.all("/credential", httpEndpointFallback("POST"))

export {
  route as storageRoute,
  avatar as legacyAvatarRoute,
  legacyCredential as legacyStorageCredentialRoute,
}
