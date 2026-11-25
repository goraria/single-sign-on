import { actCommerceOrganization } from "@/controllers/commerce-organization"

export const runtime = "nodejs"

async function handle(
  request: Request,
  context: { params: Promise<{ operation: string }> }
) {
  const { operation } = await context.params
  return actCommerceOrganization(request, operation)
}

export const GET = handle
export const POST = handle
