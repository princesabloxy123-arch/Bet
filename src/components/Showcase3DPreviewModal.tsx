import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowLeft, Crown, Lock, Map as MapIcon, Sparkles } from 'lucide-react';
import {
  OUTFIT_INFO,
  PET_SPECIES_INFO,
  PetOutfit,
  PetSpecies,
  PetStage,
  STAGE_LABELS,
} from '../types/game';
import { createContactShadowTexture, detectSoftwareWebGL } from '../three/proceduralTextures';
import { animatePet3D, buildPet3D, buildTree3D } from '../three/models3d';

interface Showcase3DPreviewModalProps {
  open: boolean;
  initialTab?: 'pets' | 'maps';
  advancedUnlocked: boolean;
  mapUnlocked: boolean;
  onClose: () => void;
  onUnlockAdvanced: () => void;
  onUnlockMap: () => void;
}

export const Showcase3DPreviewModal: React.FC<Showcase3DPreviewModalProps> = ({
  open,
  initialTab = 'pets',
  advancedUnlocked,
  mapUnlocked,
  onClose,
  onUnlockAdvanced,
  onUnlockMap,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [tab, setTab] = useState<'pets' | 'maps'>(initialTab);
  const [species, setSpecies] = useState<PetSpecies>('puppy');
  const [modeSample, setModeSample] = useState<'basic' | 'advanced'>('advanced');
  const [outfit, setOutfit] = useState<PetOutfit>('coroa_real');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.className = 'block h-full w-full outline-none cursor-grab active:cursor-grabbing';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe0f2fe);
    scene.fog = new THREE.FogExp2(0xe0f2fe, 0.03);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      80
    );
    camera.position.set(2.2, 1.85, 3.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.enablePan = false;
    controls.minDistance = 1.8;
    controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 0.65, 0);

    const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x4d7c3f, 0.85);
    const sun = new THREE.DirectionalLight(0xfff5db, 2.1);
    sun.position.set(4, 7, 5);
    sun.castShadow = !isSoftwareGl;
    scene.add(hemi, sun);

    const shadowTex = createContactShadowTexture();

    const subjectGroup = new THREE.Group();
    scene.add(subjectGroup);

    if (tab === 'pets') {
      // Turntable pedestal
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.35, 1.5, 0.25, 28),
        new THREE.MeshStandardMaterial({
          color: modeSample === 'advanced' ? 0xfef3c7 : 0xe7e5e4,
          roughness: 0.45,
          metalness: modeSample === 'advanced' ? 0.2 : 0.02,
        })
      );
      pedestal.position.y = -0.125;
      pedestal.receiveShadow = true;
      subjectGroup.add(pedestal);

      const stage: PetStage = modeSample === 'advanced' ? 'adulto' : 'bebe';
      const activeOutfit: PetOutfit = modeSample === 'advanced' ? outfit : 'padrao';
      const pet3d = buildPet3D(species, stage, activeOutfit, shadowTex);
      pet3d.userData.isPet = true;
      subjectGroup.add(pet3d);
    } else {
      // 3D Map Expansion Diorama (Vale, Praia, Reserva)
      controls.target.set(0, 0.4, 0);
      camera.position.set(3.8, 3.3, 4.6);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.75, 0.35, 32),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
      );
      base.position.y = -0.175;
      subjectGroup.add(base);

      // 3 Mini Biomes
      const vale = new THREE.Mesh(
        new THREE.CylinderGeometry(2.45, 2.45, 0.1, 24, 1, false, 0, Math.PI * 0.66),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.88 })
      );
      vale.position.y = 0.05;
      const praia = new THREE.Mesh(
        new THREE.CylinderGeometry(2.45, 2.45, 0.1, 24, 1, false, Math.PI * 0.66, Math.PI * 0.66),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 })
      );
      praia.position.y = 0.05;
      const reserva = new THREE.Mesh(
        new THREE.CylinderGeometry(2.45, 2.45, 0.1, 24, 1, false, Math.PI * 1.32, Math.PI * 0.68),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.1 })
      );
      reserva.position.y = 0.05;
      subjectGroup.add(vale, praia, reserva);

      // Mini Trees & Royal Pet on the diorama
      const miniTree = buildTree3D();
      miniTree.scale.setScalar(0.32);
      miniTree.position.set(1.05, 0.1, 0.65);
      const miniTree2 = buildTree3D();
      miniTree2.scale.setScalar(0.26);
      miniTree2.position.set(1.3, 0.1, -0.35);
      subjectGroup.add(miniTree, miniTree2);

      const explorerPet = buildPet3D(species, 'jovem', 'chapeu_palha', shadowTex);
      explorerPet.scale.setScalar(0.72);
      explorerPet.position.set(-0.6, 0.1, 0.8);
      explorerPet.userData.isPet = true;
      subjectGroup.add(explorerPet);
    }

    let disposed = false;
    let frameId = 0;
    let prevTs = performance.now();
    let elapsed = 0;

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
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - prevTs) / 1000, 0.05);
      prevTs = now;
      elapsed += dt;

      subjectGroup.rotation.y += dt * 0.38;
      subjectGroup.children.forEach((c) => {
        if (c.userData.isPet) animatePet3D(c as THREE.Group, elapsed, false, 95);
      });

      controls.update();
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
      controls.dispose();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          const arr = Array.isArray(m.material) ? m.material : [m.material];
          arr.forEach((mat) => mat.dispose());
        }
      });
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [open, tab, species, modeSample, outfit]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 text-stone-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <h2 className="text-xl font-bold font-display">Vitrine 3D — Modo Básico vs Modo Avançado</h2>
              <p className="text-xs text-stone-600">
                Gire o modelo 3D com o mouse para comparar seu bichinho inicial com os trajes e mapas desbloqueáveis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar</span>
          </button>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('pets')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 cursor-pointer ${
              tab === 'pets' ? 'bg-white text-amber-800 shadow-sm' : 'text-stone-600'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Exemplo 3D de Bichinhos e Roupas</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('maps')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 cursor-pointer ${
              tab === 'maps' ? 'bg-white text-emerald-800 shadow-sm' : 'text-stone-600'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Prévia 3D do Mapa Pós-Nível 3</span>
          </button>
        </div>

        {/* 3D Viewport */}
        <div ref={mountRef} className="h-72 sm:h-80 w-full rounded-xl border border-stone-200 overflow-hidden bg-sky-100" />

        {/* Interactive Controls */}
        {tab === 'pets' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-stone-700">1. Escolha o Bichinho 3D:</p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(PET_SPECIES_INFO) as PetSpecies[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpecies(sp)}
                    className={`rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer ${
                      species === sp
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {PET_SPECIES_INFO[sp].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-stone-700">2. Compare Básico vs Avançado:</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setModeSample('basic')}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer ${
                    modeSample === 'basic'
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  Modo Básico ({STAGE_LABELS.bebe})
                </button>
                <button
                  type="button"
                  onClick={() => setModeSample('advanced')}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer ${
                    modeSample === 'advanced'
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  Modo Avançado ({STAGE_LABELS.adulto})
                </button>
              </div>

              {modeSample === 'advanced' && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(['coroa_real', 'capa_super', 'jaqueta_pop', 'chapeu_palha'] as PetOutfit[]).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setOutfit(o)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        outfit === o ? 'border-amber-700 bg-amber-100 text-amber-950' : 'border-stone-200 bg-white'
                      }`}
                    >
                      {OUTFIT_INFO[o].label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-stone-700 leading-relaxed">
            <strong>Prévia do Mapa Expandido (Pós-Nível 3):</strong> Ao liberar com o Administrador, você desbloqueia o <strong>Vale das Flores</strong>, a <strong>Praia dos Bichinhos</strong> com mar azul e a <strong>Reserva Mágica</strong> diretamente no seu mundo 3D!
          </div>
        )}

        {/* Unlock Call-To-Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3">
          <p className="text-xs text-stone-600">
            Gostou do exemplo 3D? Você pode usar no seu login após aprovação do Administrador.
          </p>
          <div className="flex items-center gap-2">
            {tab === 'pets' && !advancedUnlocked && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onUnlockAdvanced();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Desbloquear Modo Avançado (R$ 10,00)</span>
              </button>
            )}
            {tab === 'maps' && !mapUnlocked && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onUnlockMap();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Liberar Novos Mapas (R$ 15,00)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
