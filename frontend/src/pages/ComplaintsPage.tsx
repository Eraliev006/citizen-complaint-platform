import { useNavigate } from 'react-router-dom';
import { useComplaints } from '../hooks/queries';
import { ComplaintCard } from '../components/complaints/ComplaintCard';
import { BottomNav } from '../components/layout/BottomNav';

export function ComplaintsPage() {
  const navigate = useNavigate();
  const { data: complaints = [], isLoading, isError } = useComplaints();

  return (
    <div className="min-h-screen bg-[#050505] pb-32">
      <div className="px-5 pt-12 pb-6">
        <h2 className="text-3xl font-bold text-white tracking-tight">Мои заявки</h2>
      </div>
      <div className="px-5 space-y-4">
        {isLoading && <p className="text-gray-500">Загрузка...</p>}
        {isError && <p className="text-red-400 text-sm">Не удалось загрузить заявки</p>}
        {!isLoading && !isError && complaints.length === 0 && (
          <p className="text-gray-500 text-center py-12">Нет обращений</p>
        )}
        {complaints.map((c) => (
          <ComplaintCard key={c.id} complaint={c} onClick={() => navigate(`/complaints/${c.id}`)} />
        ))}
      </div>
      <BottomNav />
    </div>
  );
}
