import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { AdminShell } from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SITE_NAME } from "@/config/site";
import { getAdminSession, signInAdmin, signOutAdmin } from "@/lib/admin-auth.functions";
import { errorMessage } from "@/lib/admin-session";

// The content manager has its own layout: every /admin page renders inside this route,
// outside the public website header and footer.
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: `Content manager | ${SITE_NAME}` }, { name: "robots", content: "noindex" }],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const [ready, setReady] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [sessionUser, setSessionUser] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((session) => {
        if (!active) return;
        setSessionUser(session.username);
        setReady(true);
      })
      .catch((reason) => {
        if (!active) return;
        setError(errorMessage(reason));
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const onSessionExpired = useCallback(() => {
    setSessionUser(null);
    setError("You were signed out. Sign in again to continue.");
  }, []);

  const onSignOut = useCallback(() => {
    signOutAdmin().finally(() => {
      setSessionUser(null);
      setError("");
    });
  }, []);

  async function onSignIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const session = await signInAdmin({ data: { username, password } });
      setSessionUser(session.username);
      setPassword("");
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  if (sessionUser) {
    return <AdminShell username={sessionUser} onSignOut={onSignOut} onSessionExpired={onSessionExpired}><Outlet /></AdminShell>;
  }

  return (
    <main className="cms-signin" id="main-content">
      {!ready ? <p className="cms-signin-loading">Loading…</p> : (
        <form className="cms-signin-card admin-form" onSubmit={onSignIn}>
          <div className="cms-signin-brand"><img src="/favicon.png" alt="" width={40} height={40} /><span>{SITE_NAME}</span></div>
          <h1>Content manager</h1>
          <p className="content-note">Administrators sign in here to manage what appears on the website.</p>
          <label>Username<Input type="text" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
          <label>Password<Input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <Button type="submit" disabled={busy}>{busy ? "Please wait…" : "Sign in"}</Button>
          <Link to="/" className="cms-signin-back">Back to the website</Link>
        </form>
      )}
    </main>
  );
}
