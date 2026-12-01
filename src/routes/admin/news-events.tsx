import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Plus } from "lucide-react";
import { AdminPageHeader, FieldError, hasArticleText, RequiredMark } from "@/components/AdminShell";
import { ArticleEditor } from "@/components/ArticleEditor";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, isSignedOutError, useAdminSession } from "@/lib/admin-session";
import { formatDate } from "@/lib/posts";
import { cloudinaryReady, uploadToCloudinary } from "@/lib/cloudinary";
import {
  deleteNewsEvent,
  listAdminNewsEvents,
  saveNewsEvent,
  type AdminNewsEvent,
  type NewsEventKind,
} from "@/lib/news-events.functions";
import { formatEventRange, kindLabel, NEWS_EVENTS_CHANGED, toLocalInputValue } from "@/lib/news-events";
import { cn } from "@/lib/utils";

type Search = { edit?: string };

export const Route = createFileRoute("/admin/news-events")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const edit = search["edit"];
    return typeof edit === "string" && edit ? { edit } : {};
  },
  head: () => ({ meta: [{ title: "News & Events | Content manager" }] }),
  component: NewsEventsAdmin,
});

const emptyForm = {
  id: "",
  title: "",
  kind: "news" as NewsEventKind,
  excerpt: "",
  coverImage: "",
  location: "",
  startsAt: "",
  endsAt: "",
  body: "",
  published: true,
};

function formFrom(item: AdminNewsEvent): typeof emptyForm {
  return {
    id: item.id,
    title: item.title,
    kind: item.kind,
    excerpt: item.excerpt,
    coverImage: item.cover_image,
    location: item.location ?? "",
    startsAt: toLocalInputValue(item.starts_at),
    endsAt: toLocalInputValue(item.ends_at),
    body: item.body_html,
    published: item.published,
  };
}

