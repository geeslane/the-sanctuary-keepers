import type { Article } from "@/components/ArticleDataProvider";

export const ARTICLE_KINDS = ["Sermon", "Article"] as const;
export type ArticleKind = (typeof ARTICLE_KINDS)[number];
export const SERMONS_ARTICLES_LABEL = "Sermons & Articles";

export function articleKind(category: string | null | undefined): ArticleKind {
  return category?.trim().toLowerCase() === "sermon" ? "Sermon" : "Article";
}

export function formatDate(value: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" });
}

export function plainArticleText(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function articlePreview(html: string, max = 180) {
  const text = plainArticleText(html);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  const portion = (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim();
  return `${portion}…`;
}

export function readingLabel(article: Pick<Article, "body_html">) {
  const text = plainArticleText(article.body_html);
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  return `${minutes} min read`;
}

export { youtubeEmbedUrl } from "@/lib/youtube";

export function byCategory(articles: Article[], category: string) {
  return articles.filter((article) => article.category === category);
}
