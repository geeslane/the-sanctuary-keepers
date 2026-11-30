import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type ContinueLink = {
  to: "/about" | "/management" | "/membership" | "/contact";
  hash?: string;
  label: string;
  primary?: boolean;
};

export function PageContinue({
  lead,
  links,
}: {
  lead: string;
  links: ContinueLink[];
}) {
  return (
    <div className="page-continue">
      <p>{lead}</p>
      <div className="page-continue-actions">
        {links.map((link) => (
          <Button key={`${link.to}-${link.hash ?? ""}-${link.label}`} asChild variant={link.primary ? "default" : "outline"}>
            <Link to={link.to} hash={link.hash}>
              {link.label} <ArrowRight size={16} />
            </Link>
          </Button>
        ))}
      </div>
    </div>
  );
}
