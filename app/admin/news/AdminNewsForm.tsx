"use client";

import dynamic from "next/dynamic";
import { NEWS_DESCRIPTION_MAX, NEWS_HEADLINE_MAX } from "@/src/lib/newsContent";
import { coerceNewsCategory, newsArticlePath, normalizeExtraCategories } from "@/src/lib/newsCategories";
import { NEWS_EDITOR_DRAFT_KEY, type AdminNewsEditor } from "./useAdminNewsEditor";

const RichTextEditor = dynamic(
  () => import("@/src/components/admin/RichTextEditor").then((mod) => mod.RichTextEditor),
  { ssr: false, loading: () => <p>Loading editor...</p> },
);

export function AdminNewsForm(p: AdminNewsEditor) {
  const {
    editingId, closeForm, onSubmit, title, setTitle, duplicateTitleExists,
    slug, setSlug, normalizeSlugInput, duplicateSlugExists, primaryCategory,
    setPrimaryCategory, categories, extraCategories, setExtraCategories,
    excerpt, setExcerpt, featureImage, setFeatureImage, featureImageInputRef,
    uploadFeatureImage, isUploadingImage, seoTitle, setSeoTitle, seoDescription,
    setSeoDescription, canonicalUrl, setCanonicalUrl, setCanonicalManualOverride,
    ogImageUrl, setOgImageUrl, socialTitle, setSocialTitle, socialDescription,
    setSocialDescription, socialImageAlt, setSocialImageAlt, content, setContent,
    editorNonce, showMetaKeywords, setShowMetaKeywords, metaKeywords,
    splitMetaKeywords, metaKeywordDraft, setMetaKeywordDraft, addMetaKeyword,
    removeMetaKeyword, seoTitleLength, seoDescriptionLength, showForm,
    schemaType, chooseSchemaType,
  } = p;
  if (!showForm) return null;
  return (
        <section className="admin-section">
          <div className="admin-section-head-row">
            <h1>{editingId ? "Edit News" : "Create News"}</h1>
            <button type="button" className="admin-news-btn admin-news-btn-edit" onClick={closeForm}>
              Close
            </button>
          </div>
          <form onSubmit={onSubmit} className="admin-inline-form">
            <div className="admin-field admin-input-wide">
              <input
                name="title"
                placeholder="News title"
                className={duplicateTitleExists ? "is-invalid" : undefined}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              {duplicateTitleExists ? (
                <p className="admin-field-error">This title is already in use.</p>
              ) : null}
            </div>
            <div className="admin-field">
              <input
                name="slug"
                placeholder="news-slug"
                className={duplicateSlugExists ? "is-invalid" : undefined}
                value={slug}
                onChange={(e) => setSlug(normalizeSlugInput(e.target.value))}
                onPaste={(e) => {
                  e.preventDefault();
                  const pastedText = e.clipboardData.getData("text");
                  const input = e.currentTarget;
                  const start = input.selectionStart ?? input.value.length;
                  const end = input.selectionEnd ?? input.value.length;
                  const nextValue = `${input.value.slice(0, start)}${pastedText}${input.value.slice(end)}`;
                  setSlug(normalizeSlugInput(nextValue));
                }}
              />
              {duplicateSlugExists ? (
                <p className="admin-field-error">This slug is already in use.</p>
              ) : null}
            </div>
            <div className="admin-field admin-input-wide">
              <label htmlFor="news-primary-category">
                Main category{" "}
                <span className="admin-confirm-meta-slug">
                  {slug.trim()
                    ? newsArticlePath(primaryCategory, slug.trim())
                    : "/…"}
                </span>
              </label>
              <select
                id="news-primary-category"
                value={primaryCategory}
                onChange={(e) => {
                  const next = coerceNewsCategory(e.target.value);
                  setPrimaryCategory(next);
                  setExtraCategories((prev) => normalizeExtraCategories(next, prev));
                }}
              >
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="admin-field admin-input-wide">
              <legend>Also show in (optional)</legend>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                {categories.filter((cat) => cat.slug !== primaryCategory).map((cat) => {
                  const checked = extraCategories.includes(cat.slug);
                  return (
                    <label key={cat.slug} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setExtraCategories((prev) => {
                            if (e.target.checked) {
                              return normalizeExtraCategories(primaryCategory, [...prev, cat.slug]);
                            }
                            return prev.filter((item) => item !== cat.slug);
                          });
                        }}
                      />
                      {cat.label}
                    </label>
                  );
                })}
              </div>
              <p className="admin-muted" style={{ margin: "6px 0 0" }}>
                Article always appears on /news. Extra hubs share the same primary URL.
              </p>
            </fieldset>
            <input
              name="excerpt"
              className="admin-input-wide"
              placeholder="Short description"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
            />
            <input
              name="featureImage"
              placeholder="Feature image URL"
              value={featureImage}
              onChange={(e) => setFeatureImage(e.target.value)}
            />
            <input
              ref={featureImageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void uploadFeatureImage(file);
                }
                e.currentTarget.value = "";
              }}
            />
            <button
              type="button"
              className="admin-news-btn admin-news-btn-primary"
              disabled={isUploadingImage}
              onClick={() => featureImageInputRef.current?.click()}
            >
              {isUploadingImage ? "Uploading..." : "Upload Feature Image"}
            </button>

            <div className="admin-field admin-input-wide">
              <label htmlFor="news-schema-type">Schema</label>
              <select
                id="news-schema-type"
                value={schemaType}
                onChange={(e) =>
                  chooseSchemaType(e.target.value === "Article" ? "Article" : "NewsArticle")
                }
              >
                <option value="NewsArticle">News update (NewsArticle)</option>
                <option value="Article">Evergreen guide (Article)</option>
              </select>
              <p className="admin-muted" style={{ margin: "6px 0 0" }}>
                Patch notes, updates, and events stay NewsArticle. How-to and tips stay Article.
              </p>
            </div>
            <input
              name="seoTitle"
              className="admin-input-wide"
              placeholder="SEO title"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
            />
            <input
              name="seoDescription"
              className="admin-input-wide"
              placeholder="SEO description"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
            />
            <input
              name="canonicalUrl"
              placeholder="Canonical URL (auto from slug)"
              value={canonicalUrl}
              onChange={(e) => {
                setCanonicalManualOverride(true);
                setCanonicalUrl(e.target.value);
              }}
            />
            <input
              name="ogImageUrl"
              placeholder="Social / OG image URL (optional)"
              value={ogImageUrl}
              onChange={(e) => setOgImageUrl(e.target.value)}
            />
            <input
              name="socialTitle"
              placeholder="Social title override"
              value={socialTitle}
              onChange={(e) => setSocialTitle(e.target.value)}
            />
            <input
              name="socialDescription"
              placeholder="Social description override"
              value={socialDescription}
              onChange={(e) => setSocialDescription(e.target.value)}
            />
            <input
              name="socialImageAlt"
              placeholder="Feature / social image alt text"
              value={socialImageAlt}
              onChange={(e) => setSocialImageAlt(e.target.value)}
            />

            <div style={{ gridColumn: "1 / -1" }}>
              <RichTextEditor
                key={`news-editor-${editingId ?? "new"}-${editorNonce}`}
                value={content}
                onChange={setContent}
                storageKey={NEWS_EDITOR_DRAFT_KEY}
              />
            </div>
            <div className="admin-news-meta-wrap">
              <button
                type="button"
                className="admin-news-btn admin-news-btn-edit admin-news-meta-toggle"
                onClick={() => setShowMetaKeywords((prev) => !prev)}
                aria-expanded={showMetaKeywords}
                aria-controls="admin-news-meta-keywords"
              >
                <span className="admin-news-meta-plus" aria-hidden>
                  +
                </span>
                <span>Meta Keywords</span>
              </button>
              {showMetaKeywords ? (
                <div className="admin-news-meta-input-box">
                  {splitMetaKeywords(metaKeywords).map((keyword) => (
                    <span key={keyword} className="admin-news-meta-tag">
                      {keyword}
                      <button
                        type="button"
                        className="admin-news-meta-tag-remove"
                        aria-label={`Remove ${keyword}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => removeMetaKeyword(keyword)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    id="admin-news-meta-keywords"
                    name="metaKeywords"
                    placeholder="Enter meta keywords"
                    value={metaKeywordDraft}
                    onChange={(e) => setMetaKeywordDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "," || e.key === "Enter") {
                        e.preventDefault();
                        addMetaKeyword(metaKeywordDraft);
                        setMetaKeywordDraft("");
                        if (e.key === "Enter" && splitMetaKeywords(metaKeywords).length > 0) {
                          setShowMetaKeywords(false);
                        }
                      } else if (e.key === "Backspace" && !metaKeywordDraft.trim()) {
                        const list = splitMetaKeywords(metaKeywords);
                        if (list.length > 0) {
                          e.preventDefault();
                          removeMetaKeyword(list[list.length - 1]);
                        }
                      }
                    }}
                    onBlur={() => {
                      addMetaKeyword(metaKeywordDraft);
                      setMetaKeywordDraft("");
                      if (splitMetaKeywords(metaKeywords).length > 0) {
                        setShowMetaKeywords(false);
                      }
                    }}
                  />
                </div>
              ) : null}
            </div>
            <div className="admin-pages-checks" style={{ gridColumn: "1 / -1" }}>
              <p>
                Title: {seoTitleLength} / {NEWS_HEADLINE_MAX}
              </p>
              <p>
                Description: {seoDescriptionLength} / {NEWS_DESCRIPTION_MAX}
              </p>
            </div>
            {seoTitleLength > NEWS_HEADLINE_MAX ? (
              <p className="admin-field-error" style={{ gridColumn: "1 / -1" }}>
                Warning: title is over {NEWS_HEADLINE_MAX} characters. Google headline keeps the first{" "}
                {NEWS_HEADLINE_MAX}. You can still save.
              </p>
            ) : null}
            {seoDescriptionLength > NEWS_DESCRIPTION_MAX ? (
              <p className="admin-field-error" style={{ gridColumn: "1 / -1" }}>
                Warning: description is over {NEWS_DESCRIPTION_MAX} characters. The page description keeps
                the first {NEWS_DESCRIPTION_MAX}. You can still save.
              </p>
            ) : null}
            <button type="submit" className="admin-news-btn admin-news-btn-primary">
              {editingId ? "Update News" : "Create News"}
            </button>
          </form>
        </section>
  );
}
