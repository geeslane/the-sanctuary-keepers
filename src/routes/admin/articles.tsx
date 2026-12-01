import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Plus } from "lucide-react";
import { AdminPageHeader, FieldError, hasArticleText, RequiredMark } from "@/components/AdminShell";
import { ArticleEditor } from "@/components/ArticleEditor";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage, isSignedOutError, useAdminSession } from "@/lib/admin-session";
import { ARTICLES_CHANGED } from "@/lib/article-admin";
import { deleteArticle, listAdminArticles, saveArticle, type AdminArticle } from "@/lib/articles.functions";
import { cloudinaryReady, uploadToCloudinary } from "@/lib/cloudinary";
import { ARTICLE_KINDS, articleKind, formatDate, SERMONS_ARTICLES_LABEL, type ArticleKind } from "@/lib/posts";
import { cn } from "@/lib/utils";

type ArticlesSearch = { edit?: string };
type ListFilter = "All" | "Sermons" | "Articles";

export const Route = createFileRoute("/admin/articles")({
  validateSearch: (search: Record<string, unknown>): ArticlesSearch => {
    const edit = search["edit"];
    return typeof edit === "string" && edit ? { edit } : {};
  },
  head: () => ({ meta: [{ title: `${SERMONS_ARTICLES_LABEL} | Content manager` }] }),
  component: ArticlesAdmin,
});

const emptyForm = {
  id: "",
  title: "",
  category: "Article" as ArticleKind,
  coverImage: "",
  videoUrl: "",
  author: "",
  body: "",
  published: true,
};

function formFrom(article: AdminArticle): typeof emptyForm {
  return {
    id: article.id,
    title: article.title,
    category: articleKind(article.category),
    coverImage: article.cover_image,
    videoUrl: article.video_url ?? "",
    author: article.author ?? "",
    body: article.body_html,
    published: article.published,
  };
}

