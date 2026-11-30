import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage, isSignedOutError, useAdminSession } from "@/lib/admin-session";
import { SETTINGS_CHANGED } from "@/lib/site-settings";
import { getAdminSettings, savePresidentEmail } from "@/lib/testimonials.functions";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({ meta: [{ title: "Settings | Content manager" }] }),
  component: SettingsAdmin,
});

function SettingsAdmin() {
  const { sessionExpired } = useAdminSession();
  const [email, setEmail] = useState("");
  const [deliveryReady, setDeliveryReady] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fail = useCallback((reason: unknown) => {
    const message = errorMessage(reason);
    if (!isSignedOutError(message)) return message;
    sessionExpired();
    return "";
  }, [sessionExpired]);

  useEffect(() => {
    let active = true;
    getAdminSettings()
      .then((settings) => {
        if (!active) return;
        setEmail(settings.presidentEmail);
        setDeliveryReady(settings.emailDeliveryReady);
        setReady(true);
      })
      .catch((reason) => {
        if (!active) return;
        setError(fail(reason));
        setReady(true);
      });
    return () => { active = false; };
  }, [fail]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const saved = await savePresidentEmail({ data: { email } });
      setEmail(saved.presidentEmail);
      setNotice("Saved. The website and testimonial notifications now use this address.");
      window.dispatchEvent(new Event(SETTINGS_CHANGED));
    } catch (reason) {
      setError(fail(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cms-page">
      <AdminPageHeader
        title="Settings"
        description="The president’s email is shown on the website. New testimonials are sent to the same address."
      />
      {!ready ? <p className="content-note">Loading…</p> : (
        <form className="admin-form cms-card" onSubmit={onSubmit}>
          <label>
            President email
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </label>
          <p className="content-note">
            {deliveryReady
              ? "Testimonial emails are ready to send to this address."
              : "Testimonial emails are not sending yet. Add SMTP_HOST, SMTP_USER, and SMTP_PASS on the server. Submissions still wait under Testimonials until then."}
          </p>
          {notice && <p className="cms-notice" role="status">{notice}</p>}
          {error && <p className="admin-error" role="alert">{error}</p>}
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save email"}</Button>
        </form>
      )}
    </div>
  );
}
