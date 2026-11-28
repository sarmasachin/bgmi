"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { AdminNewsRow } from "@/src/server/admin/mapAdminNewsRows";
import { useAdminFlash } from "@/src/components/admin/AdminToast";
import { useAdminDuplicateCheck } from "@/src/hooks/useAdminDuplicateCheck";
import { useAdminEditorHistory } from "@/src/hooks/useAdminEditorHistory";
import { readApiError } from "@/src/lib/userFacingError";
import {
  DEFAULT_NEWS_CATEGORIES,
  DEFAULT_NEWS_CATEGORY,
  newsArticlePath,
  normalizeExtraCategories,
  type NewsCategoryDef,
  type NewsCategorySlug,
} from "@/src/lib/newsCategories";
import { toCanonicalUrl } from "@/src/lib/siteUrl";
import { resolveNewsSchemaType, type NewsSchemaType } from "@/src/lib/newsContent";
import { defaultNewsListingSeo, type NewsListingSeo } from "@/src/lib/listingSeoDefaults";
import {
  clearNewsEditorDraft,
  PAGE_SIZE,
  NEWS_EDITOR_DRAFT_KEY,
  type ConfirmAction,
} from "./adminNewsEditorShared";
import { useAdminNewsMutations } from "./useAdminNewsMutations";

export { PAGE_SIZE, NEWS_EDITOR_DRAFT_KEY };
export type { ConfirmAction };

type Props = {
  initialRows?: AdminNewsRow[];
  initialTotal?: number;
  initialListingSeo?: NewsListingSeo;
};

