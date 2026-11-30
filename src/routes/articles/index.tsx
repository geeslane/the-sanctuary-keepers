import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMinistryData } from "@/components/ArticleDataProvider";
import { ArticleCard, EmptyState, PageHeader, PostSkeletons } from "@/components/MinistryUI";
import { articleKind, plainArticleText, readingLabel, SERMONS_ARTICLES_LABEL } from "@/lib/posts";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/articles/")({
  head: () => pageMeta(SERMONS_ARTICLES_LABEL, "Sermons and articles from The Sanctuary Keepers."),
  component: ArticlesPage,
});

const PAGE_SIZE = 6;
const filters = ["All", "Sermons", "Articles"] as const;
type Filter = (typeof filters)[number];

function ArticlesPage() {
  const { articles, loading } = useMinistryData();
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const filtered = useMemo(() => {
    return articles.filter((article) => {
      const kind = articleKind(article.category);
      const matchesFilter =
        filter === "All" ||
        (filter === "Sermons" && kind === "Sermon") ||
        (filter === "Articles" && kind === "Article");
      const haystack = `${article.title} ${plainArticleText(article.body_html)} ${article.author ?? ""}`.toLowerCase();
      return matchesFilter && haystack.includes(query.trim().toLowerCase());
    });
  }, [articles, filter, query]);
  const shown = filtered.slice(0, visible);
  const counts = useMemo(() => ({
    All: articles.length,
    Sermons: articles.filter((item) => articleKind(item.category) === "Sermon").length,
    Articles: articles.filter((item) => articleKind(item.category) === "Article").length,
  }), [articles]);

  return (
    <div className="page-enter">
      <PageHeader title={SERMONS_ARTICLES_LABEL} />
      <section className="content-band">
        <div className="container">
          <div className="filter-bar">
            <div className="category-filters" role="toolbar" aria-label="Filter by type">
              {filters.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="filter-pill"
                  aria-pressed={filter === item}
                  onClick={() => { setFilter(item); setVisible(PAGE_SIZE); }}
                >
                  {item}{!loading ? ` (${counts[item]})` : ""}
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="article-search">Search sermons and articles</label>
            <input
              id="article-search"
              className="article-search"
              type="search"
              value={query}
              placeholder="Search sermons and articles"
              onChange={(event) => { setQuery(event.target.value); setVisible(PAGE_SIZE); }}
            />
          </div>
          {loading ? <PostSkeletons /> : shown.length === 0 ? (
            <EmptyState>
              {articles.length === 0
                ? "Sermons and articles will be published soon."
                : filter === "Sermons"
                  ? "No sermons match your search."
                  : filter === "Articles"
                    ? "No articles match your search."
                    : "Nothing matches your search."}
            </EmptyState>
          ) : (
            <div className="post-grid">
              {shown.map((article) => <ArticleCard key={article.id} article={article} readingTime={readingLabel(article)} />)}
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
