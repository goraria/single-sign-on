import "server-only";
import { z } from "@gorth-com/structure/cores/zod";
import { deviceSessionSchema } from "@/schemas/browser-account";
import { appUrl } from "@/utils/environment";
import { authServer } from "@/lib/auth/server/index";
import { requireUrl } from "@/utils/formatter";

export async function rawBrowserAccountRequest(
  path: string,
  cookie: string,
  origin: string,
  body?: Record<string, string>,
) {
  return authServer.handler(
    new Request(
      new URL("/auth/" + path, requireUrl(appUrl, "NEXT_PUBLIC_APP_URL")),
      {
        method: body ? "POST" : "GET",
        headers: {
          Cookie: cookie,
          Origin: origin,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      },
    ),
  );
}

export async function rawGetBrowserAccountSessions(
  cookie: string,
  origin: string,
) {
  const [list, current] = await Promise.all([
    rawBrowserAccountRequest(
      "multi-session/list-device-sessions",
      cookie,
      origin,
    ),
    rawBrowserAccountRequest(
      "get-session?disableCookieCache=true",
      cookie,
      origin,
    ),
  ]);
  if (!list.ok || !current.ok) throw new Error("browser_account_unavailable");
  const devices = z.array(deviceSessionSchema).parse(await list.json());
  // Normalize native handlers that return either JSON null or an empty body.
  const currentBody = await current.text();
  const active = deviceSessionSchema
    .nullable()
    .parse(currentBody.trim() ? JSON.parse(currentBody) : null);
  // A pre-plugin session is still usable; it does not yet have a multi cookie.
  const sessions =
    active && !devices.some((item) => item.session.id === active.session.id)
      ? [...devices, active]
      : devices;
  return { sessions, devices, active, currentResponse: current };
}
