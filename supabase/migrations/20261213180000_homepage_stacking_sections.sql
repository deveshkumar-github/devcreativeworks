-- Dedicated table for Homepage Sticky Stacking Feature Sections
CREATE TABLE IF NOT EXISTS public.homepage_feature_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'FEATURE',
  heading text NOT NULL DEFAULT '',
  highlighted_heading text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  integration_logos jsonb NOT NULL DEFAULT '[]'::jsonb,
  achievement text NOT NULL DEFAULT '',
  achievement_description text NOT NULL DEFAULT '',
  primary_button_text text NOT NULL DEFAULT 'Start a Project',
  primary_button_url text NOT NULL DEFAULT '#contact',
  secondary_button_text text NOT NULL DEFAULT '',
  secondary_button_url text NOT NULL DEFAULT '',
  background_color text NOT NULL DEFAULT '#EEF8FF',
  accent_color text NOT NULL DEFAULT '#4058F5',
  text_color text NOT NULL DEFAULT '#071B36',
  image_position text NOT NULL DEFAULT 'right' CHECK (image_position IN ('left', 'right')),
  display_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  is_draft boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_homepage_feature_sections_published_order
  ON public.homepage_feature_sections (is_visible, is_draft, display_order);

ALTER TABLE public.homepage_feature_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visible published stacking sections"
  ON public.homepage_feature_sections;

CREATE POLICY "Public can view visible published stacking sections"
  ON public.homepage_feature_sections
  FOR SELECT
  TO anon, authenticated
  USING (is_visible = true AND is_draft = false);

GRANT SELECT ON public.homepage_feature_sections TO anon, authenticated;
