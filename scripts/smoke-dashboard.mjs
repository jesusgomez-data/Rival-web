// Smoke test del panel con sesión real (abre pantallas y captura errores JS).
// Uso: node scripts/smoke-dashboard.mjs [baseUrl]   (por defecto http://localhost:3457)
// Inicia sesión con la cuenta de prueba VERIFY_USERNAME (por defecto testuser_124)
// mediante magic link generado con la service role. Solo navega: no pulsa botones.
import dotenv from 'dotenv';
import puppeteer from 'puppeteer';
import { createClient } from '@supabase/supabase-js';
dotenv.config({ path: '.env.local', quiet: true });

const BASE = process.argv[2] || 'http://localhost:3457';
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ref = new globalThis.URL(URL).hostname.split('.')[0];
const admin = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const anon = createClient(URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });

const username = process.env.VERIFY_USERNAME || 'testuser_124';
const { data: p } = await admin.from('profiles').select('id').eq('username', username).single();
const { data: authUser } = await admin.auth.admin.getUserById(p.id);
const { data: link } = await admin.auth.admin.generateLink({ type: 'magiclink', email: authUser.user.email });
const { data: sess, error } = await anon.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: 'magiclink' });
if (error) throw error;

// Cookie de @supabase/ssr: "base64-" + base64url(JSON), troceada en .0/.1… si es larga
const value = 'base64-' + Buffer.from(JSON.stringify(sess.session)).toString('base64url');
const CHUNK = 3180;
const host = new globalThis.URL(BASE).hostname;
const name = `sb-${ref}-auth-token`;
const cookies = value.length <= CHUNK
  ? [{ name, value, domain: host, path: '/' }]
  : Array.from({ length: Math.ceil(value.length / CHUNK) }, (_, i) => ({ name: `${name}.${i}`, value: value.slice(i * CHUNK, (i + 1) * CHUNK), domain: host, path: '/' }));

const pages = (process.env.SMOKE_PAGES || [
  '/dashboard', '/dashboard/explore', '/dashboard/leaderboard', '/dashboard/notifications',
  '/dashboard/messages', '/dashboard/training', '/dashboard/training/logs', '/dashboard/competitions',
  '/dashboard/gyms', '/dashboard/my-bookings', '/dashboard/settings/billing', '/dashboard/nutrition',
  '/dashboard/body-stats', '/dashboard/hyrox', '/dashboard/videos', '/dashboard/coach', '/dashboard/profile/rivalfit',
].join(',')).split(',');

const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();
await page.setCookie(...cookies);
const IGNORE = /favicon|Download the React DevTools|\[Fast Refresh\]|chrome-extension|sentry|Failed to load resource: the server responded with a status of 40[13]/i;
let failed = 0;
for (const path of pages) {
  const errors = [];
  const onConsole = (m) => { if (m.type() === 'error' && !IGNORE.test(m.text())) errors.push('console: ' + m.text().slice(0, 160)); };
  const onPageError = (e) => errors.push('pageerror: ' + String(e.message || e).slice(0, 160));
  const onResp = (r) => { if (r.status() === 404) errors.push('404: ' + r.url().slice(0, 140)); };
  page.on('console', onConsole); page.on('pageerror', onPageError); page.on('response', onResp);
  let status = 0;
  try {
    const res = await page.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 45000 });
    status = res?.status() ?? 0;
    await new Promise(r => setTimeout(r, 1500));
  } catch (e) { errors.push('nav: ' + e.message.slice(0, 120)); }
  const finalPath = new globalThis.URL(page.url()).pathname;
  const blank = await page.evaluate(() => (document.body?.innerText || '').trim().length < 20).catch(() => true);
  const crashed = await page.evaluate(() => /Application error|Something went wrong|Algo salió mal/i.test(document.body?.innerText || '')).catch(() => false);
  if (blank) errors.push('pantalla en blanco');
  if (crashed) errors.push('pantalla de error');
  if (finalPath.startsWith('/login')) errors.push('redirigido a login');
  page.off('console', onConsole); page.off('pageerror', onPageError); page.off('response', onResp);
  const ok = errors.length === 0 && status < 500;
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FALLO'} ${String(status).padEnd(4)} ${path}${finalPath !== path ? ' -> ' + finalPath : ''}`);
  for (const e of [...new Set(errors)].slice(0, 4)) console.log('        ' + e);
}
await browser.close();
console.log(failed ? `\n${failed} pantalla(s) con problemas` : '\nTodas las pantallas cargan sin errores.');
process.exit(failed ? 1 : 0);
