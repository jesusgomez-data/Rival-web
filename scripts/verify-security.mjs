// Verificación de seguridad de la base de datos (SOLO LECTURA).
// Uso: node scripts/verify-security.mjs   (desde Rival-web, con .env.local)
// Inicia sesión con una cuenta de prueba (VERIFY_USERNAME, por defecto
// testuser_124) mediante un magic link generado con la service role, y
// comprueba qué datos ajenos puede leer un usuario normal.
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
dotenv.config({ path: '.env.local', quiet: true });

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TEST_USERNAME = process.env.VERIFY_USERNAME || 'testuser_124';
const Z = '00000000-0000-0000-0000-000000000000';

const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });
const anon = createClient(URL, ANON, { auth: { persistSession: false } });
const user = createClient(URL, ANON, { auth: { persistSession: false } });

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'OK  ' : 'FALLO'}  ${label}${detail ? '  — ' + detail : ''}`);
};

// 1. Funciones que un anónimo NO debe poder ejecutar
for (const [fn, args] of [
  ['search_profiles_rpc', { search_query: 'a' }],
  ['increment_likes', { post_uuid: Z }],
  ['decrement_likes', { post_uuid: Z }],
  ['get_finished_unnotified_bookings', {}],
  ['increment_ad_clicks', { ad_id: Z }],
]) {
  const r = await anon.rpc(fn, args);
  check(!!r.error, `anónimo no puede ejecutar ${fn}`, r.error ? '' : 'se ejecutó');
}

// 2. increment_xp resuelve (una sola versión) — con id inexistente, no cambia nada
{
  const r = await admin.rpc('increment_xp', { amount: 0, profile_id: Z });
  check(!r.error, 'increment_xp funciona desde el servidor', r.error?.message);
}

// 3. Webhook de Stripe idempotente
{
  const r = await admin.from('stripe_webhook_events').select('id').limit(1);
  check(!r.error, 'existe la tabla stripe_webhook_events', r.error?.message);
}

// 4. Usuario con sesión
const { data: prof } = await admin.from('profiles').select('id').eq('username', TEST_USERNAME).maybeSingle();
const p = prof ? { id: prof.id, email: (await admin.auth.admin.getUserById(prof.id)).data?.user?.email } : null;
if (!p?.email) {
  console.log(`(sin cuenta ${TEST_USERNAME}: se omiten las pruebas con sesión)`);
} else {
  const { data: link } = await admin.auth.admin.generateLink({ type: 'magiclink', email: p.email });
  const { data: sess, error } = await user.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: 'magiclink' });
  if (error) { console.log('No se pudo iniciar sesión de prueba:', error.message); process.exit(1); }
  const me = sess.user.id;

  const priv = await user.from('profiles').select('id, email, phone').neq('id', me).limit(50);
  check(!!priv.error, 'usuario no lee email/teléfono de otros perfiles', priv.error ? '' : `${priv.data.filter(x => x.email).length} emails visibles`);

  const pub = await user.from('profiles').select('id, username, full_name').limit(5);
  check(!pub.error && pub.data.length > 0, 'usuario sí lee columnas públicas de perfiles', pub.error?.message);

  const mine = await user.rpc('get_my_private_profile');
  check(!mine.error, 'usuario lee sus propios datos privados', mine.error?.message);

  const tr = await user.from('trial_requests').select('id', { count: 'exact', head: true }).neq('user_id', me);
  check(!tr.error && (tr.count ?? 0) === 0, 'usuario no ve solicitudes de prueba ajenas', `visibles: ${tr.count}`);

  const cp = await user.from('conversation_participants').select('conversation_id').limit(200);
  const foreign = (cp.data || []).length;
  const own = await admin.from('conversation_participants').select('conversation_id').eq('user_id', me);
  const ownConvs = new Set((own.data || []).map(r => r.conversation_id));
  const leaked = (cp.data || []).filter(r => !ownConvs.has(r.conversation_id)).length;
  check(leaked === 0, 'usuario solo ve participantes de sus conversaciones', `ajenas: ${leaked} de ${foreign}`);

  await user.auth.signOut();
}

console.log(failures === 0 ? '\nTodo correcto.' : `\n${failures} comprobación(es) fallida(s).`);
process.exit(failures ? 1 : 0);
