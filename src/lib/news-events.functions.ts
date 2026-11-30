import { createServerFn } from "@tanstack/react-start";
import { requireLocalAdmin } from "@/lib/admin-auth.functions";
import { articleBodyToHtml, cleanArticleHtml, slugifyTitle, uniqueSlug } from "@/lib/article-admin";
import type { NewsEventKind } from "@/lib/news-events";

export type { NewsEventKind };

export type AdminNewsEvent = {
  id: string;
  title: string;
  slug: string;
  kind: NewsEventKind;
  excerpt: string;
  cover_image: string;
  body_html: string;
  location: string | null;
  starts_at: string | null;
  ends_at: string | null;
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

async function withNewsEvents<T>(run: (db: Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"]) => Promise<T>) {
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

function cleanText(value: unknown, label: string, max: number, required = false) {
  const text = typeof value === "string" ? value.trim() : "";
    if (required && !text) throw new Error(`Add a ${label.toLowerCase()}.`);
    if (text.length > max) throw new Error(`${label} is too long.`);
  return text;
}

function cleanKind(value: unknown): NewsEventKind {
  if (value === "news" || value === "event") return value;
  throw new Error("Choose News or Event.");
}

function cleanDateTime(value: unknown, label: string) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return null;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) throw new Error(`${label} is not a valid date and time.`);
  return date.toISOString();
}

const listAdminNewsEvents = createServerFn({ method: "GET" })
  .middleware([requireLocalAdmin])
  .handler(async (): Promise<AdminNewsEvent[]> => {
    return withNewsEvents(async (db) => {
      const { data, error } = await db
        .from("news_events")
        .select("id, title, slug, kind, excerpt, cover_image, body_html, location, starts_at, ends_at, published, published_at, updated_at")
        .order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({ ...row, kind: row.kind as NewsEventKind }));
    });
  });

const saveNewsEvent = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: {
    id?: string;
    title: string;
    kind: string;
    excerpt: string;
    coverImage: string;
    location: string;
    startsAt: string;
    endsAt: string;
    body: string;
    published: boolean;
  }) => {
    const title = cleanText(input?.title, "Title", 180, true);
    const kind = cleanKind(input?.kind);
    const excerpt = cleanText(input?.excerpt, "Summary", 400);
    const coverImage = cleanText(input?.coverImage, "Cover image", 500);
    if (coverImage && !/^https?:\/\//i.test(coverImage)) throw new Error("Cover image must be a web address.");
    const location = cleanText(input?.location, "Location", 200);
    const startsAt = cleanDateTime(input?.startsAt, "Start");
    const endsAt = cleanDateTime(input?.endsAt, "End");
    if (kind === "event" && !startsAt) throw new Error("Add when the event starts.");
    if (startsAt && endsAt && new Date(endsAt) < new Date(startsAt)) {
      throw new Error("The end time must be after the start time.");
    }
    const body = typeof input?.body === "string" ? input.body : "";
    if (body.length > 100_000) throw new Error("The write-up is too long.");
    const published = Boolean(input?.published);
    const bodyHtml = cleanArticleHtml(articleBodyToHtml(body));
    if (published && !bodyHtml && !excerpt) throw new Error("Write a summary or the full text before publishing.");
    return {
      id: typeof input?.id === "string" && input.id ? input.id : undefined,
      title,
      kind,
      excerpt,
      coverImage,
      location,
      startsAt,
      endsAt,
      bodyHtml,
      published,
    };
  })
  .handler(async ({ data }) => {
    return withNewsEvents(async (db) => {
      const now = new Date().toISOString();
      let publishedAt: string | null = data.published ? now : null;
      if (data.id) {
        const { data: existing, error: existingError } = await db.from("news_events").select("published_at").eq("id", data.id).maybeSingle();
        if (existingError) throw new Error(existingError.message);
        if (!existing) throw new Error("That item could not be found.");
        publishedAt = data.published ? existing.published_at ?? now : existing.published_at;
      }
      let slug = "";
      if (!data.id) {
        const base = slugifyTitle(data.title) || data.kind;
        const { data: similar, error: similarError } = await db.from("news_events").select("slug").like("slug", `${base.slice(0, 70)}%`);
        if (similarError) throw new Error(similarError.message);
        slug = uniqueSlug(data.title || data.kind, (similar ?? []).map((item) => item.slug));
      }
      const row = {
        title: data.title,
        kind: data.kind,
        excerpt: data.excerpt,
        cover_image: data.coverImage,
        body_html: data.bodyHtml,
        location: data.location || null,
        starts_at: data.startsAt,
        ends_at: data.endsAt,
        published: data.published,
        published_at: publishedAt,
        updated_at: now,
      };
      const query = data.id
        ? db.from("news_events").update(row).eq("id", data.id).select("id").single()
        : db.from("news_events").insert({ ...row, slug }).select("id").single();
      const { data: saved, error } = await query;
      if (error) {
        if (error.code === "23505") throw new Error("Another item with this title was saved at the same moment. Please save again.");
        throw new Error(error.message);
      }
      return { id: saved.id };
    });
  });

const deleteNewsEvent = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: { id: string }) => {
    const id = cleanText(input?.id, "Item", 80, true);
    return { id };
  })
  .handler(async ({ data }) => {
    await withNewsEvents(async (db) => {
      const { error } = await db.from("news_events").delete().eq("id", data.id);
      if (error) throw new Error(error.message);
    });
    return { ok: true };
  });

export { listAdminNewsEvents, saveNewsEvent, deleteNewsEvent };
