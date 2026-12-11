import React, { useState } from 'react';
import { Eye, Lock, MapPin, Maximize2, Minimize2 } from 'lucide-react';
import { UserProfile, VillagePresence, ZONES, ZoneId } from '../types/game';

interface MiniMapFloatCardProps {
  user: UserProfile;
  communityPlayers: VillagePresence[];
  onTravelToZone: (zoneId: ZoneId) => void;
  onRequestUnlock: () => void;
  onEnableOverview3D: () => void;
  onOpenFullMap: () => void;
}

const MINI_LANDMARKS = [
  { label: 'Celeiro', x: 215, y: 145, color: 'bg-red-600' },
  { label: 'Sua Casa', x: 695, y: 184, color: 'bg-amber-600' },
  { label: 'Vitrine 3D', x: 940, y: 225, color: 'bg-purple-600' },
  { label: 'Praça', x: 1310, y: 354, color: 'bg-sky-600' },
  { label: 'Arena', x: 1600, y: 500, color: 'bg-rose-600' },
];

const SHORT_ZONE_NAMES: Record<ZoneId, string> = {
  fazenda: 'Fazenda',
  cidade: 'Praça',
  vale: 'Vale',
  praia: 'Praia',
  reserva: 'Reserva',
};

export const MiniMapFloatCard: React.FC<MiniMapFloatCardProps> = ({
  user,
  communityPlayers,
  onTravelToZone,
  onRequestUnlock,
  onEnableOverview3D,
  onOpenFullMap,
}) => {
  const [expanded, setExpanded] = useState(true);

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="pointer-events-auto fixed right-2.5 bottom-2.5 sm:right-3 sm:bottom-3 z-30 inline-flex items-center gap-1.5 rounded-lg bg-white/95 hover:bg-stone-50 border border-stone-200 shadow-md px-2.5 py-1.5 text-[11px] font-bold text-stone-900 cursor-pointer"
      >
        <MapPin className="w-3.5 h-3.5 text-emerald-700" />
        <span>Mini Mapa</span>
      </button>
    );
  }

  return (
    <div className="pointer-events-auto fixed right-2.5 bottom-2.5 sm:right-3 sm:bottom-3 z-30 w-48 rounded-xl bg-white/95 border border-stone-200 shadow-lg overflow-hidden text-stone-900">
      {/* Compact Miniature Header (matches FloatingHumanFaceCard) */}
      <div className="px-2 py-1 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-1">
        <div className="min-w-0 flex items-center gap-1">
          <MapPin className="w-3 h-3 text-emerald-700 shrink-0" />
          <span className="text-[11px] font-bold font-display truncate">Mapa Completo</span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="rounded p-0.5 text-stone-500 hover:bg-stone-200 hover:text-stone-900 cursor-pointer shrink-0"
          aria-label="Minimizar mini mapa"
          title="Minimizar"
        >
          <Minimize2 className="w-3 h-3" />
        </button>
      </div>

      {/* Miniature Interactive Full Map */}
      <div className="p-1.5 bg-stone-100/80 border-b border-stone-200">
        <div className="relative w-full aspect-[18/12.6] rounded-lg border border-stone-300 bg-emerald-100/70 overflow-hidden">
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
                  if (locked) onRequestUnlock();
                  else onTravelToZone(z.id);
                }}
                title={`${z.label}${locked ? ' (Bloqueado Nível 3+)' : ' — Clique para ir'}`}
                style={{
                  left,
                  top,
                  width,
                  height,
                  backgroundColor: locked ? '#e2e8f0' : z.groundColor,
                  borderColor: locked ? '#94a3b8' : z.accentColor,
                }}
                className="absolute border rounded-[4px] p-0.5 text-left hover:brightness-95 cursor-pointer flex items-start justify-between overflow-hidden"
              >
                <span className="text-[8px] font-extrabold text-stone-900 leading-none truncate">
                  {SHORT_ZONE_NAMES[z.id]}
                </span>
                {locked && <Lock className="w-2 h-2 text-amber-700 shrink-0" />}
              </button>
            );
          })}

          {/* Road */}
          <div
            style={{ left: '26%', top: '26%', width: '48%', height: '5%' }}
            className="pointer-events-none absolute rounded bg-stone-400/75"
          />

          {/* Landmarks */}
          {MINI_LANDMARKS.map((lm) => (
            <div
              key={lm.label}
              title={lm.label}
              style={{ left: `${(lm.x / 1800) * 100}%`, top: `${(lm.y / 1260) * 100}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            >
              <span className={`block w-1.5 h-1.5 rounded-full ${lm.color} ring-1 ring-white`} />
            </div>
          ))}

          {/* Live Online Players */}
          {communityPlayers.map((p) => {
            const isMe = p.uid === user.uid;
            return (
              <div
                key={p.uid}
                title={isMe ? 'Você' : p.displayName}
                style={{ left: `${(p.x / 1800) * 100}%`, top: `${(p.y / 1260) * 100}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10"
              >
                <span
                  className={`block rounded-full ring-1 ring-white shadow ${
                    isMe ? 'w-2.5 h-2.5 bg-emerald-600' : 'w-2 h-2 bg-blue-600'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Miniature Action Bar */}
      <div className="p-1.5 flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={onEnableOverview3D}
          className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white hover:bg-stone-50 px-1.5 py-1 text-[10px] font-bold text-stone-800 cursor-pointer"
          title="Ver mapa completo na câmera 3D"
        >
          <Eye className="w-3 h-3 text-emerald-700" />
          <span>Ver 3D</span>
        </button>
        <button
          type="button"
          onClick={onOpenFullMap}
          className="inline-flex items-center gap-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white px-2 py-1 text-[10px] font-bold cursor-pointer"
          title="Abrir mapa completo ampliado"
        >
          <Maximize2 className="w-2.5 h-2.5" />
          <span>Ampliar</span>
        </button>
      </div>
    </div>
  );
};
