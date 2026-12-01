-- Auto-generated Client Portal Invite Code column
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS invite_code text;

CREATE INDEX IF NOT EXISTS idx_payments_invite_code ON public.payments(invite_code);
