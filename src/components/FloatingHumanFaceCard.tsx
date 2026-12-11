import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Hammer, Minimize2, Sparkles, UserRound, ZoomIn, ZoomOut } from 'lucide-react';
import {
  AVATAR_MODELS,
  AvatarModel,
  BUILD_STRUCTURES,
  HOUSE_TIERS,
  UserProfile,
} from '../types/game';
import { buildHuman3D } from '../three/models3d';
import { createContactShadowTexture, detectSoftwareWebGL } from '../three/proceduralTextures';

export interface FocusedHumanTarget {
  name: string;
  avatarModel: AvatarModel;
  roleLabel: string;
  customTip?: string;
}

interface FloatingHumanFaceCardProps {
  user: UserProfile;
  focusedHuman: FocusedHumanTarget | null;
  onSelectHuman: (target: FocusedHumanTarget) => void;
  onOpenBuildModal: () => void;
}

function disposeTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) m.dispose();
    }
  });
}

const GUIDE_PRESETS: FocusedHumanTarget[] = [
  {
    name: 'Arquiteta Sofia',
    avatarModel: 'jardineira',
    roleLabel: 'Construtora · Feminino',
  },
  {
    name: 'Fazendeiro João',
    avatarModel: 'fazendeiro',
    roleLabel: 'Mestre de Obras · Masculino',
  },
  {
    name: 'Vet Clara',
    avatarModel: 'veterinaria',
    roleLabel: 'Cuidadora · Feminino',
  },
  {
    name: 'Chef Lucas',
    avatarModel: 'chef',
    roleLabel: 'Cozinheiro · Masculino',
  },
];

