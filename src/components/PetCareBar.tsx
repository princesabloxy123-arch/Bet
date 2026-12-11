import React, { useState } from 'react';
import {
  Lock,
  Utensils,
  Droplets,
  Sparkles,
  CircleDot,
  Shirt,
  HeartPulse,
  Crown,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import {
  CARE_TOOLS,
  CareTool,
  OUTFIT_INFO,
  PET_SPECIES_INFO,
  PetCompanion,
  PetOutfit,
  STAGE_LABELS,
} from '../types/game';

interface PetCareBarProps {
  pet: PetCompanion;
  advancedUnlocked: boolean;
  onUseTool: (tool: CareTool) => void;
  onChangeOutfit: (outfit: PetOutfit) => void;
  onRequestAdvancedUnlock: () => void;
  onOpenShowcase: () => void;
}

const TOOL_ICON_MAP: Record<string, React.ReactNode> = {
  basic_food: <Utensils className="w-4 h-4 shrink-0" />,
  basic_water: <Droplets className="w-4 h-4 shrink-0" />,
  basic_brush: <Sparkles className="w-4 h-4 shrink-0" />,
  basic_ball: <CircleDot className="w-4 h-4 shrink-0" />,
  adv_gourmet: <Crown className="w-4 h-4 shrink-0" />,
  adv_outfit: <Shirt className="w-4 h-4 shrink-0" />,
  adv_spa: <Sparkles className="w-4 h-4 shrink-0" />,
  adv_vet: <HeartPulse className="w-4 h-4 shrink-0" />,
};

export const PetCareBar: React.FC<PetCareBarProps> = ({
  pet,
  advancedUnlocked,
  onUseTool,
  onChangeOutfit,
  onRequestAdvancedUnlock,
  onOpenShowcase,
}) => {
  const [showOutfitPicker, setShowOutfitPicker] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const speciesInfo = PET_SPECIES_INFO[pet.species];
  const basicTools = CARE_TOOLS.filter((t) => !t.advanced);
  const advancedTools = CARE_TOOLS.filter((t) => t.advanced);

  const handleToolClick = (tool: CareTool) => {
    if (tool.advanced && !advancedUnlocked) {
      onRequestAdvancedUnlock();
      return;
    }
    if (tool.id === 'adv_outfit') {
      setShowOutfitPicker((v) => !v);
      return;
    }
    onUseTool(tool);
  };

  return (
    <div className="pointer-events-auto relative mx-auto w-full max-w-5xl rounded-t-2xl sm:rounded-2xl bg-white/95 border border-stone-200 shadow-lg px-4 py-3 text-stone-900">
      {/* Outfit Picker Popover (Advanced Mode) */}
      {showOutfitPicker && advancedUnlocked && (
        <div className="absolute bottom-full right-4 mb-2 w-72 rounded-xl bg-white border border-stone-200 shadow-xl p-3.5 z-30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-stone-900">Roupas do Modo Avançado</span>
            <button
              type="button"
              onClick={() => setShowOutfitPicker(false)}
              className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {(Object.keys(OUTFIT_INFO) as PetOutfit[]).map((key) => {
              const info = OUTFIT_INFO[key];
              const active = pet.outfit === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onChangeOutfit(key);
                    setShowOutfitPicker(false);
                  }}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                    active ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: info.color }} />
                    {info.label}
                  </span>
                  {active && <span className="text-emerald-700">Em uso</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Header Row with Pet Info & Collapse */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src={speciesInfo.portrait}
            alt={pet.name}
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-xl object-cover border border-stone-200 bg-amber-50 shrink-0"
          />
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
              <span className="font-display">{pet.name}</span>
              <span className="text-stone-400" aria-hidden="true">·</span>
              <span className="text-xs font-medium text-emerald-800">
                Fase {STAGE_LABELS[pet.stage]} ({pet.growthProgress}%)
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-stone-600 font-num">
              <span>Fome {pet.hunger}%</span>
              <span>Alegria {pet.happiness}%</span>
              <span>Higiene {pet.hygiene}%</span>
              <span>Energia {pet.energy}%</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
        >
          {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          <span>{collapsed ? 'Mostrar Ferramentas' : 'Minimizar'}</span>
        </button>
      </div>

      {!collapsed && (
        <div className="mt-3 pt-3 border-t border-stone-200 grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Basic Tools */}
          <div>
            <p className="text-xs font-semibold text-stone-500 mb-1.5">Ferramentas Básicas</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {basicTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleToolClick(tool)}
                  title={tool.description}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-emerald-50 hover:border-emerald-300 px-2.5 py-2 text-xs font-semibold text-stone-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {TOOL_ICON_MAP[tool.id]}
                  <span className="truncate">{tool.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Advanced Tools (Paid + Admin Unlocked) */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <p className="text-xs font-semibold text-amber-800">
                Modo Avançado {advancedUnlocked ? '(Liberado no seu login)' : '(Clique para desbloquear)'}
              </p>
              <button
                type="button"
                onClick={onOpenShowcase}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:text-emerald-900 underline cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3" />
                <span>Ver Exemplo 3D</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {advancedTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleToolClick(tool)}
                  title={tool.description}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    advancedUnlocked
                      ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950'
                      : 'border-stone-200 bg-stone-100 hover:bg-amber-50 text-stone-600'
                  }`}
                >
                  {advancedUnlocked ? TOOL_ICON_MAP[tool.id] : <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                  <span className="truncate">{tool.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
