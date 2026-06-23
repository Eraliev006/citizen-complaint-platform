import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

export function OtpTimer({ onResend }: { onResend: () => void }) {
  const [seconds, setSeconds] = useState(120);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  const canResend = seconds <= 60;
  const cooldown = Math.max(0, seconds - 60);

  return (
    <div className="flex flex-col items-center gap-3">
      {seconds > 0 && (
        <div className="flex items-center gap-2 text-gray-500 text-sm">
          <Clock size={14} />
          <span>Код действителен: {seconds}с</span>
        </div>
      )}
      <button
        onClick={() => { onResend(); setSeconds(120); }}
        disabled={!canResend}
        className="text-[#4A90E2] text-sm font-semibold disabled:text-gray-600 disabled:cursor-not-allowed"
      >
        {canResend ? 'Отправить снова' : `Повтор через ${cooldown}с`}
      </button>
    </div>
  );
}
