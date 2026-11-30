import type { Tables } from "@/integrations/supabase/types";

export const NEWS_EVENTS_CHANGED = "ministry-news-events-changed";

export type NewsEvent = Tables<"news_events">;
export type NewsEventKind = "news" | "event";

export function kindLabel(kind: string) {
  return kind === "event" ? "Event" : "News";
}

export function formatWhen(value: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleString("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatEventRange(item: Pick<NewsEvent, "starts_at" | "ends_at">) {
  if (!item.starts_at) return "";
  const start = formatWhen(item.starts_at);
  if (!item.ends_at) return start;
  const sameDay = new Date(item.starts_at).toDateString() === new Date(item.ends_at).toDateString();
  if (sameDay) {
    const endTime = new Date(item.ends_at).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
    return `${start} – ${endTime}`;
  }
  return `${start} – ${formatWhen(item.ends_at)}`;
}

/** Values for <input type="datetime-local"> from an ISO timestamp. */
export function toLocalInputValue(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
