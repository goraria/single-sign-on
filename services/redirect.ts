import "server-only";
import { appUrl } from "@/utils/environment";
import { parseHttpUrl, resolveOrigin } from "@/utils/formatter";
import { rawValidateOAuthRedirectPolicy } from "@/services/route";

export async function rawResolveRedirect(value: string | null, ownOrigin: string) {
  const target = parseHttpUrl(value);
  if (!target) return null;

  if (
    target.origin !== ownOrigin &&
    !(await rawValidateOAuthRedirectPolicy({
      url: target.toString(),
      purpose: "post_logout",
    }))
  ) {
    return null;
  }

  return target.toString();
}

export async function rawGetCorsHeaders(request: Request): Promise<HeadersInit> {
  const origin = request.headers.get("origin");

  if (!origin) {
    return {};
  }

  const requestOrigin = resolveOrigin(appUrl, request.url);
  const isAllowed =
    origin === requestOrigin ||
    (await rawValidateOAuthRedirectPolicy({ url: origin, purpose: "origin" }));

  if (!isAllowed) return {};

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    Vary: "Origin",
  };
}
