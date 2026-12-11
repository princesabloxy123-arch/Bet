export type AvatarModel =
  | 'fazendeiro'
  | 'jardineira'
  | 'veterinaria'
  | 'aventureiro'
  | 'chef'
  | 'artista';

export type PetSpecies = 'puppy' | 'kitten' | 'bunny' | 'calf';
export type PetStage = 'bebe' | 'jovem' | 'adulto';
export type PetOutfit = 'padrao' | 'chapeu_palha' | 'capa_super' | 'jaqueta_pop' | 'coroa_real';
export type ZoneId = 'fazenda' | 'cidade' | 'vale' | 'praia' | 'reserva';
export type PlanType = 'advanced_tools' | 'map_expansion' | 'full_bundle';
export type PaymentMethod = 'pix' | 'cartao' | 'comprovante';

export const ADMIN_EMAIL = 'jesusraimundofilho@gmail.com';
export const ADMIN_PIX_CPF = '330.048.558.44';
export const ADMIN_WHATSAPP = '5596981153517';
export const ADMIN_WHATSAPP_DISPLAY = '(96) 98115-3517';

export const GAME_IMAGES = {
  backdrop: '/src/assets/images/village_farm_backdrop_1797021460203.jpg',
  puppy: '/src/assets/images/pet_puppy_portrait_1797021459885.jpg',
  kitten: '/src/assets/images/pet_kitten_portrait_1797021461521.jpg',
  bunny: '/src/assets/images/pet_bunny_portrait_1797021459820.jpg',
  calf: '/src/assets/images/pet_calf_portrait_1797021459732.jpg',
} as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  avatarModel: AvatarModel;
  level: number;
  xp: number;
  coins: number;
  advancedToolsUnlocked: boolean;
  mapExpansionUnlocked: boolean;
  completedChallenges: string[];
  careActionsCount: number;
  chatMessagesCount: number;
  farmVisitsCount: number;
  houseTier?: number;
  builtStructures?: string[];
  ingredientsCount?: number;
  cookedFoodCount?: number;
  cropReadyAt?: number;
  arenaWins?: number;
  arenaScore?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PetCompanion {
  id: string;
  ownerId: string;
  name: string;
  species: PetSpecies;
  stage: PetStage;
  outfit: PetOutfit;
  lastFedFood: string;
  hunger: number;
  happiness: number;
  hygiene: number;
  energy: number;
  growthProgress: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VillagePresence {
  uid: string;
  displayName: string;
  avatarModel: AvatarModel;
  petSpecies: PetSpecies;
  petName: string;
  petStage: PetStage;
  petOutfit: PetOutfit;
  zone: ZoneId;
  x: number;
  y: number;
  level: number;
  updatedAt?: unknown;
}

export interface CommunityMessage {
  id: string;
  senderUid: string;
  senderName: string;
  avatarModel: AvatarModel;
  zone: ZoneId;
  text: string;
  createdAt?: unknown;
}

export interface PaymentRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planType: PlanType;
  planLabel: string;
  amountBrl: number;
  paymentMethod: PaymentMethod;
  payerName: string;
  receiptNote: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const AVATAR_MODELS: {
  id: AvatarModel;
  label: string;
  gender: 'feminino' | 'masculino';
  shirtColor: string;
  hatColor: string;
  roleDesc: string;
}[] = [
  { id: 'fazendeiro', label: 'Fazendeiro (Masc.)', gender: 'masculino', shirtColor: '#15803d', hatColor: '#d97706', roleDesc: 'Cuida da horta e do celeiro' },
  { id: 'jardineira', label: 'Jardineira (Fem.)', gender: 'feminino', shirtColor: '#0f766e', hatColor: '#f59e0b', roleDesc: 'Cultiva flores e frutas' },
  { id: 'veterinaria', label: 'Veterinária (Fem.)', gender: 'feminino', shirtColor: '#0284c7', hatColor: '#f8fafc', roleDesc: 'Cuida da saúde dos bichinhos' },
  { id: 'aventureiro', label: 'Aventureiro (Masc.)', gender: 'masculino', shirtColor: '#b45309', hatColor: '#78350f', roleDesc: 'Explora trilhas e mapas' },
  { id: 'chef', label: 'Chef da Vila (Masc.)', gender: 'masculino', shirtColor: '#dc2626', hatColor: '#ffffff', roleDesc: 'Prepara lanches nutritivos' },
  { id: 'artista', label: 'Artista (Fem.)', gender: 'feminino', shirtColor: '#7c3aed', hatColor: '#fbbf24', roleDesc: 'Cria estilos e roupinhas' },
];

export const PET_SPECIES_INFO: Record<
  PetSpecies,
  { label: string; portrait: string; furColor: string; accentColor: string; favoriteFood: string }
> = {
  puppy: {
    label: 'Cachorrinho',
    portrait: GAME_IMAGES.puppy,
    furColor: '#eab308',
    accentColor: '#dc2626',
    favoriteFood: 'Biscoito Dourado',
  },
  kitten: {
    label: 'Gatinho',
    portrait: GAME_IMAGES.kitten,
    furColor: '#f97316',
    accentColor: '#0284c7',
    favoriteFood: 'Sopa de Salmão',
  },
  bunny: {
    label: 'Coelhinho',
    portrait: GAME_IMAGES.bunny,
    furColor: '#d97706',
    accentColor: '#16a34a',
    favoriteFood: 'Salada de Trevo',
  },
  calf: {
    label: 'Bezerrinho',
    portrait: GAME_IMAGES.calf,
    furColor: '#92400e',
    accentColor: '#ec4899',
    favoriteFood: 'Feno Fresco com Mel',
  },
};

export const STAGE_LABELS: Record<PetStage, string> = {
  bebe: 'Bebê',
  jovem: 'Jovem',
  adulto: 'Adulto',
};

export const OUTFIT_INFO: Record<PetOutfit, { label: string; color: string; advancedOnly: boolean }> = {
  padrao: { label: 'Lenço Inicial', color: '#94a3b8', advancedOnly: false },
  chapeu_palha: { label: 'Chapéu da Fazenda', color: '#eab308', advancedOnly: true },
  capa_super: { label: 'Capa de Herói', color: '#dc2626', advancedOnly: true },
  jaqueta_pop: { label: 'Jaqueta Estilosa', color: '#2563eb', advancedOnly: true },
  coroa_real: { label: 'Coroa Dourada', color: '#f59e0b', advancedOnly: true },
};

export interface ZoneInfo {
  id: ZoneId;
  label: string;
  subtitle: string;
  requiresExpansion: boolean;
  minLevel: number;
  bounds: { x: number; y: number; w: number; h: number };
  groundColor: string;
  accentColor: string;
}

export const ZONES: ZoneInfo[] = [
  {
    id: 'fazenda',
    label: 'Fazenda Esperança',
    subtitle: 'Celeiro, horta e animais domésticos',
    requiresExpansion: false,
    minLevel: 1,
    bounds: { x: 40, y: 40, w: 920, h: 640 },
    groundColor: '#d9ead3',
    accentColor: '#15803d',
  },
  {
    id: 'cidade',
    label: 'Praça da Cidade',
    subtitle: 'Comunidade, fonte central e lojas',
    requiresExpansion: false,
    minLevel: 1,
    bounds: { x: 960, y: 40, w: 800, h: 640 },
    groundColor: '#ede8dd',
    accentColor: '#b45309',
  },
  {
    id: 'vale',
    label: 'Vale das Flores',
    subtitle: 'Mapa Expandido (Nível 3+)',
    requiresExpansion: true,
    minLevel: 3,
    bounds: { x: 40, y: 700, w: 580, h: 520 },
    groundColor: '#dcfce7',
    accentColor: '#059669',
  },
  {
    id: 'praia',
    label: 'Praia dos Bichinhos',
    subtitle: 'Mapa Expandido (Nível 3+)',
    requiresExpansion: true,
    minLevel: 3,
    bounds: { x: 640, y: 700, w: 560, h: 520 },
    groundColor: '#fef3c7',
    accentColor: '#0284c7',
  },
  {
    id: 'reserva',
    label: 'Reserva Mágica',
    subtitle: 'Mapa Expandido (Nível 3+)',
    requiresExpansion: true,
    minLevel: 3,
    bounds: { x: 1220, y: 700, w: 540, h: 520 },
    groundColor: '#e0f2fe',
    accentColor: '#7c3aed',
  },
];

export interface CareTool {
  id: string;
  label: string;
  description: string;
  advanced: boolean;
  hungerDelta: number;
  happinessDelta: number;
  hygieneDelta: number;
  energyDelta: number;
  growthDelta: number;
  xpGain: number;
  coinGain: number;
  foodName?: string;
}

export const CARE_TOOLS: CareTool[] = [
  {
    id: 'basic_food',
    label: 'Ração Simples',
    description: 'Alimenta na fase inicial',
    advanced: false,
    hungerDelta: 22,
    happinessDelta: 6,
    hygieneDelta: -2,
    energyDelta: 10,
    growthDelta: 12,
    xpGain: 15,
    coinGain: 5,
    foodName: 'Ração Simples',
  },
  {
    id: 'basic_water',
    label: 'Água Fresca',
    description: 'Hidrata e recupera energia',
    advanced: false,
    hungerDelta: 4,
    happinessDelta: 8,
    hygieneDelta: 6,
    energyDelta: 20,
    growthDelta: 6,
    xpGain: 10,
    coinGain: 4,
  },
  {
    id: 'basic_brush',
    label: 'Escova Básica',
    description: 'Limpa o pelo com carinho',
    advanced: false,
    hungerDelta: 0,
    happinessDelta: 12,
    hygieneDelta: 24,
    energyDelta: 0,
    growthDelta: 8,
    xpGain: 12,
    coinGain: 5,
  },
  {
    id: 'basic_ball',
    label: 'Bolinha',
    description: 'Brinca para deixar feliz',
    advanced: false,
    hungerDelta: -6,
    happinessDelta: 26,
    hygieneDelta: -4,
    energyDelta: -10,
    growthDelta: 14,
    xpGain: 18,
    coinGain: 6,
  },
  {
    id: 'adv_gourmet',
    label: 'Banquete Crescer',
    description: 'Alimento especial pós-crescimento',
    advanced: true,
    hungerDelta: 55,
    happinessDelta: 20,
    hygieneDelta: 0,
    energyDelta: 30,
    growthDelta: 28,
    xpGain: 40,
    coinGain: 15,
    foodName: 'Banquete Nutritivo',
  },
  {
    id: 'adv_outfit',
    label: 'Trocar Roupa',
    description: 'Novas roupas para seu pet crescido',
    advanced: true,
    hungerDelta: 0,
    happinessDelta: 30,
    hygieneDelta: 10,
    energyDelta: 5,
    growthDelta: 16,
    xpGain: 35,
    coinGain: 12,
  },
  {
    id: 'adv_spa',
    label: 'Banho de Espuma',
    description: 'Higiene completa perfumada',
    advanced: true,
    hungerDelta: 0,
    happinessDelta: 28,
    hygieneDelta: 65,
    energyDelta: 15,
    growthDelta: 18,
    xpGain: 35,
    coinGain: 12,
  },
  {
    id: 'adv_vet',
    label: 'Kit Veterinário',
    description: 'Recupera todas as forças rápido',
    advanced: true,
    hungerDelta: 30,
    happinessDelta: 30,
    hygieneDelta: 30,
    energyDelta: 50,
    growthDelta: 34,
    xpGain: 45,
    coinGain: 18,
  },
];

export interface ChallengeDef {
  id: string;
  title: string;
  description: string;
  rewardXp: number;
  rewardCoins: number;
  rewardBadge: string;
  checkCompleted: (user: UserProfile, pet: PetCompanion | null) => boolean;
  progressText: (user: UserProfile, pet: PetCompanion | null) => string;
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'first_care',
    title: 'Primeiro Carinho',
    description: 'Use 3 ferramentas de cuidado no seu bichinho.',
    rewardXp: 50,
    rewardCoins: 30,
    rewardBadge: 'Cuidador Iniciante',
    checkCompleted: (u) => u.careActionsCount >= 3,
    progressText: (u) => `${Math.min(u.careActionsCount, 3)}/3 cuidados`,
  },
  {
    id: 'community_hello',
    title: 'Amigo da Vila',
    description: 'Envie 2 mensagens no chat da comunidade.',
    rewardXp: 60,
    rewardCoins: 35,
    rewardBadge: 'Vizinho Gentil',
    checkCompleted: (u) => u.chatMessagesCount >= 2,
    progressText: (u) => `${Math.min(u.chatMessagesCount, 2)}/2 mensagens`,
  },
  {
    id: 'grow_jovem',
    title: 'Ciclo de Crescimento',
    description: 'Faça seu bichinho crescer até a fase Jovem ou Adulto.',
    rewardXp: 90,
    rewardCoins: 60,
    rewardBadge: 'Mestre do Crescimento',
    checkCompleted: (_u, pet) => !!pet && (pet.stage === 'jovem' || pet.stage === 'adulto'),
    progressText: (_u, pet) => (pet ? `Fase atual: ${STAGE_LABELS[pet.stage]}` : 'Adote um pet'),
  },
  {
    id: 'dedicated_keeper',
    title: 'Guardião da Fazenda',
    description: 'Complete 10 ações de cuidado com ferramentas.',
    rewardXp: 120,
    rewardCoins: 80,
    rewardBadge: 'Estrela da Fazenda',
    checkCompleted: (u) => u.careActionsCount >= 10,
    progressText: (u) => `${Math.min(u.careActionsCount, 10)}/10 cuidados`,
  },
  {
    id: 'reach_level_3',
    title: 'Portal do Nível 3',
    description: 'Alcance o Nível 3 para liberar a expansão de mapa.',
    rewardXp: 100,
    rewardCoins: 100,
    rewardBadge: 'Explorador Nível 3',
    checkCompleted: (u) => u.level >= 3,
    progressText: (u) => `Nível ${u.level}/3`,
  },
];

