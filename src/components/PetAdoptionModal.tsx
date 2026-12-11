import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  AVATAR_MODELS,
  AvatarModel,
  PET_SPECIES_INFO,
  PetSpecies,
} from '../types/game';

interface PetAdoptionModalProps {
  defaultName: string;
  onBack: () => Promise<void>;
  onComplete: (data: {
    displayName: string;
    avatarModel: AvatarModel;
    petName: string;
    petSpecies: PetSpecies;
  }) => Promise<void>;
}

const SPECIES_LIST: PetSpecies[] = ['puppy', 'kitten', 'bunny', 'calf'];

export const PetAdoptionModal: React.FC<PetAdoptionModalProps> = ({ defaultName, onBack, onComplete }) => {
  const [displayName, setDisplayName] = useState(defaultName.slice(0, 24) || 'Pequeno Amigo');
  const [avatarModel, setAvatarModel] = useState<AvatarModel>('fazendeiro');
  const [petSpecies, setPetSpecies] = useState<PetSpecies>('puppy');
  const [petName, setPetName] = useState('Pipoca');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanPet = petName.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Seu apelido na vila precisa ter pelo menos 2 letras.');
      return;
    }
    if (cleanPet.length < 1) {
      setErrorMsg('Escolha um nome para o seu bichinho.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onComplete({
        displayName: cleanName.slice(0, 40),
        avatarModel,
        petName: cleanPet.slice(0, 32),
        petSpecies,
      });
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Não foi possível salvar seu bichinho agora. Verifique sua conexão ou tente novamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex items-center justify-center p-4 sm:p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl rounded-2xl bg-white border border-stone-200 shadow-lg p-6 sm:p-8 space-y-6 text-stone-900"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-stone-900">
            Bem-vindo à Vila dos Bichinhos
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Escolha seu personagem na comunidade e adote seu primeiro bichinho de animação.
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Player Profile & Avatar Model */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5" htmlFor="child-name">
                Seu apelido na vila
              </label>
              <input
                id="child-name"
                type="text"
                required
                minLength={2}
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-stone-700 mb-2">
                Escolha o modelo do seu personagem
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {AVATAR_MODELS.map((m) => {
                  const selected = avatarModel === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAvatarModel(m.id)}
                      className={`text-left rounded-xl border p-2.5 transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-700 bg-emerald-50'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-5 h-5 rounded-full shrink-0 border border-black/15"
                            style={{ backgroundColor: m.shirtColor }}
                          />
                          <span className="text-sm font-semibold text-stone-900 truncate">{m.label}</span>
                        </div>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            m.gender === 'feminino'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {m.gender === 'feminino' ? 'Fem.' : 'Masc.'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-500 line-clamp-1">{m.roleDesc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pet Companion Picker */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5" htmlFor="pet-name">
                Nome do seu bichinho
              </label>
              <input
                id="pet-name"
                type="text"
                required
                minLength={1}
                maxLength={32}
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-stone-700 mb-2">
                Escolha seu bichinho de animação
              </p>
              <div className="grid grid-cols-2 gap-3">
                {SPECIES_LIST.map((sp) => {
                  const info = PET_SPECIES_INFO[sp];
                  const selected = petSpecies === sp;
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setPetSpecies(sp)}
                      className={`rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      }`}
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-lg bg-amber-50">
                        <img
                          src={info.portrait}
                          alt={info.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="mt-2 text-sm font-bold text-stone-900">{info.label}</p>
                      <p className="text-xs text-stone-500 truncate">Ama: {info.favoriteFood}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-200">
          <button
            type="button"
            onClick={() => void onBack()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 px-4 py-3 text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Voltar</span>
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white px-6 py-3 text-sm font-bold cursor-pointer"
          >
            {submitting ? 'Preparando sua casa na vila...' : 'Entrar na Comunidade'}
          </button>
        </div>
      </form>
    </div>
  );
};
