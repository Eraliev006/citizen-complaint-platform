import { Clock } from 'lucide-react';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';
import type { ComplaintResponse } from '../../types';

export function ComplaintCard({ complaint, onClick }: { complaint: ComplaintResponse; onClick?: () => void }) {
  const date = new Date(complaint.created_at).toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
  return (
    <Card className="p-5 cursor-pointer hover:border-white/10 transition-colors" onClick={onClick}>
      <div className="flex justify-between items-center mb-3">
        <StatusBadge status={complaint.status} size="sm" />
        <div className="flex items-center gap-1.5 text-gray-500">
          <Clock size={12} />
          <span className="text-xs">{date}</span>
        </div>
      </div>
      <h3 className="text-base font-semibold text-white mb-1.5 leading-snug">{complaint.title}</h3>
      <p className="text-sm text-gray-400 line-clamp-2">{complaint.description}</p>
      {complaint.department_code && (
        <div className="mt-2 text-xs text-gray-600">{complaint.department_code}</div>
      )}
    </Card>
  );
}
