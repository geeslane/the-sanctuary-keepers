import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/admin-session";
import { submitTestimonial } from "@/lib/testimonials.functions";

type ShareTestimonialDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
};

export function ShareTestimonialDialog({ open, onOpenChange, trigger }: ShareTestimonialDialogProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [quote, setQuote] = useState("");
  const [company, setCompany] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const controlled = open !== undefined;

  function resetForm() {
    setName("");
    setRole("");
    setQuote("");
    setCompany("");
    setError("");
    setBusy(false);
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      resetForm();
      setDone(false);
    }
    onOpenChange?.(next);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await submitTestimonial({ data: { name, role, quote, company } });
      setDone(true);
      resetForm();
    } catch (reason) {
      setError(errorMessage(reason));
      setBusy(false);
    }
  }

  return (
    <Dialog open={controlled ? open : undefined} onOpenChange={handleOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="share-dialog max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Share a testimonial</DialogTitle>
          <DialogDescription>Tell how God has kept you. It is reviewed before it appears on the website.</DialogDescription>
        </DialogHeader>
        {done ? (
          <p className="cms-notice" role="status">Thank you. Your testimonial has been received and will be reviewed before it is added to the website.</p>
        ) : (
          <form className="admin-form" onSubmit={onSubmit}>
            <label className="share-honeypot" aria-hidden="true">
              <span>Company</span>
              <input tabIndex={-1} autoComplete="off" value={company} onChange={(event) => setCompany(event.target.value)} />
            </label>
            <label>
              Your name
              <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
            </label>
            <label>
              Role or congregation
              <span>Optional. For example, Member, Lagos.</span>
              <Input value={role} onChange={(event) => setRole(event.target.value)} maxLength={80} />
            </label>
            <label>
              Your testimonial
              <Textarea value={quote} onChange={(event) => setQuote(event.target.value)} rows={6} maxLength={1500} required />
            </label>
            {error && <p className="admin-error" role="alert">{error}</p>}
            <div className="admin-actions">
              <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Submit testimonial"}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
