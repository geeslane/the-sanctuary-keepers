CREATE TABLE public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name text NOT NULL,
  role text NOT NULL DEFAULT '',
  quote text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);
--> statement-breakpoint
GRANT SELECT ON public.testimonials TO anon;
--> statement-breakpoint
GRANT SELECT ON public.testimonials TO authenticated;
--> statement-breakpoint
GRANT ALL ON public.testimonials TO service_role;
--> statement-breakpoint
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "Anyone can read published testimonials" ON public.testimonials FOR SELECT TO anon USING (status = 'published');
--> statement-breakpoint
CREATE POLICY "Signed-in users can read published testimonials" ON public.testimonials FOR SELECT TO authenticated USING (status = 'published');
--> statement-breakpoint
CREATE INDEX testimonials_published_idx ON public.testimonials (published_at DESC) WHERE status = 'published';
--> statement-breakpoint
CREATE TABLE public.site_settings (
  id text PRIMARY KEY,
  president_email text NOT NULL
);
--> statement-breakpoint
INSERT INTO public.site_settings (id, president_email)
VALUES ('default', 'president@tskinternational.org');
--> statement-breakpoint
GRANT SELECT ON public.site_settings TO anon;
--> statement-breakpoint
GRANT SELECT ON public.site_settings TO authenticated;
--> statement-breakpoint
GRANT ALL ON public.site_settings TO service_role;
--> statement-breakpoint
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "Anyone can read site settings" ON public.site_settings FOR SELECT TO anon USING (true);
--> statement-breakpoint
CREATE POLICY "Signed-in users can read site settings" ON public.site_settings FOR SELECT TO authenticated USING (true);
