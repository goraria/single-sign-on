import { UserEditor } from "@/components/form/user"

export function EditPage({ id }: { id: string }) {
  return <UserEditor id={id} />;
}
