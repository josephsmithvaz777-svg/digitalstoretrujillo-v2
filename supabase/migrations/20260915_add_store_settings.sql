-- Store settings editable from the admin panel
CREATE TABLE IF NOT EXISTS public.store_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.store_settings IS 'Public store configuration values editable from admin';

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read public store settings" ON public.store_settings;
CREATE POLICY "Anyone can read public store settings"
  ON public.store_settings
  FOR SELECT
  USING (key = 'paypal_email');

DROP TRIGGER IF EXISTS update_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER update_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

INSERT INTO public.store_settings (key, value)
VALUES ('paypal_email', 'streamingco.net@gmail.com')
ON CONFLICT (key) DO NOTHING;
