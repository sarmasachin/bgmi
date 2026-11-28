export const PAGE_SIZE = 10;
export const NEWS_EDITOR_DRAFT_KEY = "bgmi_admin_news_editor_draft_v1";

export function clearNewsEditorDraft() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(NEWS_EDITOR_DRAFT_KEY);
}

export type ConfirmAction = {
  type: "delete" | "unpublish" | "publish";
  id: string;
  title: string;
  slug: string;
  primaryCategory?: string;
};
