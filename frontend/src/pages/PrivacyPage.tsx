import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Database, Shield, Trash2, ChevronRight } from 'lucide-react';
import { Card } from '../components/ui/Card';

export function PrivacyPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#050505] pb-12">
      <div className="px-5 pt-12 pb-4 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-gray-400"
        >
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-xl font-bold text-white">Конфиденциальность</h2>
      </div>

      <div className="px-5 space-y-4">
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-[#4A90E2]/20 flex items-center justify-center shrink-0">
              <Database size={20} className="text-[#4A90E2]" />
            </div>
            <div>
              <h3 className="text-white font-semibold mb-2">Хранение данных</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Ваши обращения и персональные данные хранятся на серверах платформы.
                Координаты жалоб сохраняются для отображения на карте.
                Данные не передаются третьим лицам.
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-[#7ED321]/20 flex items-center justify-center shrink-0">
              <Shield size={20} className="text-[#7ED321]" />
            </div>
            <div>
              <h3 className="text-white font-semibold mb-2">Политика конфиденциальности</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Платформа собирает минимально необходимые данные: email, роль,
                текст и местоположение обращений. Пароли хранятся в хэшированном виде.
                OTP-коды удаляются через 120 секунд после отправки.
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-2">
          <button
            onClick={() => {
              if (confirm('Вы уверены? Это действие необратимо.')) {
                // TODO: call DELETE /api/v1/auth/me when backend supports it
                alert('Функция временно недоступна. Обратитесь в поддержку.');
              }
            }}
            className="w-full flex items-center gap-3 p-4 rounded-[14px] hover:bg-white/5 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
              <Trash2 size={20} className="text-red-400" />
            </div>
            <div className="flex-1 text-left">
              <div className="text-red-400 font-semibold">Удалить аккаунт</div>
              <div className="text-xs text-gray-500">Все данные будут удалены безвозвратно</div>
            </div>
            <ChevronRight size={16} className="text-gray-600" />
          </button>
        </Card>
      </div>
    </div>
  );
}
