import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useStats } from '../hooks/queries';
import { Card } from '../components/ui/Card';
import type { ComplaintStats, AuthMe } from '../types';

const STAT_CONFIG: { key: keyof ComplaintStats; label: string; color: string }[] = [
  { key: 'created',    label: 'Новые',     color: 'text-[#4A90E2]' },
  { key: 'assigned',   label: 'Назначены', color: 'text-indigo-400' },
  { key: 'processing', label: 'В работе',  color: 'text-[#F5A623]' },
  { key: 'resolved',   label: 'Решены',    color: 'text-[#7ED321]' },
  { key: 'rejected',   label: 'Отклонены', color: 'text-red-400' },
];

export function OperatorDashboard({ user }: { user: AuthMe }) {
  const navigate = useNavigate();
  const { data: stats, isLoading, isError } = useStats();

  if (user.role === 'citizen') { navigate('/'); return null; }

  return (
    <div className="min-h-screen bg-[#050505] pb-12">
      <div className="px-5 pt-12 pb-4 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-gray-400"
        >
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-xl font-bold text-white">Панель оператора</h2>
      </div>

      {isLoading && <p className="text-gray-500 px-5">Загрузка...</p>}
      {isError && <p className="text-red-400 text-sm px-5">Не удалось загрузить статистику</p>}

      {stats && (
        <div className="px-5">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Статистика</h3>
          <div className="grid grid-cols-2 gap-3">
            {STAT_CONFIG.map(({ key, label, color }) => (
              <Card key={key} className="p-5">
                <div className={`text-4xl font-bold ${color} mb-1`}>{stats[key]}</div>
                <div className="text-sm text-gray-500">{label}</div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
