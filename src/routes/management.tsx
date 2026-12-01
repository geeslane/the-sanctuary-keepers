import { createFileRoute, Link } from "@tanstack/react-router";
import { useMinistryData } from "@/components/ArticleDataProvider";
import { PageHeader, PostSkeletons, ScriptureBlock, TeamCard, TopicIcon } from "@/components/MinistryUI";
import { PageContinue } from "@/components/PageContinue";
import { aidScripture, committees } from "@/lib/ministry-content";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/management")({
  head: () => pageMeta("Management", "Management profiles and committees of The Sanctuary Keepers."),
  component: ManagementPage,
});

function ManagementPage() {
  const { members, loading } = useMinistryData();
  const showLeadership = loading || members.length > 0;
  return (
    <div className="page-enter">
      <PageHeader title="Management" crumb="About Us" />
      {showLeadership && (
        <nav className="in-page-nav" aria-label="On this page">
          <a href="#profiles">Leadership</a>
          <a href="#committees">Committees</a>
        </nav>
      )}

      {showLeadership && (
        <section className="content-band" id="profiles">
          <div className="container">
            <h2 className="section-heading">Leadership</h2>
            {loading ? <PostSkeletons /> : (
              <div className="team-grid">{members.map((member) => <TeamCard key={member.id} member={member} />)}</div>
            )}
            <p className="content-note leadership-reach">To reach our President, see the <Link to="/contact" className="inline-link">Contact page</Link>.</p>
          </div>
        </section>
      )}

      <section className={`content-band${showLeadership ? " band-lavender" : ""}`} id="committees">
        <div className="container">
          <h2 className="section-heading">Committees</h2>
          <p className="section-lead">These committees help carry the work of The Sanctuary Keepers with care and order.</p>
          <div className="split-layout">
            <nav className="sticky-list" aria-label="Committees">
              {committees.map((committee) => <a key={committee.slug} href={`#${committee.slug}`}>{committee.title}</a>)}
            </nav>
            <div className="details-column">
              {committees.map((committee) => (
                <article className="committee-detail" id={committee.slug} key={committee.slug}>
                  <div className="committee-detail-copy">
                    <div className="committee-detail-title">
                      <span className="committee-icon committee-icon-inline"><TopicIcon name={committee.icon} /></span>
                      <h3>{committee.title}</h3>
                    </div>
                    <p>{committee.intro}</p>
                    {committee.slug === "christian-aid-service-committee" ? (
                      <ScriptureBlock compact reference="Matthew 25:40 (NIV)">{aidScripture}</ScriptureBlock>
                    ) : null}
                    {committee.functions.length > 0 && (
                      <ol className="function-list">
                        {committee.functions.map((item, index) => (
                          <li key={committee.labels[index]}><span>{committee.labels[index]}</span><p>{item}</p></li>
                        ))}
                      </ol>
                    )}
                  </div>
                  <div className="committee-detail-aside" aria-hidden="true">
                    <span className="committee-icon committee-icon-lg"><TopicIcon name={committee.icon} size={40} /></span>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <PageContinue
            lead="Ready to walk with us? Read about Membership, including the requirements and how to apply."
            links={[
              { to: "/membership", label: "Read about Membership", primary: true },
              { to: "/about", label: "Back to Our Story" },
            ]}
          />
        </div>
      </section>
    </div>
  );
}
