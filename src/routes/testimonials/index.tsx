import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useMinistryData } from "@/components/ArticleDataProvider";
import { EmptyState, PageHeader, PostSkeletons, SectionTitle } from "@/components/MinistryUI";
import { ShareTestimonialDialog } from "@/components/ShareTestimonialDialog";
import { pageMeta } from "@/lib/seo";

type TestimonialsSearch = { share?: boolean };

export const Route = createFileRoute("/testimonials/")({
  validateSearch: (search: Record<string, unknown>): TestimonialsSearch => {
    const share = search["share"];
    return { share: share === true || share === "1" || share === "true" };
  },
  head: () => pageMeta("Testimonials", "Testimonials from members of The Sanctuary Keepers."),
  component: TestimonialsPage,
});

function TestimonialsPage() {
  const { testimonials, loading } = useMinistryData();
  const { share } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(Boolean(share));

  useEffect(() => {
    setOpen(Boolean(share));
  }, [share]);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next && share) {
      void navigate({ search: {}, replace: true });
    }
  }

  return (
    <div className="page-enter">
      <PageHeader title="Testimonials" />
      <section className="content-band">
        <div className="container">
          <SectionTitle>What God has done</SectionTitle>
          {loading ? <PostSkeletons /> : testimonials.length === 0 ? (
            <EmptyState>Testimonials will be shared here after they are added.</EmptyState>
          ) : (
            <div className="testimonial-grid">
              {testimonials.map((item) => (
                <figure className="testimonial-card" key={item.id}>
                  <blockquote>
                    <p>“{item.quote}”</p>
                  </blockquote>
                  <figcaption>
                    <strong>{item.author_name}</strong>
                    {item.role ? <span>{item.role}</span> : null}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          <div className="objectives-action">
            <ShareTestimonialDialog
              open={open}
              onOpenChange={onOpenChange}
              trigger={<Button type="button">Share a testimonial</Button>}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
