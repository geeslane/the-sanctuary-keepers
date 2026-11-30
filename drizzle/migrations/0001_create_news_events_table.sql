CREATE TABLE public.news_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('news', 'event')),
  excerpt text NOT NULL DEFAULT '',
  cover_image text NOT NULL DEFAULT '',
  body_html text NOT NULL DEFAULT '',
  location text,
  starts_at timestamptz,
  ends_at timestamptz,
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
GRANT SELECT ON public.news_events TO anon;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_events TO authenticated;
--> statement-breakpoint
GRANT ALL ON public.news_events TO service_role;
--> statement-breakpoint
ALTER TABLE public.news_events ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "Anyone can read published news and events" ON public.news_events FOR SELECT TO anon USING (published = true);
--> statement-breakpoint
CREATE POLICY "Signed-in users can read published news and events" ON public.news_events FOR SELECT TO authenticated USING (published = true);
--> statement-breakpoint
CREATE INDEX news_events_published_at_idx ON public.news_events (published_at DESC) WHERE published = true;
--> statement-breakpoint
CREATE INDEX news_events_starts_at_idx ON public.news_events (starts_at ASC) WHERE published = true AND kind = 'event';
