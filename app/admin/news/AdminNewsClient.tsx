"use client";

import type { AdminNewsRow } from "@/src/server/admin/mapAdminNewsRows";
import type { NewsListingSeo } from "@/src/lib/listingSeoDefaults";
import { AdminNewsConfirmModal } from "./AdminNewsConfirmModal";
import { AdminNewsForm } from "./AdminNewsForm";
import { AdminNewsList } from "./AdminNewsList";
import { useAdminNewsEditor } from "./useAdminNewsEditor";

type Props = {
  initialRows?: AdminNewsRow[];
  initialTotal?: number;
  initialListingSeo?: NewsListingSeo;
};

export default function AdminNewsClient(props: Props) {
  const editor = useAdminNewsEditor(props);
  return (
    <>
      <AdminNewsList {...editor} />
      <AdminNewsForm {...editor} />
      <AdminNewsConfirmModal {...editor} />
    </>
  );
}
