-- Add currency field to organizations
-- Defaults to 'usd' (Americas priority); European centers auto-set to 'eur' based on country.
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS currency varchar(3) NOT NULL DEFAULT 'usd';

-- Backfill: set EUR for existing European centers based on their stored country name
UPDATE organizations SET currency = 'eur'
WHERE currency = 'usd'
  AND lower(country) IN (
    'spain','españa','france','francia','germany','alemania','italy','italia',
    'portugal','netherlands','holanda','países bajos','paises bajos','belgium','bélgica','belgica',
    'switzerland','suiza','austria','sweden','suecia','norway','noruega',
    'denmark','dinamarca','finland','finlandia','poland','polonia','greece','grecia',
    'ireland','irlanda','czech republic','república checa','republica checa','romania','rumanía','rumania',
    'hungary','hungría','hungria','slovakia','eslovaquia','croatia','croacia',
    'united kingdom','reino unido','uk'
  );

COMMENT ON COLUMN organizations.currency IS 'ISO 4217 currency code for payments: usd (Americas) or eur (Europe)';
