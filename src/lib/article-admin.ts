import { youtubeFrame } from "@/lib/youtube";

export const ARTICLES_CHANGED = "ministry-articles-changed";

export function slugifyTitle(title: string) {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function paragraphHtml(paragraph: string) {
  const frame = youtubeFrame(paragraph.trim());
  if (frame) return frame;
  return `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`;
}

export function articleBodyToHtml(value: string) {
  const text = value.trim();
  if (!text) return "";
  if (/<[a-z][\s\S]*>/i.test(text)) return cleanArticleHtml(text);
  return text.split(/\n{2,}/).map(paragraphHtml).join("");
}

/** Picks a page address for a new article that no other article is using yet. */
export function uniqueSlug(title: string, taken: Iterable<string>) {
  const used = new Set(taken);
  const base = slugifyTitle(title) || "article";
  if (!used.has(base)) return base;
  for (let count = 2; ; count += 1) {
    const suffix = `-${count}`;
    const candidate = `${base.slice(0, 80 - suffix.length).replace(/-+$/, "")}${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
}

export function cleanArticleHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}
