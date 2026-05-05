import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Cog, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getApiError } from '../api/client';

const schema = z.object({
  username: z.string().min(1, 'Usuário é obrigatório'),
  password: z.string().min(1, 'Senha é obrigatória'),
});
type FormData = z.infer<typeof schema>;

const DEFAULT_USERNAME = import.meta.env.VITE_DEFAULT_USERNAME ?? '';
const DEFAULT_PASSWORD = import.meta.env.VITE_DEFAULT_PASSWORD ?? '';

export default function LoginPage() {
  const { login } = useAuth();
  const [showPass, setShowPass] = useState(false);
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { username: DEFAULT_USERNAME, password: DEFAULT_PASSWORD },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    setApiError('');
    try {
      await login(data.username, data.password);
    } catch (err) {
      setApiError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg-base flex items-center justify-center p-4">
      {/* Background decorative gears */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full border border-bg-border opacity-30" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full border border-bg-border opacity-20" />
        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-brand/40 rounded-full" />
        <div className="absolute top-3/4 right-1/3 w-1.5 h-1.5 bg-brand/30 rounded-full" />
        <div className="absolute top-1/2 right-1/4 w-1 h-1 bg-brand/20 rounded-full" />
      </div>

      <div className="w-full max-w-sm animate-slide-up">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-brand rounded-2xl flex items-center justify-center shadow-xl shadow-brand/30 mb-4">
            <Cog className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">OficinaTech</h1>
          <p className="text-sm text-text-secondary mt-1">Sistema de Gestão de Oficina</p>
        </div>

        {/* Card */}
        <div className="card">
          <div className="px-6 py-4 border-b border-bg-border">
            <p className="text-sm font-medium text-text-primary">Entrar no sistema</p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
            {apiError && (
              <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded text-sm text-red-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {apiError}
              </div>
            )}

            <div>
              <label className="label">Usuário</label>
              <input
                {...register('username')}
                className={`input ${errors.username ? 'input-error' : ''}`}
                placeholder="Usuário"
                autoComplete="username"
                autoFocus
              />
              {errors.username && <p className="error-msg">{errors.username.message}</p>}
            </div>

            <div>
              <label className="label">Senha</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPass ? 'text' : 'password'}
                  className={`input pr-10 ${errors.password ? 'input-error' : ''}`}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="error-msg">{errors.password.message}</p>}
            </div>

            <button type="submit" className="btn-primary w-full justify-center mt-2" disabled={loading}>
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Entrando...
                </>
              ) : (
                'Entrar'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-text-muted mt-6">
          OficinaTech © {new Date().getFullYear()} — Gestão de Oficina Mecânica
        </p>
      </div>
    </div>
  );
}