export const FloatingHumanFaceCard: React.FC<FloatingHumanFaceCardProps> = ({
  user,
  focusedHuman,
  onSelectHuman,
  onOpenBuildModal,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [faceZoom, setFaceZoom] = useState(1.45);
  const [tipIndex, setTipIndex] = useState(0);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const activeTarget: FocusedHumanTarget = focusedHuman || GUIDE_PRESETS[0];
  const avatarInfo = AVATAR_MODELS.find((a) => a.id === activeTarget.avatarModel) || AVATAR_MODELS[0];
  const genderLabel = avatarInfo.gender === 'feminino' ? 'Feminino' : 'Masculino';

  const buildingTips = useMemo(() => {
    const tips: string[] = [];
    if (activeTarget.customTip) tips.push(activeTarget.customTip);

    const houseTier = user.houseTier ?? 0;
    const built = user.builtStructures ?? [];

    if (houseTier === 0) {
      tips.push(
        `Compre sua primeira casa (${HOUSE_TIERS[1].name}, ${HOUSE_TIERS[1].cost} moedas) em Casa & Comida para começar a construir seu terreno!`
      );
    } else if (houseTier < 3) {
      const nextHouse = HOUSE_TIERS[houseTier + 1];
      tips.push(
        `Evolua sua moradia para ${nextHouse.name} (${nextHouse.cost} moedas) para deixar sua casa maior e mais bonita no mapa 3D!`
      );
    } else {
      tips.push('Sua Mansão da Vila está completa! Continue produzindo alimentos e competindo na Arena.');
    }

    for (const st of BUILD_STRUCTURES) {
      if (!built.includes(st.id)) {
        tips.push(`Dica de construção: faça a estrutura "${st.name}" (${st.cost} moedas) — ${st.benefit}`);
      }
    }

    tips.push(
      'Plante sementes na Horta, cozinhe pratos nutritivos na Cozinha e venda ou sirva para o seu bichinho crescer rápido!'
    );
    tips.push(
      'Clique em qualquer pessoa humana na vila 3D para dar zoom no rosto dela e ouvir conselhos de construção.'
    );

    return tips;
  }, [activeTarget.customTip, user.houseTier, user.builtStructures]);

  const currentTip = buildingTips[tipIndex % buildingTips.length] || buildingTips[0];

  const faceZoomRef = useRef(faceZoom);
  faceZoomRef.current = faceZoom;

  const avatarRef = useRef(activeTarget.avatarModel);
  avatarRef.current = activeTarget.avatarModel;

  useEffect(() => {
    if (!expanded) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.className = 'block h-full w-full cursor-grab active:cursor-grabbing outline-none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initDef = AVATAR_MODELS.find((a) => a.id === avatarRef.current);
    scene.background = new THREE.Color(initDef?.gender === 'feminino' ? 0xfdf2f8 : 0xeff6ff);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      50
    );

    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.05));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    keyLight.position.set(1.8, 4.2, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.75);
    rimLight.position.set(-2.2, 3.1, -2.0);
    scene.add(rimLight);

    const shadowTex = createContactShadowTexture();
    let humanMesh: THREE.Group | null = null;
    let builtModel: AvatarModel | null = null;

    let yaw = 0.18;
    let dragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw += (e.clientX - lastX) * 0.015;
      lastX = e.clientX;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      setFaceZoom((z) => Math.max(0.95, Math.min(2.6, Number((z + delta).toFixed(2)))));
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });

    let frameId = 0;
    let disposed = false;
    let t = 0;
    let prev = performance.now();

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
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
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
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      t += dt;

      if (builtModel !== avatarRef.current) {
        builtModel = avatarRef.current;
        if (humanMesh) {
          scene.remove(humanMesh);
          disposeTree(humanMesh);
        }
        humanMesh = buildHuman3D(builtModel, false, shadowTex);
        scene.add(humanMesh);
        const curDef = AVATAR_MODELS.find((a) => a.id === builtModel);
        scene.background = new THREE.Color(curDef?.gender === 'feminino' ? 0xfdf2f8 : 0xeff6ff);
      }

      if (humanMesh) {
        if (!dragging) yaw = Math.sin(t * 0.9) * 0.28;
        humanMesh.rotation.y = yaw;
        const rig = humanMesh.userData.rig as { headGroup?: THREE.Group } | undefined;
        if (rig?.headGroup) {
          rig.headGroup.rotation.x = Math.sin(t * 1.5) * 0.04;
        }
      }

      // Because buildHuman3D has scale 1.55, head center sits at y ≈ 2.60
      const dist = 2.15 / faceZoomRef.current;
      camera.position.set(0, 2.64, dist);
      camera.lookAt(0, 2.58, 0);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 16);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      disposeTree(scene);
      shadowTex.dispose();
      renderer.dispose();
      if (domEl.parentElement === container) {
        container.removeChild(domEl);
      }
    };
  }, [expanded]);

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="pointer-events-auto fixed right-3 top-14 z-20 inline-flex items-center gap-1.5 rounded-lg bg-white/95 hover:bg-stone-50 border border-stone-200 shadow-md px-2.5 py-1.5 text-[11px] font-bold text-stone-900 cursor-pointer"
      >
        <UserRound className="w-3.5 h-3.5 text-emerald-700" />
        <span>Mini Rosto & Dicas</span>
      </button>
    );
  }

  return (
    <div className="pointer-events-auto fixed right-3 top-14 z-20 w-48 rounded-xl bg-white/95 border border-stone-200 shadow-lg overflow-hidden text-stone-900">
      {/* Compact Miniature Header */}
      <div className="px-2 py-1 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-1">
        <div className="min-w-0 flex items-center gap-1">
          <span className="text-[11px] font-bold font-display truncate">{activeTarget.name}</span>
          <span
            className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-bold leading-none ${
              avatarInfo.gender === 'feminino'
                ? 'bg-rose-100 text-rose-800'
                : 'bg-sky-100 text-sky-800'
            }`}
          >
            {avatarInfo.gender === 'feminino' ? 'Fem' : 'Masc'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="rounded p-0.5 text-stone-500 hover:bg-stone-200 hover:text-stone-900 cursor-pointer shrink-0"
          aria-label="Minimizar miniatura"
          title="Minimizar"
        >
          <Minimize2 className="w-3 h-3" />
        </button>
      </div>

      {/* Miniature 3D Face Close-Up Viewport with Zoom */}
      <div className="relative h-24 w-full border-b border-stone-200">
        <div ref={mountRef} className="h-full w-full" />

        {/* Miniature Face Zoom Controls */}
        <div className="absolute bottom-1 right-1 inline-flex items-center rounded-md bg-white/95 border border-stone-200 shadow-sm p-0.5">
          <button
            type="button"
            onClick={() => setFaceZoom((z) => Math.max(0.95, Number((z - 0.2).toFixed(2))))}
            className="rounded p-0.5 hover:bg-stone-100 cursor-pointer"
            title="Diminuir zoom do rosto"
            aria-label="Diminuir zoom do rosto"
          >
            <ZoomOut className="w-3 h-3" />
          </button>
          <span className="px-1 text-[9px] font-bold font-num text-stone-800">
            {Math.round(faceZoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setFaceZoom((z) => Math.min(2.6, Number((z + 0.2).toFixed(2))))}
            className="rounded p-0.5 hover:bg-stone-100 cursor-pointer"
            title="Dar zoom no rosto"
            aria-label="Dar zoom no rosto"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
        </div>

        {/* Miniature Feminino / Masculino Switcher */}
        <div className="absolute top-1 left-1 flex gap-1">
          <button
            type="button"
            onClick={() => onSelectHuman(GUIDE_PRESETS[0])}
            className={`rounded px-1.5 py-0.5 text-[9px] font-bold shadow-sm cursor-pointer ${
              avatarInfo.gender === 'feminino'
                ? 'bg-rose-600 text-white'
                : 'bg-white/95 text-stone-700 hover:bg-rose-50'
            }`}
          >
            Fem
          </button>
          <button
            type="button"
            onClick={() => onSelectHuman(GUIDE_PRESETS[1])}
            className={`rounded px-1.5 py-0.5 text-[9px] font-bold shadow-sm cursor-pointer ${
              avatarInfo.gender === 'masculino'
                ? 'bg-sky-700 text-white'
                : 'bg-white/95 text-stone-700 hover:bg-sky-50'
            }`}
          >
            Masc
          </button>
        </div>
      </div>

      {/* Miniature Construction Tip Box */}
      <div className="p-2 space-y-1.5">
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-1.5">
          <div className="flex items-center gap-1 text-[10px] font-bold text-amber-900 mb-0.5">
            <Sparkles className="w-3 h-3 text-amber-700 shrink-0" />
            <span>Dica de Construção</span>
          </div>
          <p className="text-[10px] text-stone-800 leading-snug line-clamp-3">{currentTip}</p>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setTipIndex((i) => i + 1)}
            className="rounded-md border border-stone-300 bg-white hover:bg-stone-50 px-2 py-1 text-[10px] font-bold text-stone-700 cursor-pointer"
          >
            Próxima
          </button>
          <button
            type="button"
            onClick={onOpenBuildModal}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white px-2 py-1 text-[10px] font-bold cursor-pointer"
          >
            <Hammer className="w-3 h-3" />
            <span>Construir</span>
          </button>
        </div>
      </div>
    </div>
  );
};
