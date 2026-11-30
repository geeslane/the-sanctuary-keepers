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
import { deleteTeamMember, listAdminTeamMembers, saveTeamMember, type AdminTeamMember } from "@/lib/management.functions";
import { MANAGEMENT_CHANGED } from "@/lib/management";
import { cn } from "@/lib/utils";

type Search = { edit?: string };

export const Route = createFileRoute("/admin/management")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const edit = search["edit"];
    return typeof edit === "string" && edit ? { edit } : {};
  },
  head: () => ({ meta: [{ title: "Management | Content manager" }] }),
  component: ManagementAdmin,
});

const emptyForm = {
  id: "",
  name: "",
  position: "",
  bio: "",
  photoUrl: "",
  sortOrder: 0,
  visible: true,
};

function formFrom(item: AdminTeamMember): typeof emptyForm {
  return {
    id: item.id,
    name: item.name,
    position: item.position,
    bio: item.bio,
    photoUrl: item.photo_url,
    sortOrder: item.sort_order,
    visible: item.visible,
  };
}

function ManagementAdmin() {
  const { edit } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { sessionExpired } = useAdminSession();
  const [items, setItems] = useState<AdminTeamMember[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState("");
  const [pendingDelete, setPendingDelete] = useState<AdminTeamMember | null>(null);

  const fail = useCallback((reason: unknown) => {
    const message = errorMessage(reason);
    if (!isSignedOutError(message)) return message;
    sessionExpired();
    return "";
  }, [sessionExpired]);

  const load = useCallback(async () => {
    try {
      setItems(await listAdminTeamMembers());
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
    setNotice("Saved. Visible profiles show on the Management page.");
    await navigate({ search: {} });
  }

  async function onDelete() {
    if (!pendingDelete) return;
    setDeleting(pendingDelete.id);
    setError("");
    setNotice("");
    try {
      await deleteTeamMember({ data: { id: pendingDelete.id } });
      setItems((current) => current?.filter((row) => row.id !== pendingDelete.id) ?? current);
      setNotice(`Deleted “${pendingDelete.name}”.`);
      setPendingDelete(null);
      window.dispatchEvent(new Event(MANAGEMENT_CHANGED));
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setDeleting("");
    }
  }

  if (edit) {
    const item = edit === "new" ? null : items?.find((row) => row.id === edit);
    const nextOrder = (items?.reduce((max, row) => Math.max(max, row.sort_order), -1) ?? -1) + 1;
    const back = <Link to="/admin/management" className="cms-back"><ArrowLeft aria-hidden="true" />All management</Link>;
    return (
      <div className="cms-page">
        <AdminPageHeader title={edit === "new" ? "New management profile" : "Edit management profile"} back={back} />
        {item !== undefined ? (
          <ManagementForm
            key={edit}
            item={item}
            defaultSortOrder={edit === "new" ? nextOrder : item.sort_order}
            fail={fail}
            onSaved={onSaved}
          />
        ) : error ? <p className="admin-error" role="alert">{error}</p>
          : items ? <p className="content-note">That profile could not be found. It may have been deleted.</p>
          : <p className="content-note">Loading…</p>}
      </div>
    );
  }

  return (
    <div className="cms-page">
      <AdminPageHeader
        title="Management"
        description="People shown on the Management page under About Us. Lower display order appears first."
        action={<Button asChild><Link to="/admin/management" search={{ edit: "new" }}><Plus aria-hidden="true" />New profile</Link></Button>}
      />
      {notice && <p className="cms-notice" role="status">{notice}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {!items ? (!error && <p className="content-note">Loading…</p>) : items.length === 0 ? (
        <div className="cms-empty">
          <p>No management profiles yet.</p>
          <Button asChild variant="outline"><Link to="/admin/management" search={{ edit: "new" }}>Add the first profile</Link></Button>
        </div>
      ) : (
        <div className="cms-table">
          <div className="cms-row cms-row-head cms-row-management" aria-hidden="true"><span>Name</span><span>Role</span><span>Order</span><span>Status</span><span /></div>
          <ul>
            {items.map((item) => (
              <li className="cms-row cms-row-management" key={item.id}>
                <Link to="/admin/management" search={{ edit: item.id }} className="cms-row-title">{item.name}</Link>
                <span className="cms-cell">{item.position}</span>
                <span className="cms-cell">{item.sort_order}</span>
                <span className="cms-cell">{item.visible ? "Visible" : "Hidden"}</span>
                <span className="cms-row-actions">
                  <Button asChild variant="outline" size="sm"><Link to="/admin/management" search={{ edit: item.id }}>Edit</Link></Button>
                  <Button type="button" variant="outline" size="sm" className="cms-danger" disabled={deleting !== ""} onClick={() => setPendingDelete(item)}>Delete</Button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        title="Delete this profile?"
        description={pendingDelete ? `Delete “${pendingDelete.name}”? This cannot be undone.` : ""}
        busy={Boolean(pendingDelete && deleting === pendingDelete.id)}
        onConfirm={onDelete}
      />
    </div>
  );
}

type ManagementFormProps = {
  item: AdminTeamMember | null;
  defaultSortOrder: number;
  fail: (reason: unknown) => string;
  onSaved: () => Promise<void>;
};

type FieldErrors = Partial<Record<"name" | "position", string>>;

function ManagementForm({ item, defaultSortOrder, fail, onSaved }: ManagementFormProps) {
  const [form, setForm] = useState(() => {
    if (item) return formFrom(item);
    return { ...emptyForm, sortOrder: defaultSortOrder };
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  function clearField(name: keyof FieldErrors) {
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (!form.name.trim()) next.name = "Add a name.";
    if (!form.position.trim()) next.position = "Add a role or title.";
    return next;
  }

  async function onPhotoUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const url = await uploadToCloudinary(file);
      setForm((current) => ({ ...current, photoUrl: url }));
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
      await saveTeamMember({ data: form });
      window.dispatchEvent(new Event(MANAGEMENT_CHANGED));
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
          <span className="admin-label-text">Name <RequiredMark /></span>
          <Input
            className={cn(fieldErrors.name && "is-invalid")}
            value={form.name}
            aria-invalid={Boolean(fieldErrors.name)}
            onChange={(event) => { clearField("name"); setForm({ ...form, name: event.target.value }); }}
          />
          <FieldError id="mgmt-name-error" message={fieldErrors.name} />
        </label>
        <label>
          <span className="admin-label-text">Role / title <RequiredMark /></span>
          <Input
            className={cn(fieldErrors.position && "is-invalid")}
            value={form.position}
            placeholder="For example, President"
            aria-invalid={Boolean(fieldErrors.position)}
            onChange={(event) => { clearField("position"); setForm({ ...form, position: event.target.value }); }}
          />
          <FieldError id="mgmt-position-error" message={fieldErrors.position} />
        </label>
        <label>
          <span className="admin-label-text">Bio</span>
          <Textarea value={form.bio} rows={4} onChange={(event) => setForm({ ...form, bio: event.target.value })} placeholder="Optional short introduction" />
        </label>
        <div className="admin-field">
          <span className="admin-label">Photo</span>
          {form.photoUrl ? <div className="admin-preview"><img src={form.photoUrl} alt="" /></div> : null}
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => { onPhotoUpload(event.target.files?.[0]); event.target.value = ""; }}
          />
          <Button type="button" variant="outline" disabled={uploading} onClick={() => photoInput.current?.click()}>
            {uploading ? "Uploading…" : form.photoUrl ? "Replace photo" : "Upload photo"}
          </Button>
          {form.photoUrl ? (
            <Button type="button" variant="outline" onClick={() => setForm({ ...form, photoUrl: "" })}>Remove photo</Button>
          ) : null}
          <p className="content-note">{cloudinaryReady() ? "The photo is uploaded to Cloudinary." : "Add the Cloudinary cloud name and upload preset before uploading."}</p>
        </div>
        <label>
          <span className="admin-label-text">Display order</span>
          <Input
            type="number"
            min={0}
            step={1}
            value={form.sortOrder}
            onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) || 0 })}
          />
          <span>Lower numbers appear first on the Management page.</span>
        </label>
        <label className="admin-check">
          <input type="checkbox" checked={form.visible} onChange={(event) => setForm({ ...form, visible: event.target.checked })} />
          Show on the website
        </label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-actions">
          <Button type="submit" disabled={busy || uploading}>{busy ? "Saving…" : uploading ? "Uploading…" : "Save"}</Button>
          <Button asChild type="button" variant="outline"><Link to="/admin/management">Cancel</Link></Button>
        </div>
      </section>
    </form>
  );
}
