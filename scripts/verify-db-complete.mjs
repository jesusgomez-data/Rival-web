// Auditoría integral de SOLO LECTURA contra Supabase (Esquema + RLS + RPCs + Triggers).
// Uso: node Rival-web/scripts/verify-db-complete.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env.local'), quiet: true });

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ZERO_UUID = '00000000-0000-0000-0000-000000000000';

if (!URL || !ANON || !SERVICE) {
  console.error('Faltan variables NEXT_PUBLIC_SUPABASE_URL / ANON / SERVICE en .env.local');
  process.exit(1);
}

const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });
const anon = createClient(URL, ANON, { auth: { persistSession: false } });
const authed = createClient(URL, ANON, { auth: { persistSession: false } });

let securityFailures = 0;
let schemaMissing = 0;

function reportSec(ok, label, detail = '') {
  if (!ok) securityFailures++;
  console.log(`[SEGURIDAD] ${ok ? 'OK   ' : 'PEND '} ${label}${detail ? ' — ' + detail : ''}`);
}

function reportSchema(ok, label, detail = '') {
  if (!ok) schemaMissing++;
  console.log(`[ESQUEMA]   ${ok ? 'OK   ' : 'FALTA'} ${label}${detail ? ' — ' + detail : ''}`);
}

console.log('=== 1. RPCs BLOQUEADAS A USUARIOS ANÓNIMOS ===');
for (const [fn, args] of [
  ['search_profiles_rpc', { search_query: 'a' }],
  ['increment_likes', { post_uuid: ZERO_UUID }],
  ['decrement_likes', { post_uuid: ZERO_UUID }],
  ['get_finished_unnotified_bookings', {}],
  ['increment_ad_clicks', { ad_id: ZERO_UUID }],
]) {
  const r = await anon.rpc(fn, args);
  reportSec(!!r.error, `anónimo bloqueado en ${fn}`, r.error ? '' : '¡PERMITIDO!');
}

console.log('\n=== 2. OBJETOS DE LA AUDITORÍA 2026-10-22 ===');
{
  const r = await admin.rpc('increment_xp', { amount: 0, profile_id: ZERO_UUID });
  reportSec(!r.error, 'RPC increment_xp deduplicada y operativa desde service_role', r.error?.message || '');
}
{
  const r = await admin.from('stripe_webhook_events').select('id').limit(1);
  reportSec(!r.error, 'tabla stripe_webhook_events existe', r.error?.message || '');
}
{
  const r = await admin.rpc('rf_is_org_staff', { org: ZERO_UUID });
  reportSec(!r.error, 'función RLS rf_is_org_staff existe', r.error?.message || '');
}
{
  const r = await admin.rpc('rf_is_conversation_member', { conv: ZERO_UUID });
  reportSec(!r.error, 'función RLS rf_is_conversation_member existe', r.error?.message || '');
}

console.log('\n=== 3. AISLAMIENTO RLS CON SESIÓN DE USUARIO NORMAL ===');
// Buscamos un perfil no-admin cualquiera solo para generar sesión efímera de lectura
const { data: sampleProfiles } = await admin
  .from('profiles')
  .select('id, username')
  .eq('is_admin', false)
  .limit(5);

