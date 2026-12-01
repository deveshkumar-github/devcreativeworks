-- Optional schema columns for native querying of client portal UID and phone numbers.
-- The app works with or without this migration applied via portal-meta helpers.
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS portal_uid text UNIQUE,
  ADD COLUMN IF NOT EXISTS client_phone text;
