import { createFileRoute } from "@tanstack/react-router";
import { Heart, Shield } from "lucide-react";
import { ObjectiveCard, PageHeader, ScriptureBlock } from "@/components/MinistryUI";
import { PageContinue } from "@/components/PageContinue";
import {
  aboutAlongside, aboutClosing, aboutFamily, aboutHoliness, aboutInspired, aboutNotCondemn,
  aboutParagraphs, aboutRooted, matthewDeclaration, matthewVerse, missionText, objectives,
  peterReminder, peterVerse, romanNumerals, visionText,
} from "@/lib/ministry-content";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => pageMeta("Our Story", aboutParagraphs[0]),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="page-enter">
      <PageHeader title="Our Story" crumb="About Us" />
      <nav className="in-page-nav" aria-label="On this page">
        <a href="#story">Our Story</a>
        <a href="#vision">Vision</a>
        <a href="#mission">Mission</a>
        <a href="#objectives">Objectives</a>
      </nav>
      <div className="container">
        <section className="content-section" id="story">
          <article className="reading-column article-copy">
            <h2>The Sanctuary Keepers</h2>
            <blockquote className="pull-quote article-lead">{aboutParagraphs[0]}</blockquote>
            <p>{aboutParagraphs[1]}</p>
            <p>{aboutParagraphs[2]}</p>
            <p>{matthewDeclaration}</p>
            <ScriptureBlock reference="Matthew 16:18 (NKJV)">{matthewVerse}</ScriptureBlock>
            <p>{aboutInspired}</p>
            <div className="timeline-strip">
              <div className="timeline-item"><span className="timeline-dot" />May 2022: Conceived</div>
              <div className="timeline-item"><span className="timeline-dot" />November 2022: Registered</div>
            </div>
            <p>{aboutAlongside}</p>
            <p>{aboutRooted}</p>
            <p>{aboutNotCondemn}</p>
            <p>{aboutFamily}</p>
            <p>{aboutHoliness}</p>
            <p>{peterReminder}</p>
            <ScriptureBlock reference="1 Peter 1:16 (NKJV)">{peterVerse}</ScriptureBlock>
            <p>{aboutClosing}</p>
          </article>
        </section>

        <section className="content-section" id="vision">
          <h2>Vision</h2>
          <article className="vision-card">
            <span className="vision-card-icon"><Shield size={22} strokeWidth={1.55} /></span>
            <p>{visionText}</p>
          </article>
        </section>

        <section className="content-section" id="mission">
          <h2>Mission</h2>
          <article className="vision-card">
            <span className="vision-card-icon"><Heart size={22} strokeWidth={1.55} /></span>
            <p>{missionText}</p>
          </article>
        </section>

        <section className="content-section" id="objectives">
          <h2>Objectives</h2>
          <div className="objectives-stack">
            {objectives.map((text, index) => (
              <ObjectiveCard key={romanNumerals[index]} numeral={romanNumerals[index]} text={text} open />
            ))}
          </div>
        </section>

        <PageContinue
          lead="Next, meet the people who keep the sanctuary and the committees that serve with them."
          links={[
            { to: "/management", label: "Read about Management", primary: true },
            { to: "/membership", label: "Read about Membership" },
          ]}
        />
      </div>
    </div>
  );
}
