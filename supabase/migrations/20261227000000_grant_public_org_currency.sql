-- RF-076: el perfil público del centro daba 404 sin sesión.
-- `currency` está en PUBLIC_ORG_COLUMNS (lib/org-columns.ts) pero se añadió
-- después del endurecimiento de permisos, así que `anon` no podía leerla (42501).
-- No es un dato sensible: indica en qué moneda se muestran los precios.
GRANT SELECT (currency) ON public.organizations TO anon, authenticated;
