import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Plus } from "lucide-react";
import { AdminPageHeader } from "@/components/AdminShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, isSignedOutError, useAdminSession } from "@/lib/admin-session";
import { formatDate } from "@/lib/posts";
import { TESTIMONIALS_CHANGED, testimonialStatusLabel } from "@/lib/testimonials";
import {
  deleteTestimonial, listAdminTestimonials, saveTestimonial, setTestimonialStatus, type AdminTestimonial,
} from "@/lib/testimonials.functions";

type Search = { review?: string; edit?: string };
type ListFilter = "All" | "On the website" | "Waiting" | "Not added";

export const Route = createFileRoute("/admin/testimonials")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const review = typeof search["review"] === "string" && search["review"] ? search["review"] : "";
    const edit = typeof search["edit"] === "string" && search["edit"] ? search["edit"] : "";
    return { ...(review ? { review } : {}), ...(edit ? { edit } : {}) };
  },
  head: () => ({ meta: [{ title: "Testimonials | Content manager" }] }),
  component: TestimonialsAdmin,
});

function TestimonialsAdmin() {
  const { review, edit } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { sessionExpired } = useAdminSession();
  const [items, setItems] = useState<AdminTestimonial[] | null>(null);
  const [filter, setFilter] = useState<ListFilter>("All");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingDelete, setPendingDelete] = useState<AdminTestimonial | null>(null);
  const [pendingRemove, setPendingRemove] = useState<AdminTestimonial | null>(null);
  const [deleting, setDeleting] = useState("");
  const [removing, setRemoving] = useState("");

  const fail = useCallback((reason: unknown) => {
    const message = errorMessage(reason);
    if (!isSignedOutError(message)) return message;
    sessionExpired();
    return "";
  }, [sessionExpired]);

  const load = useCallback(async () => {
    try {
      setItems(await listAdminTestimonials());
      setError("");
    } catch (reason) {
      setError(fail(reason));
    }
  }, [fail]);

  useEffect(() => { load(); }, [load]);

  const filtered = (items ?? []).filter((item) => {
    if (filter === "Waiting") return item.status === "pending";
    if (filter === "On the website") return item.status === "published";
    if (filter === "Not added") return item.status === "declined";
    return true;
  });

  function changed() {
    window.dispatchEvent(new Event(TESTIMONIALS_CHANGED));
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(pendingDelete.id);
    setError("");
    setNotice("");
    try {
      await deleteTestimonial({ data: { id: pendingDelete.id } });
      setItems((current) => current?.filter((row) => row.id !== pendingDelete.id) ?? current);
      setNotice("Deleted.");
      setPendingDelete(null);
      changed();
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setDeleting("");
    }
  }

  async function confirmRemove() {
    if (!pendingRemove) return;
    setRemoving(pendingRemove.id);
    setError("");
    setNotice("");
    try {
      await setTestimonialStatus({ data: { id: pendingRemove.id, status: "declined" } });
      setItems((current) =>
        current?.map((row) => (row.id === pendingRemove.id ? { ...row, status: "declined" as const } : row)) ?? current,
      );
      setNotice("Removed from the website.");
      setPendingRemove(null);
      changed();
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setRemoving("");
    }
  }

  if (review) {
    const item = items?.find((row) => row.id === review);
    return (
      <div className="cms-page">
        <AdminPageHeader title="Review testimonial" back={<Link to="/admin/testimonials" className="cms-back"><ArrowLeft aria-hidden="true" />All testimonials</Link>} />
        {error && <p className="admin-error" role="alert">{error}</p>}
        {!items ? <p className="content-note">Loading…</p> : !item ? (
          <p className="content-note">That testimonial could not be found.</p>
        ) : (
          <ReviewCard
            item={item}
            fail={fail}
            onDone={async (message) => {
              await load();
              changed();
              setNotice(message);
              await navigate({ search: {} });
            }}
          />
        )}
      </div>
    );
  }

  if (edit) {
    const item = edit === "new" ? null : items?.find((row) => row.id === edit);
    return (
      <div className="cms-page">
        <AdminPageHeader title={edit === "new" ? "New testimonial" : "Edit testimonial"} back={<Link to="/admin/testimonials" className="cms-back"><ArrowLeft aria-hidden="true" />All testimonials</Link>} />
        {item !== undefined ? (
          <ComposeForm
            item={item}
            fail={fail}
            onSaved={async () => {
              await load();
              changed();
              setNotice("Saved.");
              await navigate({ search: {} });
            }}
          />
        ) : error ? <p className="admin-error" role="alert">{error}</p> : items ? <p className="content-note">That testimonial could not be found.</p> : <p className="content-note">Loading…</p>}
      </div>
    );
  }

  return (
    <div className="cms-page">
      <AdminPageHeader
        title="Testimonials"
        description="Submissions wait here until you add them to the website. The review link in the email opens the same choice."
        action={<Button asChild><Link to="/admin/testimonials" search={{ edit: "new" }}><Plus aria-hidden="true" />Add a testimonial</Link></Button>}
      />
      {notice && <p className="cms-notice" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {!items ? (!error && <p className="content-note">Loading…</p>) : (
        <>
          <div className="category-filters" role="toolbar" aria-label="Filter testimonials">
            {(["All", "On the website", "Waiting", "Not added"] as const).map((item) => (
              <button key={item} type="button" className="filter-pill" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
            ))}
          </div>
          {items.length === 0 ? (
            <div className="cms-empty"><p>No testimonials yet.</p></div>
          ) : (
            <div className="cms-table">
              <div className="cms-row cms-row-head cms-row-testimonial" aria-hidden="true"><span>Name</span><span>Received</span><span>Status</span><span /></div>
              <ul>
                {filtered.map((item) => (
                  <li className="cms-row cms-row-testimonial" key={item.id}>
                    <Link to="/admin/testimonials" search={{ review: item.id }} className="cms-row-title">{item.author_name}</Link>
                    <span className="cms-cell">{formatDate(item.created_at)}</span>
                    <span className="cms-cell">{testimonialStatusLabel(item.status)}</span>
                    <span className="cms-row-actions">
                      {item.status === "published" ? (
                        <Button type="button" variant="outline" size="sm" disabled={removing !== "" || deleting !== ""} onClick={() => setPendingRemove(item)}>
                          Remove from website
                        </Button>
                      ) : (
                        <Button asChild variant="outline" size="sm"><Link to="/admin/testimonials" search={{ review: item.id }}>Review</Link></Button>
                      )}
                      <Button type="button" variant="outline" size="sm" className="cms-danger" disabled={deleting !== "" || removing !== ""} onClick={() => setPendingDelete(item)}>Delete</Button>
                    </span>
                  </li>
                ))}
              </ul>
              {filtered.length === 0 && <p className="content-note">Nothing is in this list.</p>}
            </div>
          )}
        </>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        title="Delete this testimonial?"
        description={pendingDelete ? `Delete the testimonial from ${pendingDelete.author_name}? This cannot be undone.` : ""}
        busy={Boolean(pendingDelete && deleting === pendingDelete.id)}
        onConfirm={confirmDelete}
      />
      <ConfirmDialog
        open={Boolean(pendingRemove)}
        onOpenChange={(open) => { if (!open) setPendingRemove(null); }}
        title="Remove from the website?"
        description={pendingRemove ? `Remove the testimonial from ${pendingRemove.author_name} from the website?` : ""}
        confirmLabel="Remove"
        busyLabel="Removing…"
        busy={Boolean(pendingRemove && removing === pendingRemove.id)}
        onConfirm={confirmRemove}
      />
    </div>
  );
}

function ReviewCard({ item, fail, onDone }: { item: AdminTestimonial; fail: (reason: unknown) => string; onDone: (message: string) => Promise<void> }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function decide(status: "published" | "declined") {
    setBusy(status);
    setError("");
    try {
      await setTestimonialStatus({ data: { id: item.id, status } });
      await onDone(
        status === "published"
          ? "Added to the website."
          : item.status === "published"
            ? "Removed from the website."
            : "Left off the website.",
      );
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    setBusy("delete");
    setError("");
    try {
      await deleteTestimonial({ data: { id: item.id } });
      setConfirmDelete(false);
      await onDone("Deleted.");
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setBusy("");
    }
  }

  const onWebsite = item.status === "published";

  return (
    <article className="cms-card testimony-review">
      <p className="cms-cell">{testimonialStatusLabel(item.status)} · {formatDate(item.created_at)}</p>
      <blockquote>“{item.quote}”</blockquote>
      <p><strong>{item.author_name}</strong>{item.role ? ` · ${item.role}` : ""}</p>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-actions">
        {onWebsite ? (
          <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={() => decide("declined")}>
            {busy === "declined" ? "Removing…" : "Remove from website"}
          </Button>
        ) : (
          <>
            <Button type="button" disabled={Boolean(busy)} onClick={() => decide("published")}>
              {busy === "published" ? "Adding…" : "Add to website"}
            </Button>
            {item.status === "pending" && (
              <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={() => decide("declined")}>
                {busy === "declined" ? "Saving…" : "Don't add"}
              </Button>
            )}
          </>
        )}
        <Button type="button" variant="outline" className="cms-danger" disabled={Boolean(busy)} onClick={() => setConfirmDelete(true)}>
          Delete
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this testimonial?"
        description={`Delete the testimonial from ${item.author_name}? This cannot be undone.`}
        busy={busy === "delete"}
        onConfirm={remove}
      />
    </article>
  );
}

function ComposeForm({ item, fail, onSaved }: { item: AdminTestimonial | null; fail: (reason: unknown) => string; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(item?.author_name ?? "");
  const [role, setRole] = useState(item?.role ?? "");
  const [quote, setQuote] = useState(item?.quote ?? "");
  const [published, setPublished] = useState(item ? item.status === "published" : true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await saveTestimonial({ data: { id: item?.id ?? "", name, role, quote, published } });
      await onSaved();
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form cms-card" onSubmit={onSubmit}>
      <label>Name<Input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required /></label>
      <label>Role or congregation<span>Optional.</span><Input value={role} onChange={(event) => setRole(event.target.value)} maxLength={80} /></label>
      <label>Testimonial<Textarea value={quote} onChange={(event) => setQuote(event.target.value)} rows={7} maxLength={1500} required /></label>
      <label className="admin-check"><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> Show on the website</label>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-actions">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
        <Button asChild variant="outline" type="button"><Link to="/admin/testimonials">Cancel</Link></Button>
      </div>
    </form>
  );
}
