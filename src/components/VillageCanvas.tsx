import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CommunityMessage,
  PetCompanion,
  UserProfile,
  VillagePresence,
  ZONES,
  ZoneId,
} from '../types/game';
import {
  createCobbleTexture,
  createContactShadowTexture,
  createGrassTexture,
  createSandTexture,
  createWoodTexture,
  detectSoftwareWebGL,
} from '../three/proceduralTextures';
import {
  animateHuman3D,
  animatePet3D,
  buildArenaStadium3D,
  buildBarn3D,
  buildFarmAnimal3D,
  buildFountain3D,
  buildHuman3D,
  buildPet3D,
  buildPlayerPlot3D,
  buildShopBuilding3D,
  buildShowcasePavilion3D,
  buildTree3D,
  to2DX,
  to2DY,
  to3DX,
  to3DZ,
} from '../three/models3d';

interface VillageCanvasProps {
  user: UserProfile;
  pet: PetCompanion;
  communityPlayers: VillagePresence[];
  messages: CommunityMessage[];
  zoom: number;
  overviewMode: boolean;
  onZoomChange: (nextZoom: number) => void;
  activeBurstTrigger: number;
  burstLabel: string;
  teleportZone: { zone: ZoneId; seq: number } | null;
  onSyncPosition: (x: number, y: number, zone: ZoneId) => void;
  onRequestMapUnlock: () => void;
  onOpenHouseFood: () => void;
  onOpenDispute: () => void;
  onOpenShowcase: (initialTab?: 'pets' | 'maps') => void;
  onNpcTip: (speaker: string, message: string) => void;
  onSelectHuman?: (target: {
    name: string;
    avatarModel: UserProfile['avatarModel'];
    roleLabel: string;
    customTip?: string;
  }) => void;
}

interface LabelOverlay {
  key: string;
  text: string;
  subtext?: string;
  speech?: string;
  x: number;
  y: number;
  isLocal?: boolean;
  isTag?: boolean;
}

interface FarmAnimalState {
  id: string;
  label: string;
  kind: 'chicken' | 'sheep' | 'pig' | 'horse';
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  mesh?: THREE.Group;
}

interface NpcState {
  id: string;
  name: string;
  avatarModel: UserProfile['avatarModel'];
  x: number;
  y: number;
  waypoints: { x: number; y: number }[];
  wpIndex: number;
  tip: string;
  mesh?: THREE.Group;
}

const WORLD_W = 1800;
const WORLD_H = 1260;

// Pre-allocated math helpers outside render loop
const _projVec = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _planeHit = new THREE.Vector3();

function detectZone(x: number, y: number): ZoneId {
  for (const z of ZONES) {
    if (
      x >= z.bounds.x &&
      x <= z.bounds.x + z.bounds.w &&
      y >= z.bounds.y &&
      y <= z.bounds.y + z.bounds.h
    ) {
      return z.id;
    }
  }
  return x < 960 ? 'fazenda' : 'cidade';
}

function disposeObjectTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m.dispose();
      }
    }
  });
}

