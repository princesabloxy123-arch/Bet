import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Flag, Medal, Sparkles, Swords, Trophy, Zap } from 'lucide-react';
import { PetCompanion, PET_SPECIES_INFO, UserProfile, VillagePresence } from '../types/game';

interface ArenaDisputeModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  pet: PetCompanion;
  communityPlayers: VillagePresence[];
  onCompleteDispute: (result: {
    won: boolean;
    coins: number;
    xp: number;
    scoreDelta: number;
    summary: string;
  }) => Promise<void>;
}

export const ArenaDisputeModal: React.FC<ArenaDisputeModalProps> = ({
  open,
  onClose,
  user,
  pet,
  communityPlayers,
  onCompleteDispute,
}) => {
  const [tab, setTab] = useState<'race' | 'agility' | 'ranking'>('race');

  // Race state
  const [raceRunning, setRaceRunning] = useState(false);
  const [raceFinished, setRaceFinished] = useState<{ won: boolean; place: number; summary: string } | null>(null);
  const [lanes, setLanes] = useState({ player: 0, rival1: 0, rival2: 0 });
  const lanesRef = useRef({ player: 0, rival1: 0, rival2: 0 });

  // Agility target challenge state
  const [agilityRunning, setAgilityRunning] = useState(false);
  const [agilityTimeLeft, setAgilityTimeLeft] = useState(10);
  const [agilityHits, setAgilityHits] = useState(0);
  const [targetPos, setTargetPos] = useState({ x: 45, y: 45 });
  const [agilityResult, setAgilityResult] = useState<string | null>(null);

  const hasAgilityPark = (user.builtStructures ?? []).includes('parque_pet');

  useEffect(() => {
    if (!open) {
      setRaceRunning(false);
      setAgilityRunning(false);
    }
  }, [open]);

  // Race simulation loop
  useEffect(() => {
    if (!raceRunning) return;
    const id = window.setInterval(() => {
      const next = {
        player: Math.min(100, lanesRef.current.player + 0.8 + (hasAgilityPark ? 0.35 : 0)),
        rival1: Math.min(100, lanesRef.current.rival1 + 1.15 + Math.random() * 0.9),
        rival2: Math.min(100, lanesRef.current.rival2 + 0.95 + Math.random() * 0.85),
      };
      lanesRef.current = next;
      setLanes(next);

      if (next.player >= 100 || next.rival1 >= 100 || next.rival2 >= 100) {
        window.clearInterval(id);
        setRaceRunning(false);
        const scores = [
          { who: 'player', val: next.player },
          { who: 'rival1', val: next.rival1 },
          { who: 'rival2', val: next.rival2 },
        ].sort((a, b) => b.val - a.val);
        const place = scores.findIndex((s) => s.who === 'player') + 1;
        const won = place === 1;
        const summary = won
          ? `1º lugar na Corrida dos Bichinhos! +30 moedas e +35 XP.`
          : `${place}º lugar na Corrida! +12 moedas e +15 XP de participação.`;
        setRaceFinished({ won, place, summary });
        void onCompleteDispute({
          won,
          coins: won ? 30 : 12,
          xp: won ? 35 : 15,
          scoreDelta: won ? 100 : 35,
          summary,
        });
      }
    }, 90);
    return () => window.clearInterval(id);
  }, [raceRunning, hasAgilityPark, onCompleteDispute]);

  // Agility timer loop
  useEffect(() => {
    if (!agilityRunning) return;
    const id = window.setInterval(() => {
      setAgilityTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setAgilityRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [agilityRunning]);

  // Trigger agility completion when timer hits 0
  useEffect(() => {
    if (!agilityRunning && agilityTimeLeft === 0 && agilityResult === null) {
      const targetGoal = hasAgilityPark ? 5 : 6;
      const won = agilityHits >= targetGoal;
      const summary = won
        ? `Você acertou ${agilityHits} estrelas! Vitória na Agilidade (+25 moedas, +30 XP).`
        : `Você acertou ${agilityHits}/${targetGoal} estrelas. Ganhou +10 moedas e +12 XP!`;
      setAgilityResult(summary);
      void onCompleteDispute({
        won,
        coins: won ? 25 : 10,
        xp: won ? 30 : 12,
        scoreDelta: won ? 80 : 25,
        summary,
      });
    }
  }, [agilityRunning, agilityTimeLeft, agilityHits, agilityResult, hasAgilityPark, onCompleteDispute]);

  if (!open) return null;

  const startRace = () => {
    const startLanes = { player: 4, rival1: 0, rival2: 0 };
    lanesRef.current = startLanes;
    setLanes(startLanes);
    setRaceFinished(null);
    setRaceRunning(true);
  };

  const boostPlayerPet = () => {
    if (!raceRunning) return;
    const energyFactor = pet.energy >= 50 ? 5.5 : 3.8;
    const bonus = hasAgilityPark ? 1.8 : 0;
    const next = {
      ...lanesRef.current,
      player: Math.min(100, lanesRef.current.player + energyFactor + bonus),
    };
    lanesRef.current = next;
    setLanes(next);
  };

  const startAgility = () => {
    setAgilityHits(0);
    setAgilityTimeLeft(10);
    setAgilityResult(null);
    setTargetPos({ x: 20 + Math.random() * 60, y: 20 + Math.random() * 60 });
    setAgilityRunning(true);
  };

  const hitAgilityTarget = () => {
    if (!agilityRunning) return;
    setAgilityHits((h) => h + 1);
    setTargetPos({ x: 12 + Math.random() * 76, y: 15 + Math.random() * 70 });
  };

  const sortedCommunity = [...communityPlayers].sort((a, b) => b.level - a.level);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2.5">
            <Swords className="w-6 h-6 text-rose-600 shrink-0" />
            <div>
              <h2 className="text-xl font-bold font-display">Arena de Disputas da Vila</h2>
              <p className="text-xs text-stone-600">
                Dispute corridas e provas de agilidade com {pet.name} para ganhar moedas, XP e subir no placar.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-800 font-num">
              {user.arenaWins ?? 0} vitórias · {user.arenaScore ?? 0} pts
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar</span>
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 rounded-xl bg-stone-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('race')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 cursor-pointer ${
              tab === 'race' ? 'bg-white text-rose-700 shadow-sm' : 'text-stone-600'
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Corrida</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('agility')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 cursor-pointer ${
              tab === 'agility' ? 'bg-white text-amber-700 shadow-sm' : 'text-stone-600'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Agilidade</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('ranking')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 cursor-pointer ${
              tab === 'ranking' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-600'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Placar</span>
          </button>
        </div>

        {tab === 'race' && (
          <div className="space-y-4">
            {hasAgilityPark && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                Bônus do Parque de Agilidade ativo: seu bichinho larga com impulso extra!
              </div>
            )}

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-4">
              {[
                { label: `${pet.name} (Seu ${PET_SPECIES_INFO[pet.species].label})`, pct: lanes.player, bar: 'bg-emerald-600' },
                { label: 'Relâmpago (Desafiante da Praça)', pct: lanes.rival1, bar: 'bg-rose-500' },
                { label: 'Pipoca (Desafiante da Fazenda)', pct: lanes.rival2, bar: 'bg-amber-500' },
              ].map((lane) => (
                <div key={lane.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-stone-800">
                    <span>{lane.label}</span>
                    <span className="font-num">{Math.round(lane.pct)}%</span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-stone-200 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 ${lane.bar}`}
                      style={{ width: `${lane.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {raceFinished && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-900">
                {raceFinished.summary}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {!raceRunning ? (
                <button
                  type="button"
                  onClick={startRace}
                  className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
                >
                  {raceFinished ? 'Correr Novamente' : 'Iniciar Corrida'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={boostPlayerPet}
                  className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white py-3 text-sm font-extrabold cursor-pointer shadow-md"
                >
                  CLIQUE RÁPIDO PARA CORRER! ({pet.name})
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'agility' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-stone-700">
              <span className="font-num">Tempo: {agilityTimeLeft}s</span>
              <span className="font-num">
                Estrelas coletadas: {agilityHits} / {hasAgilityPark ? 5 : 6}
              </span>
            </div>

            <div className="relative h-56 w-full rounded-xl border border-stone-200 bg-gradient-to-br from-amber-50 to-emerald-50 overflow-hidden">
              {agilityRunning ? (
                <button
                  type="button"
                  onClick={hitAgilityTarget}
                  style={{ left: `${targetPos.x}%`, top: `${targetPos.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-amber-500 hover:bg-amber-600 text-white shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-90"
                  aria-label="Pegar estrela"
                >
                  <Sparkles className="w-6 h-6" />
                </button>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-2">
                  <p className="text-sm font-bold text-stone-800">
                    {agilityResult || `Toque nas estrelas antes do tempo acabar para vencer a disputa!`}
                  </p>
                  <button
                    type="button"
                    onClick={startAgility}
                    className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
                  >
                    {agilityResult ? 'Disputar Novamente' : 'Começar Prova de Agilidade'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'ranking' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Medal className="w-5 h-5 text-emerald-700" />
                <div>
                  <p className="text-xs font-bold text-emerald-900">Seu Desempenho na Arena</p>
                  <p className="text-xs text-emerald-700">
                    {user.displayName} · {pet.name} (Nível {user.level})
                  </p>
                </div>
              </div>
              <div className="text-right font-num">
                <p className="text-sm font-extrabold text-emerald-900">{user.arenaWins ?? 0} vitórias</p>
                <p className="text-xs font-semibold text-emerald-700">{user.arenaScore ?? 0} pontos</p>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 divide-y divide-stone-200">
              {sortedCommunity.map((p, idx) => (
                <div key={p.uid} className="flex items-center justify-between px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-num font-bold text-stone-500 w-5">#{idx + 1}</span>
                    <div>
                      <p className="font-bold text-stone-900">{p.displayName}</p>
                      <p className="text-stone-500">Bichinho: {p.petName}</p>
                    </div>
                  </div>
                  <span className="font-num font-bold text-emerald-800">Nível {p.level}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
