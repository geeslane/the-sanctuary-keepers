CREATE TABLE public.gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  kind text NOT NULL CHECK (kind IN ('image', 'video')),
  image_url text NOT NULL DEFAULT '',
  video_url text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
GRANT SELECT ON public.gallery_items TO anon;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_items TO authenticated;
--> statement-breakpoint
GRANT ALL ON public.gallery_items TO service_role;
--> statement-breakpoint
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "Anyone can read published gallery items" ON public.gallery_items FOR SELECT TO anon USING (published = true);
--> statement-breakpoint
CREATE POLICY "Signed-in users can read published gallery items" ON public.gallery_items FOR SELECT TO authenticated USING (published = true);
--> statement-breakpoint
CREATE INDEX gallery_items_published_at_idx ON public.gallery_items (published_at DESC) WHERE published = true;
--> statement-breakpoint
CREATE INDEX gallery_items_kind_idx ON public.gallery_items (kind) WHERE published = true;
