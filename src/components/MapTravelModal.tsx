import React from 'react';
import { ArrowLeft, Eye, Lock, MapPin, Navigation } from 'lucide-react';
import { UserProfile, VillagePresence, ZONES, ZoneId } from '../types/game';

interface MapTravelModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  communityPlayers: VillagePresence[];
  onTravelToZone: (zoneId: ZoneId) => void;
  onRequestUnlock: () => void;
  onPreviewMaps: () => void;
  onEnableOverview3D: () => void;
}

const LANDMARKS = [
  { label: 'Celeiro', x: 215, y: 145, color: 'bg-red-600' },
  { label: 'Sua Casa', x: 695, y: 184, color: 'bg-amber-600' },
  { label: 'Vitrine 3D', x: 940, y: 225, color: 'bg-purple-600' },
  { label: 'Praça Central', x: 1310, y: 354, color: 'bg-sky-600' },
  { label: 'Arena Disputas', x: 1600, y: 500, color: 'bg-rose-600' },
];

export const MapTravelModal: React.FC<MapTravelModalProps> = ({
  open,
  onClose,
  user,
  communityPlayers,
  onTravelToZone,
  onRequestUnlock,
  onPreviewMaps,
  onEnableOverview3D,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-6 h-6 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-xl font-bold font-display">Mapa Geral da Plataforma</h2>
              <p className="text-xs text-stone-600">
                Veja todas as regiões, construções, amigos conectados e clique em qualquer área para viajar.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnableOverview3D();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Ver Tudo em 3D</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onPreviewMaps();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 cursor-pointer"
            >
              <span>Prévia 3D dos Mapas</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar</span>
            </button>
          </div>
        </div>

        {/* Visual Full-Map Schematic Overview */}
        <div className="relative w-full aspect-[18/12.6] max-h-[340px] rounded-xl border-2 border-stone-300 bg-emerald-100/60 overflow-hidden shadow-inner">
          {ZONES.map((z) => {
            const locked = z.requiresExpansion && !user.mapExpansionUnlocked;
            const left = `${(z.bounds.x / 1800) * 100}%`;
            const top = `${(z.bounds.y / 1260) * 100}%`;
            const width = `${(z.bounds.w / 1800) * 100}%`;
            const height = `${(z.bounds.h / 1260) * 100}%`;

            return (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  onClose();
                  if (locked) onRequestUnlock();
                  else onTravelToZone(z.id);
                }}
                style={{
                  left,
                  top,
                  width,
                  height,
                  backgroundColor: locked ? '#e2e8f0' : z.groundColor,
                  borderColor: locked ? '#94a3b8' : z.accentColor,
                }}
                className="absolute border-2 rounded-lg p-2 text-left transition-opacity hover:opacity-95 cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] sm:text-xs font-extrabold text-stone-900 truncate">
                    {z.label}
                  </span>
                  {locked && <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                </div>
                <span className="text-[10px] font-medium text-stone-700 truncate">
                  {locked ? 'Clique para liberar' : 'Clique para ir'}
                </span>
              </button>
            );
          })}

          {/* Road line */}
          <div
            style={{ left: '26%', top: '26%', width: '48%', height: '5%' }}
            className="pointer-events-none absolute rounded bg-stone-400/70"
          />

          {/* Landmarks */}
          {LANDMARKS.map((lm) => (
            <div
              key={lm.label}
              style={{ left: `${(lm.x / 1800) * 100}%`, top: `${(lm.y / 1260) * 100}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
            >
              <span className={`w-2.5 h-2.5 rounded-full ${lm.color} ring-2 ring-white shadow`} />
              <span className="mt-0.5 rounded bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-stone-900 shadow whitespace-nowrap">
                {lm.label}
              </span>
            </div>
          ))}

          {/* Live Online Players Dots */}
          {communityPlayers.map((p) => {
            const isMe = p.uid === user.uid;
            return (
              <div
                key={p.uid}
                style={{ left: `${(p.x / 1800) * 100}%`, top: `${(p.y / 1260) * 100}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
              >
                <span
                  className={`w-3 h-3 rounded-full ring-2 ring-white shadow ${
                    isMe ? 'bg-emerald-600' : 'bg-blue-600'
                  }`}
                />
                <span
                  className={`mt-0.5 rounded px-1 text-[9px] font-bold text-white whitespace-nowrap ${
                    isMe ? 'bg-emerald-700' : 'bg-stone-800/85'
                  }`}
                >
                  {isMe ? 'Você' : p.displayName}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ZONES.map((zone) => {
            const locked = zone.requiresExpansion && !user.mapExpansionUnlocked;
            return (
              <div
                key={zone.id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                  locked ? 'border-amber-200 bg-amber-50/60' : 'border-stone-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-stone-900">{zone.label}</h3>
                    <span className="text-[11px] font-semibold text-stone-500">
                      {zone.requiresExpansion ? 'Pós-Nível 3' : 'Área Inicial'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-stone-600">{zone.subtitle}</p>
                </div>

                {locked ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequestUnlock();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-2 text-xs font-bold cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Liberar para ir</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onTravelToZone(zone.id);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 text-xs font-bold cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 shrink-0" />
                    <span>Ir para {zone.label}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