export const PAYMENT_PLANS: {
  id: PlanType;
  title: string;
  price: number;
  summary: string;
  features: string[];
}[] = [
  {
    id: 'advanced_tools',
    title: 'Modo Avançado de Ferramentas',
    price: 10.0,
    summary: 'Para cuidar do bichinho quando ele crescer de fase.',
    features: [
      'Troca de roupas e acessórios especiais',
      'Banquete Nutritivo para fase Jovem e Adulto',
      'Spa de Espuma e Kit Veterinário VIP',
    ],
  },
  {
    id: 'map_expansion',
    title: 'Expansão do Mapa (Pós-Nível 3)',
    price: 15.0,
    summary: 'Implementa os novos mapas da plataforma no seu login.',
    features: [
      'Desbloqueia Vale das Flores, Praia e Reserva Mágica',
      'Libera progressão acima do Nível 3 (Nível 4+)',
      'Novas missões e recompensas exclusivas',
    ],
  },
  {
    id: 'full_bundle',
    title: 'Pacote Completo Vila VIP',
    price: 20.0,
    summary: 'Modo Avançado + Expansão de Mapa juntos com desconto.',
    features: [
      'Todas as ferramentas avançadas e roupas liberadas',
      'Todos os novos mapas pós-Nível 3 no seu perfil',
      'Liberação imediata pelo administrador após aprovação',
    ],
  },
];

