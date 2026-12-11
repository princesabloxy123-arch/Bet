import React from 'react';
import { ArrowLeft, Trophy, Lock, CheckCircle2, MapPin } from 'lucide-react';
import { CHALLENGES, ChallengeDef, PetCompanion, UserProfile, xpNeededForNextLevel } from '../types/game';

interface ChallengesModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  pet: PetCompanion;
  onClaimReward: (challenge: ChallengeDef) => Promise<void>;
  onOpenPayment: () => void;
}

export const ChallengesModal: React.FC<ChallengesModalProps> = ({
  open,
  onClose,
  user,
  pet,
  onClaimReward,
  onOpenPayment,
}) => {
  if (!open) return null;

  const needed = xpNeededForNextLevel(user.level);
  const xpPct = Math.min(100, Math.round((user.xp / needed) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <h2 className="text-xl font-bold font-display">Desafios, Níveis e Recompensas</h2>
              <p className="text-xs text-stone-500">
                Conclua missões para ganhar XP, moedas e avançar para o próximo nível.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar</span>
          </button>
        </div>

        {/* Level Progress Header */}
        <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 space-y-2">
          <div className="flex items-center justify-between text-sm font-bold">
            <span className="font-num">Nível Atual: {user.level}</span>
            <span className="font-num text-emerald-700">
              {user.xp} / {needed} XP
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-stone-200 overflow-hidden">
            <div
              className="h-full bg-emerald-700 transition-all"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span>Moedas acumuladas: <strong className="font-num">{user.coins}</strong></span>
            <span>
              Mapa pós-Nível 3:{' '}
              <strong className={user.mapExpansionUnlocked ? 'text-emerald-700' : 'text-amber-700'}>
                {user.mapExpansionUnlocked ? 'Implementado no login' : 'Aguardando pagamento'}
              </strong>
            </span>
          </div>
        </div>

        {/* Level 3 Map Expansion Gate Notice */}
        {!user.mapExpansionUnlocked && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 leading-relaxed">
                <p className="font-bold">Expansão do Mapa após o Nível 3</p>
                <p>
                  Ao atingir o Nível 3, é necessário realizar o pagamento para que o Administrador implemente os novos mapas da plataforma (Vale das Flores, Praia e Reserva Mágica) no seu login.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPayment();
              }}
              className="shrink-0 rounded-lg bg-amber-700 hover:bg-amber-800 text-white px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Liberar Mapa
            </button>
          </div>
        )}

        {/* Challenges List */}
        <div className="space-y-2.5">
          {CHALLENGES.map((ch) => {
            const alreadyClaimed = user.completedChallenges.includes(ch.id);
            const ready = ch.checkCompleted(user, pet);
            return (
              <div
                key={ch.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-stone-200 p-4 bg-white"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                    <span>{ch.title}</span>
                    <span className="text-xs font-medium text-stone-500">· {ch.progressText(user, pet)}</span>
                  </div>
                  <p className="text-xs text-stone-600">{ch.description}</p>
                  <p className="text-xs font-medium text-emerald-800 font-num">
                    Recompensa: +{ch.rewardXp} XP · +{ch.rewardCoins} moedas · Troféu {ch.rewardBadge}
                  </p>
                </div>

                {alreadyClaimed ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    Resgatado
                  </span>
                ) : ready ? (
                  <button
                    type="button"
                    onClick={() => void onClaimReward(ch)}
                    className="shrink-0 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Resgatar Recompensa
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 shrink-0">
                    <Lock className="w-3.5 h-3.5" />
                    Em andamento
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
