# Scripts SQL Históricos Aplicados (`legacy-applied`)

Todos los archivos de esta carpeta fueron creados de forma manual durante etapas previas de desarrollo (sin prefijo `<timestamp>_` o ubicados dentro de carpetas de componentes en `app/`) y **su aplicación en la instancia de producción de Supabase fue verificada al 100% el 2026-11-28** mediante `npm run verify:db` (`scripts/verify-db-complete.mjs`).

Se mantienen aquí como referencia documental fuera de `supabase/migrations/` para:
1. Mantener `supabase/migrations/` compatible con la CLI oficial de Supabase (que exige exclusivamente archivos `<timestamp>_<nombre>.sql`).
2. Mantener `app/` libre de scripts SQL mezclados con páginas y componentes React.

> **Regla hacia adelante**: Cualquier cambio nuevo en la base de datos debe crearse únicamente en `supabase/migrations/YYYYMMDDHHMMSS_descripcion.sql` de forma idempotente (`IF NOT EXISTS`, `DROP POLICY IF EXISTS`) y verificarse tras su despliegue con `npm run verify:db`.