function NewsEventsAdmin() {
  const { edit } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { sessionExpired } = useAdminSession();
  const [items, setItems] = useState<AdminNewsEvent[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState("");
  const [pendingDelete, setPendingDelete] = useState<AdminNewsEvent | null>(null);

  const fail = useCallback((reason: unknown) => {
    const message = errorMessage(reason);
    if (!isSignedOutError(message)) return message;
    sessionExpired();
    return "";
  }, [sessionExpired]);

  const load = useCallback(async () => {
    try {
      setItems(await listAdminNewsEvents());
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

  async function onSaved() {
    await load();
    setNotice("Saved. Published news and events show on the website.");
    await navigate({ search: {} });
  }

  async function onDelete() {
    if (!pendingDelete) return;
    setDeleting(pendingDelete.id);
    setError("");
    setNotice("");
    try {
      await deleteNewsEvent({ data: { id: pendingDelete.id } });
      setItems((current) => current?.filter((row) => row.id !== pendingDelete.id) ?? current);
      setNotice(`Deleted “${pendingDelete.title}”.`);
      setPendingDelete(null);
      window.dispatchEvent(new Event(NEWS_EVENTS_CHANGED));
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setDeleting("");
    }
  }

  if (edit) {
    const item = edit === "new" ? null : items?.find((row) => row.id === edit);
    const back = <Link to="/admin/news-events" className="cms-back"><ArrowLeft aria-hidden="true" />All news & events</Link>;
    return (
      <div className="cms-page">
        <AdminPageHeader title={edit === "new" ? "New news or event" : "Edit news or event"} back={back} />
        {item !== undefined ? <NewsEventForm key={edit} item={item} fail={fail} onSaved={onSaved} />
          : error ? <p className="admin-error" role="alert">{error}</p>
          : items ? <p className="content-note">That item could not be found. It may have been deleted.</p>
          : <p className="content-note">Loading…</p>}
      </div>
    );
  }

  return (
    <div className="cms-page">
      <AdminPageHeader
        title="News & Events"
        description="Announcements and gatherings shown on the News & Events page of the website."
        action={<Button asChild><Link to="/admin/news-events" search={{ edit: "new" }}><Plus aria-hidden="true" />New item</Link></Button>}
      />
      {notice && <p className="cms-notice" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {!items ? (!error && <p className="content-note">Loading…</p>) : items.length === 0 ? (
        <div className="cms-empty"><p>No news or events yet.</p><Button asChild variant="outline"><Link to="/admin/news-events" search={{ edit: "new" }}>Add the first item</Link></Button></div>
      ) : (
        <div className="cms-table">
          <div className="cms-row cms-row-head cms-row-news" aria-hidden="true"><span>Title</span><span>Type</span><span>When</span><span>Status</span><span /></div>
          <ul>
            {items.map((item) => (
              <li className="cms-row cms-row-news" key={item.id}>
                <Link to="/admin/news-events" search={{ edit: item.id }} className="cms-row-title">{item.title}</Link>
                <span className="cms-cell">{kindLabel(item.kind)}</span>
                <span className="cms-cell">{item.kind === "event" ? (formatEventRange(item) || "—") : formatDate(item.published_at || item.updated_at)}</span>
                <span className={`cms-status${item.published ? " is-live" : ""}`}>{item.published ? "Published" : "Draft"}</span>
                <div className="cms-row-actions">
                  <Button asChild variant="outline" size="sm"><Link to="/admin/news-events" search={{ edit: item.id }}>Edit</Link></Button>
                  {item.published && <Button asChild variant="outline" size="sm"><Link to="/news-events/$slug" params={{ slug: item.slug }} target="_blank">View</Link></Button>}
                  <Button type="button" variant="outline" size="sm" className="cms-danger" disabled={deleting !== ""} onClick={() => setPendingDelete(item)}>Delete</Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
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

type FormProps = {
  item: AdminNewsEvent | null;
  fail: (reason: unknown) => string;
  onSaved: () => Promise<void>;
};

type NewsFieldErrors = Partial<Record<"title" | "startsAt" | "endsAt" | "content", string>>;

function NewsEventForm({ item, fail, onSaved }: FormProps) {
  const [form, setForm] = useState(() => (item ? formFrom(item) : emptyForm));
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<NewsFieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<"cover" | "body" | "">("");
  const coverInput = useRef<HTMLInputElement>(null);
  const isEvent = form.kind === "event";

  function clearField(name: keyof NewsFieldErrors) {
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function validate(): NewsFieldErrors {
    const next: NewsFieldErrors = {};
    if (!form.title.trim()) next.title = "Add a title.";
    if (isEvent && !form.startsAt.trim()) next.startsAt = "Add when the event starts.";
    if (isEvent && form.startsAt && form.endsAt && new Date(form.endsAt) < new Date(form.startsAt)) {
      next.endsAt = "The end time must be after the start time.";
    }
    if (form.published && !form.excerpt.trim() && !hasArticleText(form.body)) {
      next.content = "Write a summary or the details before publishing.";
    }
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
      await saveNewsEvent({ data: form });
      window.dispatchEvent(new Event(NEWS_EVENTS_CHANGED));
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
            aria-describedby={fieldErrors.title ? "news-title-error" : undefined}
            onChange={(event) => { clearField("title"); setForm({ ...form, title: event.target.value }); }}
          />
          <FieldError id="news-title-error" message={fieldErrors.title} />
        </label>
        <div className="admin-field">
          <span className="admin-label">Type <RequiredMark /></span>
          <div className="cms-kind-toggle" role="radiogroup" aria-label="Type">
            <label className={`cms-kind-option${form.kind === "news" ? " is-active" : ""}`}>
              <input type="radio" name="kind" checked={form.kind === "news"} onChange={() => { clearField("startsAt"); clearField("endsAt"); setForm({ ...form, kind: "news" }); }} />
              News
            </label>
            <label className={`cms-kind-option${form.kind === "event" ? " is-active" : ""}`}>
              <input type="radio" name="kind" checked={form.kind === "event"} onChange={() => setForm({ ...form, kind: "event" })} />
              Event
            </label>
          </div>
        </div>
        {isEvent && (
          <>
            <label>Location<Input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="Church hall, Zoom, city…" /></label>
            <label>
              <span className="admin-label-text">Starts <RequiredMark /></span>
              <Input
                type="datetime-local"
                className={cn(fieldErrors.startsAt && "is-invalid")}
                value={form.startsAt}
                aria-invalid={Boolean(fieldErrors.startsAt)}
                aria-describedby={fieldErrors.startsAt ? "news-starts-error" : undefined}
                onChange={(event) => { clearField("startsAt"); clearField("endsAt"); setForm({ ...form, startsAt: event.target.value }); }}
              />
              <FieldError id="news-starts-error" message={fieldErrors.startsAt} />
            </label>
            <label>
              Ends
              <Input
                type="datetime-local"
                className={cn(fieldErrors.endsAt && "is-invalid")}
                value={form.endsAt}
                aria-invalid={Boolean(fieldErrors.endsAt)}
                aria-describedby={fieldErrors.endsAt ? "news-ends-error" : undefined}
                onChange={(event) => { clearField("endsAt"); setForm({ ...form, endsAt: event.target.value }); }}
              />
              <FieldError id="news-ends-error" message={fieldErrors.endsAt} />
              <span>Optional.</span>
            </label>
          </>
        )}
        <label>
          Summary
          <Textarea
            className={cn(fieldErrors.content && "is-invalid")}
            value={form.excerpt}
            aria-invalid={Boolean(fieldErrors.content)}
            aria-describedby={fieldErrors.content ? "news-content-error" : undefined}
            onChange={(event) => { clearField("content"); setForm({ ...form, excerpt: event.target.value }); }}
          />
          {form.published && <span>Required when publishing, unless you fill in the details below.</span>}
        </label>
        <div className="admin-field">
          <span className="admin-label">Cover image</span>
          {form.coverImage && <div className="admin-preview"><img src={form.coverImage} alt="" /></div>}
          <input ref={coverInput} type="file" accept="image/*" hidden onChange={(event) => { onCoverUpload(event.target.files?.[0]); event.target.value = ""; }} />
          <Button type="button" variant="outline" disabled={uploading !== ""} onClick={() => coverInput.current?.click()}>{uploading === "cover" ? "Uploading…" : form.coverImage ? "Replace picture" : "Choose picture"}</Button>
          <p className="content-note">Use a landscape picture, ideally 1920×1080 (16:9). Keep faces and text near the center.</p>
          <p className="content-note">{cloudinaryReady() ? "" : "Add the Cloudinary cloud name and upload preset before uploading."}</p>
        </div>
        <div className="admin-field">
          <span className="admin-label">Details</span>
          <div className={cn(fieldErrors.content && "is-invalid rounded-[.45rem]")}>
            <ArticleEditor
              value={form.body}
              onChange={(body) => { clearField("content"); setForm((current) => ({ ...current, body })); }}
              onUploadingChange={(active) => setUploading((current) => active ? "body" : current === "body" ? "" : current)}
            />
          </div>
          <FieldError id="news-content-error" message={fieldErrors.content} />
          <p className="content-note">Click where a picture or video should go, then use Image or Video.{form.published ? " Required when publishing, unless you add a summary." : ""}</p>
        </div>
        <label className="admin-check"><input type="checkbox" checked={form.published} onChange={(event) => { clearField("content"); setForm({ ...form, published: event.target.checked }); }} /> Publish on the website</label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-actions">
          <Button type="submit" disabled={busy || uploading !== ""}>{busy ? "Saving…" : uploading ? "Uploading…" : form.id ? "Save changes" : "Save item"}</Button>
          <Button asChild variant="outline"><Link to="/admin/news-events">Cancel</Link></Button>
        </div>
      </section>
    </form>
  );
}
