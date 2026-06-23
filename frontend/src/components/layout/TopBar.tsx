import { Search, Filter, Navigation } from 'lucide-react';

export function TopBar({ showFilter }: { showFilter?: boolean }) {
  return (
    <div className="absolute top-4 left-0 right-0 z-10 px-5">
      <div className="bg-[#1a1a1c]/60 backdrop-blur-2xl border border-white/5 rounded-[20px] p-3 flex items-center justify-between shadow-2xl">
        <div className="flex items-center gap-2 px-2">
          <div className="w-8 h-8 rounded-full bg-[#4A90E2]/20 flex items-center justify-center">
            <Navigation size={16} className="text-[#4A90E2]" />
          </div>
          <span className="font-semibold text-white tracking-wide">Бишкек</span>
        </div>
        <div className="flex items-center gap-4 px-2">
          {showFilter && <Filter size={20} className="text-indigo-400" />}
          <Search size={20} className="text-gray-400" />
        </div>
      </div>
    </div>
  );
}