export const VillageCanvas: React.FC<VillageCanvasProps> = ({
  user,
  pet,
  communityPlayers,
  messages,
  zoom,
  overviewMode,
  onZoomChange,
  activeBurstTrigger,
  burstLabel,
  teleportZone,
  onSyncPosition,
  onRequestMapUnlock,
  onOpenHouseFood,
  onOpenDispute,
  onOpenShowcase,
  onNpcTip,
  onSelectHuman,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [labels, setLabels] = useState<LabelOverlay[]>([]);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    user,
    pet,
    communityPlayers,
    messages,
    zoom,
    overviewMode,
    onZoomChange,
    onSyncPosition,
    onRequestMapUnlock,
    onOpenHouseFood,
    onOpenDispute,
    onOpenShowcase,
    onNpcTip,
    onSelectHuman,
  });
  propsRef.current = {
    user,
    pet,
    communityPlayers,
    messages,
    zoom,
    overviewMode,
    onZoomChange,
    onSyncPosition,
    onRequestMapUnlock,
    onOpenHouseFood,
    onOpenDispute,
    onOpenShowcase,
    onNpcTip,
    onSelectHuman,
  };

  const localPosRef = useRef({ x: 520, y: 380, petX: 485, petY: 395, yaw: 0, petYaw: 0 });
  const targetPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastBurstRef = useRef(0);
  const burstTriggerQueueRef = useRef<{ seq: number; label: string }>({ seq: 0, label: '' });

  useEffect(() => {
    if (activeBurstTrigger > lastBurstRef.current) {
      lastBurstRef.current = activeBurstTrigger;
      burstTriggerQueueRef.current = { seq: activeBurstTrigger, label: burstLabel };
    }
  }, [activeBurstTrigger, burstLabel]);

  useEffect(() => {
    if (!teleportZone) return;
    const z = ZONES.find((item) => item.id === teleportZone.zone);
    if (!z) return;
    if (z.requiresExpansion && !propsRef.current.user.mapExpansionUnlocked) {
      propsRef.current.onRequestMapUnlock();
      return;
    }
    const nx = Math.round(z.bounds.x + z.bounds.w / 2);
    const ny = Math.round(z.bounds.y + z.bounds.h / 2);
    localPosRef.current.x = nx;
    localPosRef.current.y = ny;
    localPosRef.current.petX = nx - 36;
    localPosRef.current.petY = ny + 12;
    targetPosRef.current = null;
    propsRef.current.onSyncPosition(nx, ny, z.id);
  }, [teleportZone]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.className = 'block h-full w-full cursor-pointer touch-none outline-none';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc2e6f9);
    const fog = new THREE.FogExp2(0xcdeaf8, 0.0012);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.5,
      600
    );

    // Three-point + hemisphere studio daylight
    const hemiLight = new THREE.HemisphereLight(0x9be0ff, 0x567d46, 0.78);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.05);
    sunLight.position.set(28, 46, 24);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 140;
    const d = 42;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    rimLight.position.set(-24, 18, -30);
    scene.add(rimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const grassTex = createGrassTexture(maxAniso);
    const flowerGrassTex = createGrassTexture(maxAniso, '#7cb857', '#619b41');
    const cobbleTex = createCobbleTexture(maxAniso);
    const sandTex = createSandTexture(maxAniso);
    const woodTex = createWoodTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    // Expansive Outdoor Horizon Ground + Rolling Hills
    const horizonMeadow = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420),
      new THREE.MeshStandardMaterial({ color: 0x679d4b, roughness: 0.94 })
    );
    horizonMeadow.rotation.x = -Math.PI / 2;
    horizonMeadow.position.y = -0.04;
    horizonMeadow.receiveShadow = true;
    scene.add(horizonMeadow);

    // Zone Surfaces (strictly spaced on Y >= 0.02 to prevent Z-fighting)
    const makeZoneMesh = (
      zone: (typeof ZONES)[number],
      mat: THREE.Material,
      yOffset: number
    ) => {
      const w = zone.bounds.w * 0.08;
      const h = zone.bounds.h * 0.08;
      const cx = to3DX(zone.bounds.x + zone.bounds.w / 2);
      const cz = to3DZ(zone.bounds.y + zone.bounds.h / 2);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, h), mat);
      mesh.position.set(cx, yOffset - 0.04, cz);
      mesh.receiveShadow = true;
      return mesh;
    };

    const farmMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 });
    const cityMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.85 });
    const valeMat = new THREE.MeshStandardMaterial({ map: flowerGrassTex, roughness: 0.88 });
    const beachMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.92 });
    const reserveMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.86 });

    scene.add(makeZoneMesh(ZONES[0], farmMat, 0.02));
    scene.add(makeZoneMesh(ZONES[1], cityMat, 0.02));
    scene.add(makeZoneMesh(ZONES[2], valeMat, 0.02));
    scene.add(makeZoneMesh(ZONES[3], beachMat, 0.02));
    scene.add(makeZoneMesh(ZONES[4], reserveMat, 0.02));

    // Connecting Cobblestone Road
    const roadMesh = new THREE.Mesh(
      new THREE.BoxGeometry(74, 0.06, 5.6),
      new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.82 })
    );
    roadMesh.position.set(to3DX(940), 0.025, to3DZ(354));
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Distant Rolling Hills around perimeter
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x4f823a, roughness: 0.95 });
    [
      [-92, -72, 26, 9],
      [-45, -82, 32, 11],
      [25, -80, 28, 10],
      [88, -70, 24, 8],
      [-96, 15, 24, 8],
      [96, 20, 26, 9],
      [-75, 76, 30, 10],
      [78, 76, 28, 9],
    ].forEach(([hx, hz, rad, height]) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), hillMat);
      hill.scale.set(1.2, height / rad, 1.0);
      hill.position.set(hx, -0.5, hz);
      scene.add(hill);
    });

    // Trees framing the village naturally
    const treePositions = [
      [90, 90], [340, 110], [870, 120], [110, 380], [120, 610],
      [875, 590], [1000, 95], [1690, 115], [1710, 340], [1690, 600],
      [110, 790], [540, 1120], [1300, 1130], [1680, 1080],
    ];
    for (const [tx, tz] of treePositions) {
      const tree = buildTree3D();
      const s = 0.85 + Math.random() * 0.35;
      tree.scale.setScalar(s);
      tree.position.set(to3DX(tx), 0, to3DZ(tz));
      scene.add(tree);
    }

    // Barn in Fazenda
    const barn = buildBarn3D(woodTex);
    barn.position.set(to3DX(215), 0, to3DZ(145));
    scene.add(barn);

    // Shimmering Farm Pond
    const pondWater = new THREE.Mesh(
      new THREE.CylinderGeometry(7.6, 7.6, 0.14, 28),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.1, clearcoat: 0.9 })
    );
    pondWater.scale.set(1.2, 1, 0.72);
    pondWater.position.set(to3DX(730), 0.05, to3DZ(510));
    scene.add(pondWater);

    // Ocean edge in Praia dos Bichinhos
    const oceanMesh = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.14, 14),
      new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.15, clearcoat: 0.85 })
    );
    oceanMesh.position.set(to3DX(920), 0.03, to3DZ(1155));
    scene.add(oceanMesh);

    // City Fountain
    const fountain = buildFountain3D();
    fountain.position.set(to3DX(1310), 0, to3DZ(354));
    scene.add(fountain);

    // Shops
    [
      { x: 1110, y: 150, color: 0xdb2777 },
      { x: 1330, y: 150, color: 0x0284c7 },
      { x: 1550, y: 150, color: 0xd97706 },
    ].forEach((s) => {
      const shop = buildShopBuilding3D(s.color);
      shop.position.set(to3DX(s.x), 0, to3DZ(s.y));
      scene.add(shop);
    });

    // Arena de Disputas Stadium
    const arenaStadium = buildArenaStadium3D();
    arenaStadium.position.set(to3DX(1600), 0, to3DZ(500));
    scene.add(arenaStadium);

    // Vitrine 3D Modo Avançado Pavilion (right in center-north of Praça/Fazenda border!)
    const showcasePavilion = buildShowcasePavilion3D(shadowTex);
    showcasePavilion.position.set(to3DX(940), 0, to3DZ(225));
    scene.add(showcasePavilion);

    // Level 3+ Portal Gate
    const portalGroup = new THREE.Group();
    const portalMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    const portalBar = new THREE.Mesh(new THREE.BoxGeometry(132, 0.9, 0.7), portalMat);
    portalBar.position.set(0, 0.45, to3DZ(690));
    portalGroup.add(portalBar);
    scene.add(portalGroup);

    // Dynamic Player Plot container (rebuilt on houseTier / builtStructures / cropState change)
    let plotGroup = new THREE.Group();
    plotGroup.position.set(to3DX(695), 0, to3DZ(184));
    scene.add(plotGroup);
    let lastPlotSig = '';

    // Local Player & Pet 3D rigs (rebuilt when species/stage/outfit/avatar changes)
    let localHumanGroup: THREE.Group | null = null;
    let localPetGroup: THREE.Group | null = null;
    let lastLocalAvatarSig = '';
    let lastLocalPetSig = '';

    // Remote Players Map
    const remoteActors = new Map<
      string,
      {
        sig: string;
        human: THREE.Group;
        pet: THREE.Group;
        x: number;
        y: number;
        yaw: number;
        petX: number;
        petY: number;
      }
    >();

    // NPCs (Feminino & Masculino guides giving building & gameplay tips)
    const npcs: NpcState[] = [
      {
        id: 'npc1',
        name: 'Fazendeiro João',
        avatarModel: 'fazendeiro',
        x: 420,
        y: 230,
        waypoints: [
          { x: 420, y: 230 },
          { x: 560, y: 290 },
          { x: 560, y: 420 },
          { x: 420, y: 420 },
        ],
        wpIndex: 1,
        tip: 'Comece construindo o Chalé Aconchegante e a Horta Cercada no seu terreno para colher alimentos todos os dias!',
      },
      {
        id: 'npc2',
        name: 'Vet Clara',
        avatarModel: 'veterinaria',
        x: 1180,
        y: 260,
        waypoints: [
          { x: 1180, y: 260 },
          { x: 1440, y: 260 },
          { x: 1440, y: 440 },
          { x: 1180, y: 440 },
        ],
        wpIndex: 1,
        tip: 'Construa o Parque de Agilidade em Casa & Comida para dar +15% de força ao seu bichinho nas disputas!',
      },
      {
        id: 'npc3',
        name: 'Chef Lucas',
        avatarModel: 'chef',
        x: 1320,
        y: 520,
        waypoints: [
          { x: 1320, y: 520 },
          { x: 1050, y: 520 },
          { x: 1050, y: 360 },
        ],
        wpIndex: 1,
        tip: 'Construa a Cozinha da Fazenda para preparar pratos que dão +22 XP e aumentam suas moedas na Praça!',
      },
      {
        id: 'npc4',
        name: 'Arquiteta Sofia',
        avatarModel: 'jardineira',
        x: 780,
        y: 335,
        waypoints: [
          { x: 780, y: 335 },
          { x: 640, y: 340 },
          { x: 640, y: 265 },
          { x: 780, y: 265 },
        ],
        wpIndex: 1,
        tip: 'Junte moedas cuidando do pet e evolua sua casa até a Mansão da Vila — tudo aparece em 3D no seu terreno!',
      },
    ];
    for (const npc of npcs) {
      npc.mesh = buildHuman3D(npc.avatarModel, false, shadowTex);
      npc.mesh.position.set(to3DX(npc.x), 0, to3DZ(npc.y));
      scene.add(npc.mesh);
    }

    const farmAnimals: FarmAnimalState[] = [
      { id: 'fa1', label: 'Galinha', kind: 'chicken', x: 260, y: 270, vx: 22, vy: 12, homeX: 260, homeY: 270 },
      { id: 'fa2', label: 'Ovelha', kind: 'sheep', x: 380, y: 500, vx: -18, vy: 14, homeX: 380, homeY: 500 },
      { id: 'fa3', label: 'Porquinho', kind: 'pig', x: 180, y: 480, vx: 16, vy: -14, homeX: 180, homeY: 480 },
      { id: 'fa4', label: 'Cavalinho', kind: 'horse', x: 760, y: 310, vx: -24, vy: 10, homeX: 760, homeY: 310 },
    ];
    for (const fa of farmAnimals) {
      fa.mesh = buildFarmAnimal3D(fa.kind, shadowTex);
      fa.mesh.position.set(to3DX(fa.x), 0, to3DZ(fa.y));
      scene.add(fa.mesh);
    }

    // Floating 3D Sparkles for Care Bursts
    const burstGroup = new THREE.Group();
    const burstParticles: { mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number }[] = [];
    scene.add(burstGroup);
    let lastHandledBurstSeq = 0;

    // Keyboard & Orbit-Cam state
    const keys: Record<string, boolean> = {};
    let camYaw = 0;
    let camPitch = 0.66;
    let isRightDragging = false;
    let lastDragX = 0;
    let lastDragY = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keys[e.key.toLowerCase()] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false;
    };
    const handleBlur = () => {
      for (const k of Object.keys(keys)) keys[k] = false;
      isRightDragging = false;
    };

    const raycaster = new THREE.Raycaster();
    const domEl = renderer.domElement;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      const next = Math.max(0.25, Math.min(1.8, Number((propsRef.current.zoom + delta).toFixed(2))));
      propsRef.current.onZoomChange(next);
    };

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button === 2 || e.shiftKey) {
        isRightDragging = true;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        return;
      }

      const rect = domEl.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);

      if (raycaster.ray.intersectPlane(_groundPlane, _planeHit)) {
        const wx = to2DX(_planeHit.x);
        const wy = to2DY(_planeHit.z);

        // Portal check
        if (!propsRef.current.user.mapExpansionUnlocked && wy >= 665 && wy <= 730) {
          propsRef.current.onRequestMapUnlock();
          return;
        }
        // Showcase Pavilion check (x: 940, y: 225)
        if (Math.hypot(wx - 940, wy - 225) < 55) {
          propsRef.current.onOpenShowcase('pets');
          return;
        }
        // Player House & Plot check
        if (wx >= 560 && wx <= 830 && wy >= 92 && wy <= 275) {
          propsRef.current.onOpenHouseFood();
          return;
        }
        // Arena de Disputas check
        if (Math.hypot(wx - 1600, wy - 500) < 82) {
          propsRef.current.onOpenDispute();
          return;
        }
        // NPC check (shows zoomed 3D face + building tip)
        for (const npc of npcs) {
          if (Math.hypot(wx - npc.x, wy - npc.y) < 46) {
            propsRef.current.onSelectHuman?.({
              name: npc.name,
              avatarModel: npc.avatarModel,
              roleLabel: 'Morador Construtor da Vila',
              customTip: npc.tip,
            });
            propsRef.current.onNpcTip(npc.name, npc.tip);
            return;
          }
        }
        // Remote community player check (zoom face)
        for (const rp of propsRef.current.communityPlayers) {
          if (rp.uid === propsRef.current.user.uid) continue;
          if (Math.hypot(wx - rp.x, wy - rp.y) < 46) {
            propsRef.current.onSelectHuman?.({
              name: rp.displayName,
              avatarModel: rp.avatarModel,
              roleLabel: `Jogador Nível ${rp.level} · Pet ${rp.petName}`,
            });
            return;
          }
        }
        // Local player check (zoom own face)
        if (Math.hypot(wx - localPosRef.current.x, wy - localPosRef.current.y) < 42) {
          propsRef.current.onSelectHuman?.({
            name: propsRef.current.user.displayName,
            avatarModel: propsRef.current.user.avatarModel,
            roleLabel: `Você · Nível ${propsRef.current.user.level}`,
          });
          return;
        }
        // Farm animals check
        for (const fa of farmAnimals) {
          if (Math.hypot(wx - fa.x, wy - fa.y) < 34) {
            propsRef.current.onNpcTip(fa.label, `Você fez carinho na ${fa.label} da Fazenda Esperança!`);
            return;
          }
        }

        targetPosRef.current = {
          x: Math.max(60, Math.min(WORLD_W - 60, wx)),
          y: Math.max(60, Math.min(WORLD_H - 60, wy)),
        };
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isRightDragging) return;
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      camYaw -= dx * 0.006;
      camPitch = Math.max(0.28, Math.min(1.05, camPitch + dy * 0.005));
    };

    const handlePointerUp = () => {
      isRightDragging = false;
    };

    const handleResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('wheel', handleWheel, { passive: false });
    domEl.addEventListener('contextmenu', handleContextMenu);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let prevTs = performance.now();
    let animTime = 0;
    let lastSyncTime = 0;
    let lastSyncedX = localPosRef.current.x;
    let lastSyncedY = localPosRef.current.y;
    let gateCooldown = 0;
    let lastLabelPush = 0;
    let smoothedDist = 26;
    let smoothedFocusX = to3DX(localPosRef.current.x);
    let smoothedFocusZ = to3DZ(localPosRef.current.y);
    let smoothedPitch = camPitch;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - prevTs) / 1000;
      prevTs = now;
      const dt = Math.min(rawDt, 0.05);
      animTime += dt;
      if (gateCooldown > 0) gateCooldown -= dt;

      const {
        user: curUser,
        pet: curPet,
        communityPlayers: players,
        messages: msgs,
        zoom: curZoom,
        overviewMode: isOverview,
      } = propsRef.current;

      // Sync portal visibility
      portalGroup.visible = !curUser.mapExpansionUnlocked;

      // Rebuild plot when houseTier/builtStructures/crop state changes
      const cropState =
        (curUser.cropReadyAt ?? 0) === 0
          ? 'empty'
          : Date.now() >= (curUser.cropReadyAt ?? 0)
          ? 'ready'
          : 'growing';
      const plotSig = `${curUser.houseTier ?? 0}:${(curUser.builtStructures ?? []).join(',')}:${cropState}`;
      if (plotSig !== lastPlotSig) {
        lastPlotSig = plotSig;
        scene.remove(plotGroup);
        disposeObjectTree(plotGroup);
        plotGroup = buildPlayerPlot3D(curUser.houseTier ?? 0, curUser.builtStructures ?? [], cropState, woodTex);
        plotGroup.position.set(to3DX(695), 0, to3DZ(184));
        scene.add(plotGroup);
      }

      // Ensure local human & pet 3D models match live state
      if (curUser.avatarModel !== lastLocalAvatarSig) {
        lastLocalAvatarSig = curUser.avatarModel;
        if (localHumanGroup) {
          scene.remove(localHumanGroup);
          disposeObjectTree(localHumanGroup);
        }
        localHumanGroup = buildHuman3D(curUser.avatarModel, true, shadowTex);
        scene.add(localHumanGroup);
      }
      const petSig = `${curPet.species}:${curPet.stage}:${curPet.outfit}`;
      if (petSig !== lastLocalPetSig) {
        lastLocalPetSig = petSig;
        if (localPetGroup) {
          scene.remove(localPetGroup);
          disposeObjectTree(localPetGroup);
        }
        localPetGroup = buildPet3D(curPet.species, curPet.stage, curPet.outfit, shadowTex);
        scene.add(localPetGroup);
      }

      // Handle burst particles
      if (burstTriggerQueueRef.current.seq > lastHandledBurstSeq) {
        lastHandledBurstSeq = burstTriggerQueueRef.current.seq;
        const px = to3DX(localPosRef.current.petX);
        const pz = to3DZ(localPosRef.current.petY);
        const burstColors = [0xf59e0b, 0x10b981, 0xef4444, 0x3b82f6];
        for (let i = 0; i < 14; i++) {
          const ang = (Math.PI * 2 * i) / 14;
          const m = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.14, 0),
            new THREE.MeshBasicMaterial({ color: burstColors[i % burstColors.length] })
          );
          m.position.set(px, 0.8, pz);
          burstGroup.add(m);
          burstParticles.push({
            mesh: m,
            vx: Math.cos(ang) * (1.8 + Math.random() * 1.5),
            vy: 2.5 + Math.random() * 2,
            vz: Math.sin(ang) * (1.8 + Math.random() * 1.5),
            life: 0.9,
          });
        }
      }
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const bp = burstParticles[i];
        bp.life -= dt;
        bp.vy -= 6.5 * dt;
        bp.mesh.position.x += bp.vx * dt;
        bp.mesh.position.y += bp.vy * dt;
        bp.mesh.position.z += bp.vz * dt;
        bp.mesh.rotation.y += 5 * dt;
        if (bp.life <= 0) {
          burstGroup.remove(bp.mesh);
          bp.mesh.geometry.dispose();
          (bp.mesh.material as THREE.Material).dispose();
          burstParticles.splice(i, 1);
        }
      }

      // Keyboard movement relative to camera yaw
      let inX = 0;
      let inZ = 0;
      if (keys['w'] || keys['arrowup']) inZ -= 1;
      if (keys['s'] || keys['arrowdown']) inZ += 1;
      if (keys['a'] || keys['arrowleft']) inX -= 1;
      if (keys['d'] || keys['arrowright']) inX += 1;

      const speed = 195;
      let dx = 0;
      let dy = 0;
      let isWalking = false;

      if (inX !== 0 || inZ !== 0) {
        targetPosRef.current = null;
        const cosY = Math.cos(camYaw);
        const sinY = Math.sin(camYaw);
        const rx = inX * cosY + inZ * sinY;
        const rz = -inX * sinY + inZ * cosY;
        const len = Math.hypot(rx, rz) || 1;
        dx = rx / len;
        dy = rz / len;
        isWalking = true;
      } else if (targetPosRef.current) {
        const tx = targetPosRef.current.x - localPosRef.current.x;
        const ty = targetPosRef.current.y - localPosRef.current.y;
        const dist = Math.hypot(tx, ty);
        if (dist > 6) {
          dx = tx / dist;
          dy = ty / dist;
          isWalking = true;
        } else {
          targetPosRef.current = null;
        }
      }

      if (isWalking) {
        const nextX = Math.max(55, Math.min(WORLD_W - 55, localPosRef.current.x + dx * speed * dt));
        let nextY = Math.max(55, Math.min(WORLD_H - 55, localPosRef.current.y + dy * speed * dt));

        if (!curUser.mapExpansionUnlocked && nextY > 675) {
          nextY = 675;
          targetPosRef.current = null;
          if (gateCooldown <= 0) {
            gateCooldown = 4;
            propsRef.current.onNpcTip(
              'Portal Pós-Nível 3',
              'Esta área faz parte da Expansão do Mapa. Clique no portal dourado ou no botão Mapa para liberar!'
            );
          }
        }

        localPosRef.current.x = nextX;
        localPosRef.current.y = nextY;
        const targetYaw = Math.atan2(dx, dy);
        let diff = targetYaw - localPosRef.current.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        localPosRef.current.yaw += diff * Math.min(1, dt * 10);
      }

      // Pet spring follow in 3D space
      const offsetAngle = localPosRef.current.yaw - Math.PI * 0.72;
      const targetPetX = localPosRef.current.x + Math.sin(offsetAngle) * 30;
      const targetPetY = localPosRef.current.y + Math.cos(offsetAngle) * 30;
      const petDx = targetPetX - localPosRef.current.petX;
      const petDy = targetPetY - localPosRef.current.petY;
      const petMoving = Math.hypot(petDx, petDy) > 3;
      localPosRef.current.petX += petDx * Math.min(1, dt * 5.5);
      localPosRef.current.petY += petDy * Math.min(1, dt * 5.5);
      if (petMoving) {
        const pYaw = Math.atan2(petDx, petDy);
        let pdiff = pYaw - localPosRef.current.petYaw;
        while (pdiff > Math.PI) pdiff -= Math.PI * 2;
        while (pdiff < -Math.PI) pdiff += Math.PI * 2;
        localPosRef.current.petYaw += pdiff * Math.min(1, dt * 9);
      }

      if (localHumanGroup) {
        localHumanGroup.position.set(to3DX(localPosRef.current.x), 0, to3DZ(localPosRef.current.y));
        localHumanGroup.rotation.y = localPosRef.current.yaw;
        animateHuman3D(localHumanGroup, animTime, isWalking);
      }
      if (localPetGroup) {
        localPetGroup.position.set(to3DX(localPosRef.current.petX), 0, to3DZ(localPosRef.current.petY));
        localPetGroup.rotation.y = localPosRef.current.petYaw;
        animatePet3D(localPetGroup, animTime, petMoving || isWalking, curPet.happiness);
      }

      // Showcase pavilion animations
      const showcasePets = showcasePavilion.userData.showcasePets as THREE.Group[] | undefined;
      if (showcasePets) {
        showcasePavilion.rotation.y = animTime * 0.25;
        showcasePets.forEach((sp, i) => animatePet3D(sp, animTime + i, false, 100));
      }
      const jet = fountain.userData.jet as THREE.Mesh | undefined;
      if (jet) {
        jet.position.y = 2.95 + Math.sin(animTime * 5) * 0.14;
      }

      // NPC waypoint motion
      for (const npc of npcs) {
        const wp = npc.waypoints[npc.wpIndex];
        const ndx = wp.x - npc.x;
        const ndy = wp.y - npc.y;
        const ndist = Math.hypot(ndx, ndy);
        if (ndist < 6) {
          npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
        } else {
          npc.x += (ndx / ndist) * 48 * dt;
          npc.y += (ndy / ndist) * 48 * dt;
          if (npc.mesh) {
            npc.mesh.position.set(to3DX(npc.x), 0, to3DZ(npc.y));
            npc.mesh.rotation.y = Math.atan2(ndx, ndy);
            animateHuman3D(npc.mesh, animTime, true);
          }
        }
      }

      // Farm animals motion
      for (const fa of farmAnimals) {
        fa.x += fa.vx * dt;
        fa.y += fa.vy * dt;
        if (Math.hypot(fa.x - fa.homeX, fa.y - fa.homeY) > 75) {
          fa.vx = (fa.homeX - fa.x) * 0.4;
          fa.vy = (fa.homeY - fa.y) * 0.4;
        }
        if (fa.mesh) {
          fa.mesh.position.set(to3DX(fa.x), 0, to3DZ(fa.y));
          fa.mesh.rotation.y = Math.atan2(fa.vx, fa.vy);
        }
      }

      // Remote community players + pets sync
      const activeRemoteIds = new Set<string>();
      for (const rp of players) {
        if (rp.uid === curUser.uid) continue;
        activeRemoteIds.add(rp.uid);
        const sig = `${rp.avatarModel}:${rp.petSpecies}:${rp.petStage}:${rp.petOutfit}`;
        let actor = remoteActors.get(rp.uid);
        if (!actor || actor.sig !== sig) {
          if (actor) {
            scene.remove(actor.human);
            scene.remove(actor.pet);
            disposeObjectTree(actor.human);
            disposeObjectTree(actor.pet);
          }
          const human = buildHuman3D(rp.avatarModel, false, shadowTex);
          const rPet = buildPet3D(rp.petSpecies, rp.petStage, rp.petOutfit, shadowTex);
          scene.add(human, rPet);
          actor = {
            sig,
            human,
            pet: rPet,
            x: rp.x,
            y: rp.y,
            yaw: 0,
            petX: rp.x - 28,
            petY: rp.y + 12,
          };
          remoteActors.set(rp.uid, actor);
        }
        const rdx = rp.x - actor.x;
        const rdy = rp.y - actor.y;
        const moving = Math.hypot(rdx, rdy) > 2;
        actor.x += rdx * Math.min(1, dt * 5);
        actor.y += rdy * Math.min(1, dt * 5);
        if (moving) actor.yaw = Math.atan2(rdx, rdy);
        actor.human.position.set(to3DX(actor.x), 0, to3DZ(actor.y));
        actor.human.rotation.y = actor.yaw;
        animateHuman3D(actor.human, animTime, moving);

        actor.petX += (actor.x - Math.sin(actor.yaw) * 28 - actor.petX) * Math.min(1, dt * 5);
        actor.petY += (actor.y - Math.cos(actor.yaw) * 28 - actor.petY) * Math.min(1, dt * 5);
        actor.pet.position.set(to3DX(actor.petX), 0, to3DZ(actor.petY));
        actor.pet.rotation.y = actor.yaw;
        animatePet3D(actor.pet, animTime, moving, 85);
      }
      for (const [uid, actor] of remoteActors.entries()) {
        if (!activeRemoteIds.has(uid)) {
          scene.remove(actor.human);
          scene.remove(actor.pet);
          disposeObjectTree(actor.human);
          disposeObjectTree(actor.pet);
          remoteActors.delete(uid);
        }
      }

      // Sync position to Firestore every >= 2.2s if moved
      if (now - lastSyncTime > 2200) {
        const movedDist = Math.hypot(localPosRef.current.x - lastSyncedX, localPosRef.current.y - lastSyncedY);
        if (movedDist > 24) {
          lastSyncTime = now;
          lastSyncedX = localPosRef.current.x;
          lastSyncedY = localPosRef.current.y;
          propsRef.current.onSyncPosition(
            Math.round(localPosRef.current.x),
            Math.round(localPosRef.current.y),
            detectZone(localPosRef.current.x, localPosRef.current.y)
          );
        }
      }

      // Smooth 3rd-person / Aerial Overview Camera + dynamic fog clarity
      const isWideOverview = isOverview || curZoom <= 0.45;
      fog.density = THREE.MathUtils.damp(fog.density, isWideOverview ? 0.00025 : 0.0012, 6, dt);

      const effectiveZoom = isOverview ? Math.min(curZoom, 0.25) : curZoom;
      const targetDist = 26 / effectiveZoom;
      smoothedDist = THREE.MathUtils.damp(smoothedDist, targetDist, 7, dt);

      const targetFocusX = isOverview ? 0 : to3DX(localPosRef.current.x);
      const targetFocusZ = isOverview ? 0 : to3DZ(localPosRef.current.y);
      smoothedFocusX = THREE.MathUtils.damp(smoothedFocusX, targetFocusX, 7, dt);
      smoothedFocusZ = THREE.MathUtils.damp(smoothedFocusZ, targetFocusZ, 7, dt);

      const targetPitch = isWideOverview ? Math.max(camPitch, 1.02) : camPitch;
      smoothedPitch = THREE.MathUtils.damp(smoothedPitch, targetPitch, 7, dt);

      const horizDist = Math.cos(smoothedPitch) * smoothedDist;
      const vertDist = Math.sin(smoothedPitch) * smoothedDist;
      const targetCamX = smoothedFocusX + Math.sin(camYaw) * horizDist;
      const targetCamZ = smoothedFocusZ + Math.cos(camYaw) * horizDist;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 10, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.3 + vertDist, 10, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 10, dt);
      camera.lookAt(smoothedFocusX, isOverview ? 0 : 1.1, smoothedFocusZ);

      // Keep sun shadow frustum centered on camera focus for crisp shadows
      sunLight.position.set(smoothedFocusX + 32, 54, smoothedFocusZ + 28);
      sunLight.target.position.set(smoothedFocusX, 0, smoothedFocusZ);

      renderer.render(scene, camera);

      // Project crisp HTML labels (~15fps throttle to keep React ultra-fast)
      if (now - lastLabelPush > 65) {
        lastLabelPush = now;
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextLabels: LabelOverlay[] = [];

        const latestSpeech = new Map<string, string>();
        for (const m of msgs) {
          if (!latestSpeech.has(m.senderUid)) latestSpeech.set(m.senderUid, m.text);
        }

        const pushWorldLabel = (
          key: string,
          wx: number,
          wy: number,
          wz: number,
          text: string,
          subtext?: string,
          speech?: string,
          isLocal?: boolean,
          isTag?: boolean
        ) => {
          _projVec.set(wx, wy, wz);
          _projVec.project(camera);
          if (_projVec.z > 1) return;
          const sx = ((_projVec.x + 1) / 2) * w;
          const sy = ((-_projVec.y + 1) / 2) * h;
          if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) return;
          nextLabels.push({ key, text, subtext, speech, x: sx, y: sy, isLocal, isTag });
        };

        pushWorldLabel(
          'local',
          to3DX(localPosRef.current.x),
          3.45,
          to3DZ(localPosRef.current.y),
          `${curUser.displayName} · Nv.${curUser.level}`,
          undefined,
          latestSpeech.get(curUser.uid),
          true
        );

        for (const rp of players) {
          if (rp.uid === curUser.uid) continue;
          const actor = remoteActors.get(rp.uid);
          if (!actor) continue;
          pushWorldLabel(
            rp.uid,
            to3DX(actor.x),
            3.45,
            to3DZ(actor.y),
            `${rp.displayName} · Nv.${rp.level}`,
            rp.petName,
            latestSpeech.get(rp.uid)
          );
        }

        for (const npc of npcs) {
          pushWorldLabel(npc.id, to3DX(npc.x), 3.4, to3DZ(npc.y), npc.name, 'Clique p/ rosto e dica');
        }

        pushWorldLabel('tag-barn', to3DX(215), 7.2, to3DZ(145), 'Celeiro', undefined, undefined, false, true);
        pushWorldLabel('tag-house', to3DX(695), 4.6, to3DZ(184), 'Sua Casa e Horta', 'Clique para construir', undefined, false, true);
        pushWorldLabel('tag-showcase', to3DX(940), 3.1, to3DZ(225), 'Vitrine 3D Modo Avançado', 'Ver exemplo 3D', undefined, false, true);
        pushWorldLabel('tag-fountain', to3DX(1310), 4.1, to3DZ(354), 'Praça Central', undefined, undefined, false, true);
        pushWorldLabel('tag-arena', to3DX(1600), 4.5, to3DZ(500), 'Arena de Disputas', 'Clique para competir', undefined, false, true);

        if (isWideOverview) {
          for (const z of ZONES) {
            const locked = z.requiresExpansion && !curUser.mapExpansionUnlocked;
            pushWorldLabel(
              `zone-${z.id}`,
              to3DX(z.bounds.x + z.bounds.w / 2),
              1.6,
              to3DZ(z.bounds.y + 70),
              z.label,
              locked ? 'Bloqueado (Pós-Nível 3)' : 'Liberado',
              undefined,
              false,
              true
            );
          }
        }

        if (!curUser.mapExpansionUnlocked) {
          pushWorldLabel('tag-portal', 0, 2.2, to3DZ(690), 'Portal Pós-Nível 3', 'Clique para liberar', undefined, false, true);
        }

        setLabels(nextLabels);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 16);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('wheel', handleWheel);
      domEl.removeEventListener('contextmenu', handleContextMenu);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);

      disposeObjectTree(scene);
      grassTex.dispose();
      flowerGrassTex.dispose();
      cobbleTex.dispose();
      sandTex.dispose();
      woodTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (domEl.parentElement === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-sky-200">
      <div ref={mountRef} className="h-full w-full" />

      {/* Crisp DOM Labels Layer projected from 3D world coordinates */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {labels.map((lbl) => (
          <div
            key={lbl.key}
            style={{ transform: `translate(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px) translate(-50%, -100%)` }}
            className="absolute left-0 top-0 flex flex-col items-center gap-1"
          >
            {lbl.speech && (
              <div className="max-w-[210px] truncate rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-stone-900 shadow-md border border-stone-200">
                {lbl.speech}
              </div>
            )}
            <div
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold whitespace-nowrap shadow-sm ${
                lbl.isLocal
                  ? 'bg-emerald-700 text-white'
                  : lbl.isTag
                  ? 'bg-amber-900/90 text-amber-50 border border-amber-300/40'
                  : 'bg-stone-900/80 text-white'
              }`}
            >
              {lbl.text}
              {lbl.subtext ? <span className="ml-1 opacity-80 font-medium">· {lbl.subtext}</span> : null}
            </div>
          </div>
        ))}
      </div>

      {/* Subtle Bottom-Left Camera Tip */}
      <div className="pointer-events-none fixed left-3 bottom-36 sm:bottom-44 z-10 hidden sm:block">
        <div className="rounded-lg bg-stone-950/65 px-2.5 py-1 text-[11px] font-medium text-white">
          Clique no chão ou use WASD para andar · Botão direito arrasta a câmera 3D · Roda dá zoom
        </div>
      </div>

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-sky-900/75 text-white text-sm font-bold">
          Restaurando visualização 3D...
        </div>
      )}
    </div>
  );
};
