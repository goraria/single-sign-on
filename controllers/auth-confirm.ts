import { resolveInternalPath } from "@gorth-com/structure/utils/formatter"
import { defaultAuthRedirect } from "@/utils/constant"

export function actAuthConfirm(request: Request) {
  const { searchParams } = new URL(request.url)
  return new Response(null, {
    status: 307,
    headers: { Location: resolveInternalPath(searchParams.get("next"), defaultAuthRedirect) },
  })
}
