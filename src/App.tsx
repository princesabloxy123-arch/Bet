import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Coins,
  CreditCard,
  Eye,
  Home,
  LogOut,
  MapPin,
  MessageCircle,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  AvatarModel,
  CareTool,
  ChallengeDef,
  CommunityMessage,
  computeLevelAndXp,
  OUTFIT_INFO,
  PAYMENT_PLANS,
  PaymentMethod,
  PaymentRequest,
  PetCompanion,
  PetOutfit,
  PetSpecies,
  PlanType,
  STAGE_LABELS,
  StructureDef,
  UserProfile,
  VillagePresence,
  xpNeededForNextLevel,
  ZoneId,
} from './types/game';
import { auth, db, handleFirestoreError, OperationType, signOut } from './lib/firebase';
import { soundFX } from './lib/audio';
import { TitleAuthScreen } from './components/TitleAuthScreen';
import { PetAdoptionModal } from './components/PetAdoptionModal';
import { VillageCanvas } from './components/VillageCanvas';
import { PetCareBar } from './components/PetCareBar';
import { CommunityChatDrawer } from './components/CommunityChatDrawer';
import { ChallengesModal } from './components/ChallengesModal';
import { PaymentModal } from './components/PaymentModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { MapTravelModal } from './components/MapTravelModal';
import { HouseFoodModal } from './components/HouseFoodModal';
import { ArenaDisputeModal } from './components/ArenaDisputeModal';
import { Showcase3DPreviewModal } from './components/Showcase3DPreviewModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { FloatingHumanFaceCard, FocusedHumanTarget } from './components/FloatingHumanFaceCard';
import { MiniMapFloatCard } from './components/MiniMapFloatCard';

const MIN_TS = Timestamp.fromDate(new Date('2020-01-01T00:00:00Z'));

