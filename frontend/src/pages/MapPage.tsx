import { useState, useEffect, useMemo } from 'react';
import { X, Map as MapIcon, Navigation } from 'lucide-react';
import { MapView, loadCoords, saveCoord } from '../components/map/MapView';
import { MapFab } from '../components/map/MapFab';
import { BottomNav } from '../components/layout/BottomNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ComplaintForm } from '../components/complaints/ComplaintForm';
import { complaintService } from '../services/complaintService';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useComplaints, useComplaint, useMapPoints, queryKeys } from '../hooks/queries';
import type { ComplaintResponse, CreateComplaintDto, AuthMe } from '../types';

const TEMP_ID = '__pending__';

export function MapPage({ user }: { user: AuthMe }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // mapPoints: ALL complaints with coords (for map display, includes others')
  // complaints: own complaints only (for bottom sheet detail + optimistic update)
  const { data: mapPoints = [], error: mapError } = useMapPoints();
  const { data: complaints = [] } = useComplaints();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placedCoords, setPlacedCoords] = useState<[number, number] | null>(null); // [lng, lat]
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);
  const [outsideError, setOutsideError] = useState('');

  // Auto-clear outsideError after 3 seconds
  useEffect(() => {
    if (!outsideError) return;
    const t = setTimeout(() => setOutsideError(''), 3000);
    return () => clearTimeout(t);
  }, [outsideError]);

  const handleMyLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setFlyTarget([pos.coords.longitude, pos.coords.latitude]),
      () => {},
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const createMutation = useMutation<
    ComplaintResponse,
    { response?: { data?: { detail?: string } } },
    { dto: CreateComplaintDto; files: File[] },
    { prev: ComplaintResponse[] | undefined }
  >({
    mutationFn: async ({ dto, files }) => {
      const payload: CreateComplaintDto = {
        ...dto,
        lat: placedCoords ? placedCoords[1] : null,
        lng: placedCoords ? placedCoords[0] : null,
      };
      const c = await complaintService.create(payload);
      if (files.length > 0) await complaintService.uploadAttachments(c.id, files);
      return c;
    },
    onMutate: async ({ dto }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.complaints() });
      const prev = queryClient.getQueryData<ComplaintResponse[]>(queryKeys.complaints());
      const optimistic: ComplaintResponse = {
        id: TEMP_ID,
        user_id: '',
        title: dto.title,
        description: dto.description,
        status: 'created',
        priority: dto.priority,
        department_code: dto.department_code ?? null,
        assigned_to: null,
        assigned_at: null,
        lat: placedCoords ? placedCoords[1] : null,
        lng: placedCoords ? placedCoords[0] : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      queryClient.setQueryData<ComplaintResponse[]>(
        queryKeys.complaints(),
        (old) => [optimistic, ...(old ?? [])],
      );
      return { prev };
    },
    onSuccess: (created) => {
      queryClient.setQueryData<ComplaintResponse[]>(
        queryKeys.complaints(),
        (old) => old?.map((c) => (c.id === TEMP_ID ? created : c)) ?? [created],
      );
      // Save to localStorage only as fallback for complaints without API coords
      if (placedCoords && !created.lat) saveCoord(created.id, placedCoords);
      setSelectedId(created.id);
    },
    onError: (_err, _vars, context) => {
      if (context?.prev) {
        queryClient.setQueryData(queryKeys.complaints(), context.prev);
      }
      setFormError(_err?.response?.data?.detail ?? 'Ошибка при отправке');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.complaints() });
      queryClient.invalidateQueries({ queryKey: queryKeys.mapPoints() });
      setShowForm(false);
      setPlacing(false);
      setPlacedCoords(null);
    },
  });

  const handleSubmit = async (dto: CreateComplaintDto, files: File[]) => {
    setFormError('');
    try {
      await createMutation.mutateAsync({ dto, files });
    } catch {
      // error is handled in mutation's onError
    }
  };

  const markers = useMemo(() => {
    // Optimistic pending marker — also write coords to localStorage so MapView can read them
    if (placedCoords) saveCoord(TEMP_ID, placedCoords);
    const pendingMarker = placedCoords ? [{
      id: TEMP_ID,
      status: 'created' as const,
      isPending: true,
      isOwn: true,
      apiLng: undefined as number | undefined,
      apiLat: undefined as number | undefined,
    }] : [];

    // All map points from server (own + others)
    const serverMarkers = mapPoints.map((p) => ({
      id: p.id,
      status: p.status,
      isPending: false,
      isOwn: p.is_own,
      apiLng: p.lng,
      apiLat: p.lat,
    }));

    return [...pendingMarker, ...serverMarkers];
  }, [mapPoints, placedCoords]);

  // own complaint full data (from cached list)
  const selected = complaints.find((c) => c.id === selectedId && c.id !== TEMP_ID);
  // any selected map point (own or others')
  const selectedPoint = mapPoints.find((p) => p.id === selectedId);
  // others' complaint full data — fetch on demand when a non-own marker is tapped
  const isOthersSelected = !!selectedPoint && !selectedPoint.is_own;
  const { data: othersComplaint } = useComplaint(selectedId ?? '', { enabled: isOthersSelected && !!selectedId });
  const isOperator = user.role === 'operator' || user.role === 'admin';

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#080a0f]">
      <MapView
        markers={markers}
        selectedId={selectedId}
        onSelectMarker={(id) => { if (id !== TEMP_ID) setSelectedId(id); }}
        onDeselect={() => setSelectedId(null)}
        placing={placing && !showForm}
        onPlace={(lng, lat) => setPlacedCoords([lng, lat])}
        placedCoords={placedCoords}
        flyToCoords={flyTarget}
        onFlyDone={() => setFlyTarget(null)}
        bottomSheetOpen={!!(selected || selectedPoint) && !placing}
        onOutsideKyrgyzstan={() => setOutsideError('Обращения можно создавать только на территории Кыргызстана')}
      />

      {mapError && (
        <div className="absolute top-20 left-5 right-5 z-40 bg-red-900/80 text-red-300 text-sm px-4 py-2 rounded-xl border border-red-700/50 pointer-events-none">
          Не удалось загрузить карту
        </div>
      )}

      {outsideError && placing && (
        <div className="absolute top-20 left-5 right-5 z-40 bg-[#1a1a1c]/95 text-yellow-400 text-sm px-4 py-3 rounded-xl border border-yellow-500/30 text-center animate-slide-up">
          {outsideError}
        </div>
      )}

      {placing && !showForm && (
        <div className="absolute top-4 left-0 right-0 z-10 flex justify-center pointer-events-none">
          <div className="inline-flex items-center gap-2 bg-[#1a1a1c]/90 backdrop-blur-xl text-white px-5 py-2.5 rounded-full border border-white/10 shadow-xl">
            <MapIcon size={16} className="text-[#4A90E2]" />
            <span className="text-sm font-medium">Укажите место на карте</span>
          </div>
        </div>
      )}

      {placing && !showForm && (
        <div className="absolute bottom-32 left-5 right-5 z-20 flex gap-3">
          <button
            onClick={() => { setPlacing(false); setPlacedCoords(null); }}
            className="w-14 h-14 rounded-2xl bg-[#1a1a1c] text-gray-400 flex items-center justify-center border border-white/5"
          >
            <X size={24} />
          </button>
          <button
            disabled={!placedCoords}
            onClick={() => setShowForm(true)}
            className={`flex-1 h-14 rounded-2xl font-semibold text-base transition-all ${
              placedCoords
                ? 'bg-[#4A90E2] text-white shadow-[0_10px_30px_rgba(74,144,226,0.3)]'
                : 'bg-[#1a1a1c] text-gray-600 border border-white/5'
            }`}
          >
            Подтвердить локацию
          </button>
        </div>
      )}

      {showForm && (
        <div className="absolute inset-0 z-30 bg-[#050505] flex flex-col animate-slide-up overflow-y-auto hide-scrollbar">
          <div className="px-5 py-4 flex items-center justify-between border-b border-white/5">
            <button
              onClick={() => setShowForm(false)}
              className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-gray-400"
            >
              <X size={20} />
            </button>
            <span className="font-semibold text-white">Новое обращение</span>
            <div className="w-10" />
          </div>
          <div className="px-5 py-6">
            {formError && <p className="text-red-400 text-sm mb-4 px-1">{formError}</p>}
            <ComplaintForm
              onSubmit={handleSubmit}
              onCancel={() => setShowForm(false)}
              submitting={createMutation.isPending}
            />
          </div>
        </div>
      )}

      {/* Own complaint — full card */}
      {selected && !placing && (
        <div className="absolute left-5 right-5 z-20 animate-slide-up" style={{ bottom: 'calc(max(140px, env(safe-area-inset-bottom, 0px) + 120px))' }}>
          <div className="bg-[#121214]/80 backdrop-blur-3xl border border-white/10 rounded-[28px] p-5 shadow-[0_20px_40px_rgba(0,0,0,0.7)]">
            <div className="flex justify-between items-start mb-4">
              <StatusBadge status={selected.status} />
              <button onClick={() => setSelectedId(null)} className="bg-white/5 hover:bg-white/10 rounded-full p-1.5 text-gray-400">
                <X size={18} />
              </button>
            </div>
            <h3 className="text-xl font-bold text-white mb-2 leading-tight">{selected.title}</h3>
            <p className="text-sm text-gray-400 line-clamp-2 mb-5">{selected.description}</p>
            <button
              onClick={() => navigate(`/complaints/${selected.id}`)}
              className="w-full py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              Открыть детали <Navigation size={14} className="rotate-90 opacity-70" />
            </button>
          </div>
        </div>
      )}

      {/* Others' complaint — full data, read-only (no actions) */}
      {!selected && selectedPoint && !placing && (
        <div className="absolute left-5 right-5 z-20 animate-slide-up" style={{ bottom: 'calc(max(140px, env(safe-area-inset-bottom, 0px) + 120px))' }}>
          <div className="bg-[#121214]/70 backdrop-blur-3xl border border-white/5 rounded-[28px] p-5 shadow-[0_20px_40px_rgba(0,0,0,0.5)]">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedPoint.status} />
                <span className="text-xs text-gray-600">Чужое</span>
              </div>
              <button onClick={() => setSelectedId(null)} className="bg-white/5 rounded-full p-1.5 text-gray-400">
                <X size={18} />
              </button>
            </div>
            {othersComplaint ? (
              <>
                <h3 className="text-lg font-bold text-white/80 mb-1.5 leading-tight">{othersComplaint.title}</h3>
                <p className="text-sm text-gray-500 line-clamp-2 mb-4">{othersComplaint.description}</p>
                <button
                  onClick={() => navigate(`/complaints/${othersComplaint.id}`)}
                  className="w-full py-3 rounded-2xl bg-white/5 border border-white/5 text-gray-400 text-sm font-semibold flex items-center justify-center gap-2"
                >
                  Подробнее <Navigation size={13} className="rotate-90 opacity-60" />
                </button>
              </>
            ) : (
              <p className="text-sm text-gray-600">Загрузка...</p>
            )}
          </div>
        </div>
      )}

      {!placing && (
        <MapFab
          onCreateComplaint={() => { setPlacing(true); setSelectedId(null); }}
          onMyLocation={handleMyLocation}
        />
      )}

      {!placing && !showForm && <BottomNav />}
    </div>
  );
}
