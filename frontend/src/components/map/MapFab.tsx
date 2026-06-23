import { useState } from 'react';
import { Plus, X, MapPin, Navigation2 } from 'lucide-react';

interface Props {
  onCreateComplaint: () => void;
  onMyLocation: () => void;
}

export function MapFab({ onCreateComplaint, onMyLocation }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="absolute right-5 z-20 flex flex-col items-end gap-3"
      style={{ bottom: 'calc(max(140px, env(safe-area-inset-bottom, 0px) + 120px))' }}
    >
      {open && (
        <>
          <div className="flex items-center gap-3 animate-slide-up">
            <span className="text-xs text-white/70 bg-[#1a1a1c]/90 px-3 py-1.5 rounded-xl border border-white/10">
              Моё местоположение
            </span>
            <button
              onClick={() => { onMyLocation(); setOpen(false); }}
              className="w-12 h-12 bg-[#1a1a1c] border border-white/10 rounded-[18px] flex items-center justify-center text-gray-300 shadow-lg"
            >
              <Navigation2 size={20} />
            </button>
          </div>
          <div className="flex items-center gap-3 animate-slide-up">
            <span className="text-xs text-white/70 bg-[#1a1a1c]/90 px-3 py-1.5 rounded-xl border border-white/10">
              Создать обращение
            </span>
            <button
              onClick={() => { onCreateComplaint(); setOpen(false); }}
              className="w-12 h-12 bg-[#4A90E2] rounded-[18px] flex items-center justify-center text-white shadow-[0_8px_20px_rgba(74,144,226,0.4)]"
            >
              <MapPin size={20} />
            </button>
          </div>
        </>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        className={`w-16 h-16 rounded-[24px] flex items-center justify-center transition-all shadow-[0_10px_30px_rgba(74,144,226,0.4)] ${
          open
            ? 'bg-[#1a1a1c] border border-white/10 rotate-45'
            : 'bg-[#4A90E2] text-white hover:scale-105 active:scale-95'
        } text-white`}
      >
        {open ? <X size={26} /> : <Plus size={28} />}
      </button>
    </div>
  );
}
