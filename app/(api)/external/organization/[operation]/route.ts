import { actCommerceOrganization } from "@/controllers/organization"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function handle(
  request: Request,
  context: { params: Promise<{ operation: string }> }
) {
  const { operation } = await context.params
  return actCommerceOrganization(request, operation)
}

export const GET = handle
export const POST = handle
