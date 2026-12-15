import type { ReactNode } from "react";
import { EditorialShell } from "@/features/admin/components/editorial-shell";
import { requireAdminPage } from "@/features/admin/server/page-authorization";

/** Editorial shell. Each page still authorizes itself; this layout adds identity and navigation. */
export default async function EditorialLayout({ children }: { children: ReactNode }) {
  const { admin } = await requireAdminPage();
  return <EditorialShell admin={admin}>{children}</EditorialShell>;
}