function clampStat(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [petsLoaded, setPetsLoaded] = useState(false);
  const [pet, setPet] = useState<PetCompanion | null>(null);
  const [communityPlayers, setCommunityPlayers] = useState<VillagePresence[]>([]);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [userPaymentRequests, setUserPaymentRequests] = useState<PaymentRequest[]>([]);

  const [chatOpen, setChatOpen] = useState(false);
  const [challengesOpen, setChallengesOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [houseFoodOpen, setHouseFoodOpen] = useState(false);
  const [arenaOpen, setArenaOpen] = useState(false);
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [showcaseTab, setShowcaseTab] = useState<'pets' | 'maps'>('pets');
  const [zoom, setZoom] = useState(1);
  const [overviewMode, setOverviewMode] = useState(false);
  const [teleportZone, setTeleportZone] = useState<{ zone: ZoneId; seq: number } | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentPlan, setPaymentPlan] = useState<PlanType>('advanced_tools');
  const [adminOpen, setAdminOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [focusedHuman, setFocusedHuman] = useState<FocusedHumanTarget | null>(null);

  const [burstTrigger, setBurstTrigger] = useState(0);
  const [burstLabel, setBurstLabel] = useState('');
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);
  const [growthNotice, setGrowthNotice] = useState<{ stageLabel: string } | null>(null);
  const [levelUpNotice, setLevelUpNotice] = useState<{ level: number; hitCap: boolean } | null>(null);

  const currentZoneRef = useRef<ZoneId>('fazenda');
  const toastTimerRef = useRef<number | null>(null);
  const migrationDoneRef = useRef<string | null>(null);

  const showToast = useCallback((title: string, body: string) => {
    setToast({ title, body });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
      if (!u) {
        setUserProfile(null);
        setPet(null);
        setProfileLoaded(false);
        setPetsLoaded(false);
        setCommunityPlayers([]);
        setMessages([]);
        setUserPaymentRequests([]);
      }
    });
    return unsub;
  }, []);

  const verifiedUid = firebaseUser && firebaseUser.emailVerified ? firebaseUser.uid : null;
  const isAdmin = !!firebaseUser && firebaseUser.emailVerified && firebaseUser.email === ADMIN_EMAIL;

  // Firestore live listeners gated on verified user
  useEffect(() => {
    if (!verifiedUid) return;

    const userRef = doc(db, 'users', verifiedUid);
    const unsubUser = onSnapshot(
      userRef,
      (snap) => {
        setUserProfile(snap.exists() ? (snap.data() as UserProfile) : null);
        setProfileLoaded(true);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${verifiedUid}`)
    );

    const petsQuery = query(
      collection(db, 'users', verifiedUid, 'pets'),
      where('ownerId', '==', verifiedUid),
      limit(5)
    );
    const unsubPets = onSnapshot(
      petsQuery,
      (snap) => {
        if (!snap.empty) {
          setPet(snap.docs[0].data() as PetCompanion);
        } else {
          setPet(null);
        }
        setPetsLoaded(true);
      },
      (err) => {
        setPetsLoaded(true);
        handleFirestoreError(err, OperationType.LIST, `users/${verifiedUid}/pets`);
      }
    );

    const presenceQuery = query(
      collection(db, 'village_presence'),
      where('level', '>=', 1),
      limit(30)
    );
    const unsubPresence = onSnapshot(
      presenceQuery,
      (snap) => {
        const list: VillagePresence[] = [];
        snap.forEach((d) => list.push(d.data() as VillagePresence));
        setCommunityPlayers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'village_presence')
    );

    const msgQuery = query(
      collection(db, 'community_messages'),
      where('createdAt', '>', MIN_TS),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const unsubMsgs = onSnapshot(
      msgQuery,
      (snap) => {
        const list: CommunityMessage[] = [];
        snap.forEach((d) => list.push(d.data() as CommunityMessage));
        setMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_messages')
    );

    const payQuery = query(
      collection(db, 'payment_requests'),
      where('userId', '==', verifiedUid),
      limit(20)
    );
    const unsubPay = onSnapshot(
      payQuery,
      (snap) => {
        const list: PaymentRequest[] = [];
        snap.forEach((d) => list.push(d.data() as PaymentRequest));
        setUserPaymentRequests(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'payment_requests')
    );

    return () => {
      unsubUser();
      unsubPets();
      unsubPresence();
      unsubMsgs();
      unsubPay();
    };
  }, [verifiedUid]);

  // Backfill new schema fields for legacy accounts
  useEffect(() => {
    if (!verifiedUid || !userProfile || userProfile.houseTier !== undefined) return;
    if (migrationDoneRef.current === verifiedUid) return;
    migrationDoneRef.current = verifiedUid;
    void updateDoc(doc(db, 'users', verifiedUid), {
      houseTier: 0,
      builtStructures: [],
      ingredientsCount: 2,
      cookedFoodCount: 1,
      cropReadyAt: 0,
      arenaWins: 0,
      arenaScore: 0,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }, [verifiedUid, userProfile]);

  // Passive time-cycle pet stat & growth tick (runs gently every 45s while playing)
  useEffect(() => {
    if (!verifiedUid || !userProfile || !pet) return;
    const interval = window.setInterval(async () => {
      try {
        const nextHunger = clampStat(pet.hunger - 4);
        const nextEnergy = clampStat(pet.energy - 3);
        const nextHygiene = clampStat(pet.hygiene - 2);
        let nextGrowth = pet.growthProgress + 6;
        let nextStage = pet.stage;
        let grew = false;

        if (nextGrowth >= 100) {
          if (pet.stage === 'bebe') {
            nextStage = 'jovem';
            nextGrowth = 15;
            grew = true;
          } else if (pet.stage === 'jovem') {
            nextStage = 'adulto';
            nextGrowth = 100;
            grew = true;
          } else {
            nextGrowth = 100;
          }
        }

        await updateDoc(doc(db, 'users', verifiedUid, 'pets', pet.id), {
          hunger: nextHunger,
          energy: nextEnergy,
          hygiene: nextHygiene,
          growthProgress: nextGrowth,
          stage: nextStage,
          updatedAt: serverTimestamp(),
        });

        if (grew) {
          soundFX.playGrowth();
          setGrowthNotice({ stageLabel: STAGE_LABELS[nextStage] });
          await updateDoc(doc(db, 'village_presence', verifiedUid), {
            petStage: nextStage,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Silent background cycle skip if offline
      }
    }, 45000);

    return () => window.clearInterval(interval);
  }, [verifiedUid, userProfile, pet]);

  const handleCompleteOnboarding = async (data: {
    displayName: string;
    avatarModel: AvatarModel;
    petName: string;
    petSpecies: PetSpecies;
  }) => {
    if (!firebaseUser || !firebaseUser.email) {
      throw new Error('Usuário sem e-mail autenticado.');
    }
    const uid = firebaseUser.uid;
    const cleanName = data.displayName.trim().slice(0, 40);
    const cleanPetName = data.petName.trim().slice(0, 32);

    if (cleanName.length < 2) {
      throw new Error('O apelido precisa ter pelo menos 2 letras.');
    }
    if (cleanPetName.length < 1) {
      throw new Error('Digite um nome para o seu bichinho.');
    }

    try {
      if (!userProfile) {
        await setDoc(doc(db, 'users', uid), {
          uid,
          email: firebaseUser.email,
          displayName: cleanName,
          avatarModel: data.avatarModel,
          level: 1,
          xp: 0,
          coins: 40,
          advancedToolsUnlocked: false,
          mapExpansionUnlocked: false,
          completedChallenges: [],
          careActionsCount: 0,
          chatMessagesCount: 0,
          farmVisitsCount: 1,
          houseTier: 0,
          builtStructures: [],
          ingredientsCount: 2,
          cookedFoodCount: 1,
          cropReadyAt: 0,
          arenaWins: 0,
          arenaScore: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (!pet) {
        await setDoc(doc(db, 'users', uid, 'pets', 'starter'), {
          id: 'starter',
          ownerId: uid,
          name: cleanPetName,
          species: data.petSpecies,
          stage: 'bebe',
          outfit: 'padrao',
          lastFedFood: 'Ração Inicial',
          hunger: 85,
          happiness: 85,
          hygiene: 85,
          energy: 90,
          growthProgress: 10,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await setDoc(doc(db, 'village_presence', uid), {
        uid,
        displayName: cleanName,
        avatarModel: data.avatarModel,
        petSpecies: data.petSpecies,
        petName: cleanPetName,
        petStage: pet?.stage || 'bebe',
        petOutfit: pet?.outfit || 'padrao',
        zone: 'fazenda',
        x: 520,
        y: 380,
        level: userProfile?.level || 1,
        updatedAt: serverTimestamp(),
      });
      soundFX.playLevelUp();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleSyncPosition = useCallback(
    async (x: number, y: number, zone: ZoneId) => {
      if (!verifiedUid || !userProfile || !pet) return;
      currentZoneRef.current = zone;
      const safeZone: ZoneId =
        zone === 'fazenda' || zone === 'cidade' || userProfile.mapExpansionUnlocked ? zone : 'fazenda';
      try {
        await setDoc(doc(db, 'village_presence', verifiedUid), {
          uid: verifiedUid,
          displayName: userProfile.displayName,
          avatarModel: userProfile.avatarModel,
          petSpecies: pet.species,
          petName: pet.name,
          petStage: pet.stage,
          petOutfit: pet.outfit,
          zone: safeZone,
          x,
          y,
          level: userProfile.level,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-fatal position sync error
      }
    },
    [verifiedUid, userProfile, pet]
  );

  const handleUseTool = async (tool: CareTool) => {
    if (!verifiedUid || !userProfile || !pet) return;
    if (tool.advanced && !userProfile.advancedToolsUnlocked) {
      soundFX.playLocked();
      setPaymentPlan('advanced_tools');
      setPaymentOpen(true);
      return;
    }

    const nextHunger = clampStat(pet.hunger + tool.hungerDelta);
    const nextHappiness = clampStat(pet.happiness + tool.happinessDelta);
    const nextHygiene = clampStat(pet.hygiene + tool.hygieneDelta);
    const nextEnergy = clampStat(pet.energy + tool.energyDelta);

    let nextGrowth = pet.growthProgress + tool.growthDelta;
    let nextStage = pet.stage;
    let grew = false;
    if (nextGrowth >= 100) {
      if (pet.stage === 'bebe') {
        nextStage = 'jovem';
        nextGrowth = 15;
        grew = true;
      } else if (pet.stage === 'jovem') {
        nextStage = 'adulto';
        nextGrowth = 100;
        grew = true;
      } else {
        nextGrowth = 100;
      }
    }

    const { level, xp, leveledUp, hitLevel3Cap } = computeLevelAndXp(
      userProfile.level,
      userProfile.xp,
      tool.xpGain,
      userProfile.mapExpansionUnlocked
    );

    try {
      await updateDoc(doc(db, 'users', verifiedUid, 'pets', pet.id), {
        hunger: nextHunger,
        happiness: nextHappiness,
        hygiene: nextHygiene,
        energy: nextEnergy,
        growthProgress: nextGrowth,
        stage: nextStage,
        lastFedFood: tool.foodName || pet.lastFedFood,
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'users', verifiedUid), {
        level,
        xp,
        coins: userProfile.coins + tool.coinGain,
        careActionsCount: userProfile.careActionsCount + 1,
        updatedAt: serverTimestamp(),
      });

      soundFX.playCare();
      setBurstLabel(`${tool.label} +${tool.xpGain} XP`);
      setBurstTrigger((n) => n + 1);

      if (grew) {
        soundFX.playGrowth();
        setGrowthNotice({ stageLabel: STAGE_LABELS[nextStage] });
        await updateDoc(doc(db, 'village_presence', verifiedUid), {
          petStage: nextStage,
          updatedAt: serverTimestamp(),
        });
      }
      if (leveledUp || hitLevel3Cap) {
        soundFX.playLevelUp();
        setLevelUpNotice({ level, hitCap: hitLevel3Cap });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}/pets/${pet.id}`);
    }
  };

  const handleChangeOutfit = async (outfit: PetOutfit) => {
    if (!verifiedUid || !userProfile || !pet) return;
    if (outfit !== 'padrao' && !userProfile.advancedToolsUnlocked) {
      soundFX.playLocked();
      setPaymentPlan('advanced_tools');
      setPaymentOpen(true);
      return;
    }

    try {
      await updateDoc(doc(db, 'users', verifiedUid, 'pets', pet.id), {
        outfit,
        happiness: clampStat(pet.happiness + 12),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'village_presence', verifiedUid), {
        petOutfit: outfit,
        updatedAt: serverTimestamp(),
      });
      soundFX.playCare();
      setBurstLabel(`Roupa: ${OUTFIT_INFO[outfit].label}`);
      setBurstTrigger((n) => n + 1);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}/pets/${pet.id}`);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!verifiedUid || !userProfile) return;
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'community_messages', id), {
        id,
        senderUid: verifiedUid,
        senderName: userProfile.displayName,
        avatarModel: userProfile.avatarModel,
        zone: currentZoneRef.current,
        text,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', verifiedUid), {
        chatMessagesCount: userProfile.chatMessagesCount + 1,
        updatedAt: serverTimestamp(),
      });
      soundFX.playChat();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `community_messages/${id}`);
    }
  };

  const handleClaimReward = async (challenge: ChallengeDef) => {
    if (!verifiedUid || !userProfile) return;
    if (userProfile.completedChallenges.includes(challenge.id)) return;

    const { level, xp, leveledUp, hitLevel3Cap } = computeLevelAndXp(
      userProfile.level,
      userProfile.xp,
      challenge.rewardXp,
      userProfile.mapExpansionUnlocked
    );

    try {
      await updateDoc(doc(db, 'users', verifiedUid), {
        level,
        xp,
        coins: userProfile.coins + challenge.rewardCoins,
        completedChallenges: [...userProfile.completedChallenges, challenge.id].slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      soundFX.playLevelUp();
      showToast('Recompensa Resgatada', `+${challenge.rewardXp} XP e +${challenge.rewardCoins} moedas!`);
      if (leveledUp || hitLevel3Cap) {
        setLevelUpNotice({ level, hitCap: hitLevel3Cap });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handleSubmitPayment = async (data: {
    planType: PlanType;
    paymentMethod: PaymentMethod;
    payerName: string;
    receiptNote: string;
  }) => {
    if (!verifiedUid || !userProfile) return;
    const plan = PAYMENT_PLANS.find((p) => p.id === data.planType) || PAYMENT_PLANS[0];
    const id = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await setDoc(doc(db, 'payment_requests', id), {
        id,
        userId: verifiedUid,
        userEmail: userProfile.email,
        userName: userProfile.displayName,
        planType: plan.id,
        planLabel: plan.title,
        amountBrl: plan.price,
        paymentMethod: data.paymentMethod,
        payerName: data.payerName,
        receiptNote: data.receiptNote,
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      soundFX.playCare();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `payment_requests/${id}`);
    }
  };

  const handleApprovePayment = async (req: PaymentRequest) => {
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'payment_requests', req.id), {
        status: 'approved',
        adminNote: 'Liberado pelo Administrador',
        updatedAt: serverTimestamp(),
      });
      const userUpdates: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (req.planType === 'advanced_tools' || req.planType === 'full_bundle') {
        userUpdates.advancedToolsUnlocked = true;
      }
      if (req.planType === 'map_expansion' || req.planType === 'full_bundle') {
        userUpdates.mapExpansionUnlocked = true;
      }
      batch.update(doc(db, 'users', req.userId), userUpdates);
      await batch.commit();
      soundFX.playLevelUp();
      showToast('Acesso Liberado', `${req.userEmail} recebeu a liberação de ${req.planLabel}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `payment_requests/${req.id}`);
    }
  };

  const handleRejectPayment = async (req: PaymentRequest, reason: string) => {
    try {
      await updateDoc(doc(db, 'payment_requests', req.id), {
        status: 'rejected',
        adminNote: reason,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payment_requests/${req.id}`);
    }
  };

  const handleToggleUserAccess = async (
    targetUser: UserProfile,
    field: 'advancedToolsUnlocked' | 'mapExpansionUnlocked',
    nextValue: boolean
  ) => {
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        [field]: nextValue,
        updatedAt: serverTimestamp(),
      });
      showToast(
        'Perfil Atualizado',
        `${targetUser.email}: ${field === 'advancedToolsUnlocked' ? 'Modo Avançado' : 'Mapa Pós-Nível 3'} ${
          nextValue ? 'liberado' : 'bloqueado'
        }.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const handleUpgradeHouse = async (nextTier: number, cost: number) => {
    if (!verifiedUid || !userProfile) return;
    if (userProfile.coins < cost || nextTier <= (userProfile.houseTier ?? 0)) return;
    try {
      await updateDoc(doc(db, 'users', verifiedUid), {
        houseTier: nextTier,
        coins: userProfile.coins - cost,
        updatedAt: serverTimestamp(),
      });
      soundFX.playLevelUp();
      showToast('Casa Adquirida!', 'Sua nova moradia já está aparecendo na Fazenda Esperança.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handleBuildStructure = async (structureId: StructureDef['id'], cost: number) => {
    if (!verifiedUid || !userProfile) return;
    const currentBuilt = userProfile.builtStructures ?? [];
    if (userProfile.coins < cost || currentBuilt.includes(structureId)) return;
    try {
      await updateDoc(doc(db, 'users', verifiedUid), {
        builtStructures: [...currentBuilt, structureId].slice(0, 10),
        coins: userProfile.coins - cost,
        updatedAt: serverTimestamp(),
      });
      soundFX.playLevelUp();
      showToast('Construção Concluída!', 'A nova estrutura já está ativa no seu terreno.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handlePlantCrop = async () => {
    if (!verifiedUid || !userProfile) return;
    if ((userProfile.cropReadyAt ?? 0) > 0) return;
    try {
      await updateDoc(doc(db, 'users', verifiedUid), {
        cropReadyAt: Date.now() + 10000,
        updatedAt: serverTimestamp(),
      });
      soundFX.playCare();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handleHarvestCrop = async () => {
    if (!verifiedUid || !userProfile) return;
    const readyAt = userProfile.cropReadyAt ?? 0;
    if (readyAt === 0 || Date.now() < readyAt) return;
    const built = userProfile.builtStructures ?? [];
    const harvestedIngredients = built.includes('horta') ? 3 : 2;
    const bonusCoins = built.includes('galinheiro') ? 10 : 0;
    try {
      await updateDoc(doc(db, 'users', verifiedUid), {
        ingredientsCount: (userProfile.ingredientsCount ?? 0) + harvestedIngredients,
        coins: userProfile.coins + bonusCoins,
        cropReadyAt: 0,
        updatedAt: serverTimestamp(),
      });
      soundFX.playCare();
      showToast(
        'Colheita Concluída',
        `+${harvestedIngredients} ingredientes${bonusCoins ? ` e +${bonusCoins} moedas` : ''}!`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handleCookFood = async () => {
    if (!verifiedUid || !userProfile) return;
    const ingredients = userProfile.ingredientsCount ?? 0;
    if (ingredients < 2) return;
    const built = userProfile.builtStructures ?? [];
    const addedXp = built.includes('cozinha') ? 22 : 12;
    const { level, xp, leveledUp, hitLevel3Cap } = computeLevelAndXp(
      userProfile.level,
      userProfile.xp,
      addedXp,
      userProfile.mapExpansionUnlocked
    );
    try {
      await updateDoc(doc(db, 'users', verifiedUid), {
        ingredientsCount: ingredients - 2,
        cookedFoodCount: (userProfile.cookedFoodCount ?? 0) + 1,
        coins: userProfile.coins + 8,
        level,
        xp,
        updatedAt: serverTimestamp(),
      });
      soundFX.playCare();
      showToast('Comida Preparada', `+1 prato nutritivo pronto, +${addedXp} XP e +8 moedas!`);
      if (leveledUp || hitLevel3Cap) {
        soundFX.playLevelUp();
        setLevelUpNotice({ level, hitCap: hitLevel3Cap });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handleServeFood = async () => {
    if (!verifiedUid || !userProfile || !pet) return;
    const dishes = userProfile.cookedFoodCount ?? 0;
    if (dishes < 1) return;

    let nextGrowth = pet.growthProgress + 20;
    let nextStage = pet.stage;
    let grew = false;
    if (nextGrowth >= 100) {
      if (pet.stage === 'bebe') {
        nextStage = 'jovem';
        nextGrowth = 15;
        grew = true;
      } else if (pet.stage === 'jovem') {
        nextStage = 'adulto';
        nextGrowth = 100;
        grew = true;
      } else {
        nextGrowth = 100;
      }
    }

    const { level, xp, leveledUp, hitLevel3Cap } = computeLevelAndXp(
      userProfile.level,
      userProfile.xp,
      25,
      userProfile.mapExpansionUnlocked
    );

    try {
      await updateDoc(doc(db, 'users', verifiedUid, 'pets', pet.id), {
        hunger: clampStat(pet.hunger + 35),
        happiness: clampStat(pet.happiness + 18),
        energy: clampStat(pet.energy + 18),
        growthProgress: nextGrowth,
        stage: nextStage,
        lastFedFood: 'Comida Caseira da Fazenda',
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', verifiedUid), {
        cookedFoodCount: dishes - 1,
        careActionsCount: userProfile.careActionsCount + 1,
        level,
        xp,
        updatedAt: serverTimestamp(),
      });
      soundFX.playCare();
      setBurstLabel('Comida Caseira +25 XP');
      setBurstTrigger((n) => n + 1);
      if (grew) {
        soundFX.playGrowth();
        setGrowthNotice({ stageLabel: STAGE_LABELS[nextStage] });
        await updateDoc(doc(db, 'village_presence', verifiedUid), {
          petStage: nextStage,
          updatedAt: serverTimestamp(),
        });
      }
      if (leveledUp || hitLevel3Cap) {
        soundFX.playLevelUp();
        setLevelUpNotice({ level, hitCap: hitLevel3Cap });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handleSellFood = async () => {
    if (!verifiedUid || !userProfile) return;
    const dishes = userProfile.cookedFoodCount ?? 0;
    if (dishes < 1) return;
    try {
      await updateDoc(doc(db, 'users', verifiedUid), {
        cookedFoodCount: dishes - 1,
        coins: userProfile.coins + 22,
        updatedAt: serverTimestamp(),
      });
      soundFX.playCare();
      showToast('Venda Realizada', 'Você vendeu um prato na Praça da Cidade por +22 moedas!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
    }
  };

  const handleCompleteDispute = useCallback(
    async (result: { won: boolean; coins: number; xp: number; scoreDelta: number; summary: string }) => {
      if (!verifiedUid || !userProfile) return;
      const { level, xp, leveledUp, hitLevel3Cap } = computeLevelAndXp(
        userProfile.level,
        userProfile.xp,
        result.xp,
        userProfile.mapExpansionUnlocked
      );
      try {
        await updateDoc(doc(db, 'users', verifiedUid), {
          coins: userProfile.coins + result.coins,
          level,
          xp,
          arenaWins: (userProfile.arenaWins ?? 0) + (result.won ? 1 : 0),
          arenaScore: (userProfile.arenaScore ?? 0) + result.scoreDelta,
          updatedAt: serverTimestamp(),
        });
        soundFX.playLevelUp();
        showToast(result.won ? 'Vitória na Arena!' : 'Fim da Disputa', result.summary);
        if (leveledUp || hitLevel3Cap) {
          setLevelUpNotice({ level, hitCap: hitLevel3Cap });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${verifiedUid}`);
      }
    },
    [verifiedUid, userProfile, showToast]
  );

  // Loading state
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-950 text-white font-display text-lg">
        Carregando Vila dos Bichinhos da Eliza...
      </div>
    );
  }

  // Title & Email Login Gate
  if (!firebaseUser || !firebaseUser.emailVerified) {
    return (
      <>
        <TitleAuthScreen
          verificationPendingEmail={firebaseUser && !firebaseUser.emailVerified ? firebaseUser.email : null}
          onRefreshVerification={async () => {
            if (firebaseUser) {
              await firebaseUser.reload();
              setFirebaseUser(auth.currentUser);
            }
          }}
          onSignOut={() => signOut(auth)}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!profileLoaded || !petsLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100 text-stone-800 font-display text-lg">
        Abrindo seu painel na vila...
      </div>
    );
  }

  // First-time onboarding (choose character model & adopt pet)
  if (!userProfile || !pet) {
    return (
      <>
        <PetAdoptionModal
          defaultName={firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Amigo'}
          onBack={() => signOut(auth)}
          onComplete={handleCompleteOnboarding}
        />
        <OfflineIndicator />
      </>
    );
  }

  const neededXp = xpNeededForNextLevel(userProfile.level);

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none bg-emerald-50">
      {/* Full-viewport Interactive 3D World */}
      <VillageCanvas
        user={userProfile}
        pet={pet}
        communityPlayers={communityPlayers}
        messages={messages}
        zoom={zoom}
        overviewMode={overviewMode}
        onZoomChange={(z) => {
          setZoom(z);
          if (z > 0.45 && overviewMode) setOverviewMode(false);
        }}
        activeBurstTrigger={burstTrigger}
        burstLabel={burstLabel}
        teleportZone={teleportZone}
        onSyncPosition={handleSyncPosition}
        onRequestMapUnlock={() => {
          soundFX.playLocked();
          setPaymentPlan('map_expansion');
          setPaymentOpen(true);
        }}
        onOpenHouseFood={() => setHouseFoodOpen(true)}
        onOpenDispute={() => setArenaOpen(true)}
        onOpenShowcase={(tab = 'pets') => {
          setShowcaseTab(tab);
          setShowcaseOpen(true);
        }}
        onNpcTip={(speaker, msg) => showToast(speaker, msg)}
        onSelectHuman={(target) => setFocusedHuman(target)}
      />

      <FloatingHumanFaceCard
        user={userProfile}
        focusedHuman={focusedHuman}
        onSelectHuman={(target) => setFocusedHuman(target)}
        onOpenBuildModal={() => setHouseFoodOpen(true)}
      />

      <MiniMapFloatCard
        user={userProfile}
        communityPlayers={communityPlayers}
        onTravelToZone={(zone) => {
          setOverviewMode(false);
          setTeleportZone((prev) => ({ zone, seq: (prev?.seq || 0) + 1 }));
        }}
        onRequestUnlock={() => {
          soundFX.playLocked();
          setPaymentPlan('map_expansion');
          setPaymentOpen(true);
        }}
        onEnableOverview3D={() => setOverviewMode((prev) => !prev)}
        onOpenFullMap={() => setMapOpen(true)}
      />

      {/* World-Matched, Low-Occlusion HUD */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
        {/* Unified Single-Row Top Toolbar */}
        <div className="pointer-events-auto w-full flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar pb-1">
          {/* Compact Player Status */}
          <div className="shrink-0 rounded-xl bg-white/95 border border-stone-200 shadow-sm px-2.5 py-1.5 flex items-center gap-2.5 text-stone-900">
            <div className="flex items-center gap-1.5 text-xs font-bold font-display whitespace-nowrap">
              <span className="max-w-[110px] truncate">{userProfile.displayName}</span>
              <span className="text-stone-400" aria-hidden="true">·</span>
              <span className="text-emerald-800 font-num">Nv {userProfile.level}</span>
              <span className="text-stone-400 hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-[11px] font-medium text-stone-500 font-num hidden sm:inline">
                {userProfile.xp}/{neededXp} XP
              </span>
            </div>

            <div className="h-4 w-px bg-stone-200" />

            <div className="flex items-center gap-1 text-xs font-bold text-amber-700 font-num whitespace-nowrap">
              <Coins className="w-3.5 h-3.5 shrink-0" />
              <span>{userProfile.coins}</span>
            </div>
          </div>

          {/* Map Zoom & Full-View Controls */}
          <div className="shrink-0 inline-flex items-center rounded-xl bg-white/95 border border-stone-200 shadow-sm p-0.5 text-stone-800 gap-0.5">
            <button
              type="button"
              onClick={() => {
                setOverviewMode(false);
                setZoom((z) => Math.max(0.25, Number((z - 0.15).toFixed(2))));
              }}
              className="rounded-lg p-1.5 hover:bg-stone-100 cursor-pointer"
              aria-label="Afastar zoom do mapa"
              title="Afastar mapa"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOverviewMode(false);
                setZoom(1);
              }}
              className="px-1.5 py-1 text-[11px] font-bold font-num hover:bg-stone-100 rounded-lg cursor-pointer whitespace-nowrap"
              title="Voltar ao zoom normal (100%)"
            >
              {overviewMode ? 'Geral' : `${Math.round(zoom * 100)}%`}
            </button>
            <button
              type="button"
              onClick={() => {
                setOverviewMode(false);
                setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))));
              }}
              className="rounded-lg p-1.5 hover:bg-stone-100 cursor-pointer"
              aria-label="Aproximar zoom do mapa"
              title="Aproximar mapa"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <div className="h-4 w-px bg-stone-200 mx-0.5" />
            <button
              type="button"
              onClick={() => setOverviewMode((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
                overviewMode
                  ? 'bg-emerald-700 text-white'
                  : 'hover:bg-stone-100 text-stone-800'
              }`}
              title="Abrir ou fechar visão geral de todo o mapa"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{overviewMode ? 'Focar Pet' : 'Ver Tudo'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setHouseFoodOpen(true)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white/95 hover:bg-stone-50 border border-stone-200 shadow-sm px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>Casa & Comida</span>
          </button>

          <button
            type="button"
            onClick={() => setArenaOpen(true)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white/95 hover:bg-stone-50 border border-stone-200 shadow-sm px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap"
          >
            <Swords className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span>Disputas</span>
          </button>

          <button
            type="button"
            onClick={() => setMapOpen(true)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white/95 hover:bg-stone-50 border border-stone-200 shadow-sm px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>Mapa</span>
          </button>

          <button
            type="button"
            onClick={() => setChallengesOpen(true)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white/95 hover:bg-stone-50 border border-stone-200 shadow-sm px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Desafios</span>
          </button>

          <button
            type="button"
            onClick={() => setChatOpen((v) => !v)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white/95 hover:bg-stone-50 border border-stone-200 shadow-sm px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>Comunidade ({communityPlayers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPaymentPlan(userProfile.advancedToolsUnlocked ? 'map_expansion' : 'advanced_tools');
              setPaymentOpen(true);
            }}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-sm px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <CreditCard className="w-3.5 h-3.5 shrink-0" />
            <span>Modo Avançado / Mapa</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white shadow-sm px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Painel Admin</span>
            </button>
          )}

          <div className="shrink-0">
            <PWAInstallButton compact />
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !muted;
              soundFX.muted = next;
              setMuted(next);
            }}
            className="shrink-0 rounded-xl bg-white/95 hover:bg-stone-50 border border-stone-200 shadow-sm p-1.5 text-stone-700 cursor-pointer"
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            title={muted ? 'Ativar som' : 'Silenciar som'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="shrink-0 rounded-xl bg-white/95 hover:bg-red-50 border border-stone-200 shadow-sm p-1.5 text-stone-700 hover:text-red-700 cursor-pointer"
            aria-label="Sair da conta"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Floating NPC / System Toast */}
        {toast && (
          <div className="pointer-events-auto self-start max-w-sm rounded-xl bg-white/95 border border-stone-200 shadow-lg px-4 py-3 text-stone-900">
            <p className="text-xs font-bold text-emerald-800">{toast.title}</p>
            <p className="mt-0.5 text-xs text-stone-700 leading-relaxed">{toast.body}</p>
          </div>
        )}

        {/* Bottom Care Tools Bar (clears bottom-right miniature map) */}
        <div className="min-[480px]:pr-52">
          <PetCareBar
            pet={pet}
            advancedUnlocked={userProfile.advancedToolsUnlocked}
            onUseTool={(t) => void handleUseTool(t)}
            onChangeOutfit={(o) => void handleChangeOutfit(o)}
            onRequestAdvancedUnlock={() => {
              soundFX.playLocked();
              setPaymentPlan('advanced_tools');
              setPaymentOpen(true);
            }}
            onOpenShowcase={() => {
              setShowcaseTab('pets');
              setShowcaseOpen(true);
            }}
          />
        </div>
      </div>

      {/* Community Chat & Players Drawer */}
      <CommunityChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={messages}
        players={communityPlayers}
        currentUid={verifiedUid!}
        onSendMessage={handleSendMessage}
      />

      {/* Challenges & Level Progression Modal */}
      <ChallengesModal
        open={challengesOpen}
        onClose={() => setChallengesOpen(false)}
        user={userProfile}
        pet={pet}
        onClaimReward={handleClaimReward}
        onOpenPayment={() => {
          setPaymentPlan('map_expansion');
          setPaymentOpen(true);
        }}
      />

      {/* World Map & Quick Travel Modal */}
      <MapTravelModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        user={userProfile}
        communityPlayers={communityPlayers}
        onTravelToZone={(zone) => {
          setOverviewMode(false);
          setTeleportZone((prev) => ({ zone, seq: (prev?.seq || 0) + 1 }));
        }}
        onRequestUnlock={() => {
          soundFX.playLocked();
          setPaymentPlan('map_expansion');
          setPaymentOpen(true);
        }}
        onPreviewMaps={() => {
          setShowcaseTab('maps');
          setShowcaseOpen(true);
        }}
        onEnableOverview3D={() => setOverviewMode(true)}
      />

      {/* 3D Basic vs Advanced Showcase Modal */}
      <Showcase3DPreviewModal
        open={showcaseOpen}
        initialTab={showcaseTab}
        advancedUnlocked={userProfile.advancedToolsUnlocked}
        mapUnlocked={userProfile.mapExpansionUnlocked}
        onClose={() => setShowcaseOpen(false)}
        onUnlockAdvanced={() => {
          soundFX.playLocked();
          setPaymentPlan('advanced_tools');
          setPaymentOpen(true);
        }}
        onUnlockMap={() => {
          soundFX.playLocked();
          setPaymentPlan('map_expansion');
          setPaymentOpen(true);
        }}
      />

      {/* House, Building & Food Production Modal */}
      <HouseFoodModal
        open={houseFoodOpen}
        onClose={() => setHouseFoodOpen(false)}
        user={userProfile}
        pet={pet}
        onUpgradeHouse={handleUpgradeHouse}
        onBuildStructure={handleBuildStructure}
        onPlantCrop={handlePlantCrop}
        onHarvestCrop={handleHarvestCrop}
        onCookFood={handleCookFood}
        onServeFood={handleServeFood}
        onSellFood={handleSellFood}
      />

      {/* Arena & Pet Disputes Modal */}
      <ArenaDisputeModal
        open={arenaOpen}
        onClose={() => setArenaOpen(false)}
        user={userProfile}
        pet={pet}
        communityPlayers={communityPlayers}
        onCompleteDispute={handleCompleteDispute}
      />

      {/* Payment Checkout Modal */}
      <PaymentModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        user={userProfile}
        userRequests={userPaymentRequests}
        initialPlan={paymentPlan}
        onSubmitPayment={handleSubmitPayment}
      />

      {/* Administrator Control Panel */}
      {isAdmin && (
        <AdminPanelModal
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          onApprovePayment={handleApprovePayment}
          onRejectPayment={handleRejectPayment}
          onToggleUserAccess={handleToggleUserAccess}
        />
      )}

      {/* Pet Growth Celebration Modal */}
      {growthNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="max-w-md w-full rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-4">
            <div className="flex items-center gap-2.5 text-emerald-800">
              <Sparkles className="w-6 h-6 shrink-0" />
              <h3 className="text-xl font-bold font-display">Seu bichinho cresceu!</h3>
            </div>
            <p className="text-sm text-stone-700 leading-relaxed">
              <strong>{pet.name}</strong> avançou para a fase <strong>{growthNotice.stageLabel}</strong>! Agora que ele cresceu, precisa trocar de roupa e receber alimentos especiais no <strong>Modo Avançado</strong>.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGrowthNotice(null)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Continuar
              </button>
              {!userProfile.advancedToolsUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    setGrowthNotice(null);
                    setPaymentPlan('advanced_tools');
                    setPaymentOpen(true);
                  }}
                  className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Ir para Pagamento (Modo Avançado)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Level Up / Level 3 Map Expansion Cap Modal */}
      {levelUpNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="max-w-md w-full rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-700">
              <Trophy className="w-6 h-6 shrink-0" />
              <h3 className="text-xl font-bold font-display">
                {levelUpNotice.hitCap
                  ? 'Nível 3 Alcançado — Expansão de Mapa'
                  : `Parabéns! Nível ${levelUpNotice.level}`}
              </h3>
            </div>
            <p className="text-sm text-stone-700 leading-relaxed">
              {levelUpNotice.hitCap
                ? 'Você chegou ao limite do mapa gratuito no Nível 3! Realize o pagamento para que o Administrador implemente o Mapa Expandido (Vale das Flores, Praia e Reserva Mágica) no seu perfil e libere o Nível 4+.'
                : 'Você subiu de nível cuidando do seu bichinho e explorando a comunidade! Continue completando desafios para ganhar mais recompensas.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLevelUpNotice(null)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Fechar
              </button>
              {levelUpNotice.hitCap && (
                <button
                  type="button"
                  onClick={() => {
                    setLevelUpNotice(null);
                    setPaymentPlan('map_expansion');
                    setPaymentOpen(true);
                  }}
                  className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Liberar Mapa Pós-Nível 3
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
