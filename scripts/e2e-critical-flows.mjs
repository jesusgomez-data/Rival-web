// Suite E2E automatizada de flujos críticos en navegador real (Puppeteer).
// Verifica renderizado real, interactividad del nuevo CenterDemo, redirecciones
// unificadas de /center-owner/* y seguridad fail-closed de endpoints Cron.
// Uso (con servidor corriendo en PORT o 3000): node scripts/e2e-critical-flows.mjs

import puppeteer from 'puppeteer';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:3000';
const SAMPLE_UUID = 'd1f010aa-628c-4296-bfb1-71c5de4105a1';

let passed = 0;
let failed = 0;

function assertCheck(condition, label, detail = '') {
  if (condition) {
    passed++;
    console.log(`  ✓ ${label}`);
  } else {
    failed++;
    console.error(`  ✗ FALLO: ${label}${detail ? ' — ' + detail : ''}`);
  }
}

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 900 });

  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  console.log('\n=== 1. RUTAS PÚBLICAS Y DE AUTENTICACIÓN ===');
  for (const route of ['/', '/login', '/signup', '/center-signup', '/center-owner/login', '/legal/privacy', '/legal/terms']) {
    const res = await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const status = res?.status() ?? 0;
    assertCheck(status >= 200 && status < 400, `GET ${route} responde HTTP ${status}`);
  }

  console.log('\n=== 2. INTERACTIVIDAD B2B EN /for-centers (CenterDemo) ===');
  await page.goto(`${BASE}/for-centers`, { waitUntil: 'networkidle2', timeout: 35000 });

  const initialHtml = await page.content();
  assertCheck(initialHtml.includes('Operativa en Tiempo Real'), 'CenterDemo carga pestaña inicial "Resumen & Leads"');
  assertCheck(initialHtml.includes('Laura Morales') && initialHtml.includes('Daniel Ruiz'), 'Landing B2B muestra las 3 tarjetas completas de testimonios');

  // Clic en pestaña Box TV Arena
  const clickedBoxTv = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('Box TV Arena'));
    if (!btn) return false;
    btn.click();
    return true;
  });
  await new Promise((r) => setTimeout(r, 450));
  const boxTvHtml = await page.content();
  assertCheck(clickedBoxTv && boxTvHtml.includes('BOX TV ARENA') && boxTvHtml.includes('Live Leaderboard'), 'Clic en pestaña "Box TV Arena" renderiza cronómetro y Live Leaderboard');

  // Clic en pestaña WOD con IA y cambio de modalidad a HYROX
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('WOD con IA'));
    btn?.click();
  });
  await new Promise((r) => setTimeout(r, 450));
  await page.evaluate(() => {
    const hyroxBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'HYROX');
    hyroxBtn?.click();
  });
  await new Promise((r) => setTimeout(r, 500));
  const wodHtml = await page.content();
  assertCheck(wodHtml.includes('HYROX RACE PREP'), 'Selector interactivo "WOD con IA" cambia dinámicamente al bloque HYROX');

  // Clic en pestaña Churn Radar & QR y acción Reactivar 1-clic
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('Churn Radar'));
    btn?.click();
  });
  await new Promise((r) => setTimeout(r, 450));
  await page.evaluate(() => {
    const reactivateBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('Reactivar 1-clic'));
    reactivateBtn?.click();
  });
  await new Promise((r) => setTimeout(r, 250));
  const radarHtml = await page.content();
  assertCheck(radarHtml.includes('Mensaje enviado') && radarHtml.includes('Cartel Check-in QR Digital'), 'Churn Radar ejecuta acción interactiva "Reactivar 1-clic" y muestra QR');

  console.log('\n=== 3. REDIRECCIONES UNIFICADAS DE /center-owner/* ===');
  const resNew = await fetch(`${BASE}/center-owner/centers/new`, { redirect: 'manual' });
  const locNew = resNew.headers.get('location') || '';
  assertCheck(
    resNew.status >= 300 && resNew.status < 400 && locNew.includes('/center-signup'),
    `/center-owner/centers/new redirige (${resNew.status}) -> ${locNew}`
  );

  const resEdit = await fetch(`${BASE}/center-owner/centers/${SAMPLE_UUID}/edit`, { redirect: 'manual' });
  const locEdit = resEdit.headers.get('location') || '';
  assertCheck(
    resEdit.status >= 300 && resEdit.status < 400 && locEdit.includes(`/dashboard/gyms/${SAMPLE_UUID}/settings/profile`),
    `/center-owner/centers/[id]/edit redirige (${resEdit.status}) -> ${locEdit}`
  );

  console.log('\n=== 4. PROTECCIÓN FAIL-CLOSED DE ENDPOINTS CRON ===');
  for (const cronPath of ['/api/cron/trial-reminders', '/api/cron/membership-reminders']) {
    const cronRes = await fetch(`${BASE}${cronPath}`);
    assertCheck(
      cronRes.status === 401 || cronRes.status === 500,
      `GET ${cronPath} sin Bearer token es rechazado con HTTP ${cronRes.status}`
    );
  }

  assertCheck(pageErrors.length === 0, 'Cero excepciones JS no capturadas (pageerror) durante todo el recorrido', pageErrors.join(' | '));
} finally {
  await browser.close();
}

console.log(`\nRESUMEN E2E -> Pasados: ${passed} | Fallidos: ${failed}`);
process.exit(failed > 0 ? 1 : 0);
