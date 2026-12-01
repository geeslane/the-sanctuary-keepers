import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check, Facebook, Link2, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ArticleBody } from "@/components/ArticleBody";
import { NewsEventCard, PageHeader } from "@/components/MinistryUI";
import { Button } from "@/components/ui/button";
import { SITE_NAME, WHATSAPP_URL } from "@/config/site";
import { formatDate } from "@/lib/posts";
import { formatEventRange, kindLabel } from "@/lib/news-events";

export const Route = createFileRoute("/news-events/$slug")({
  loader: async ({ params }) => {
    const { data } = await supabase.from("news_events").select("*").eq("slug", params.slug).eq("published", true).maybeSingle();
    if (!data) throw notFound();
    const { data: published } = await supabase.from("news_events").select("*").eq("published", true).order("published_at", { ascending: false });
    return { item: data, published: published ?? [] };
  },
  head: ({ loaderData }) => {
    const item = loaderData?.item;
    const title = item ? `${item.title} | ${SITE_NAME}` : SITE_NAME;
    const description = item?.excerpt ?? "";
    const image = item?.cover_image;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: NewsEventPage,
});

function NewsEventPage() {
  const { item, published } = Route.useLoaderData();
  const related = published.filter((row) => row.kind === item.kind && row.slug !== item.slug).slice(0, 3);
  const when = item.kind === "event" ? formatEventRange(item) : formatDate(item.published_at);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  useEffect(() => { setShareUrl(window.location.href); }, []);

  return (
    <div className="page-enter">
      <PageHeader title={item.title} crumb="News & Events" />
      <article className="content-band">
        <div className="container">
          {item.cover_image && <img className="article-cover" src={item.cover_image} alt={item.title} />}
          <header className="article-heading">
            <span className="article-tags">{kindLabel(item.kind)}</span>
            <h1>{item.title}</h1>
            <p className="article-meta">
              {when && <span>{when}</span>}
              {item.location && <span className="event-location"><MapPin size={14} aria-hidden="true" />{item.location}</span>}
            </p>
          </header>
          <ArticleBody html={item.body_html} />
          <div className="share-actions">
            <Button asChild variant="outline">
              <a href={`https://wa.me/?text=${encodeURIComponent(`${item.title} ${shareUrl || WHATSAPP_URL}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            </Button>
            <Button asChild variant="outline">
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer"><Facebook size={16} /> Facebook</a>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                const url = window.location.href;
                await navigator.clipboard.writeText(url);
                setCopied(true);
              }}
            >
              {copied ? <Check size={16} /> : <Link2 size={16} />}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          {related.length > 0 && (
            <section>
              <h2>More {item.kind === "event" ? "events" : "news"}</h2>
              <div className="post-grid">
                {related.map((row) => <NewsEventCard key={row.id} item={row} />)}
              </div>
            </section>
          )}
          <nav className="article-cta" aria-label="Back to list">
            <Button asChild variant="outline"><Link to="/news-events">All news & events</Link></Button>
          </nav>
        </div>
      </article>
    </div>
  );
}
