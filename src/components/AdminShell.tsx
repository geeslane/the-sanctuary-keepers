import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, ExternalLink, FileText, Images, LogOut, Menu, MessageSquareQuote, Settings, Users } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SITE_NAME } from "@/config/site";
import { AdminSessionContext } from "@/lib/admin-session";
import { TESTIMONIALS_CHANGED } from "@/lib/testimonials";
import { countPendingTestimonials } from "@/lib/testimonials.functions";

// Each kind of content the administrators manage gets one entry in the menu.
const sections = [
  { label: "Sermons & Articles", to: "/admin/articles", icon: FileText },
  { label: "News & Events", to: "/admin/news-events", icon: CalendarDays },
  { label: "Gallery", to: "/admin/gallery", icon: Images },
  { label: "Management", to: "/admin/management", icon: Users },
  { label: "Testimonials", to: "/admin/testimonials", icon: MessageSquareQuote },
  { label: "Settings", to: "/admin/settings", icon: Settings },
] as const;

function AdminMenu({ username, onSignOut, onNavigate }: { username: string; onSignOut: () => void; onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    let active = true;
    const load = () => {
      countPendingTestimonials().then((result) => { if (active) setWaiting(result.count); }).catch(() => { if (active) setWaiting(0); });
    };
    load();
    window.addEventListener(TESTIMONIALS_CHANGED, load);
    return () => { active = false; window.removeEventListener(TESTIMONIALS_CHANGED, load); };
  }, []);

  return (
    <div className="cms-menu">
      <div className="cms-brand">
        <img src="/favicon.png" alt="" width={38} height={38} />
        <div><strong>{SITE_NAME}</strong><span>Content manager</span></div>
      </div>
      <nav className="cms-nav" aria-label="Content manager">
        <p className="cms-nav-label">Content</p>
        {sections.map(({ label, to, icon: Icon }) => {
          const active = pathname === to || pathname.startsWith(`${to}/`);
          return (
            <Link key={to} to={to} className={`cms-nav-link${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined} onClick={onNavigate}>
              <Icon aria-hidden="true" />{label}
              {to === "/admin/testimonials" && waiting > 0 ? <span className="cms-nav-count">{waiting}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="cms-menu-foot">
        <p className="cms-user">Signed in as {username}</p>
        <Link to="/" className="cms-nav-link" onClick={onNavigate}><ExternalLink aria-hidden="true" />View website</Link>
        <button type="button" className="cms-nav-link" onClick={onSignOut}><LogOut aria-hidden="true" />Sign out</button>
      </div>
    </div>
  );
}

type AdminShellProps = {
  username: string;
  onSignOut: () => void;
  onSessionExpired: () => void;
  children: ReactNode;
};

export function AdminShell({ username, onSignOut, onSessionExpired, children }: AdminShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const session = useMemo(() => ({ username, sessionExpired: onSessionExpired }), [username, onSessionExpired]);

  return (
    <AdminSessionContext.Provider value={session}>
      <div className="cms">
        <aside className="cms-sidebar"><AdminMenu username={username} onSignOut={onSignOut} /></aside>
        <div className="cms-body">
          <header className="cms-topbar">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild><button type="button" className="cms-menu-button" aria-label="Open menu"><Menu aria-hidden="true" /></button></SheetTrigger>
              <SheetContent side="left" className="cms-drawer" aria-describedby={undefined}>
                <SheetTitle className="sr-only">Content manager menu</SheetTitle>
                <AdminMenu username={username} onSignOut={onSignOut} onNavigate={() => setMenuOpen(false)} />
              </SheetContent>
            </Sheet>
            <span className="cms-topbar-title">Content manager</span>
          </header>
          <main className="cms-main" id="main-content">{children}</main>
        </div>
      </div>
    </AdminSessionContext.Provider>
  );
}

export function AdminPageHeader({ title, description, action, back }: { title: string; description?: string; action?: ReactNode; back?: ReactNode }) {
  return (
    <div className="cms-page-header">
      <div>
        {back}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function RequiredMark() {
  return <span className="admin-required" aria-hidden="true">*</span>;
}

export function FieldError({ id, message }: { id?: string; message?: string | undefined }) {
  if (!message) return null;
  return <p className="admin-field-error" id={id} role="alert">{message}</p>;
}

/** True when the editor has no real text (empty paragraphs and blank HTML do not count). */
export function hasArticleText(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").trim().length > 0;
}