function ArticlesAdmin() {
  const { edit } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { sessionExpired } = useAdminSession();
  const [articles, setArticles] = useState<AdminArticle[] | null>(null);
  const [filter, setFilter] = useState<ListFilter>("All");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState("");
  const [pendingDelete, setPendingDelete] = useState<AdminArticle | null>(null);

  const fail = useCallback((reason: unknown) => {
    const message = errorMessage(reason);
    if (!isSignedOutError(message)) return message;
    sessionExpired();
    return "";
  }, [sessionExpired]);

  const load = useCallback(async () => {
    try {
      setArticles(await listAdminArticles());
      setError("");
    } catch (reason) {
      setError(fail(reason));
    }
  }, [fail]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (edit) setNotice("");
  }, [edit]);

  const filtered = useMemo(() => {
    if (!articles) return [];
    if (filter === "All") return articles;
    if (filter === "Sermons") return articles.filter((item) => articleKind(item.category) === "Sermon");
    return articles.filter((item) => articleKind(item.category) === "Article");
  }, [articles, filter]);

  const counts = useMemo(() => {
    const rows = articles ?? [];
    return {
      All: rows.length,
      Sermons: rows.filter((item) => articleKind(item.category) === "Sermon").length,
      Articles: rows.filter((item) => articleKind(item.category) === "Article").length,
    };
  }, [articles]);

  async function onSaved() {
    await load();
    setNotice("Saved. Published sermons and articles show on the website.");
    await navigate({ search: {} });
  }

  async function onDelete() {
    if (!pendingDelete) return;
    setDeleting(pendingDelete.id);
    setError("");
    setNotice("");
    try {
      await deleteArticle({ data: { id: pendingDelete.id } });
      setArticles((current) => current?.filter((item) => item.id !== pendingDelete.id) ?? current);
      setNotice(`Deleted “${pendingDelete.title}”.`);
      setPendingDelete(null);
      window.dispatchEvent(new Event(ARTICLES_CHANGED));
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setDeleting("");
    }
  }

  if (edit) {
    const article = edit === "new" ? null : articles?.find((item) => item.id === edit);
    const back = <Link to="/admin/articles" className="cms-back"><ArrowLeft aria-hidden="true" />All sermons & articles</Link>;
    return (
      <div className="cms-page">
        <AdminPageHeader title={edit === "new" ? "New sermon or article" : "Edit sermon or article"} back={back} />
        {article !== undefined ? <ArticleForm key={edit} article={article} fail={fail} onSaved={onSaved} />
          : error ? <p className="admin-error" role="alert">{error}</p>
          : articles ? <p className="content-note">That item could not be found. It may have been deleted.</p>
          : <p className="content-note">Loading…</p>}
      </div>
    );
  }

  return (
    <div className="cms-page">
      <AdminPageHeader
        title={SERMONS_ARTICLES_LABEL}
        description="Sermons and writings shown on the Sermons & Articles page of the website."
        action={<Button asChild><Link to="/admin/articles" search={{ edit: "new" }}><Plus aria-hidden="true" />New item</Link></Button>}
      />
      {notice && <p className="cms-notice" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {!articles ? (!error && <p className="content-note">Loading…</p>) : articles.length === 0 ? (
        <div className="cms-empty"><p>No sermons or articles yet.</p><Button asChild variant="outline"><Link to="/admin/articles" search={{ edit: "new" }}>Add the first one</Link></Button></div>
      ) : (
        <>
          <div className="category-filters" role="toolbar" aria-label="Filter by type">
            {(["All", "Sermons", "Articles"] as const).map((item) => (
              <button key={item} type="button" className="filter-pill" aria-pressed={filter === item} onClick={() => setFilter(item)}>
                {item} ({counts[item]})
              </button>
            ))}
          </div>
          {filtered.length === 0 ? (
            <p className="content-note">Nothing in this filter yet.</p>
          ) : (
            <div className="cms-table">
              <div className="cms-row cms-row-head" aria-hidden="true"><span>Title</span><span>Type</span><span>Status</span><span>Last changed</span><span /></div>
              <ul>
                {filtered.map((article) => (
                  <li className="cms-row" key={article.id}>
                    <Link to="/admin/articles" search={{ edit: article.id }} className="cms-row-title">{article.title}</Link>
                    <span className="cms-cell">{articleKind(article.category)}</span>
                    <span className={`cms-status${article.published ? " is-live" : ""}`}>{article.published ? "Published" : "Draft"}</span>
                    <span className="cms-cell">{formatDate(article.updated_at)}</span>
                    <div className="cms-row-actions">
                      <Button asChild variant="outline" size="sm"><Link to="/admin/articles" search={{ edit: article.id }}>Edit</Link></Button>
                      {article.published && <Button asChild variant="outline" size="sm"><Link to="/articles/$slug" params={{ slug: article.slug }} target="_blank">View</Link></Button>}
                      <Button type="button" variant="outline" size="sm" className="cms-danger" disabled={deleting !== ""} onClick={() => setPendingDelete(article)}>Delete</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        title="Delete this item?"
        description={pendingDelete ? `Delete “${pendingDelete.title}”? This cannot be undone.` : ""}
        busy={Boolean(pendingDelete && deleting === pendingDelete.id)}
        onConfirm={onDelete}
      />
    </div>
  );
}

type ArticleFormProps = {
  article: AdminArticle | null;
  fail: (reason: unknown) => string;
  onSaved: () => Promise<void>;
};

type ArticleFieldErrors = Partial<Record<"title" | "category" | "body", string>>;

function ArticleForm({ article, fail, onSaved }: ArticleFormProps) {
  const [form, setForm] = useState(() => (article ? formFrom(article) : emptyForm));
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ArticleFieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<"cover" | "body" | "">("");
  const coverInput = useRef<HTMLInputElement>(null);
  const kind = articleKind(form.category);

  function clearField(name: keyof ArticleFieldErrors) {
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function validate(): ArticleFieldErrors {
    const next: ArticleFieldErrors = {};
    if (!form.title.trim()) next.title = "Add a title.";
    if (!(ARTICLE_KINDS as readonly string[]).includes(form.category)) next.category = "Choose Sermon or Article.";
    if (form.published && !hasArticleText(form.body)) next.body = `Write the ${kind.toLowerCase()} before publishing.`;
    return next;
  }

  async function onCoverUpload(file: File | undefined) {
    if (!file) return;
    setUploading("cover");
    setError("");
    try {
      const url = await uploadToCloudinary(file);
      setForm((current) => ({ ...current, coverImage: url }));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setUploading("");
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors = validate();
    setFieldErrors(nextErrors);
    setError("");
    if (Object.keys(nextErrors).length) {
      setError("Please fill in the required fields marked with *.");
      return;
    }
    setBusy(true);
    try {
      await saveArticle({ data: form });
      window.dispatchEvent(new Event(ARTICLES_CHANGED));
      await onSaved();
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="cms-editor-single" noValidate onSubmit={onSubmit}>
      <section className="cms-card admin-form">
        <p className="admin-required-note">Fields marked with <RequiredMark /> are required.</p>
        <label>
          <span className="admin-label-text">Title <RequiredMark /></span>
          <Input
            className={cn(fieldErrors.title && "is-invalid")}
            value={form.title}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? "article-title-error" : undefined}
            onChange={(event) => { clearField("title"); setForm({ ...form, title: event.target.value }); }}
          />
          <FieldError id="article-title-error" message={fieldErrors.title} />
        </label>
        <div className="admin-field">
          <span className="admin-label">Type <RequiredMark /></span>
          <div className="cms-kind-toggle" role="radiogroup" aria-label="Type">
            {ARTICLE_KINDS.map((option) => (
              <label key={option} className={`cms-kind-option${kind === option ? " is-active" : ""}`}>
                <input
                  type="radio"
                  name="article-kind"
                  checked={kind === option}
                  onChange={() => { clearField("category"); setForm({ ...form, category: option }); }}
                />
                {option}
              </label>
            ))}
          </div>
          <FieldError id="article-category-error" message={fieldErrors.category} />
        </div>
        <label>Author<Input value={form.author} onChange={(event) => setForm({ ...form, author: event.target.value })} /></label>
        <div className="admin-field">
          <span className="admin-label">Cover image</span>
          {form.coverImage && <div className="admin-preview"><img src={form.coverImage} alt="" /></div>}
          <input ref={coverInput} type="file" accept="image/*" hidden onChange={(event) => { onCoverUpload(event.target.files?.[0]); event.target.value = ""; }} />
          <Button type="button" variant="outline" disabled={uploading !== ""} onClick={() => coverInput.current?.click()}>{uploading === "cover" ? "Uploading…" : form.coverImage ? "Replace picture" : "Choose picture"}</Button>
          <p className="content-note">Use a landscape picture, ideally 1920×1080 (16:9). Keep faces and text near the center.</p>
          <p className="content-note">{cloudinaryReady() ? "" : "Add the Cloudinary cloud name and upload preset before uploading."}</p>
        </div>
        <div className="admin-field">
          <span className="admin-label">{kind} {form.published ? <RequiredMark /> : null}</span>
          <div className={cn(fieldErrors.body && "is-invalid rounded-[.45rem]")}>
            <ArticleEditor
              value={form.body}
              onChange={(body) => { clearField("body"); setForm((current) => ({ ...current, body })); }}
              onUploadingChange={(active) => setUploading((current) => active ? "body" : current === "body" ? "" : current)}
            />
          </div>
          <FieldError id="article-body-error" message={fieldErrors.body} />
          <p className="content-note">Click where a picture or video should go, then use Image or Video. Pictures can also be pasted or dragged in.</p>
        </div>
        <label className="admin-check"><input type="checkbox" checked={form.published} onChange={(event) => { clearField("body"); setForm({ ...form, published: event.target.checked }); }} /> Publish on the website</label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-actions">
          <Button type="submit" disabled={busy || uploading !== ""}>{busy ? "Saving…" : uploading ? "Uploading…" : form.id ? "Save changes" : "Save"}</Button>
          <Button asChild variant="outline"><Link to="/admin/articles">Cancel</Link></Button>
        </div>
      </section>
    </form>
  );
}
