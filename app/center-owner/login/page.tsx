'use client';

import { useState } from 'react';
import { Mail, Lock, ArrowRight, AlertCircle, Loader2, MoveLeft } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function CenterOwnerLogin() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      if (data.user) {
        // Si el propietario o coach gestiona un único centro, llevarlo directo a su panel
        const { data: owned } = await supabase
          .from('organizations')
          .select('id')
          .eq('owner_id', data.user.id)
          .limit(2);

        if (owned && owned.length === 1) {
          router.push(`/dashboard/gyms/${owned[0].id}`);
          return;
        }

        const { data: staffRoles } = await supabase
          .from('center_roles')
          .select('organization_id')
          .eq('user_id', data.user.id)
          .limit(2);

        if ((!owned || owned.length === 0) && staffRoles && staffRoles.length === 1) {
          router.push(`/dashboard/gyms/${staffRoles[0].organization_id}`);
          return;
        }

        router.push('/dashboard/gyms');
      }
    } catch (err) {
      setError('Ocurrió un error al iniciar sesión. Inténtalo de nuevo.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex font-sans selection:bg-brand-red selection:text-white">
      <div className="hidden lg:flex w-1/2 relative overflow-hidden items-center justify-center">
        <Image src="/assets/hero-cinematic.png" alt="Fitness center" fill className="object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-black pointer-events-none" />
        <div className="absolute bottom-12 left-12 z-10">
          <h2 className="text-5xl font-heading font-bold text-white mb-4">
            Gestiona tu <br />
            <span className="text-brand-red">Centro Fitness</span>
          </h2>
          <p className="text-gray-400 max-w-md text-lg">
            Panel unificado para propietarios y coaches. Clases, miembros, WODs, Box TV y cobros.
          </p>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative">
        <Link
          href="/for-centers"
          className="absolute left-8 p-2 text-gray-500 hover:text-white transition-colors rounded-full hover:bg-white/5"
          style={{ top: 'max(2rem, env(safe-area-inset-top))' }}
        >
          <MoveLeft className="w-6 h-6" />
        </Link>

        <div className="max-w-md w-full">
          <div className="mb-10">
            <Image src="/logo.svg" alt="Rival" width={40} height={40} className="mb-6 w-10 h-10" />
            <h1 className="text-4xl font-heading font-bold text-white mb-2">Acceso Centros</h1>
            <p className="text-gray-400">Entra directamente al panel de control de tu centro o box</p>
          </div>

          {error && (
            <div className="flex gap-2 p-3 rounded-xl text-sm mb-6 bg-red-500/10 border border-red-500/50 text-red-400">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Email</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-brand-red transition-colors pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-brand-gray border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-brand-red/50 focus:ring-1 focus:ring-brand-red/50 transition-all placeholder:text-gray-600"
                  placeholder="admin@tucentro.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Contraseña</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-brand-red transition-colors pointer-events-none" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-brand-gray border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-brand-red/50 focus:ring-1 focus:ring-brand-red/50 transition-all placeholder:text-gray-600"
                  placeholder="••••••••"
                  required
                />
              </div>
              <div className="flex justify-end mt-2">
                <Link href="/forgot-password" className="text-xs text-brand-red hover:underline transition-colors">
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-red hover:bg-brand-accent text-white py-4 rounded-xl font-bold text-lg transition-all shadow-lg hover:shadow-brand-red/20 flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Entrando al panel...
                </>
              ) : (
                <>
                  Entrar al Panel
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center border-t border-white/5 pt-6">
            <p className="text-gray-500 text-sm">
              ¿Aún no has registrado tu centro?{' '}
              <Link href="/center-signup" className="text-brand-red font-bold hover:underline">
                Empieza tus 2 meses gratis →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
