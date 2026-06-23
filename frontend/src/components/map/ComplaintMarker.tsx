import type { ComplaintStatus } from '../../types';

const glowClass: Record<ComplaintStatus, string> = {
  created:    'bg-[#4A90E2] shadow-[0_0_15px_rgba(74,144,226,0.6)]',
  assigned:   'bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.6)]',
  processing: 'bg-[#F5A623] shadow-[0_0_15px_rgba(245,166,35,0.6)]',
  resolved:   'bg-[#7ED321] shadow-[0_0_15px_rgba(126,211,33,0.6)]',
  rejected:   'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.6)]',
};

interface Props {
  x: number;
  y: number;
  status: ComplaintStatus;
  selected?: boolean;
  onClick?: () => void;
}

export function ComplaintMarker({ x, y, status, selected, onClick }: Props) {
  const cls = glowClass[status];
  return (
    <div
      className="absolute w-10 h-10 -ml-5 -mt-5 flex items-center justify-center z-10 cursor-pointer"
      style={{ left: `${x}%`, top: `${y}%` }}
      onClick={onClick}
    >
      <div className={`absolute inset-2 rounded-full ${cls} blur-sm opacity-50`} />
      <div className={`relative w-4 h-4 rounded-full border-[3px] border-[#080a0f] transition-all ${cls} ${selected ? 'scale-150 ring-2 ring-white/30' : 'scale-100 hover:scale-125'}`}>
        {status === 'created' && (
          <div className="absolute inset-0 rounded-full animate-ping opacity-75 bg-inherit" />
        )}
      </div>
    </div>
  );
}
