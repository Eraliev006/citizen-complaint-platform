import type { ComplaintHistoryEntry } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';

export function ComplaintHistory({ history }: { history: ComplaintHistoryEntry[] }) {
  if (history.length === 0) return <p className="text-gray-500 text-sm">История пуста.</p>;
  return (
    <div className="space-y-3">
      {history.map((e) => (
        <div key={e.id} className="flex items-center gap-3 text-sm">
          <div className="flex-1 flex items-center gap-2 flex-wrap">
            <StatusBadge status={e.old_status} size="sm" />
            <span className="text-gray-500">→</span>
            <StatusBadge status={e.new_status} size="sm" />
          </div>
          <span className="text-gray-600 text-xs shrink-0">
            {new Date(e.created_at).toLocaleDateString('ru-RU', {
              day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
            })}
          </span>
        </div>
      ))}
    </div>
  );
}
