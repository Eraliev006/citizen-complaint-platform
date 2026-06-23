import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { otpService } from '../services/otpService';
import { OtpTimer } from '../components/auth/OtpTimer';
import { Button } from '../components/ui/Button';

export function OtpPage() {
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { email: string } };
  const email = state?.email ?? '';
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await otpService.verify(email, code);
      navigate('/login');
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Неверный код'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center p-4">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Подтверждение</h1>
        <p className="text-gray-500 mb-1">Код отправлен на</p>
        <p className="text-[#4A90E2] font-semibold mb-8">{email}</p>
        <form onSubmit={handleVerify} className="space-y-4">
          <input
            type="text" placeholder="000000" maxLength={6} required
            className="w-full bg-[#121214] rounded-[20px] px-5 py-4 text-white text-center text-2xl font-bold tracking-[0.5em] placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-[#4A90E2] border border-white/5"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <Button type="submit" disabled={loading || code.length < 6} className="w-full">
            {loading ? 'Проверка...' : 'Подтвердить'}
          </Button>
        </form>
        <div className="mt-6">
          <OtpTimer onResend={() => otpService.send(email).catch(() => {})} />
        </div>
      </div>
    </div>
  );
}
