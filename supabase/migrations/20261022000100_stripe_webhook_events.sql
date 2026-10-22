-- Idempotencia del webhook de Stripe (auditoría 2026-10-22).
-- Stripe reintenta eventos; sin esto una compra de tienda reintentada crea
-- ventas duplicadas, descuenta stock dos veces y publica posts repetidos.
CREATE TABLE IF NOT EXISTS public.stripe_webhook_events (
    id          text PRIMARY KEY,           -- event.id de Stripe (evt_...)
    type        text NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now()
);

-- Solo el service_role (webhook) escribe/lee: RLS activo y sin políticas.
ALTER TABLE public.stripe_webhook_events ENABLE ROW LEVEL SECURITY;
