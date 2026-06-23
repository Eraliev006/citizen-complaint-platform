import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, BarChart2, Shield, ChevronRight } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { BottomNav } from '../components/layout/BottomNav';
import { authService } from '../services/authService';
import type { AuthMe } from '../types';

const ROLE_LABELS: Record<string, string> = {
  citizen:  'Гражданин',
  operator: 'Оператор',
  admin:    'Администратор',
};

type ViewMode = 'citizen' | 'operator';

export function ProfilePage({ user, onLogout }: { user: AuthMe; onLogout: () => void }) {
  const navigate = useNavigate();
  const isOperator = user.role === 'operator' || user.role === 'admin';

  const [viewMode, setViewMode] = useState<ViewMode>(isOperator ? 'operator' : 'citizen');

  const handleLogout = () => {
    authService.logout();
    onLogout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#050505] pb-32">
      <div className="px-5 pt-12 pb-6">
        <h2 className="text-3xl font-bold text-white tracking-tight">Профиль</h2>
      </div>

      <div className="px-5 space-y-4">
        <Card className="p-6 flex flex-col items-center gap-4 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-br from-[#4A90E2]/20 to-transparent" />
          <div className="w-24 h-24 rounded-full bg-[#1a1a1c] border-4 border-[#050505] flex items-center justify-center relative z-10 shadow-xl">
            <User size={40} className="text-gray-400" />
          </div>
          <div className="relative z-10">
            <h3 className="text-xl font-bold text-white mb-1">{user.email}</h3>
            <p className="text-sm text-gray-500">{ROLE_LABELS[user.role]}</p>
          </div>
        </Card>

        {isOperator && (
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-white font-semibold text-sm">Режим просмотра</div>
                <div className="text-xs text-gray-500 mt-0.5">Переключить вид интерфейса</div>
              </div>
              <div className="flex bg-[#1a1a1c] rounded-xl p-1 gap-1">
                <button
                  onClick={() => setViewMode('citizen')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === 'citizen' ? 'bg-[#4A90E2] text-white' : 'text-gray-500'
                  }`}
                >
                  Гражданин
                </button>
                <button
                  onClick={() => setViewMode('operator')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === 'operator' ? 'bg-[#4A90E2] text-white' : 'text-gray-500'
                  }`}
                >
                  Оператор
                </button>
              </div>
            </div>
          </Card>
        )}

        {isOperator && viewMode === 'operator' && (
          <Card className="p-2">
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full flex items-center gap-3 p-4 rounded-[14px] hover:bg-white/5 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-[#4A90E2]/20 flex items-center justify-center">
                <BarChart2 size={20} className="text-[#4A90E2]" />
              </div>
              <div className="text-left">
                <div className="text-white font-semibold">Панель оператора</div>
                <div className="text-xs text-gray-500">Статистика и управление</div>
              </div>
            </button>
          </Card>
        )}

        <Card className="p-2">
          <button
            onClick={() => navigate('/privacy')}
            className="w-full flex items-center gap-3 p-4 rounded-[14px] hover:bg-white/5 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
              <Shield size={20} className="text-gray-400" />
            </div>
            <div className="flex-1 text-left">
              <div className="text-white font-semibold">Конфиденциальность</div>
              <div className="text-xs text-gray-500">Данные и политика</div>
            </div>
            <ChevronRight size={16} className="text-gray-600" />
          </button>
        </Card>

        <Card className="p-2">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 p-4 rounded-[14px] hover:bg-white/5 transition-colors text-red-400"
          >
            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
              <LogOut size={20} />
            </div>
            <span className="font-semibold">Выйти</span>
          </button>
        </Card>
      </div>

      <BottomNav />
    </div>
  );
}
