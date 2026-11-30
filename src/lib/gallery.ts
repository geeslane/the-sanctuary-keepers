import type { Tables } from "@/integrations/supabase/types";

export const GALLERY_CHANGED = "ministry-gallery-changed";
export const GALLERY_KINDS = ["image", "video"] as const;
export const GALLERY_CAPTION_MAX_WORDS = 60;
export type GalleryKind = (typeof GALLERY_KINDS)[number];
export type GalleryItem = Tables<"gallery_items">;

export function galleryKindLabel(kind: string) {
  return kind === "video" ? "Video" : "Picture";
}

export function wordCount(value: string) {
  return value.trim().split(/\s+/).filter(Boolean).length;
}
