"use client";

import { AdminNewsListingSeoPanel } from "./AdminNewsListingSeoPanel";
import { PAGE_SIZE, type AdminNewsEditor } from "./useAdminNewsEditor";
import { coerceNewsCategory, newsArticlePath } from "@/src/lib/newsCategories";

export function AdminNewsList(p: AdminNewsEditor) {
  const {
    listingSeo, openCreateForm, rows, safeListPage, totalPages, loadRows,
    startEdit, setConfirmAction, showForm,
  } = p;
  if (showForm) return null;
  return (
        <section className="admin-section">
          <AdminNewsListingSeoPanel initialSeo={listingSeo} />
          <div className="admin-section-head-row">
            <h1>Manage News</h1>
            <button
              type="button"
              className="admin-news-btn admin-news-btn-primary"
              onClick={openCreateForm}
              onMouseEnter={() => {
                void import("@/src/components/admin/RichTextEditor");
              }}
            >
              + Create News
            </button>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
            <thead>
              <tr>
                <th>Sr No</th>
                <th>Title</th>
                <th>Status</th>
                <th>Slug</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id}>
                  <td>{(safeListPage - 1) * PAGE_SIZE + index + 1}</td>
                  <td>{row.title}</td>
                    <td>{row.status}</td>
                    <td>
                      {newsArticlePath(
                        coerceNewsCategory(row.primaryCategory),
                        row.slug,
                      )}
                    </td>
                    <td>{row.updatedAt || "-"}</td>
                    <td className="admin-news-actions">
                      <div className="admin-news-actions-wrap">
                        <button type="button" className="admin-news-btn admin-news-btn-edit" onClick={() => void startEdit(row.id)}>
                          Edit
                        </button>
                        {row.status === "published" ? (
                          <button
                            type="button"
                            className="admin-news-btn admin-news-btn-edit"
                            onClick={() =>
                              setConfirmAction({
                                type: "unpublish",
                                id: row.id,
                                title: row.title,
                                slug: row.slug,
                                primaryCategory: row.primaryCategory,
                              })
                            }
                          >
                            Unpublish
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="admin-news-btn admin-news-btn-primary"
                            onClick={() => {
                              setConfirmAction({
                                type: "publish",
                                id: row.id,
                                title: row.title,
                                slug: row.slug,
                                primaryCategory: row.primaryCategory,
                              });
                            }}
                          >
                            Publish
                          </button>
                        )}
                        <button
                          type="button"
                          className="admin-news-btn admin-news-btn-danger"
                          onClick={() =>
                            setConfirmAction({
                              type: "delete",
                              id: row.id,
                              title: row.title,
                              slug: row.slug,
                              primaryCategory: row.primaryCategory,
                            })
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-pagination">
            <button
              type="button"
              disabled={safeListPage <= 1}
              onClick={() => void loadRows(safeListPage - 1)}
            >
              Prev
            </button>
            <span>
              Page {safeListPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safeListPage >= totalPages}
              onClick={() => void loadRows(safeListPage + 1)}
            >
              Next
            </button>
          </div>
        </section>
  );
}
