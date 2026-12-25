import { OAuthResourceEditor } from "@/components/form/oauth-resource"

export function EditPage({ id }: { id: string }) {
  return <OAuthResourceEditor id={id} />;
}
