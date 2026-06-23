import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/authService';
import { Button } from '../components/ui/Button';
import type { AuthMe } from '../types';

export function LoginPage({ onLogin }: { onLogin: (user: AuthMe) => void }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authService.login(email, password);
      const me = await authService.me();
      onLogin(me);
      navigate('/');
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Ошибка входа'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Вход</h1>
        <p className="text-gray-500 mb-8">Платформа гражданских обращений</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email" placeholder="Email" required
            className="w-full bg-[#121214] rounded-[20px] px-5 py-4 text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-[#4A90E2] border border-white/5"
            value={email} onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password" placeholder="Пароль" required
            className="w-full bg-[#121214] rounded-[20px] px-5 py-4 text-white placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-[#4A90E2] border border-white/5"
            value={password} onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-red-400 text-sm px-2">{error}</p>}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Вход...' : 'Войти'}
          </Button>
        </form>
        <p className="text-center text-gray-500 text-sm mt-6">
          Нет аккаунта?{' '}
          <Link to="/register" className="text-[#4A90E2] font-semibold">Зарегистрироваться</Link>
        </p>
      </div>
    </div>
  );
}