export interface HouseTierDef {
  tier: number;
  name: string;
  cost: number;
  description: string;
  roofColor: string;
  wallColor: string;
}

export const HOUSE_TIERS: HouseTierDef[] = [
  {
    tier: 0,
    name: 'Terreno Aberto',
    cost: 0,
    description: 'Seu espaço inicial na fazenda pronto para construir.',
    roofColor: '#94a3b8',
    wallColor: '#e2e8f0',
  },
  {
    tier: 1,
    name: 'Chalé Aconchegante',
    cost: 45,
    description: 'Primeira casinha de madeira com varanda para você e seu pet.',
    roofColor: '#b45309',
    wallColor: '#fef3c7',
  },
  {
    tier: 2,
    name: 'Casa da Fazenda',
    cost: 95,
    description: 'Casa ampla com dois quartos, chaminé e jardim florido.',
    roofColor: '#b91c1c',
    wallColor: '#fffbeb',
  },
  {
    tier: 3,
    name: 'Mansão da Vila',
    cost: 180,
    description: 'Residência completa com torre do relógio e área VIP do pet.',
    roofColor: '#15803d',
    wallColor: '#fefce8',
  },
];

export interface StructureDef {
  id: 'horta' | 'cozinha' | 'galinheiro' | 'parque_pet';
  name: string;
  cost: number;
  benefit: string;
}

