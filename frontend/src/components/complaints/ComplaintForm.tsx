import { useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { Button } from '../ui/Button';
import { AttachmentUpload } from './AttachmentUpload';
import { useDepartments } from '../../hooks/queries';
import type { CreateComplaintDto, ComplaintPriority } from '../../types';

const priorities: { value: ComplaintPriority; label: string }[] = [
  { value: 'low', label: 'Низкий' },
  { value: 'medium', label: 'Средний' },
  { value: 'high', label: 'Высокий' },
];

export function ComplaintForm({
  onSubmit,
  onCancel,
  submitting = false,
}: {
  onSubmit: (dto: CreateComplaintDto, files: File[]) => Promise<void>;
  onCancel: () => void;
  submitting?: boolean;  // true while parent mutation is in-flight
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('low');
  const [departmentCode, setDepartmentCode] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  // Synchronous guard: prevents duplicate submissions before React re-render
  const pendingRef = useRef(false);

  const { data: departments = [] } = useDepartments();

  const handleSubmit = async () => {
    if (!title.trim() || pendingRef.current) return;
    pendingRef.current = true;
    setLoading(true);
    try {
      await onSubmit({ title, description, priority, department_code: departmentCode || null }, files);
    } finally {
      pendingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <AttachmentUpload onFilesChange={setFiles} />

      <div>
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-3">
          Суть проблемы
        </label>
        <input
          type="text"
          placeholder="Например: Открытый люк"
          className="w-full bg-[#121214] rounded-[20px] px-5 py-4 text-white font-medium placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-[#4A90E2] border border-white/5 mb-4"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          placeholder="Детали (опционально)..."
          className="w-full bg-[#121214] rounded-[20px] px-5 py-4 text-gray-300 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-[#4A90E2] border border-white/5 min-h-[100px] resize-none"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-3">
          Приоритет
        </label>
        <div className="flex gap-2">
          {priorities.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPriority(p.value)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                priority === p.value
                  ? 'bg-[#4A90E2]/10 text-[#4A90E2] border-[#4A90E2]/30'
                  : 'bg-[#121214] text-gray-500 border-white/5'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {departments.length > 0 && (
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-3">
            Ведомство (опционально)
          </label>
          <select
            className="w-full bg-[#121214] rounded-[20px] px-5 py-4 text-gray-300 focus:outline-none focus:ring-1 focus:ring-[#4A90E2] border border-white/5"
            value={departmentCode}
            onChange={(e) => setDepartmentCode(e.target.value)}
          >
            <option value="">Не указано</option>
            {departments.map((d) => (
              <option key={d.id} value={d.code}>{d.name}</option>
            ))}
          </select>
        </div>
      )}

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-[20px] p-4 flex gap-3 items-start">
        <Info size={20} className="text-[#4A90E2] shrink-0 mt-0.5" />
        <p className="text-xs text-[#4A90E2]/80 leading-relaxed font-medium">
          Приоритет может быть скорректирован оператором после отправки.
        </p>
      </div>

      <div className="flex gap-3 pt-2">
        <Button variant="ghost" onClick={onCancel} className="w-14 shrink-0">✕</Button>
        <Button onClick={handleSubmit} disabled={!title.trim() || loading || submitting} className="flex-1">
          {loading || submitting ? 'Отправка...' : 'Отправить заявку'}
        </Button>
      </div>
    </div>
  );
}
