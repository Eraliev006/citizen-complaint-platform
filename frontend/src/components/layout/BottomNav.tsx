import { Map as MapIcon, List, User } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const items = [
  { path: '/',           icon: MapIcon, label: 'Карта' },
  { path: '/complaints', icon: List,    label: 'Заявки' },
  { path: '/profile',    icon: User,    label: 'Профиль' },
];

export function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <div className="fixed bottom-0 left-5 right-5 z-30 max-w-2xl mx-auto" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom, 24px))' }}>
      <div className="bg-[#121214]/90 backdrop-blur-3xl border border-white/10 rounded-[24px] p-2 flex justify-between items-center shadow-[0_20px_40px_rgba(0,0,0,0.8)]">
        {items.map(({ path, icon: Icon, label }) => {
          const active = pathname === path;
          return (
            <button key={path} onClick={() => navigate(path)}
              className={`flex-1 py-3 flex flex-col items-center gap-1 transition-all rounded-[18px] ${active ? 'text-white bg-white/10' : 'text-gray-500 hover:text-gray-300'}`}>
              <Icon size={22} />
              {active && <span className="text-[10px] font-semibold">{label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