export function useAdminNewsEditor({
  initialRows,
  initialTotal,
  initialListingSeo,
}: Props) {
  const featureImageInputRef = useRef<HTMLInputElement | null>(null);
  const setMessage = useAdminFlash();
  const listingSeo = initialListingSeo ?? defaultNewsListingSeo;
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [featureImage, setFeatureImage] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [canonicalManualOverride, setCanonicalManualOverride] = useState(false);
  const [ogImageUrl, setOgImageUrl] = useState("");
  const [socialTitle, setSocialTitle] = useState("");
  const [socialDescription, setSocialDescription] = useState("");
  const [socialImageAlt, setSocialImageAlt] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [content, setContent] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [metaKeywordDraft, setMetaKeywordDraft] = useState("");
  const [showMetaKeywords, setShowMetaKeywords] = useState(false);
  const [primaryCategory, setPrimaryCategory] =
    useState<NewsCategorySlug>(DEFAULT_NEWS_CATEGORY);
  const [extraCategories, setExtraCategories] = useState<NewsCategorySlug[]>([]);
  const [categories, setCategories] = useState<NewsCategoryDef[]>([...DEFAULT_NEWS_CATEGORIES]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rows, setRows] = useState<AdminNewsRow[]>(initialRows ?? []);
  const [listPage, setListPage] = useState(1);
  const [totalRows, setTotalRows] = useState(initialTotal ?? initialRows?.length ?? 0);
  const [showForm, setShowForm] = useState(false);
  const [editorNonce, setEditorNonce] = useState(0);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [schemaType, setSchemaType] = useState<NewsSchemaType>("NewsArticle");
  const [schemaTypeTouched, setSchemaTypeTouched] = useState(false);
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
  const safeListPage = Math.min(listPage, totalPages);

  const duplicateTitleExists = useAdminDuplicateCheck({
    endpoint: "/api/admin/news",
    field: "title",
    value: title,
    excludeId: editingId,
    minLength: 3,
    enabled: showForm,
  });
  const duplicateSlugExists = useAdminDuplicateCheck({
    endpoint: "/api/admin/news",
    field: "slug",
    value: slug,
    excludeId: editingId,
    minLength: 1,
    enabled: showForm,
  });

  function normalizeSlugInput(next: string) {
    return next.replace(/\s+/g, "-").replace(/-+/g, "-").toLowerCase();
  }

  function splitMetaKeywords(raw: string) {
    return raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function setMetaKeywordList(list: string[]) {
    setMetaKeywords(list.join(", "));
  }

  function addMetaKeyword(raw: string) {
    const normalized = raw.replace(/,+$/g, "").trim();
    if (!normalized) return;
    const list = splitMetaKeywords(metaKeywords);
    const exists = list.some((item) => item.toLowerCase() === normalized.toLowerCase());
    if (!exists) {
      setMetaKeywordList([...list, normalized]);
    }
  }

  function removeMetaKeyword(keywordToRemove: string) {
    const list = splitMetaKeywords(metaKeywords).filter((item) => item !== keywordToRemove);
    setMetaKeywordList(list);
  }

  function resetFormFields() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setFeatureImage("");
    setSeoTitle("");
    setSeoDescription("");
    setCanonicalUrl("");
    setCanonicalManualOverride(false);
    setOgImageUrl("");
    setSocialTitle("");
    setSocialDescription("");
    setSocialImageAlt("");
    setContent("");
    setMetaKeywords("");
    setMetaKeywordDraft("");
    setShowMetaKeywords(false);
    setPrimaryCategory(DEFAULT_NEWS_CATEGORY);
    setExtraCategories([]);
    setSchemaType("NewsArticle");
    setSchemaTypeTouched(false);
    clearNewsEditorDraft();
    setEditorNonce((n) => n + 1);
  }

  function openCreateForm() {
    resetFormFields();
    setShowForm(true);
  }

  const { dismissEditorHistory } = useAdminEditorHistory(showForm, () => {
    resetFormFields();
    setShowForm(false);
  });

  function closeForm() {
    resetFormFields();
    dismissEditorHistory();
    setShowForm(false);
  }

  async function loadRows(page = safeListPage) {
    try {
      const res = await fetch(`/api/admin/news?page=${page}&pageSize=${PAGE_SIZE}`);
      if (!res.ok) {
        setMessage("Failed to load news.");
        setRows([]);
        setTotalRows(0);
        return;
      }
      const json = await res.json();
      const total = typeof json.total === "number" ? json.total : 0;
      const maxPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
      const nextPage = Math.min(page, maxPage);
      if (nextPage !== page) {
        await loadRows(nextPage);
        return;
      }
      setRows(
        (json.data ?? []).map(
          (item: {
            id: string;
            title: string;
            status: string;
            slug: string;
            primaryCategory?: string;
            updatedAt?: string;
          }) => ({
          id: item.id,
          title: item.title,
          status: item.status,
          slug: item.slug,
          primaryCategory: item.primaryCategory,
          updatedAt: item.updatedAt ?? "",
        }),
        ),
      );
      setTotalRows(total);
      setListPage(nextPage);
    } catch {
      setMessage("Network error. Please retry.");
      setRows([]);
      setTotalRows(0);
    }
  }

  useEffect(() => {
    if (initialRows !== undefined) return;
    void loadRows(1);
  }, [initialRows]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/admin/news-categories");
        if (!res.ok) return;
        const json = await res.json();
        const rows = (json.data ?? []) as Array<{ slug: string; label: string }>;
        if (cancelled || !rows.length) return;
        setCategories(rows.map((r) => ({ slug: r.slug, label: r.label })));
      } catch {
        // keep defaults
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (canonicalManualOverride) return;
    const safeSlug = slug.trim();
    if (!safeSlug) {
      setCanonicalUrl("");
      return;
    }
    setCanonicalUrl(toCanonicalUrl(newsArticlePath(primaryCategory, safeSlug)));
  }, [slug, primaryCategory, canonicalManualOverride]);

  useEffect(() => {
    if (schemaTypeTouched) return;
    setSchemaType(resolveNewsSchemaType({}, title));
  }, [title, schemaTypeTouched]);

  function chooseSchemaType(next: NewsSchemaType) {
    setSchemaType(next);
    setSchemaTypeTouched(true);
  }

  function buildSeoPayload() {
    const extras = normalizeExtraCategories(primaryCategory, extraCategories);
    return {
      title,
      slug,
      excerpt,
      featureImage,
      content,
      primaryCategory,
      extraCategories: extras,
      seoTitle,
      seoDescription,
      canonicalUrl:
        canonicalUrl.trim() || toCanonicalUrl(newsArticlePath(primaryCategory, slug.trim())),
      ogImageUrl,
      socialTitle,
      socialDescription,
      socialImageAlt,
      metaKeywords,
      schemaType,
    };
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (duplicateTitleExists) {
      setMessage("Warning: title already exists. Please use another title.");
      return;
    }
    if (duplicateSlugExists) {
      setMessage("Warning: slug already exists. Please use another slug.");
      return;
    }
    try {
      const payload = buildSeoPayload();
      const res = await fetch(
        "/api/admin/news",
        editingId
          ? {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: editingId, ...payload }),
            }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...payload, status: "draft" as const }),
            },
      );
      setMessage(
        res.ok
          ? editingId
            ? "News updated."
            : "News created."
          : await readApiError(res, "Failed to save news."),
      );
      if (res.ok) {
        closeForm();
        await loadRows();
      }
    } catch {
      setMessage("Network error. Please retry.");
    }
  }

  const { closeConfirmModal, confirmPendingAction, startEdit, uploadFeatureImage } = useAdminNewsMutations({
    setMessage, loadRows, confirmBusy, confirmAction, setConfirmBusy, setConfirmAction,
    setEditingId, setTitle, setSlug, setExcerpt, setFeatureImage, setSeoTitle,
    setSeoDescription, setPrimaryCategory, setExtraCategories, setCanonicalUrl,
    setCanonicalManualOverride, setOgImageUrl, setSocialTitle, setSocialDescription,
    setSocialImageAlt, setContent, setMetaKeywords, setMetaKeywordDraft,
    setShowMetaKeywords, setEditorNonce, setShowForm, setIsUploadingImage,
    setSchemaType, setSchemaTypeTouched,
  });

  const seoTitleLength = seoTitle.trim().length || title.trim().length;
  const seoDescriptionLength = seoDescription.trim().length || excerpt.trim().length;
  return {
    listingSeo,
    title, setTitle, slug, setSlug, excerpt, setExcerpt,
    featureImage, setFeatureImage, seoTitle, setSeoTitle,
    seoDescription, setSeoDescription, canonicalUrl, setCanonicalUrl,
    setCanonicalManualOverride, ogImageUrl, setOgImageUrl,
    socialTitle, setSocialTitle, socialDescription, setSocialDescription,
    socialImageAlt, setSocialImageAlt, isUploadingImage, content, setContent,
    metaKeywords, metaKeywordDraft, setMetaKeywordDraft, showMetaKeywords, setShowMetaKeywords,
    primaryCategory, setPrimaryCategory, extraCategories, setExtraCategories,
    categories, editingId, rows, safeListPage, totalPages, showForm,
    editorNonce, confirmAction, setConfirmAction, confirmBusy,
    duplicateTitleExists, duplicateSlugExists,
    normalizeSlugInput, splitMetaKeywords, addMetaKeyword, removeMetaKeyword,
    openCreateForm, closeForm, loadRows, onSubmit, closeConfirmModal,
    confirmPendingAction, startEdit, uploadFeatureImage,
    featureImageInputRef, seoTitleLength, seoDescriptionLength,
    schemaType, chooseSchemaType,
  };
}

export type AdminNewsEditor = ReturnType<typeof useAdminNewsEditor>;
