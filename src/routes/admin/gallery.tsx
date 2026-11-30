import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Plus } from "lucide-react";
import { AdminPageHeader, FieldError, RequiredMark } from "@/components/AdminShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, isSignedOutError, useAdminSession } from "@/lib/admin-session";
import { cloudinaryReady, uploadToCloudinary } from "@/lib/cloudinary";
import { deleteGalleryItem, listAdminGalleryItems, saveGalleryItem, type AdminGalleryItem } from "@/lib/gallery.functions";
import { GALLERY_CAPTION_MAX_WORDS, GALLERY_CHANGED, GALLERY_KINDS, galleryKindLabel, wordCount, type GalleryKind } from "@/lib/gallery";
import { formatDate } from "@/lib/posts";
import { cn } from "@/lib/utils";
import { youtubeEmbedUrl } from "@/lib/youtube";

type Search = { edit?: string };
type ListFilter = "All" | "Pictures" | "Videos";

export const Route = createFileRoute("/admin/gallery")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const edit = search["edit"];
    return typeof edit === "string" && edit ? { edit } : {};
  },
  head: () => ({ meta: [{ title: "Gallery | Content manager" }] }),
  component: GalleryAdmin,
});

const emptyForm = {
  id: "",
  title: "",
  kind: "image" as GalleryKind,
  imageUrl: "",
  videoUrl: "",
  caption: "",
  published: true,
  sortOrder: 0,
};

function formFrom(item: AdminGalleryItem): typeof emptyForm {
  return {
    id: item.id,
    title: item.title,
    kind: item.kind,
    imageUrl: item.image_url,
    videoUrl: item.video_url,
    caption: item.caption,
    published: item.published,
    sortOrder: item.sort_order,
  };
}