export const BUILD_STRUCTURES: StructureDef[] = [
  {
    id: 'horta',
    name: 'Horta Cercada',
    cost: 25,
    benefit: 'Rende +1 ingrediente extra por colheita.',
  },
  {
    id: 'cozinha',
    name: 'Cozinha da Fazenda',
    cost: 35,
    benefit: 'Prepara pratos especiais que dão +10 XP extra.',
  },
  {
    id: 'galinheiro',
    name: 'Galinheiro Produtivo',
    cost: 50,
    benefit: 'Gera +10 moedas bônus ao coletar alimentos.',
  },
  {
    id: 'parque_pet',
    name: 'Parque de Agilidade',
    cost: 65,
    benefit: 'Dá +15% de impulso ao bichinho nas disputas!',
  },
];

export function xpNeededForNextLevel(level: number): number {
  return level * 100;
}

export function computeLevelAndXp(currentLevel: number, currentXp: number, addedXp: number, mapUnlocked: boolean): {
  level: number;
  xp: number;
  leveledUp: boolean;
  hitLevel3Cap: boolean;
} {
  let level = currentLevel;
  let xp = currentXp + addedXp;
  let leveledUp = false;
  let hitLevel3Cap = false;

  while (xp >= xpNeededForNextLevel(level)) {
    if (level >= 3 && !mapUnlocked) {
      xp = xpNeededForNextLevel(3) - 1;
      hitLevel3Cap = true;
      break;
    }
    xp -= xpNeededForNextLevel(level);
    level += 1;
    leveledUp = true;
  }

  return { level, xp, leveledUp, hitLevel3Cap };
}
