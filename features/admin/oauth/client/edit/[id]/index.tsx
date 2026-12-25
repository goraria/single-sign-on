import { ApplicationEditor } from "@/components/form/oauth-client"

export function EditPage({ id }: { id: string }) {
  return <ApplicationEditor id={id} />;
}
