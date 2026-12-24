import "server-only";
import { randomUUID } from "node:crypto";
import { authServer } from "@/lib/auth/server/index";
import {
  appUrl,
  mediaAvatarBucketId,
  awsEndpointUrlS3,
} from "@/utils/environment";
import { CallerError } from "@gorth-com/structure/utils/error";
import { requester } from "@gorth-com/structure/utils/requester";

import {
  mediaReadyAssetSchema,
  mediaUploadSchema,
  mediaAvatarUploadStateSchema,
} from "@/schemas/media";
import { rawCreateServiceError } from "@/models/index"
import { HTTPException } from "hono/http-exception";

const mediaTransport = { credentials: "omit", redirect: "error" } as const;

function configuration() {
  if (!mediaAvatarBucketId || !awsEndpointUrlS3 || !appUrl)
    throw rawCreateServiceError("media_upload_not_configured", 503);
  const upload = new URL(awsEndpointUrlS3);
  const application = new URL(appUrl);
  if (
    upload.protocol !== "https:" ||
    upload.username ||
    upload.password ||
    upload.search ||
    upload.hash ||
    upload.pathname !== "/"
  )
    throw rawCreateServiceError("invalid_media_configuration", 503);
  return {
    uploadOrigin: upload.origin,
    application,
    bucket: mediaAvatarBucketId,
  };
}

// Bearer is server-only. Identity is derived from the native SSO session;
// never forward browser-supplied identity, endpoints, secret references or cookies to Media.
export async function rawUploadAvatar(
  file: File,
  subject: string,
  headers: Headers,
) {
  const config = configuration();
  const { token, resourceIdentifier } = await authServer.api.issueMediaAccessToken({
    headers,
  });
  const server = new URL(resourceIdentifier);
  const authorization = { Authorization: `Bearer ${token}` };
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  let uploadId: string | undefined;
  try {
    const { data: created } = await requester({
      ...mediaTransport,
      url: new URL("/media/upload", server).href,
      method: "POST",
      headers: authorization,
      timeout: 15_000,
      body: {
        bucket: config.bucket,
        filename: `avatar-${randomUUID()}.${extensions[file.type]}`,
        type: "image",
        contentType: file.type,
        size: file.size,
        visibility: "public",
        resourceType: "avatar",
        resourceId: subject,
        multipart: false,
        metadata: {},
      },
    });
    const { asset, upload } = mediaUploadSchema.parse(created);
    uploadId = upload.id;
    const destination = new URL(upload.url);
    if (
      destination.origin !== config.uploadOrigin ||
      destination.username ||
      destination.password ||
      destination.hash
    )
      throw rawCreateServiceError("untrusted_storage_destination", 502);
    // Browser receives only a short-lived PUT capability, never an OAuth token or key.
    return {
      assetId: asset.id,
      uploadId: upload.id,
      uploadUrl: destination.href,
      contentType: file.type,
    };
  } catch (error) {
    // Expose only the status of an upstream failure.
    const upstreamStatus = error instanceof CallerError ? error.status : undefined;
    console.error("[avatar-upload-failed]", {
      phase: "create",
      upstreamStatus,
    });
    if (uploadId) {
      try {
        await requester({
          ...mediaTransport,
          url: new URL(`/media/upload/${uploadId}`, server).href,
          method: "DELETE",
          headers: authorization,
          timeout: 10_000,
        });
      } catch {
        console.error("[avatar-upload-cleanup]", { code: "cleanup_failed" });
      }
    }
    if (error instanceof HTTPException) throw error;
    if (upstreamStatus === 503)
      throw rawCreateServiceError("media_upload_unavailable", 503);
    throw rawCreateServiceError("avatar_upload_failed", 502);
  }
}

export async function rawFinishAvatarUpload(
  uploadId: string,
  subject: string,
  headers: Headers,
  abort = false,
) {
  const config = configuration();
  const { token, resourceIdentifier } = await authServer.api.issueMediaAccessToken({
    headers,
  });
  const base = new URL(resourceIdentifier);
  const authorization = { Authorization: `Bearer ${token}` };
  try {
    const { data: current } = await requester({
      ...mediaTransport,
      url: new URL(`/media/upload/${uploadId}`, base).href,
      method: "GET",
      headers: authorization,
      timeout: 15_000,
    });
    const { asset } = mediaAvatarUploadStateSchema.parse(current);
    if (asset.resourceId !== subject || asset.bucketId !== config.bucket)
      throw rawCreateServiceError("forbidden_avatar_upload", 403);
    if (abort) {
      await requester({
        ...mediaTransport,
        url: new URL(`/media/upload/${uploadId}`, base).href,
        method: "DELETE",
        headers: authorization,
        timeout: 15_000,
      });
      return null;
    }
    const { data: response } = await requester({
      ...mediaTransport,
      url: new URL(`/media/upload/${uploadId}/complete`, base).href,
      method: "POST",
      body: {},
      headers: authorization,
      timeout: 15_000,
    });
    const ready = mediaReadyAssetSchema.parse(response);
    if (ready.id !== asset.id)
      throw rawCreateServiceError("media_asset_mismatch", 502);
    return {
      assetId: ready.id,
      path: asset.objectKey,
      url: new URL(`/storage/avatar/${ready.id}`, config.application).href,
    };
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    throw rawCreateServiceError("avatar_upload_failed", 502);
  }
}
