import { createServerFn } from "@tanstack/react-start";
import { requireLocalAdmin } from "@/lib/admin-auth.functions";
import { cleanEmail, DEFAULT_PRESIDENT_EMAIL } from "@/lib/site-settings";
import type { TestimonialStatus } from "@/lib/testimonials";

export type AdminTestimonial = {
  id: string;
  author_name: string;
  role: string;
  quote: string;
  status: TestimonialStatus;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

async function withDb<T>(run: (db: Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"]) => Promise<T>) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return await run(supabaseAdmin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("SUPABASE_SERVICE_ROLE_KEY")) {
      throw new Error("Publishing is not set up on the server yet. Add SUPABASE_SERVICE_ROLE_KEY to the server environment.");
    }
    throw error;
  }
}

function cleanName(value: unknown) {
  const name = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2) throw new Error("Add your name.");
  if (name.length > 80) throw new Error("The name is too long.");
  return name;
}

function cleanRole(value: unknown) {
  const role = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (role.length > 80) throw new Error("The location is too long.");
  return role;
}

function cleanQuote(value: unknown) {
  const quote = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (quote.length < 20) throw new Error("Write a little more of your testimonial.");
  if (quote.length > 1500) throw new Error("The testimonial is too long.");
  return quote;
}

function asStatus(value: string): TestimonialStatus {
  if (value === "published" || value === "declined" || value === "pending") return value;
  return "pending";
}

async function presidentEmail(db: Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"]) {
  const { data, error } = await db.from("site_settings").select("president_email").eq("id", "default").maybeSingle();
  if (error) throw new Error(error.message);
  return data?.president_email || DEFAULT_PRESIDENT_EMAIL;
}

const submitTestimonial = createServerFn({ method: "POST" })
  .validator((input: { name?: string; role?: string; quote?: string; company?: string }) => {
    if (typeof input?.company === "string" && input.company.trim()) return { ignored: true as const };
    return { ignored: false as const, name: cleanName(input?.name), role: cleanRole(input?.role), quote: cleanQuote(input?.quote) };
  })
  .handler(async ({ data }) => {
    if (data.ignored) return { ok: true, notified: false };
    const saved = await withDb(async (db) => {
      const { data: row, error } = await db
        .from("testimonials")
        .insert({ author_name: data.name, role: data.role, quote: data.quote, status: "pending" })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      const to = await presidentEmail(db);
      return { id: row.id, to };
    });

    let notified = false;
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const request = getRequest();
      const reviewUrl = `${new URL(request.url).origin}/admin/testimonials?review=${saved.id}`;
      const { notifyTestimony } = await import("@/lib/notify.server");
      const result = await notifyTestimony({
        to: saved.to,
        authorName: data.name,
        excerpt: data.quote.length > 220 ? `${data.quote.slice(0, 217)}…` : data.quote,
        reviewUrl,
      });
      notified = result.sent;
    } catch {
      notified = false;
    }
    return { ok: true, notified };
  });

const listAdminTestimonials = createServerFn({ method: "GET" })
  .middleware([requireLocalAdmin])
  .handler(async (): Promise<AdminTestimonial[]> => {
    return withDb(async (db) => {
      const { data, error } = await db
        .from("testimonials")
        .select("id, author_name, role, quote, status, created_at, updated_at, published_at")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({ ...row, status: asStatus(row.status) }));
    });
  });

const countPendingTestimonials = createServerFn({ method: "GET" })
  .middleware([requireLocalAdmin])
  .handler(async () => {
    return withDb(async (db) => {
      const { count, error } = await db.from("testimonials").select("id", { count: "exact", head: true }).eq("status", "pending");
      if (error) throw new Error(error.message);
      return { count: count ?? 0 };
    });
  });

const saveTestimonial = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: { id?: string; name?: string; role?: string; quote?: string; published?: boolean }) => ({
    id: typeof input?.id === "string" ? input.id : "",
    name: cleanName(input?.name),
    role: cleanRole(input?.role),
    quote: cleanQuote(input?.quote),
    published: Boolean(input?.published),
  }))
  .handler(async ({ data }) => {
    await withDb(async (db) => {
      const now = new Date().toISOString();
      const status: TestimonialStatus = data.published ? "published" : "pending";
      const row = {
        author_name: data.name,
        role: data.role,
        quote: data.quote,
        status,
        updated_at: now,
        published_at: data.published ? now : null,
      };
      const result = data.id
        ? await db.from("testimonials").update(row).eq("id", data.id).select("id").single()
        : await db.from("testimonials").insert(row).select("id").single();
      if (result.error) throw new Error(result.error.message);
    });
    return { ok: true };
  });

const setTestimonialStatus = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: { id?: string; status?: string }) => {
    const id = typeof input?.id === "string" ? input.id : "";
    if (!id) throw new Error("Choose a testimonial.");
    const status = input?.status === "published" || input?.status === "declined" ? input.status : null;
    if (!status) throw new Error("Choose whether to add this testimonial.");
    return { id, status };
  })
  .handler(async ({ data }) => {
    await withDb(async (db) => {
      const now = new Date().toISOString();
      const { error } = await db
        .from("testimonials")
        .update({
          status: data.status,
          updated_at: now,
          published_at: data.status === "published" ? now : null,
        })
        .eq("id", data.id);
      if (error) throw new Error(error.message);
    });
    return { ok: true };
  });

const deleteTestimonial = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: { id?: string }) => {
    const id = typeof input?.id === "string" ? input.id : "";
    if (!id) throw new Error("Choose a testimonial.");
    return { id };
  })
  .handler(async ({ data }) => {
    await withDb(async (db) => {
      const { error } = await db.from("testimonials").delete().eq("id", data.id);
      if (error) throw new Error(error.message);
    });
    return { ok: true };
  });

const getAdminSettings = createServerFn({ method: "GET" })
  .middleware([requireLocalAdmin])
  .handler(async () => {
    const email = await withDb((db) => presidentEmail(db));
    const { emailDeliveryReady } = await import("@/lib/notify.server");
    return { presidentEmail: email, emailDeliveryReady: emailDeliveryReady() };
  });

const savePresidentEmail = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: { email?: string }) => {
    const email = cleanEmail(input?.email);
    if (!email) throw new Error("Enter a valid email address.");
    return { email };
  })
  .handler(async ({ data }) => {
    await withDb(async (db) => {
      const { error } = await db.from("site_settings").upsert({ id: "default", president_email: data.email });
      if (error) throw new Error(error.message);
    });
    return { presidentEmail: data.email };
  });

export {
  submitTestimonial,
  listAdminTestimonials,
  countPendingTestimonials,
  saveTestimonial,
  setTestimonialStatus,
  deleteTestimonial,
  getAdminSettings,
  savePresidentEmail,
};
