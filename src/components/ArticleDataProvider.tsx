import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ARTICLES_CHANGED } from "@/lib/article-admin";
import { GALLERY_CHANGED, type GalleryItem } from "@/lib/gallery";
import { MANAGEMENT_CHANGED } from "@/lib/management";
import { NEWS_EVENTS_CHANGED, type NewsEvent } from "@/lib/news-events";
import { DEFAULT_PRESIDENT_EMAIL, SETTINGS_CHANGED } from "@/lib/site-settings";
import { TESTIMONIALS_CHANGED, type Testimonial } from "@/lib/testimonials";
import type { Tables } from "@/integrations/supabase/types";

export type Article = Tables<"articles">;
export type TeamMember = Tables<"team_members">;
export type { GalleryItem, NewsEvent };
type MinistryData = {
  articles: Article[];
  members: TeamMember[];
  newsEvents: NewsEvent[];
  galleryItems: GalleryItem[];
  testimonials: Testimonial[];
  presidentEmail: string;
  loading: boolean;
};
const emptyData: MinistryData = { articles: [], members: [], newsEvents: [], galleryItems: [], testimonials: [], presidentEmail: DEFAULT_PRESIDENT_EMAIL, loading: true };
const DataContext = createContext<MinistryData | null>(null);

export function ArticleDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<MinistryData>(emptyData);

  useEffect(() => {
    let active = true;
    const load = () => {
      Promise.all([
        supabase.from("articles").select("*").eq("published", true).order("published_at", { ascending: false }),
        supabase.from("team_members").select("*").eq("visible", true).order("sort_order", { ascending: true }),
        supabase.from("news_events").select("*").eq("published", true).order("published_at", { ascending: false }),
        supabase.from("gallery_items").select("*").eq("published", true).order("sort_order", { ascending: true }).order("published_at", { ascending: false }),
        supabase.from("testimonials").select("*").eq("status", "published").order("published_at", { ascending: false }),
        supabase.from("site_settings").select("president_email").eq("id", "default").maybeSingle(),
      ]).then(([articlesResult, membersResult, newsEventsResult, galleryResult, testimonialsResult, settingsResult]) => {
        if (!active) return;
        setData({
          articles: articlesResult.data ?? [],
          members: membersResult.data ?? [],
          newsEvents: newsEventsResult.data ?? [],
          galleryItems: galleryResult.data ?? [],
          testimonials: testimonialsResult.data ?? [],
          presidentEmail: settingsResult.data?.president_email || DEFAULT_PRESIDENT_EMAIL,
          loading: false,
        });
      }).catch(() => {
        if (active) setData({ ...emptyData, loading: false });
      });
    };
    load();
    window.addEventListener(ARTICLES_CHANGED, load);
    window.addEventListener(NEWS_EVENTS_CHANGED, load);
    window.addEventListener(GALLERY_CHANGED, load);
    window.addEventListener(MANAGEMENT_CHANGED, load);
    window.addEventListener(TESTIMONIALS_CHANGED, load);
    window.addEventListener(SETTINGS_CHANGED, load);
    return () => {
      active = false;
      window.removeEventListener(ARTICLES_CHANGED, load);
      window.removeEventListener(NEWS_EVENTS_CHANGED, load);
      window.removeEventListener(GALLERY_CHANGED, load);
      window.removeEventListener(MANAGEMENT_CHANGED, load);
      window.removeEventListener(TESTIMONIALS_CHANGED, load);
      window.removeEventListener(SETTINGS_CHANGED, load);
    };
  }, []);

  return <DataContext.Provider value={data}>{children}</DataContext.Provider>;
}

export function useMinistryData() {
  return useContext(DataContext) ?? emptyData;
}
