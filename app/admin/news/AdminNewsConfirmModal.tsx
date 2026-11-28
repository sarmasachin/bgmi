"use client";

import { coerceNewsCategory, newsArticlePath } from "@/src/lib/newsCategories";
import type { AdminNewsEditor } from "./useAdminNewsEditor";

export function AdminNewsConfirmModal(p: AdminNewsEditor) {
  const { confirmAction, closeConfirmModal, confirmBusy, confirmPendingAction } = p;
  if (!confirmAction) return null;
  return (
        <div className="admin-modal-overlay" role="presentation" onClick={closeConfirmModal}>
          <div
            className={`admin-modal admin-confirm-modal ${
              confirmAction.type === "delete"
                ? "is-danger"
                : confirmAction.type === "publish"
                  ? ""
                  : "is-warning"
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-news-confirm-title"
            aria-describedby="admin-news-confirm-desc"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-confirm-icon" aria-hidden>
              {confirmAction.type === "delete" ? (
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                  <path
                    d="M9 3h6m-8 4h10m-9 0 .7 12.2A1.5 1.5 0 0 0 10.2 21h3.6a1.5 1.5 0 0 0 1.5-1.4L16 7M10 11v6m4-6v6"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                  <path
                    d="M12 9v4.5M12 17h.01M10.3 4.2 2.7 17.1A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.9L13.7 4.2a2 2 0 0 0-3.4 0Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>
            <h2 id="admin-news-confirm-title">
              {confirmAction.type === "delete"
                ? "Delete this news?"
                : confirmAction.type === "publish"
                  ? "Publish this news?"
                  : "Unpublish this news?"}
            </h2>
            <p id="admin-news-confirm-desc" className="admin-modal-subtitle">
              {confirmAction.type === "delete"
                ? "This will permanently remove the news article. This action cannot be undone."
                : confirmAction.type === "publish"
                  ? "This news will go live on the site."
                  : "This news will go offline and stop appearing on the live site."}
            </p>
            <div className="admin-confirm-meta">
              <span className="admin-confirm-meta-label">News</span>
              <strong>{confirmAction.title}</strong>
              <span className="admin-confirm-meta-slug">
                {newsArticlePath(
                  coerceNewsCategory(confirmAction.primaryCategory),
                  confirmAction.slug,
                )}
              </span>
            </div>
            <div className="admin-modal-actions">
              <button
                type="button"
                className="admin-modal-btn-secondary"
                onClick={closeConfirmModal}
                disabled={confirmBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`admin-modal-btn-primary ${
                  confirmAction.type === "delete"
                    ? "admin-modal-btn-danger"
                    : confirmAction.type === "unpublish"
                      ? "admin-modal-btn-warning"
                      : ""
                }`}
                onClick={() => void confirmPendingAction()}
                disabled={confirmBusy}
              >
                {confirmBusy
                  ? confirmAction.type === "delete"
                    ? "Deleting…"
                    : confirmAction.type === "publish"
                      ? "Publishing…"
                      : "Unpublishing…"
                  : confirmAction.type === "delete"
                    ? "Yes, delete"
                    : confirmAction.type === "publish"
                      ? "Yes, publish"
                      : "Yes, unpublish"}
              </button>
            </div>
          </div>
        </div>
  );
}
