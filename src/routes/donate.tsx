import { createFileRoute } from "@tanstack/react-router";
import { HandHeart, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMinistryData } from "@/components/ArticleDataProvider";
import { PageHeader } from "@/components/MinistryUI";
import { EMAIL, PHONES, PRESIDENT_NAME } from "@/config/site";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/donate")({
  head: () => pageMeta("Donate", "Thank you very much for your interest to support TSK."),
  component: DonatePage,
});

function DonatePage() {
  const { presidentEmail } = useMinistryData();
  const email = presidentEmail || EMAIL;
  return (
    <div className="page-enter">
      <PageHeader title="Donate" />
      <section className="content-band">
        <div className="container">
          <article className="donate-card">
            <div className="donate-icon"><HandHeart size={28} strokeWidth={1.55} /></div>
            <p>Thank you very much for your interest to support TSK.</p>
            <p>We appreciate your material and financial support</p>
            <p>Kindly contact our President through this email for details of your support</p>
            <h2>{PRESIDENT_NAME}</h2>
            <div className="contact-phones donate-phones">
              {PHONES.map((line) => (
                <div className="contact-phone-block" key={line.number}>
                  <a className="contact-phone" href={`tel:${line.number}`}>{line.number}</a>
                  {line.note ? <p>{line.note}</p> : null}
                  <div className="contact-phone-actions">
                    <Button asChild><a href={`tel:${line.number}`}><Phone size={16} /> Call</a></Button>
                    <Button asChild className="donate-button"><a href={line.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a></Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="donate-contact-list">
              <span>Email: {email}</span>
            </div>
            <div className="contact-actions">
              <Button asChild variant="outline"><a href={`mailto:${email}`}><Mail size={16} /> Email</a></Button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
