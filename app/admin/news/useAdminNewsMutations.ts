"use client";

import type { Dispatch, SetStateAction } from "react";
import { readApiError } from "@/src/lib/userFacingError";
import {
  coerceNewsCategory,
  newsArticlePath,
  normalizeExtraCategories,
  type NewsCategorySlug,
} from "@/src/lib/newsCategories";
import { toCanonicalUrl } from "@/src/lib/siteUrl";
import {
  extractNewsHtml,
  extractNewsMeta,
  resolveNewsSchemaType,
  type NewsSchemaType,
} from "@/src/lib/newsContent";
import { clearNewsEditorDraft, type ConfirmAction } from "./adminNewsEditorShared";

type Set<T> = Dispatch<SetStateAction<T>>;

type Deps = {
  setMessage: (value: string) => void;
  loadRows: (page?: number) => Promise<void>;
  confirmBusy: boolean;
  confirmAction: ConfirmAction | null;
  setConfirmBusy: Set<boolean>;
  setConfirmAction: Set<ConfirmAction | null>;
  setEditingId: Set<string | null>;
  setTitle: Set<string>;
  setSlug: Set<string>;
  setExcerpt: Set<string>;
  setFeatureImage: Set<string>;
  setSeoTitle: Set<string>;
  setSeoDescription: Set<string>;
  setPrimaryCategory: Set<NewsCategorySlug>;
  setExtraCategories: Set<NewsCategorySlug[]>;
  setCanonicalUrl: Set<string>;
  setCanonicalManualOverride: Set<boolean>;
  setOgImageUrl: Set<string>;
  setSocialTitle: Set<string>;
  setSocialDescription: Set<string>;
  setSocialImageAlt: Set<string>;
  setContent: Set<string>;
  setMetaKeywords: Set<string>;
  setMetaKeywordDraft: Set<string>;
  setShowMetaKeywords: Set<boolean>;
  setEditorNonce: Set<number>;
  setShowForm: Set<boolean>;
  setIsUploadingImage: Set<boolean>;
  setSchemaType: Set<NewsSchemaType>;
  setSchemaTypeTouched: Set<boolean>;
};

export function useAdminNewsMutations(deps: Deps) {
  const {
    setMessage, loadRows, confirmBusy, confirmAction, setConfirmBusy, setConfirmAction,
    setEditingId, setTitle, setSlug, setExcerpt, setFeatureImage, setSeoTitle,
    setSeoDescription, setPrimaryCategory, setExtraCategories, setCanonicalUrl,
    setCanonicalManualOverride, setOgImageUrl, setSocialTitle, setSocialDescription,
    setSocialImageAlt, setContent, setMetaKeywords, setMetaKeywordDraft,
    setShowMetaKeywords, setEditorNonce, setShowForm, setIsUploadingImage,
    setSchemaType, setSchemaTypeTouched,
  } = deps;

  async function removeNews(id: string) {
    try {
      const res = await fetch(`/api/admin/news?id=${id}`, { method: "DELETE" });
      setMessage(res.ok ? "News deleted." : await readApiError(res, "Delete failed."));
      if (res.ok) await loadRows();
      return res.ok;
    } catch {
      setMessage("Network error. Please retry.");
      return false;
    }
  }

  async function setNewsStatus(id: string, status: "draft" | "published") {
    const publishing = status === "published";
    try {
      const res = await fetch("/api/admin/news", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        warning?: string;
        error?: string;
        pushSent?: boolean;
      };
      if (!res.ok) {
        setMessage(
          json.error ||
            (await readApiError(res, publishing ? "Publish failed." : "Unpublish failed.")),
        );
        return false;
      }
      if (publishing) {
        setMessage(
          json.warning
            ? `News published. Push: ${json.warning}`
            : json.pushSent
              ? "News published and push sent."
              : "News published.",
        );
      } else {
        setMessage("News unpublished. It is no longer live.");
      }
      await loadRows();
      return true;
    } catch {
      setMessage("Network error. Please retry.");
      return false;
    }
  }

  function closeConfirmModal() {
    if (confirmBusy) return;
    setConfirmAction(null);
  }

  async function confirmPendingAction() {
    if (!confirmAction || confirmBusy) return;
    setConfirmBusy(true);
    const ok =
      confirmAction.type === "delete"
        ? await removeNews(confirmAction.id)
        : confirmAction.type === "publish"
          ? await setNewsStatus(confirmAction.id, "published")
          : await setNewsStatus(confirmAction.id, "draft");
    setConfirmBusy(false);
    if (ok) setConfirmAction(null);
  }

  async function startEdit(id: string) {
    try {
      const res = await fetch(`/api/admin/news?id=${id}`);
      if (!res.ok) {
        setMessage("Failed to load news for edit.");
        return;
      }
      const json = await res.json();
      const item = json.data as {
        id: string;
        title: string;
        slug: string;
        excerpt?: string | null;
        featureImage?: string | null;
        seoTitle?: string | null;
        seoDescription?: string | null;
        primaryCategory?: string | null;
        extraCategories?: string[] | null;
        content?: unknown;
      };
      const meta = extractNewsMeta(item.content);
      const nextPrimary = coerceNewsCategory(item.primaryCategory);
      clearNewsEditorDraft();
      setEditingId(item.id);
      setTitle(item.title ?? "");
      setSlug(item.slug ?? "");
      setExcerpt(item.excerpt ?? "");
      setFeatureImage(item.featureImage ?? "");
      setSeoTitle(item.seoTitle ?? "");
      setSeoDescription(item.seoDescription ?? "");
      setPrimaryCategory(nextPrimary);
      setExtraCategories(normalizeExtraCategories(nextPrimary, item.extraCategories));
      setCanonicalUrl(
        meta.canonicalUrl?.trim() || toCanonicalUrl(newsArticlePath(nextPrimary, item.slug)),
      );
      setCanonicalManualOverride(Boolean(meta.canonicalUrl?.trim()));
      setOgImageUrl(meta.ogImageUrl ?? "");
      setSocialTitle(meta.socialTitle ?? "");
      setSocialDescription(meta.socialDescription ?? "");
      setSocialImageAlt(meta.socialImageAlt ?? "");
      setContent(extractNewsHtml(item.content));
      setMetaKeywords(meta.keywords ?? "");
      setMetaKeywordDraft("");
      setShowMetaKeywords(Boolean((meta.keywords ?? "").trim()));
      setSchemaType(resolveNewsSchemaType(meta, item.title ?? ""));
      setSchemaTypeTouched(Boolean(meta.schemaType));
      setEditorNonce((n) => n + 1);
      setShowForm(true);
      setMessage("Editing mode enabled.");
    } catch {
      setMessage("Network error. Please retry.");
    }
  }

  async function uploadFeatureImage(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    setIsUploadingImage(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/news/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        setMessage("Image upload failed.");
        return;
      }
      const json = await res.json();
      if (!json?.url) {
        setMessage("Image upload failed.");
        return;
      }
      setFeatureImage(json.url);
      setMessage("Feature image uploaded.");
    } catch {
      setMessage("Image upload failed.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  return { closeConfirmModal, confirmPendingAction, startEdit, uploadFeatureImage };
}
