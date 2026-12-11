import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  CookingPot,
  Hammer,
  Home,
  ShoppingBag,
  Sprout,
  Utensils,
} from 'lucide-react';
import {
  BUILD_STRUCTURES,
  HOUSE_TIERS,
  PetCompanion,
  StructureDef,
  UserProfile,
} from '../types/game';

interface HouseFoodModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  pet: PetCompanion;
  onUpgradeHouse: (nextTier: number, cost: number) => Promise<void>;
  onBuildStructure: (structureId: StructureDef['id'], cost: number) => Promise<void>;
  onPlantCrop: () => Promise<void>;
  onHarvestCrop: () => Promise<void>;
  onCookFood: () => Promise<void>;
  onServeFood: () => Promise<void>;
  onSellFood: () => Promise<void>;
}

export const HouseFoodModal: React.FC<HouseFoodModalProps> = ({
  open,
  onClose,
  user,
  pet,
  onUpgradeHouse,
  onBuildStructure,
  onPlantCrop,
  onHarvestCrop,
  onCookFood,
  onServeFood,
  onSellFood,
}) => {
  const [tab, setTab] = useState<'house' | 'food'>('house');
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const houseTier = user.houseTier ?? 0;
  const currentHouse = HOUSE_TIERS[houseTier] || HOUSE_TIERS[0];
  const nextHouse = HOUSE_TIERS[houseTier + 1] || null;
  const built = user.builtStructures ?? [];

  const ingredientsCount = user.ingredientsCount ?? 0;
  const cookedFoodCount = user.cookedFoodCount ?? 0;
  const cropReadyAt = user.cropReadyAt ?? 0;

  const hasCropPlanted = cropReadyAt > 0;
  const cropReady = hasCropPlanted && now >= cropReadyAt;
  const cropRemainingSec = hasCropPlanted && now < cropReadyAt ? Math.ceil((cropReadyAt - now) / 1000) : 0;

  const runAction = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2.5">
            <Home className="w-6 h-6 text-amber-700 shrink-0" />
            <div>
              <h2 className="text-xl font-bold font-display">Casa, Construções e Comida</h2>
              <p className="text-xs text-stone-600">
                Adquira sua casa, construa melhorias na fazenda e prepare refeições para {pet.name}.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-800 font-num">
              <Coins className="w-3.5 h-3.5" />
              <span>{user.coins} moedas</span>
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

        {/* Section Switcher */}
        <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('house')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 cursor-pointer transition-colors ${
              tab === 'house' ? 'bg-white text-amber-800 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>Casa e Construções</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('food')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 cursor-pointer transition-colors ${
              tab === 'food' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <CookingPot className="w-3.5 h-3.5" />
            <span>Processos de Comida</span>
          </button>
        </div>

        {tab === 'house' ? (
          <div className="space-y-5">
            {/* House Ownership & Upgrade Card */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Sua Moradia Atual (Nível {houseTier}/3)
                </p>
                <h3 className="text-base font-bold font-display text-stone-900">{currentHouse.name}</h3>
                <p className="text-xs text-stone-700">{currentHouse.description}</p>
              </div>

              {nextHouse ? (
                <button
                  type="button"
                  disabled={busy || user.coins < nextHouse.cost}
                  onClick={() => void runAction(() => onUpgradeHouse(nextHouse.tier, nextHouse.cost))}
                  className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    user.coins >= nextHouse.cost
                      ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
                      : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {houseTier === 0 ? 'Adquirir' : 'Evoluir para'} {nextHouse.name} · {nextHouse.cost} moedas
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 shrink-0">
                  <Check className="w-4 h-4" />
                  <span>Casa no Nível Máximo!</span>
                </div>
              )}
            </div>

            {/* Farm Structures */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-stone-900">Construções da Fazenda</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BUILD_STRUCTURES.map((st) => {
                  const isBuilt = built.includes(st.id);
                  const canAfford = user.coins >= st.cost;
                  return (
                    <div
                      key={st.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        isBuilt ? 'border-emerald-200 bg-emerald-50/50' : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-stone-900">{st.name}</h4>
                          <span className="text-xs font-bold font-num text-amber-700">
                            {isBuilt ? 'Ativa' : `${st.cost} moedas`}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-stone-600 leading-relaxed">{st.benefit}</p>
                      </div>

                      {isBuilt ? (
                        <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <Check className="w-4 h-4" />
                          <span>Construído no seu terreno</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || !canAfford}
                          onClick={() => void runAction(() => onBuildStructure(st.id, st.cost))}
                          className={`rounded-lg py-2 px-3 text-xs font-bold cursor-pointer transition-colors ${
                            canAfford
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {canAfford ? `Construir (${st.cost} moedas)` : `Faltam ${st.cost - user.coins} moedas`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Inventory Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <p className="text-xs text-stone-500">Ingredientes Frescos</p>
                <p className="mt-1 text-2xl font-extrabold font-num text-emerald-800">{ingredientsCount}</p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <p className="text-xs text-stone-500">Comidas Prontas</p>
                <p className="mt-1 text-2xl font-extrabold font-num text-amber-700">{cookedFoodCount}</p>
              </div>
            </div>

            {/* 4-Step Food Production Pipeline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Step 1: Plant */}
              <div className="rounded-xl border border-stone-200 p-4 space-y-3 bg-white">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <Sprout className="w-4 h-4" />
                  <span>1. Plantar Sementes</span>
                </div>
                <p className="text-xs text-stone-600">
                  Plante legumes na sua horta. Levam 10 segundos para crescer e ficar prontos para colher.
                </p>
                <button
                  type="button"
                  disabled={busy || hasCropPlanted}
                  onClick={() => void runAction(onPlantCrop)}
                  className={`w-full rounded-lg py-2 px-3 text-xs font-bold cursor-pointer ${
                    !hasCropPlanted
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      : 'bg-stone-100 text-stone-600 cursor-not-allowed'
                  }`}
                >
                  {!hasCropPlanted
                    ? 'Plantar na Horta'
                    : cropReady
                    ? 'Pronto para colher!'
                    : `Crescendo... ${cropRemainingSec}s`}
                </button>
              </div>

              {/* Step 2: Harvest */}
              <div className="rounded-xl border border-stone-200 p-4 space-y-3 bg-white">
                <div className="flex items-center gap-2 text-amber-700 font-bold text-sm">
                  <Sprout className="w-4 h-4" />
                  <span>2. Colher Ingredientes</span>
                </div>
                <p className="text-xs text-stone-600">
                  Rende {built.includes('horta') ? '3 ingredientes (bônus Horta)' : '2 ingredientes'}
                  {built.includes('galinheiro') ? ' + 10 moedas (Galinheiro)' : ''}.
                </p>
                <button
                  type="button"
                  disabled={busy || !cropReady}
                  onClick={() => void runAction(onHarvestCrop)}
                  className={`w-full rounded-lg py-2 px-3 text-xs font-bold cursor-pointer ${
                    cropReady
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {cropReady ? 'Colher Agora' : 'Plante e aguarde crescer'}
                </button>
              </div>

              {/* Step 3: Cook */}
              <div className="rounded-xl border border-stone-200 p-4 space-y-3 bg-white">
                <div className="flex items-center gap-2 text-orange-700 font-bold text-sm">
                  <CookingPot className="w-4 h-4" />
                  <span>3. Preparar Comida Caseira</span>
                </div>
                <p className="text-xs text-stone-600">
                  Usa 2 ingredientes para fazer 1 prato nutritivo (+{built.includes('cozinha') ? '22' : '12'} XP e +8 moedas).
                </p>
                <button
                  type="button"
                  disabled={busy || ingredientsCount < 2}
                  onClick={() => void runAction(onCookFood)}
                  className={`w-full rounded-lg py-2 px-3 text-xs font-bold cursor-pointer ${
                    ingredientsCount >= 2
                      ? 'bg-orange-600 hover:bg-orange-700 text-white'
                      : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  {ingredientsCount >= 2 ? 'Cozinhar Prato (-2 ingredientes)' : 'Precisa de 2 ingredientes'}
                </button>
              </div>

              {/* Step 4: Feed or Sell */}
              <div className="rounded-xl border border-stone-200 p-4 space-y-3 bg-white">
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                  <Utensils className="w-4 h-4 text-emerald-700" />
                  <span>4. Servir ou Vender na Praça</span>
                </div>
                <p className="text-xs text-stone-600">
                  Alimente {pet.name} (+35 Fome, +20 Crescer, +25 XP) ou venda na praça por +22 moedas.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busy || cookedFoodCount < 1}
                    onClick={() => void runAction(onServeFood)}
                    className={`rounded-lg py-2 px-2 text-xs font-bold cursor-pointer ${
                      cookedFoodCount >= 1
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    Servir Pet
                  </button>
                  <button
                    type="button"
                    disabled={busy || cookedFoodCount < 1}
                    onClick={() => void runAction(onSellFood)}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 px-2 text-xs font-bold cursor-pointer ${
                      cookedFoodCount >= 1
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Vender (+22)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
