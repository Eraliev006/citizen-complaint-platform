import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useComplaint, useComplaintHistory, queryKeys } from '../hooks/queries';
import { complaintService } from '../services/complaintService';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ComplaintHistory } from '../components/complaints/ComplaintHistory';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ComplaintMiniMap } from '../components/map/ComplaintMiniMap';
import type { ComplaintStatus, AuthMe } from '../types';

const TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  created:    ['assigned', 'rejected'],
  assigned:   ['processing'],
  processing: ['resolved'],
  resolved:   [],
  rejected:   [],
};

const LABELS: Record<ComplaintStatus, string> = {
  created:    'Новая',
  assigned:   'Назначена',
  processing: 'В работу',
  resolved:   'Решена',
  rejected:   'Отклонена',
};

export function ComplaintDetailPage({ user }: { user: AuthMe }) {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: complaint, isLoading: cLoading, isError: cError } = useComplaint(id);
  const { data: history = [], isLoading: hLoading } = useComplaintHistory(id);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.complaint(id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.history(id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.complaints() });
  };

  const transitionMutation = useMutation<
    Awaited<ReturnType<typeof complaintService.updateStatus>>,
    { response?: { data?: { detail?: string } } },
    ComplaintStatus
  >({
    mutationFn: (status) => complaintService.updateStatus(id, status),
    onSuccess: invalidate,
    onError: (err) => {
      alert(err?.response?.data?.detail ?? 'Ошибка');
    },
  });

  const assignMutation = useMutation<
    Awaited<ReturnType<typeof complaintService.assign>>,
    { response?: { data?: { detail?: string } } }
  >({
    mutationFn: () => complaintService.assign(id),
    onSuccess: invalidate,
    onError: (err) => {
      alert(err?.response?.data?.detail ?? 'Ошибка');
    },
  });

  const isOperator = user.role === 'operator' || user.role === 'admin';
  const busy = transitionMutation.isPending || assignMutation.isPending;

  if (cLoading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center text-gray-500">
        Загрузка...
      </div>
    );
  }
  if (cError || !complaint) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center text-red-400">
        Не найдено
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] pb-12">
      <div className="px-5 pt-12 pb-4 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-gray-400"
        >
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-xl font-bold text-white">Детали обращения</h2>
      </div>

      <div className="px-5 space-y-4">
        <Card className="p-5">
          <div className="flex items-start justify-between mb-4">
            <StatusBadge status={complaint.status} />
            <span className="text-xs text-gray-600">
              {new Date(complaint.created_at).toLocaleDateString('ru-RU', {
                day: 'numeric', month: 'long', year: 'numeric',
              })}
            </span>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">{complaint.title}</h3>
          <p className="text-gray-400 leading-relaxed">{complaint.description}</p>
          {complaint.department_code && (
            <div className="mt-3 text-xs text-gray-600 bg-white/5 px-3 py-1.5 rounded-xl inline-block">
              {complaint.department_code}
            </div>
          )}
          <div className="mt-3 text-xs text-gray-600">Приоритет: {complaint.priority}</div>
        </Card>

        {complaint.lat != null && complaint.lng != null ? (
          <Card className="overflow-hidden p-0">
            <ComplaintMiniMap lat={complaint.lat} lng={complaint.lng} />
          </Card>
        ) : (
          <Card className="p-4">
            <p className="text-sm text-gray-500 text-center">Местоположение не указано</p>
          </Card>
        )}

        {isOperator && (
          <Card className="p-5">
            <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Действия</h4>
            <div className="space-y-3">
              {complaint.status === 'created' && (
                <Button onClick={() => assignMutation.mutate()} disabled={busy} className="w-full">
                  {assignMutation.isPending ? 'Назначение...' : 'Взять в работу'}
                </Button>
              )}
              {TRANSITIONS[complaint.status].map((s) => (
                <Button
                  key={s}
                  variant={s === 'rejected' ? 'danger' : 'primary'}
                  onClick={() => transitionMutation.mutate(s)}
                  disabled={busy}
                  className="w-full"
                >
                  {transitionMutation.isPending ? '...' : `→ ${LABELS[s]}`}
                </Button>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-5">
          <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">История статусов</h4>
          {hLoading
            ? <p className="text-gray-500 text-sm">Загрузка...</p>
            : <ComplaintHistory history={history} />
          }
        </Card>
      </div>
    </div>
  );
}
