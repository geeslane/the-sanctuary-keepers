import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ImageIcon, Play } from "lucide-react";
import { useMinistryData, type GalleryItem } from "@/components/ArticleDataProvider";
import { EmptyState, PageHeader, PostSkeletons } from "@/components/MinistryUI";
import { galleryKindLabel } from "@/lib/gallery";
import { pageMeta } from "@/lib/seo";
import { youtubeEmbedUrl, youtubeThumbUrl } from "@/lib/youtube";

export const Route = createFileRoute("/gallery/")({
  head: () => pageMeta("Gallery", "Pictures and videos from The Sanctuary Keepers community service."),
  component: GalleryPage,
});

const PAGE_SIZE = 12;
const filters = ["All", "Pictures", "Videos"] as const;
type Filter = (typeof filters)[number];

function GalleryPage() {
  const { galleryItems, loading } = useMinistryData();
  const [filter, setFilter] = useState<Filter>("All");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [active, setActive] = useState<GalleryItem | null>(null);

  const filtered = useMemo(() => {
    if (filter === "Pictures") return galleryItems.filter((item) => item.kind === "image");
    if (filter === "Videos") return galleryItems.filter((item) => item.kind === "video");
    return galleryItems;
  }, [filter, galleryItems]);
  const shown = filtered.slice(0, visible);
  const counts = useMemo(() => ({
    All: galleryItems.length,
    Pictures: galleryItems.filter((item) => item.kind === "image").length,
    Videos: galleryItems.filter((item) => item.kind === "video").length,
  }), [galleryItems]);

  return (
    <div className="page-enter">
      <PageHeader title="Gallery" />
      <section className="content-band">
        <div className="container">
          <div className="filter-bar">
            <div className="category-filters" role="toolbar" aria-label="Filter gallery">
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
          </div>
          {loading ? <PostSkeletons /> : shown.length === 0 ? (
            <EmptyState>
              {galleryItems.length === 0
                ? "Pictures and videos from community service will appear here soon."
                : filter === "Pictures"
                  ? "No pictures match this filter yet."
                  : filter === "Videos"
                    ? "No videos match this filter yet."
                    : "Nothing matches this filter yet."}
            </EmptyState>
          ) : (
            <div className="gallery-grid">
              {shown.map((item) => (
                <GalleryCard key={item.id} item={item} onOpen={() => setActive(item)} />
              ))}
            </div>
          )}
          {shown.length < filtered.length && (
            <div className="objectives-action">
              <button type="button" className="filter-pill" onClick={() => setVisible((count) => count + PAGE_SIZE)}>Load more</button>
            </div>
          )}
        </div>
      </section>
      {active ? <GalleryLightbox item={active} onClose={() => setActive(null)} /> : null}
    </div>
  );
}

function GalleryCard({ item, onOpen }: { item: GalleryItem; onOpen: () => void }) {
  const thumb = item.kind === "image" ? item.image_url : youtubeThumbUrl(item.video_url) ?? "";
  return (
    <button type="button" className="gallery-card" onClick={onOpen} aria-label={`Open ${galleryKindLabel(item.kind)}: ${item.title}`}>
      <span className={`gallery-thumb${item.kind === "video" ? " is-video" : ""}`}>
        {thumb ? <img src={thumb} alt="" loading="lazy" /> : <span className="gallery-thumb-fallback"><ImageIcon size={28} /></span>}
        {item.kind === "video" ? <span className="gallery-play" aria-hidden="true"><Play size={22} fill="currentColor" /></span> : null}
        <span className="category-badge">{galleryKindLabel(item.kind)}</span>
      </span>
      <span className="gallery-copy">
        <strong>{item.title}</strong>
        {item.caption ? <span>{item.caption}</span> : null}
      </span>
    </button>
  );
}

function GalleryLightbox({ item, onClose }: { item: GalleryItem; onClose: () => void }) {
  const embed = item.kind === "video" ? youtubeEmbedUrl(item.video_url) : null;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);
  return (
    <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <button type="button" className="gallery-lightbox-close" onClick={onClose} aria-label="Close">Close</button>
      <div className="gallery-lightbox-body" onClick={(event) => event.stopPropagation()}>
        {item.kind === "image" && item.image_url ? (
          <img src={item.image_url} alt={item.title} />
        ) : embed ? (
          <div className="gallery-lightbox-video">
            <iframe
              src={embed}
              title={item.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : null}
        <div className="gallery-lightbox-meta">
          <h2>{item.title}</h2>
          {item.caption ? <p>{item.caption}</p> : null}
        </div>
      </div>
    </div>
  );
}
