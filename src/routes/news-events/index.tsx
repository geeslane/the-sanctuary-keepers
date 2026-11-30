import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMinistryData } from "@/components/ArticleDataProvider";
import { EmptyState, NewsEventCard, PageHeader, PostSkeletons } from "@/components/MinistryUI";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/news-events/")({
  head: () => pageMeta("News & Events", "News and upcoming events from The Sanctuary Keepers."),
  component: NewsEventsPage,
});

const PAGE_SIZE = 6;

function NewsEventsPage() {
  const { newsEvents, loading } = useMinistryData();
  const [filter, setFilter] = useState<"All" | "News" | "Events">("All");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const filtered = useMemo(() => {
    if (filter === "News") return newsEvents.filter((item) => item.kind === "news");
    if (filter === "Events") return newsEvents.filter((item) => item.kind === "event");
    return newsEvents;
  }, [filter, newsEvents]);
  const shown = filtered.slice(0, visible);

  return (
    <div className="page-enter">
      <PageHeader title="News & Events" />
      <section className="content-band">
        <div className="container">
          <div className="filter-bar">
            <div className="category-filters" role="toolbar" aria-label="Filter by type">
              {(["All", "News", "Events"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  className="filter-pill"
                  aria-pressed={filter === item}
                  onClick={() => { setFilter(item); setVisible(PAGE_SIZE); }}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          {loading ? <PostSkeletons /> : shown.length === 0 ? (
            <EmptyState>{newsEvents.length === 0 ? "News and events will be published soon." : "Nothing matches this filter yet."}</EmptyState>
          ) : (
            <div className="post-grid">
              {shown.map((item) => <NewsEventCard key={item.id} item={item} />)}
            </div>
          )}
          {shown.length < filtered.length && (
            <div className="objectives-action">
              <button type="button" className="filter-pill" onClick={() => setVisible((count) => count + PAGE_SIZE)}>Load more</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