let sessionReady = false;
if (sampleProfiles && sampleProfiles.length > 0) {
  for (const cand of sampleProfiles) {
    const uRes = await admin.auth.admin.getUserById(cand.id);
    const email = uRes.data?.user?.email;
    if (!email) continue;
    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });
    if (linkErr || !linkData?.properties?.hashed_token) continue;
    const { data: sess, error: otpErr } = await authed.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: 'magiclink',
    });
    if (!otpErr && sess?.user) {
      const me = sess.user.id;
      sessionReady = true;

      const priv = await authed.from('profiles').select('id, email, phone, stripe_customer_id').neq('id', me).limit(10);
      reportSec(
        !!priv.error,
        'usuario autenticado NO puede leer email/phone/stripe_customer_id ajenos',
        priv.error ? '' : `expuestos (${priv.data?.length ?? 0} filas leídas)`
      );

      const pub = await authed.from('profiles').select('id, username, full_name').limit(3);
      reportSec(!pub.error, 'usuario autenticado SÍ lee columnas públicas de profiles', pub.error?.message || '');

      const mine = await authed.rpc('get_my_private_profile');
      reportSec(!mine.error, 'RPC get_my_private_profile operativa para el propio usuario', mine.error?.message || '');

      const tr = await authed.from('trial_requests').select('id').neq('user_id', me).limit(5);
      // Si el usuario no es staff de esos centros, debe devolver 0 filas
      const { data: myOrgs } = await admin.from('organizations').select('id').eq('owner_id', me);
      const { data: myRoles } = await admin.from('center_roles').select('organization_id').eq('user_id', me);
      if ((!myOrgs || myOrgs.length === 0) && (!myRoles || myRoles.length === 0)) {
        reportSec(!tr.error && (tr.data?.length ?? 0) === 0, 'trial_requests ajenos ocultos a usuarios no-staff', `filas visibles: ${tr.data?.length ?? 0}`);
      }
      break;
    }
  }
}
if (!sessionReady) {
  console.log('[AVISO] No se pudo abrir sesión efímera de lectura para validar RLS de usuario.');
}

console.log('\n=== 4. ESTADO DE TABLAS Y COLUMNAS DE MIGRACIONES SIN TIMESTAMP ===');
const tableChecks = [
  ['organizations (stripe_connect + trainer + edit)', 'organizations', 'id, stripe_account_id, stripe_onboarding_complete, specialties, modality, languages, years_experience, certifications, gallery_urls, amenities, opening_hours, cover_position, founded_year, capacity, subscription_status, trial_ends_at'],
  ['professional_services', 'professional_services', 'id, organization_id, price, modalities'],
  ['professional_availability', 'professional_availability', 'id, organization_id, day_of_week'],
  ['service_bookings', 'service_bookings', 'id, professional_id, client_id, status'],
  ['professional_blocked_slots', 'professional_blocked_slots', 'id, organization_id, date'],
  ['member_leave_requests', 'member_leave_requests', 'id, member_id, center_id, status'],
  ['application_plans', 'application_plans', 'id, plan_key, price'],
  ['classes (color)', 'classes', 'id, color'],
  ['posts (wod + views + cover)', 'posts', 'id, thumbnail_url, view_count, post_type, wod_data, completions_count, original_wod_post_id'],
  ['post_views', 'post_views', 'id, post_id, user_id'],
  ['profile_visits', 'profile_visits', 'id, organization_id, visitor_id, visit_date'],
  ['wod_completions', 'wod_completions', 'id, user_id, original_wod_post_id, partner_id'],
  ['members (pt columns)', 'members', 'id, goal, modality, guest_name, guest_email, guest_phone'],
  ['scheduled_workouts', 'scheduled_workouts', 'id, description, duration, sport_type, assigned_by'],
  ['support_tickets', 'support_tickets', 'id, user_id, status'],
  ['body_stats', 'body_stats', 'id, user_id, weight_kg'],
  ['user_goals', 'user_goals', 'id, user_id, title'],
];

for (const [label, table, cols] of tableChecks) {
  const r = await admin.from(table).select(cols).limit(1);
  reportSchema(!r.error, label, r.error?.message || '');
}

console.log('\n=== 5. ESTADO DE ORGANIZACIONES EN TRIAL ===');
const { data: orgsNoTrial, error: orgErr } = await admin
  .from('organizations')
  .select('id, name, plan, subscription_status, trial_ends_at, created_at')
  .neq('subscription_status', 'active')
  .is('trial_ends_at', null);

if (orgErr) {
  console.log('Error consultando organizaciones:', orgErr.message);
} else {
  console.log(`Organizaciones no activas sin trial_ends_at: ${orgsNoTrial?.length ?? 0}`);
  for (const o of (orgsNoTrial || []).slice(0, 10)) {
    console.log(`  - ${o.name} (${o.id}): plan=${o.plan}, status=${o.subscription_status}, created=${o.created_at}`);
  }
}

console.log(`\nRESUMEN -> Pendientes Seguridad: ${securityFailures} | Pendientes Esquema: ${schemaMissing}`);
process.exit(securityFailures + schemaMissing > 0 ? 1 : 0);
