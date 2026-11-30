import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bird, ChevronLeft, ChevronRight, Flame, HandHeart, Heart, Shield, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMinistryData } from "@/components/ArticleDataProvider";
import {
  ArticleCard, CTABand, EmptyState, MinistryImage, ObjectiveCard,
  PostSkeletons, ScriptureBlock, SectionBand, SectionTitle,
} from "@/components/MinistryUI";
import { ShareTestimonialDialog } from "@/components/ShareTestimonialDialog";
import { heroSlides } from "@/config/images";
import { APPLICATION_FORM_URL } from "@/config/site";
import {
  aboutParagraphs, matthewVerse, missionText, objectiveIcons, objectives, romanNumerals, visionText,
} from "@/lib/ministry-content";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => pageMeta("Home", visionText),
  component: HomePage,
});

const values = [
  { label: "Holiness", icon: Flame },
  { label: "Love", icon: Heart },
  { label: "Humility", icon: Bird },
  { label: "Restoration", icon: Sprout },
];

function HomePage() {
  const { articles, testimonials, loading } = useMinistryData();
  const latest = articles.slice(0, 3);
  const [slide, setSlide] = useState(0);

  const goTo = (next: number) => {
    setSlide((next + heroSlides.length) % heroSlides.length);
  };

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const timer = window.setTimeout(() => goTo(slide + 1), heroSlides[slide]?.durationMs ?? 6500);
    return () => window.clearTimeout(timer);
  }, [slide]);

  return (
    <div className="page-enter">
      <section className="hero" aria-roledescription="carousel" aria-label="The Sanctuary Keepers">
        <div className="hero-slides">
          {heroSlides.map((item, index) => (
            <img
              key={item.src}
              className={`hero-slide${index === slide ? " is-active" : ""}`}
              src={item.src}
              style={{ objectPosition: item.position }}
              alt={index === slide ? item.alt : ""}
              aria-hidden={index === slide ? undefined : true}
            />
          ))}
        </div>
        <button type="button" className="hero-arrow hero-arrow-prev" aria-label="Previous picture" onClick={() => goTo(slide - 1)}>
          <ChevronLeft size={28} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button type="button" className="hero-arrow hero-arrow-next" aria-label="Next picture" onClick={() => goTo(slide + 1)}>
          <ChevronRight size={28} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <div className="hero-dots">
          {heroSlides.map((item, index) => (
            <button
              key={item.src}
              type="button"
              className={index === slide ? "is-active" : ""}
              aria-label={`Show picture ${index + 1}: ${item.alt}`}
              aria-current={index === slide ? "true" : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
        <div className="container hero-content">
          <div className={`hero-copy${heroSlides[slide]?.headline ? " hero-copy-title" : " hero-copy-vision"}`}>
            {heroSlides[slide]?.kicker ? <p className="hero-kicker">{heroSlides[slide].kicker}</p> : null}
            <h1>{heroSlides[slide]?.headline || visionText}</h1>
            <div className="hero-actions">
              <Button asChild><Link to="/membership">Become a Member</Link></Button>
              <Button asChild variant="outline" className="hero-secondary"><Link to="/about">Our Story</Link></Button>
            </div>
          </div>
        </div>
        <img className="hero-mark" src="/favicon.png" alt="" />
      </section>

      <ScriptureBlock reference="Matthew 16:18 (NKJV)">{matthewVerse}</ScriptureBlock>

      <SectionBand>
        <div className="story-grid">
          <div className="story-image">
            <MinistryImage name="whoWeAre" />
          </div>
          <div className="story-copy">
            <SectionTitle centered={false}>Who We Are</SectionTitle>
            {aboutParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            <Button asChild><Link to="/about">Read More <ArrowRight size={16} /></Link></Button>
          </div>
        </div>
      </SectionBand>

      <SectionBand className="band-lavender">
        <SectionTitle>Vision & Mission</SectionTitle>
        <div className="vision-cards">
          <article className="vision-card">
            <span className="vision-card-icon"><Shield size={22} strokeWidth={1.55} /></span>
            <h3>Vision</h3>
            <p>{visionText}</p>
          </article>
          <article className="vision-card">
            <span className="vision-card-icon"><Heart size={22} strokeWidth={1.55} /></span>
            <h3>Mission</h3>
            <p>{missionText}</p>
          </article>
        </div>
      </SectionBand>

      <SectionBand>
        <SectionTitle>Our Objectives</SectionTitle>
        <div className="objectives-grid">
          {objectives.map((text, index) => (
            <ObjectiveCard key={romanNumerals[index]} numeral={romanNumerals[index]} text={text} icon={objectiveIcons[index]} />
          ))}
        </div>
        {/* <div className="objectives-action">
          <Button asChild variant="outline"><Link to="/vision-mission" hash="objectives">See All Objectives</Link></Button>
        </div> */}
      </SectionBand>

      <SectionBand className="band-lavender">
        <SectionTitle>Core Values</SectionTitle>
        <div className="values-strip">
          {values.map(({ label, icon: Icon }) => (
            <div className="value-item" key={label}><Icon size={22} strokeWidth={1.55} aria-hidden="true" />{label}</div>
          ))}
        </div>
      </SectionBand>

      <CTABand
        title="Membership is open to the elects who have committed themselves to the purity of sanctuary."
        actions={
          <>
            <Button asChild className="cta-light"><Link to="/membership" hash="requirements">Membership Requirements</Link></Button>
            <Button asChild variant="outline" className="cta-outline">
              <a href={APPLICATION_FORM_URL} target="_blank" rel="noopener noreferrer">Apply Now</a>
            </Button>
          </>
        }
      />

      <SectionBand className="band-lavender">
        <SectionTitle>Latest Sermons & Articles</SectionTitle>
        {loading ? <PostSkeletons /> : latest.length === 0 ? <EmptyState>Sermons and articles will be published soon.</EmptyState> : (
          <div className="post-grid">{latest.map((article) => <ArticleCard key={article.id} article={article} />)}</div>
        )}
        <div className="objectives-action">
          <Button asChild variant="outline"><Link to="/articles">View all</Link></Button>
        </div>
      </SectionBand>

      {testimonials.length > 0 && (
        <SectionBand>
          <SectionTitle>Testimonials</SectionTitle>
          <div className="testimonial-grid">
            {testimonials.slice(0, 3).map((item) => (
              <figure className="testimonial-card" key={item.id}>
                <blockquote><p>“{item.quote}”</p></blockquote>
                <figcaption><strong>{item.author_name}</strong>{item.role ? <span>{item.role}</span> : null}</figcaption>
              </figure>
            ))}
          </div>
          <div className="objectives-action">
            <Button asChild variant="outline"><Link to="/testimonials">Read testimonials</Link></Button>
            <ShareTestimonialDialog trigger={<Button type="button">Share a testimonial</Button>} />
          </div>
        </SectionBand>
      )}

      <SectionBand>
        <article className="support-card support-card-solo">
          <HandHeart size={26} strokeWidth={1.55} />
          <h2>Get Help</h2>
          <p>You might be struggling to live above sin. There are passionate, Spirit-filled children of God willing to walk with you.</p>
          <Button asChild><Link to="/contact" hash="get-help">Get Connected</Link></Button>
        </article>
      </SectionBand>

      <CTABand
        title="Thank you very much for your interest to support TSK. We appreciate your material and financial support."
        actions={<Button asChild className="cta-light"><Link to="/donate">Support TSK</Link></Button>}
      />
    </div>
  );
}
