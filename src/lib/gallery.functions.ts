import { createServerFn } from "@tanstack/react-start";
import { requireLocalAdmin } from "@/lib/admin-auth.functions";
import { GALLERY_CAPTION_MAX_WORDS, GALLERY_KINDS, wordCount, type GalleryKind } from "@/lib/gallery";
import { youtubeEmbedUrl } from "@/lib/youtube";

export type AdminGalleryItem = {
  id: string;
  title: string;
  kind: GalleryKind;
  image_url: string;
  video_url: string;
  caption: string;
  published: boolean;
  published_at: string | null;
  sort_order: number;
  updated_at: string;
};

async function withGallery<T>(run: (db: Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"]) => Promise<T>) {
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

function cleanKind(value: unknown): GalleryKind {
  if ((GALLERY_KINDS as readonly string[]).includes(String(value))) return value as GalleryKind;
  throw new Error("Choose Picture or Video.");
}

const listAdminGalleryItems = createServerFn({ method: "GET" })
  .middleware([requireLocalAdmin])
  .handler(async (): Promise<AdminGalleryItem[]> => {
    return withGallery(async (db) => {
      const { data, error } = await db
        .from("gallery_items")
        .select("id, title, kind, image_url, video_url, caption, published, published_at, sort_order, updated_at")
        .order("sort_order", { ascending: true })
        .order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({ ...row, kind: row.kind as GalleryKind }));
    });
  });

const saveGalleryItem = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: {
    id?: string;
    title: string;
    kind: string;
    imageUrl: string;
    videoUrl: string;
    caption: string;
    published: boolean;
    sortOrder?: number;
  }) => {
    const title = cleanText(input?.title, "Title", 180);
    const kind = cleanKind(input?.kind);
    const caption = cleanText(input?.caption, "Caption", 500);
    if (wordCount(caption) > GALLERY_CAPTION_MAX_WORDS) {
      throw new Error(`Keep the caption to ${GALLERY_CAPTION_MAX_WORDS} words or fewer.`);
    }
    const imageUrl = cleanText(input?.imageUrl, "Picture", 500);
    const videoUrl = cleanText(input?.videoUrl, "YouTube video", 300);
    const published = Boolean(input?.published);
    const sortOrder = typeof input?.sortOrder === "number" && Number.isFinite(input.sortOrder)
      ? Math.max(0, Math.round(input.sortOrder))
      : 0;

    if (kind === "image") {
      if (!imageUrl) throw new Error("Upload a picture.");
      if (!/^https?:\/\//i.test(imageUrl)) throw new Error("Picture must be a web address.");
    } else {
      if (!videoUrl) throw new Error("Add a YouTube link.");
      if (!youtubeEmbedUrl(videoUrl)) {
        throw new Error("Use a YouTube link, such as https://www.youtube.com/watch?v=xxxxxxxxxxx");
      }
    }

    if (published && kind === "image" && !imageUrl) throw new Error("Upload a picture before publishing.");
    if (published && kind === "video" && !youtubeEmbedUrl(videoUrl)) throw new Error("Add a YouTube link before publishing.");

    return {
      id: typeof input?.id === "string" && input.id ? input.id : undefined,
      title: title || (kind === "video" ? "Community video" : "Community picture"),
      kind,
      imageUrl: kind === "image" ? imageUrl : "",
      videoUrl: kind === "video" ? videoUrl : "",
      caption,
      published,
      sortOrder,
    };
  })
  .handler(async ({ data }) => {
    return withGallery(async (db) => {
      const now = new Date().toISOString();
      let publishedAt: string | null = data.published ? now : null;
      if (data.id) {
        const { data: existing, error: existingError } = await db.from("gallery_items").select("published_at").eq("id", data.id).maybeSingle();
        if (existingError) throw new Error(existingError.message);
        if (!existing) throw new Error("That item could not be found.");
        publishedAt = data.published ? existing.published_at ?? now : existing.published_at;
      }
      const row = {
        title: data.title,
        kind: data.kind,
        image_url: data.imageUrl,
        video_url: data.videoUrl,
        caption: data.caption,
        published: data.published,
        published_at: publishedAt,
        sort_order: data.sortOrder,
        updated_at: now,
      };
      const query = data.id
        ? db.from("gallery_items").update(row).eq("id", data.id).select("id").single()
        : db.from("gallery_items").insert(row).select("id").single();
      const { data: saved, error } = await query;
      if (error) throw new Error(error.message);
      return { id: saved.id };
    });
  });

const deleteGalleryItem = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: { id: string }) => {
    const id = cleanText(input?.id, "Item", 80, true);
    return { id };
  })
  .handler(async ({ data }) => {
    await withGallery(async (db) => {
      const { error } = await db.from("gallery_items").delete().eq("id", data.id);
      if (error) throw new Error(error.message);
    });
    return { ok: true };
  });

export { listAdminGalleryItems, saveGalleryItem, deleteGalleryItem };