function GalleryAdmin() {
  const { edit } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { sessionExpired } = useAdminSession();
  const [items, setItems] = useState<AdminGalleryItem[] | null>(null);
  const [filter, setFilter] = useState<ListFilter>("All");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState("");
  const [pendingDelete, setPendingDelete] = useState<AdminGalleryItem | null>(null);

  const fail = useCallback((reason: unknown) => {
    const message = errorMessage(reason);
    if (!isSignedOutError(message)) return message;
    sessionExpired();
    return "";
  }, [sessionExpired]);

  const load = useCallback(async () => {
    try {
      setItems(await listAdminGalleryItems());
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

  const filtered = (items ?? []).filter((item) => {
    if (filter === "Pictures") return item.kind === "image";
    if (filter === "Videos") return item.kind === "video";
    return true;
  });

  async function onSaved() {
    await load();
    setNotice("Saved. Published gallery items show on the website.");
    await navigate({ search: {} });
  }

  async function onDelete() {
    if (!pendingDelete) return;
    setDeleting(pendingDelete.id);
    setError("");
    setNotice("");
    try {
      await deleteGalleryItem({ data: { id: pendingDelete.id } });
      setItems((current) => current?.filter((row) => row.id !== pendingDelete.id) ?? current);
      setNotice(`Deleted “${pendingDelete.title}”.`);
      setPendingDelete(null);
      window.dispatchEvent(new Event(GALLERY_CHANGED));
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setDeleting("");
    }
  }

  if (edit) {
    const item = edit === "new" ? null : items?.find((row) => row.id === edit);
    const back = <Link to="/admin/gallery" className="cms-back"><ArrowLeft aria-hidden="true" />All gallery items</Link>;
    return (
      <div className="cms-page">
        <AdminPageHeader title={edit === "new" ? "New gallery item" : "Edit gallery item"} back={back} />
        {item !== undefined ? <GalleryForm key={edit} item={item} fail={fail} onSaved={onSaved} />
          : error ? <p className="admin-error" role="alert">{error}</p>
          : items ? <p className="content-note">That item could not be found. It may have been deleted.</p>
          : <p className="content-note">Loading…</p>}
      </div>
    );
  }

  return (
    <div className="cms-page">
      <AdminPageHeader
        title="Gallery"
        description="Pictures and YouTube videos from community service, shown on the Gallery page."
        action={<Button asChild><Link to="/admin/gallery" search={{ edit: "new" }}><Plus aria-hidden="true" />New item</Link></Button>}
      />
      {notice && <p className="cms-notice" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {!items ? (!error && <p className="content-note">Loading…</p>) : items.length === 0 ? (
        <div className="cms-empty"><p>No gallery items yet.</p><Button asChild variant="outline"><Link to="/admin/gallery" search={{ edit: "new" }}>Add the first item</Link></Button></div>
      ) : (
        <>
          <div className="category-filters" role="toolbar" aria-label="Filter gallery">
            {(["All", "Pictures", "Videos"] as const).map((item) => (
              <button key={item} type="button" className="filter-pill" aria-pressed={filter === item} onClick={() => setFilter(item)}>
                {item}
              </button>
            ))}
          </div>
          <div className="cms-table">
            <div className="cms-row cms-row-head cms-row-gallery" aria-hidden="true"><span>Title</span><span>Type</span><span>Updated</span><span>Status</span><span /></div>
            <ul>
              {filtered.map((item) => (
                <li className="cms-row cms-row-gallery" key={item.id}>
                  <Link to="/admin/gallery" search={{ edit: item.id }} className="cms-row-title">{item.title}</Link>
                  <span className="cms-cell">{galleryKindLabel(item.kind)}</span>
                  <span className="cms-cell">{formatDate(item.updated_at)}</span>
                  <span className="cms-cell">{item.published ? "Published" : "Draft"}</span>
                  <span className="cms-row-actions">
                    <Button asChild variant="outline" size="sm"><Link to="/admin/gallery" search={{ edit: item.id }}>Edit</Link></Button>
                    <Button type="button" variant="outline" size="sm" className="cms-danger" disabled={deleting !== ""} onClick={() => setPendingDelete(item)}>Delete</Button>
                  </span>
                </li>
              ))}
            </ul>
            {filtered.length === 0 && <p className="content-note">Nothing matches this filter.</p>}
          </div>
        </>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        title="Delete this gallery item?"
        description={pendingDelete ? `Delete “${pendingDelete.title}”? This cannot be undone.` : ""}
        busy={Boolean(pendingDelete && deleting === pendingDelete.id)}
        onConfirm={onDelete}
      />
    </div>
  );
}

type GalleryFormProps = {
  item: AdminGalleryItem | null;
  fail: (reason: unknown) => string;
  onSaved: () => Promise<void>;
};

type GalleryFieldErrors = Partial<Record<"kind" | "imageUrl" | "videoUrl", string>>;

function GalleryForm({ item, fail, onSaved }: GalleryFormProps) {
  const [form, setForm] = useState(() => (item ? formFrom(item) : emptyForm));
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<GalleryFieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const kind = form.kind;

  function clearField(name: keyof GalleryFieldErrors) {
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function validate(): GalleryFieldErrors {
    const next: GalleryFieldErrors = {};
    if (!(GALLERY_KINDS as readonly string[]).includes(form.kind)) next.kind = "Choose Picture or Video.";
    if (form.kind === "image" && !form.imageUrl.trim()) next.imageUrl = "Upload a picture.";
    if (form.kind === "video" && !youtubeEmbedUrl(form.videoUrl)) next.videoUrl = "Add a valid YouTube link.";
    return next;
  }

  async function onImageUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const url = await uploadToCloudinary(file);
      clearField("imageUrl");
      setForm((current) => ({ ...current, imageUrl: url }));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setUploading(false);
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
      await saveGalleryItem({ data: form });
      window.dispatchEvent(new Event(GALLERY_CHANGED));
      await onSaved();
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setBusy(false);
    }
  }

  const videoPreview = youtubeEmbedUrl(form.videoUrl);

  return (
    <form className="cms-editor-single" noValidate onSubmit={onSubmit}>
      <section className="cms-card admin-form">
        <p className="admin-required-note">Fields marked with <RequiredMark /> are required.</p>
        <div className="admin-field">
          <span className="admin-label">Type <RequiredMark /></span>
          <div className="cms-kind-toggle" role="radiogroup" aria-label="Type">
            {GALLERY_KINDS.map((option) => (
              <label key={option} className={`cms-kind-option${kind === option ? " is-active" : ""}`}>
                <input
                  type="radio"
                  name="gallery-kind"
                  checked={kind === option}
                  onChange={() => {
                    clearField("kind");
                    clearField("imageUrl");
                    clearField("videoUrl");
                    setForm({ ...form, kind: option });
                  }}
                />
                {galleryKindLabel(option)}
              </label>
            ))}
          </div>
          <FieldError id="gallery-kind-error" message={fieldErrors.kind} />
        </div>
        <label>
          <span className="admin-label-text">Title</span>
          <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Optional short title" />
        </label>
        {kind === "image" ? (
          <div className="admin-field">
            <span className="admin-label">Picture <RequiredMark /></span>
            {form.imageUrl ? <div className="admin-preview"><img src={form.imageUrl} alt="" /></div> : null}
            <input
              ref={imageInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => { onImageUpload(event.target.files?.[0]); event.target.value = ""; }}
            />
            <Button type="button" variant="outline" disabled={uploading} onClick={() => imageInput.current?.click()}>
              {uploading ? "Uploading…" : form.imageUrl ? "Replace picture" : "Upload picture"}
            </Button>
            <p className="content-note">{cloudinaryReady() ? "The picture is uploaded to Cloudinary." : "Add the Cloudinary cloud name and upload preset before uploading."}</p>
            <FieldError id="gallery-image-error" message={fieldErrors.imageUrl} />
          </div>
        ) : (
          <div className="admin-field">
            <span className="admin-label">YouTube link <RequiredMark /></span>
            <Input
              className={cn(fieldErrors.videoUrl && "is-invalid")}
              value={form.videoUrl}
              aria-invalid={Boolean(fieldErrors.videoUrl)}
              aria-describedby={fieldErrors.videoUrl ? "gallery-video-error" : undefined}
              placeholder="https://www.youtube.com/watch?v=…"
              onChange={(event) => { clearField("videoUrl"); setForm({ ...form, videoUrl: event.target.value }); }}
            />
            <FieldError id="gallery-video-error" message={fieldErrors.videoUrl} />
            {videoPreview ? (
              <div className="admin-preview">
                <iframe src={videoPreview} title="YouTube preview" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              </div>
            ) : null}
          </div>
        )}
        <label>
          <span className="admin-label-text">Caption (up to {GALLERY_CAPTION_MAX_WORDS} words)</span>
          <Textarea value={form.caption} rows={3} onChange={(event) => setForm({ ...form, caption: event.target.value })} placeholder="Optional note about this community moment" />
          <span>{wordCount(form.caption)} / {GALLERY_CAPTION_MAX_WORDS} words</span>
        </label>
        <label className="admin-check">
          <input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} />
          Publish on the website
        </label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-actions">
          <Button type="submit" disabled={busy || uploading}>{busy ? "Saving…" : uploading ? "Uploading…" : "Save"}</Button>
          <Button asChild type="button" variant="outline"><Link to="/admin/gallery">Cancel</Link></Button>
        </div>
      </section>
    </form>
  );
}
