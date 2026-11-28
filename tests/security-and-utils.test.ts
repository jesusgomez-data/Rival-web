import { describe, expect, it } from 'vitest';
import { HYROX_SEGMENTS, formatDelta, parseClock, secondsToClock } from '@/lib/hyrox';
import { isUuid, sanitizeSearchTerm, stripPrivateProfileFields } from '@/lib/query-sanitize';
import { getClientIdentifier, rateLimiters, setRateLimitHeaders } from '@/lib/rate-limit';

describe('query-sanitize — seguridad PostgREST y privacidad de perfiles', () => {
  it('valida UUIDs estrictamente y rechaza inyecciones o tipos no-string', () => {
    expect(isUuid('d1f010aa-628c-4296-bfb1-71c5de4105a1')).toBe(true);
    expect(isUuid('D1F010AA-628C-4296-BFB1-71C5DE4105A1')).toBe(true);
    expect(isUuid('d1f010aa-628c-4296-bfb1-71c5de4105a1; DROP TABLE')).toBe(false);
    expect(isUuid('')).toBe(false);
    expect(isUuid(null)).toBe(false);
    expect(isUuid(12345)).toBe(false);
  });

  it('neutraliza operadores de filtro PostgREST en términos de búsqueda', () => {
    const malicious = 'juan%,email.ilike.%@gmail.com),(is_admin.eq.true)';
    const clean = sanitizeSearchTerm(malicious);

    expect(clean).not.toContain(',');
    expect(clean).not.toContain('(');
    expect(clean).not.toContain(')');
    expect(clean).not.toContain('%');
    expect(clean).not.toContain('.');
    expect(clean).toBe('juan email ilike @gmail com is_admin eq true');
    expect(sanitizeSearchTerm('a'.repeat(200), 32).length).toBe(32);
    expect(sanitizeSearchTerm(null)).toBe('');
  });

  it('elimina todas las columnas sensibles antes de exponer un perfil a terceros', () => {
    const rawProfile = {
      id: 'u1',
      username: 'atleta_pro',
      full_name: 'Carlos Díaz',
      email: 'carlos@privado.com',
      phone: '+34600111222',
      birth_date: '1995-04-10',
      stripe_customer_id: 'cus_secret123',
      stripe_subscription_id: 'sub_secret123',
      stripe_account_id: 'acct_secret123',
      push_subscription: '{"endpoint":"..."}',
      push_token: 'tok_secret',
    };

    const safe = stripPrivateProfileFields(rawProfile);
    expect(safe.username).toBe('atleta_pro');
    expect(safe.full_name).toBe('Carlos Díaz');
    expect('email' in safe).toBe(false);
    expect('phone' in safe).toBe(false);
    expect('birth_date' in safe).toBe(false);
    expect('stripe_customer_id' in safe).toBe(false);
    expect('stripe_subscription_id' in safe).toBe(false);
    expect('stripe_account_id' in safe).toBe(false);
    expect('push_subscription' in safe).toBe(false);
    expect('push_token' in safe).toBe(false);
    // No muta el objeto original
    expect(rawProfile.email).toBe('carlos@privado.com');
  });
});

describe('rate-limit — extracción segura de IP y limitador en memoria', () => {
  it('prioriza cabeceras confiables (Cloudflare > Vercel) y toma la última IP de X-Forwarded-For contra spoofing', () => {
    const reqCf = new Request('https://rivalfit.app/api/centers', {
      headers: {
        'cf-connecting-ip': '203.0.113.10',
        'x-real-ip': '198.51.100.5',
        'x-forwarded-for': '1.2.3.4, 203.0.113.10',
      },
    });
    expect(getClientIdentifier(reqCf)).toBe('203.0.113.10');

    const reqSpoofedXff = new Request('https://rivalfit.app/api/centers', {
      headers: {
        'x-forwarded-for': '6.6.6.6, 198.51.100.77',
      },
    });
    expect(getClientIdentifier(reqSpoofedXff)).toBe('198.51.100.77');
  });

  it('bloquea al superar la cuota y adjunta cabeceras Retry-After estándar', async () => {
    const id = `test-ip-${Date.now()}`;
    // centerSignup permite 3 peticiones / hora
    expect((await rateLimiters.centerSignup.limit(id)).success).toBe(true);
    expect((await rateLimiters.centerSignup.limit(id)).success).toBe(true);
    expect((await rateLimiters.centerSignup.limit(id)).success).toBe(true);

    const fourth = await rateLimiters.centerSignup.limit(id);
    expect(fourth.success).toBe(false);
    expect(fourth.remaining).toBe(0);

    const headers = setRateLimitHeaders(new Headers(), fourth);
    expect(headers.get('X-RateLimit-Limit')).toBe('3');
    expect(headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(Number(headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});

describe('hyrox — formato oficial y cronometraje deportivo', () => {
  it('contiene exactamente los 16 segmentos oficiales alternando carrera y estación', () => {
    expect(HYROX_SEGMENTS).toHaveLength(16);
    HYROX_SEGMENTS.forEach((seg, idx) => {
      expect(seg.type).toBe(idx % 2 === 0 ? 'run' : 'station');
    });
  });

  it('convierte y parsea tiempos mm:ss y hh:mm:ss de forma simétrica', () => {
    expect(secondsToClock(275)).toBe('4:35');
    expect(secondsToClock(3921)).toBe('1:05:21');
    expect(secondsToClock(0)).toBe('—');
    expect(secondsToClock(null)).toBe('—');

    expect(parseClock('4:35')).toBe(275);
    expect(parseClock('1:05:21')).toBe(3921);
    expect(parseClock('275')).toBe(275);
    expect(parseClock('4:75')).toBeNull();
    expect(parseClock('abc')).toBeNull();

    expect(formatDelta(-12)).toBe('-0:12');
    expect(formatDelta(65)).toBe('+1:05');
  });
});
