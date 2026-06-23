import type { ComplaintStatus } from '../../types';

const config: Record<ComplaintStatus, { label: string; cls: string }> = {
  created:    { label: 'Новая',      cls: 'bg-[#4A90E2]/10 text-[#4A90E2] border-[#4A90E2]/30' },
  assigned:   { label: 'Назначена',  cls: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' },
  processing: { label: 'В работе',   cls: 'bg-[#F5A623]/10 text-[#F5A623] border-[#F5A623]/30' },
  resolved:   { label: 'Решена',     cls: 'bg-[#7ED321]/10 text-[#7ED321] border-[#7ED321]/30' },
  rejected:   { label: 'Отклонена', cls: 'bg-red-500/10 text-red-400 border-red-500/30' },
};

export function StatusBadge({ status, size = 'md' }: { status: ComplaintStatus; size?: 'sm' | 'md' }) {
  const { label, cls } = config[status];
  return (
    <span className={`inline-block border rounded-xl font-semibold uppercase tracking-wider ${cls} ${size === 'sm' ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'}`}>
      {label}
    </span>
  );
}
