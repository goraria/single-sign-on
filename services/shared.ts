import "server-only";
import axios from "@gorth-com/structure/cores/axios";
import { createFetcher } from "@gorth-com/structure/modules/http";
import { HTTPException } from "hono/http-exception";
import { rawGetApplicationDirectory } from "@/services/application-directory";
import { isProduction } from "@/utils/environment";

const fetcher = createFetcher(axios.create({ withCredentials: false }));

export async function rawCheckHealth(service: string) {
  const { services } = await rawGetApplicationDirectory(
    !isProduction ? "production" : "local",
  );
  const registration = services[service];
  if (!registration)
    throw new HTTPException(503, { message: "service_not_registered" });

  try {
    return await fetcher<string>({
      url: new URL("/health", registration.origin),
      method: "GET",
      timeout: 5_000,
      maxRedirects: 0,
      maxContentLength: 64 * 1024,
      responseType: "text",
      validateStatus: () => true,
    });
  } catch {
    throw new HTTPException(502, { message: "service_unreachable" });
  }
}
