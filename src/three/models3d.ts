import * as THREE from 'three';
import {
  AVATAR_MODELS,
  AvatarModel,
  HOUSE_TIERS,
  OUTFIT_INFO,
  PET_SPECIES_INFO,
  PetOutfit,
  PetSpecies,
  PetStage,
} from '../types/game';

export const WORLD_SCALE = 0.08;
export const WORLD_CENTER_X = 900;
export const WORLD_CENTER_Y = 630;

export function to3DX(x: number): number {
  return (x - WORLD_CENTER_X) * WORLD_SCALE;
}

export function to3DZ(y: number): number {
  return (y - WORLD_CENTER_Y) * WORLD_SCALE;
}

export function to2DX(wx: number): number {
  return wx / WORLD_SCALE + WORLD_CENTER_X;
}

export function to2DY(wz: number): number {
  return wz / WORLD_SCALE + WORLD_CENTER_Y;
}

const SKIN_TONES: Record<AvatarModel, number> = {
  fazendeiro: 0xf1c27d,
  jardineira: 0xe0ac69,
  veterinaria: 0xffdbac,
  aventureiro: 0xc68642,
  chef: 0xf1c27d,
  artista: 0x8d5524,
};

function createContactShadow(shadowTex: THREE.Texture, rx: number, rz: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

const EYE_COLORS: Record<AvatarModel, number> = {
  fazendeiro: 0x5c3a21,
  jardineira: 0x15803d,
  veterinaria: 0x0284c7,
  aventureiro: 0x451a03,
  chef: 0x3b2314,
  artista: 0x4c1d95,
};

const HAIR_COLORS: Record<AvatarModel, number> = {
  fazendeiro: 0x3b2314,
  jardineira: 0x7c2d12,
  veterinaria: 0xb45309,
  aventureiro: 0x1c1917,
  chef: 0x292524,
  artista: 0x1e1b4b,
};

export function buildHuman3D(
  avatarModel: AvatarModel,
  isLocal: boolean,
  shadowTex: THREE.Texture
): THREE.Group {
  const root = new THREE.Group();
  const modelDef = AVATAR_MODELS.find((a) => a.id === avatarModel) || AVATAR_MODELS[0];
  const isFemale = modelDef.gender === 'feminino';
  const shirtHex = new THREE.Color(modelDef.shirtColor);
  const hatHex = new THREE.Color(modelDef.hatColor);
  const skinHex = SKIN_TONES[avatarModel] || 0xf1c27d;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.56, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72, metalness: 0.04 });
  const skirtMat = new THREE.MeshStandardMaterial({
    color: shirtHex.clone().multiplyScalar(0.76),
    roughness: 0.75,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2f3e4e, roughness: 0.85, metalness: 0.02 });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x7c2d12 : 0x452719,
    roughness: 0.45,
    metalness: 0.08,
  });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.65, metalness: 0.05 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: EYE_COLORS[avatarModel] || 0x3b2314,
    roughness: 0.2,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.15 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hairMat = new THREE.MeshStandardMaterial({
    color: HAIR_COLORS[avatarModel] || 0x3b2314,
    roughness: 0.82,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xfda4af : 0xfb923c,
    roughness: 0.9,
    transparent: true,
    opacity: isFemale ? 0.55 : 0.25,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xe11d48 : 0xb4533c,
    roughness: 0.42,
  });

  // Noticeably larger human scale so characters stand out clearly in the 3D village
  root.scale.setScalar(1.55);
  root.add(createContactShadow(shadowTex, 0.58, 0.58));

  if (isLocal) {
    const ringGeo = new THREE.RingGeometry(0.48, 0.6, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x16a34a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    root.add(ring);
  }

  // Legs pivoted at hip (y = 0.74)
  const makeLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.74, 0);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.092 : 0.112, 0.44, 6, 10),
      isFemale ? skinMat : pantsMat
    );
    thigh.position.y = -0.29;
    thigh.castShadow = true;
    pivot.add(thigh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.16 : 0.2, 0.14, 0.29), shoeMat);
    shoe.position.set(0, -0.64, 0.05);
    shoe.castShadow = true;
    pivot.add(shoe);

    return pivot;
  };

  const leftLeg = makeLeg(isFemale ? -0.13 : -0.16);
  const rightLeg = makeLeg(isFemale ? 0.13 : 0.16);
  root.add(leftLeg, rightLeg);

  // Upper body group for breathing/bob
  const upper = new THREE.Group();
  upper.position.y = 0.74;
  root.add(upper);

  // Pelvis belt
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.21 : 0.25, isFemale ? 0.23 : 0.26, 0.11, 14),
    new THREE.MeshStandardMaterial({ color: isFemale ? 0xf59e0b : 0x78350f, roughness: 0.35, metalness: 0.2 })
  );
  belt.position.y = 0.05;
  belt.castShadow = true;
  upper.add(belt);

  // Skirt for Feminino models
  if (isFemale) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 0.42, 18), skirtMat);
    skirt.position.y = -0.14;
    skirt.castShadow = true;
    upper.add(skirt);
  }

  // Torso sculpted jacket/shirt
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(isFemale ? 0.21 : 0.25, 0.35, 8, 14), shirtMat);
  torso.scale.set(isFemale ? 0.96 : 1.15, 1, isFemale ? 0.74 : 0.82);
  torso.position.y = 0.34;
  torso.castShadow = true;
  upper.add(torso);

  // Role detail (backpack, apron, scarf/collar)
  if (avatarModel === 'aventureiro') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.4, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
    );
    pack.position.set(0, 0.36, -0.23);
    pack.castShadow = true;
    upper.add(pack);
  } else if (avatarModel === 'chef' || avatarModel === 'veterinaria') {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.44, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 })
    );
    apron.position.set(0, 0.26, 0.18);
    upper.add(apron);
  } else if (isFemale) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.03, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.57, 0.02);
    upper.add(collar);
  }

  // Arms pivoted at shoulder (y = 0.56)
  const makeArm = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.56, 0);

    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.072 : 0.09, 0.27, 6, 10),
      shirtMat
    );
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.06 : 0.075, 0.19, 6, 10),
      skinMat
    );
    forearm.position.y = -0.36;
    forearm.castShadow = true;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.072 : 0.084, 10, 10), skinMat);
    hand.position.y = -0.49;
    pivot.add(hand);

    return pivot;
  };

  const armOffset = isFemale ? 0.29 : 0.36;
  const leftArm = makeArm(-armOffset);
  const rightArm = makeArm(armOffset);
  upper.add(leftArm, rightArm);

  // Neck + Expressive Head group (built with rich facial details for 3D Zoom Portrait!)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.72;
  upper.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.1, 0.14, 10), skinMat);
  neck.position.y = -0.02;
  headGroup.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.255, 22, 18), skinMat);
  cranium.scale.set(isFemale ? 0.93 : 1.0, 1.05, 0.96);
  cranium.position.y = 0.22;
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Ears
  [-0.24, 0.24].forEach((earX) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    ear.scale.set(0.55, 1.0, 0.75);
    ear.position.set(earX, 0.21, 0);
    headGroup.add(ear);
  });

  // Sculpted Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.034 : 0.042, 10, 10), skinMat);
  nose.scale.set(0.95, 1.05, 1.15);
  nose.position.set(0, 0.2, 0.242);
  headGroup.add(nose);

  // Rosy Cheeks
  [-0.135, 0.135].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), blushMat);
    cheek.scale.set(1.2, 0.7, 0.45);
    cheek.position.set(cx, 0.17, 0.21);
    headGroup.add(cheek);
  });

  // Smiling Mouth / Lips
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(isFemale ? 0.042 : 0.046, isFemale ? 0.014 : 0.011, 8, 14, Math.PI), lipMat);
  mouth.rotation.x = Math.PI;
  mouth.position.set(0, 0.125, 0.225);
  headGroup.add(mouth);

  // Detailed Eyes: Sclera + Iris + Pupil + Glint + Eyebrows + Eyelashes
  [-0.088, 0.088].forEach((ex, idx) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), eyeWhiteMat);
    sclera.scale.set(1.05, 1.15, 0.55);
    sclera.position.set(ex, 0.255, 0.222);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.029, 10, 10), irisMat);
    iris.scale.set(1, 1, 0.6);
    iris.position.set(ex, 0.255, 0.238);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), eyePupilMat);
    pupil.position.set(ex, 0.255, 0.248);
    headGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), glintMat);
    glint.position.set(ex + 0.01, 0.266, 0.258);
    headGroup.add(glint);

    // Eyebrows
    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, isFemale ? 0.016 : 0.025, 0.018),
      hairMat
    );
    brow.position.set(ex, 0.315, 0.228);
    brow.rotation.z = idx === 0 ? 0.08 : -0.08;
    headGroup.add(brow);

    // Feminine Eyelashes
    if (isFemale) {
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.012, 0.015), eyePupilMat);
      lash.position.set(ex, 0.29, 0.236);
      lash.rotation.z = idx === 0 ? 0.14 : -0.14;
      headGroup.add(lash);
    }
  });

  // Hair styling: Feminino vs Masculino
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.264, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.24;
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  if (isFemale) {
    // Long hair cascading down back & framing cheeks
    const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 8, 12), hairMat);
    backHair.scale.set(1.12, 1.0, 0.65);
    backHair.position.set(0, 0.06, -0.14);
    backHair.castShadow = true;
    headGroup.add(backHair);

    [-0.19, 0.19].forEach((bx) => {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 6, 10), hairMat);
      sideLock.position.set(bx, 0.12, 0.06);
      headGroup.add(sideLock);
    });

    // Ponytail / hair accent for Veterinaria or Artista
    const accentRibbon = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 10),
      new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.4 })
    );
    accentRibbon.position.set(0.16, 0.36, 0.08);
    headGroup.add(accentRibbon);
  } else {
    // Sideburns for Masculino
    [-0.22, 0.22].forEach((sx) => {
      const sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.1, 0.08), hairMat);
      sideburn.position.set(sx, 0.22, 0.05);
      headGroup.add(sideburn);
    });
  }

  // Hat by AvatarModel (kept high enough so face & eyes stay 100% clear!)
  if (avatarModel === 'fazendeiro' || avatarModel === 'jardineira') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 18), hatMat);
    brim.position.y = 0.43;
    brim.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.16, 16), hatMat);
    crown.position.y = 0.51;
    crown.castShadow = true;
    headGroup.add(brim, crown);
  } else if (avatarModel === 'chef') {
    const chefBand = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.14, 16), hatMat);
    chefBand.position.y = 0.46;
    const chefPuff = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), hatMat);
    chefPuff.scale.set(1, 0.72, 1);
    chefPuff.position.y = 0.6;
    headGroup.add(chefBand, chefPuff);
  } else if (avatarModel === 'aventureiro') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46),
      hatMat
    );
    capDome.position.y = 0.29;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.18), hatMat);
    visor.position.set(0, 0.37, 0.23);
    headGroup.add(capDome, visor);
  }

  root.userData.rig = { leftLeg, rightLeg, leftArm, rightArm, upper, headGroup };
  return root;
}

export function animateHuman3D(group: THREE.Group, animTime: number, walking: boolean): void {
  const rig = group.userData.rig as
    | {
        leftLeg: THREE.Group;
        rightLeg: THREE.Group;
        leftArm: THREE.Group;
        rightArm: THREE.Group;
        upper: THREE.Group;
        headGroup: THREE.Group;
      }
    | undefined;
  if (!rig) return;

  if (walking) {
    const swing = Math.sin(animTime * 9.5) * 0.58;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.85;
    rig.rightArm.rotation.x = swing * 0.85;
    rig.upper.position.y = 0.74 + Math.abs(Math.sin(animTime * 9.5)) * 0.05;
    rig.headGroup.rotation.y = Math.sin(animTime * 4.5) * 0.05;
  } else {
    rig.leftLeg.rotation.x *= 0.85;
    rig.rightLeg.rotation.x *= 0.85;
    rig.leftArm.rotation.x *= 0.85;
    rig.rightArm.rotation.x *= 0.85;
    rig.upper.position.y = 0.74 + Math.sin(animTime * 2.4) * 0.015;
    rig.headGroup.rotation.y = Math.sin(animTime * 1.4) * 0.08;
  }
}

export function buildPet3D(
  species: PetSpecies,
  stage: PetStage,
  outfit: PetOutfit,
  shadowTex: THREE.Texture
): THREE.Group {
  const root = new THREE.Group();
  const sp = PET_SPECIES_INFO[species] || PET_SPECIES_INFO.puppy;
  const furBase = new THREE.Color(sp.furColor);
  const furLight = furBase.clone().lerp(new THREE.Color('#fff7ed'), 0.65);
  const accentColor = new THREE.Color(sp.accentColor);

  const furMat = new THREE.MeshStandardMaterial({ color: furBase, roughness: 0.88, metalness: 0.02 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: furLight, roughness: 0.9, metalness: 0.01 });
  const darkFurMat = new THREE.MeshStandardMaterial({
    color: furBase.clone().multiplyScalar(0.62),
    roughness: 0.85,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: species === 'kitten' || species === 'bunny' ? 0xf472b6 : 0x1c1917,
    roughness: 0.14,
    metalness: 0.15,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.2 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6, metalness: 0.08 });

  const stageScale = stage === 'bebe' ? 0.76 : stage === 'jovem' ? 0.96 : 1.18;
  root.add(createContactShadow(shadowTex, 0.45 * stageScale, 0.55 * stageScale));

  const bodyRig = new THREE.Group();
  bodyRig.scale.setScalar(stageScale);
  root.add(bodyRig);

  // Sculpted Torso (chest + barrel + haunch)
  const torso = new THREE.Group();
  torso.position.y = 0.42;
  bodyRig.add(torso);

  const mainBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 10, 16), furMat);
  mainBody.rotation.x = Math.PI / 2;
  mainBody.scale.set(1.0, 1.0, 0.94);
  mainBody.castShadow = true;
  torso.add(mainBody);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), bellyMat);
  chest.position.set(0, -0.02, 0.22);
  chest.scale.set(0.92, 0.95, 0.9);
  chest.castShadow = true;
  torso.add(chest);

  // Outfit: Stylish Jacket or Hero Cape
  if (outfit === 'jaqueta_pop') {
    const jacket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.235, 0.235, 0.36, 14),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42, metalness: 0.15 })
    );
    jacket.rotation.x = Math.PI / 2;
    jacket.position.set(0, 0.01, 0.02);
    torso.add(jacket);
  }
  if (outfit === 'capa_super') {
    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.62, 10, 1, true, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, side: THREE.DoubleSide })
    );
    cape.position.set(0, 0.14, -0.16);
    cape.rotation.x = -Math.PI * 0.62;
    cape.castShadow = true;
    torso.add(cape);
  }

  // Collar / Bandana
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 18), accentMat);
  collar.rotation.x = Math.PI / 2 - 0.3;
  collar.position.set(0, 0.12, 0.24);
  torso.add(collar);

  if (species === 'calf') {
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
    );
    bell.position.set(0, 0.04, 0.39);
    torso.add(bell);
  }

  // Articulated 4 Legs with paws/hooves
  const makeLeg = (x: number, z: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.36, z);

    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.2, 6, 10), furMat);
    limb.position.y = -0.15;
    limb.castShadow = true;
    pivot.add(limb);

    const pawMat =
      species === 'calf'
        ? new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.35 })
        : bellyMat;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), pawMat);
    paw.scale.set(1, 0.65, 1.2);
    paw.position.set(0, -0.31, 0.025);
    pivot.add(paw);

    bodyRig.add(pivot);
    return pivot;
  };

  const legFL = makeLeg(-0.14, 0.21);
  const legFR = makeLeg(0.14, 0.21);
  const legBL = makeLeg(-0.14, -0.21);
  const legBR = makeLeg(0.14, -0.21);

  // Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.48, -0.32);
  bodyRig.add(tailPivot);

  if (species === 'bunny') {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), bellyMat);
    puff.position.set(0, 0.02, -0.04);
    tailPivot.add(puff);
  } else {
    const tailLen = species === 'kitten' ? 0.42 : 0.28;
    const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, tailLen, 6, 10), darkFurMat);
    tailMesh.position.set(0, 0.14, -0.12);
    tailMesh.rotation.x = -0.75;
    tailPivot.add(tailMesh);
  }

  // Head Group
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0.32);
  bodyRig.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), furMat);
  cranium.scale.set(1.02, 0.96, 1.05);
  cranium.castShadow = true;
  head.add(cranium);

  // Muzzle / Snout
  const muzzleSize = species === 'calf' ? 0.14 : species === 'puppy' ? 0.115 : 0.095;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(muzzleSize, 14, 12), bellyMat);
  muzzle.scale.set(1.12, 0.85, 1.05);
  muzzle.position.set(0, -0.055, 0.185);
  head.add(muzzle);

  // Wet shiny nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), noseMat);
  nose.scale.set(1.2, 0.85, 0.9);
  nose.position.set(0, -0.02, 0.275);
  head.add(nose);

  // Glossy Eyes + Specular Glint
  [-0.088, 0.088].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), eyeMat);
    eye.position.set(ex, 0.045, 0.19);
    head.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), glintMat);
    glint.position.set(ex + 0.014, 0.06, 0.225);
    head.add(glint);
  });

  // Species-specific Ears & Details
  if (species === 'puppy') {
    [-0.2, 0.2].forEach((ex, i) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 6, 10), darkFurMat);
      ear.position.set(ex, -0.01, 0.02);
      ear.rotation.z = i === 0 ? 0.35 : -0.35;
      ear.rotation.x = 0.2;
      ear.castShadow = true;
      head.add(ear);
    });
  } else if (species === 'kitten') {
    [-0.13, 0.13].forEach((ex, i) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.17, 10), darkFurMat);
      ear.position.set(ex, 0.22, 0.01);
      ear.rotation.z = i === 0 ? 0.24 : -0.24;
      ear.castShadow = true;
      head.add(ear);
    });
  } else if (species === 'bunny') {
    [-0.09, 0.09].forEach((ex, i) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.28, 6, 10), furMat);
      ear.position.set(ex, 0.31, -0.02);
      ear.rotation.z = i === 0 ? 0.12 : -0.12;
      ear.castShadow = true;
      head.add(ear);

      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.21, 6, 8), noseMat);
      inner.position.set(ex, 0.3, 0.01);
      inner.rotation.z = i === 0 ? 0.12 : -0.12;
      head.add(inner);
    });
  } else if (species === 'calf') {
    [-0.17, 0.17].forEach((ex, i) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.11, 6, 8), darkFurMat);
      ear.position.set(ex, 0.04, 0);
      ear.rotation.z = i === 0 ? 1.15 : -1.15;
      head.add(ear);
    });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
    [-0.1, 0.1].forEach((hx, i) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 10), hornMat);
      horn.position.set(hx, 0.21, 0.02);
      horn.rotation.z = i === 0 ? 0.3 : -0.3;
      head.add(horn);
    });
  }

  // Head Outfits (Straw Hat or Royal Gold Crown)
  if (outfit === 'chapeu_palha') {
    const strawMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.78 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.03, 18), strawMat);
    brim.position.set(0, 0.2, 0.02);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.11, 16), strawMat);
    top.position.set(0, 0.26, 0.02);
    head.add(brim, top);
  } else if (outfit === 'coroa_real') {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.92, roughness: 0.18 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.08, 12), goldMat);
    band.position.set(0, 0.24, 0.02);
    head.add(band);
    for (let i = 0; i < 5; i++) {
      const ang = (Math.PI * 2 * i) / 5;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 6), goldMat);
      spike.position.set(Math.cos(ang) * 0.11, 0.3, Math.sin(ang) * 0.11 + 0.02);
      head.add(spike);
    }
  }

  // Also add outfit info comment metadata if needed
  void OUTFIT_INFO[outfit];

  root.userData.rig = { legs: [legFL, legFR, legBL, legBR], tailPivot, head, bodyRig, stageScale };
  return root;
}

export function animatePet3D(
  group: THREE.Group,
  animTime: number,
  moving: boolean,
  happiness = 80
): void {
  const rig = group.userData.rig as
    | {
        legs: THREE.Group[];
        tailPivot: THREE.Group;
        head: THREE.Group;
        bodyRig: THREE.Group;
        stageScale: number;
      }
    | undefined;
  if (!rig) return;

  const wagSpeed = 5 + (happiness / 100) * 6;
  rig.tailPivot.rotation.y = Math.sin(animTime * wagSpeed) * 0.52;

  if (moving) {
    const stride = Math.sin(animTime * 12) * 0.65;
    rig.legs[0].rotation.x = stride;
    rig.legs[3].rotation.x = stride;
    rig.legs[1].rotation.x = -stride;
    rig.legs[2].rotation.x = -stride;
    rig.bodyRig.position.y = Math.abs(Math.sin(animTime * 12)) * 0.08;
    rig.head.rotation.z = Math.sin(animTime * 6) * 0.06;
  } else {
    for (const l of rig.legs) l.rotation.x *= 0.85;
    rig.bodyRig.position.y = Math.sin(animTime * 3) * 0.015;
    rig.head.rotation.y = Math.sin(animTime * 1.8) * 0.12;
    rig.head.rotation.z = Math.sin(animTime * 1.1) * 0.05;
  }
}

export function buildFarmAnimal3D(
  kind: 'chicken' | 'sheep' | 'pig' | 'horse',
  shadowTex: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  const baseColor =
    kind === 'chicken' ? 0xfef3c7 : kind === 'sheep' ? 0xf8fafc : kind === 'pig' ? 0xf9a8d4 : 0x78350f;
  const bodyMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
  const size = kind === 'chicken' ? 0.35 : kind === 'horse' ? 0.95 : 0.62;

  g.add(createContactShadow(shadowTex, size * 0.9, size));

  if (kind === 'chicken') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), bodyMat);
    body.scale.set(0.95, 0.9, 1.25);
    body.position.y = 0.28;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), bodyMat);
    head.position.set(0, 0.48, 0.2);
    const beak = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.11, 8),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
    );
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.47, 0.34);
    const comb = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.09, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
    );
    comb.position.set(0, 0.6, 0.19);
    g.add(body, head, beak, comb);
  } else {
    const radius = kind === 'horse' ? 0.34 : 0.28;
    const len = kind === 'horse' ? 0.65 : 0.42;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(radius, len, 8, 12), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = kind === 'horse' ? 0.82 : 0.48;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(kind === 'horse' ? 0.2 : 0.19, 12, 12),
      kind === 'sheep' ? darkMat : bodyMat
    );
    head.position.set(0, kind === 'horse' ? 1.15 : 0.62, kind === 'horse' ? 0.52 : 0.38);
    head.castShadow = true;
    g.add(head);

    [
      [-0.14, 0.22],
      [0.14, 0.22],
      [-0.14, -0.22],
      [0.14, -0.22],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.048, kind === 'horse' ? 0.68 : 0.36, 8),
        kind === 'sheep' ? darkMat : bodyMat
      );
      leg.position.set(lx, kind === 'horse' ? 0.34 : 0.18, lz);
      leg.castShadow = true;
      g.add(leg);
    });
  }

  return g;
}

export function buildTree3D(): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 2.4, 10),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 })
  );
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x2e6f40, roughness: 0.82 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x3b8c4e, roughness: 0.8 });

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), leafMat1);
  c1.position.set(0, 2.9, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), leafMat2);
  c2.position.set(0.65, 3.6, 0.3);
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), leafMat2);
  c3.position.set(-0.6, 3.4, -0.35);
  c3.castShadow = true;
  g.add(c1, c2, c3);
  return g;
}

export function buildBarn3D(woodTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, map: woodTex, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.6, 6.2), wallMat);
  base.position.y = 2.3;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.1, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.1, 1, 0.82);
  roof.position.y = 6.1;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 0.25), trimMat);
  door.position.set(0, 1.5, 3.12);
  g.add(door);

  const loft = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 0.25), trimMat);
  loft.position.set(0, 3.8, 3.12);
  g.add(loft);

  return g;
}

export function buildPlayerPlot3D(
  houseTier: number,
  builtStructures: string[],
  cropState: 'empty' | 'growing' | 'ready',
  woodTex: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  const tierDef = HOUSE_TIERS[houseTier] || HOUSE_TIERS[0];

  // Fence perimeter
  const postMat = new THREE.MeshStandardMaterial({ color: 0x92400e, map: woodTex, roughness: 0.82 });
  const lotGround = new THREE.Mesh(
    new THREE.BoxGeometry(20.5, 0.08, 13.5),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.92 })
  );
  lotGround.position.y = 0.04;
  lotGround.receiveShadow = true;
  g.add(lotGround);

  for (let x = -9.5; x <= 9.5; x += 3.16) {
    const postF = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.9, 0.24), postMat);
    postF.position.set(x, 0.45, 6.6);
    const postB = postF.clone();
    postB.position.z = -6.6;
    g.add(postF, postB);
  }

  // House by Tier
  if (houseTier === 0) {
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.8, 8), postMat);
    signPost.position.set(-4.2, 0.9, 0);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.2, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 })
    );
    signBoard.position.set(-4.2, 1.65, 0);
    signBoard.castShadow = true;
    g.add(signPost, signBoard);
  } else {
    const w = houseTier === 1 ? 5.8 : houseTier === 2 ? 7.2 : 8.4;
    const h = houseTier === 1 ? 3.2 : houseTier === 2 ? 4.0 : 4.8;
    const d = houseTier === 1 ? 4.8 : houseTier === 2 ? 5.6 : 6.2;
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: tierDef.wallColor, roughness: 0.75 })
    );
    walls.position.set(-4.2, h / 2 + 0.08, -1.0);
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.78, houseTier === 3 ? 3.2 : 2.3, 4),
      new THREE.MeshStandardMaterial({ color: tierDef.roofColor, roughness: 0.65 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-4.2, h + (houseTier === 3 ? 1.6 : 1.15), -1.0);
    roof.castShadow = true;
    g.add(roof);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.1, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })
    );
    door.position.set(-4.2, 1.1, -1.0 + d / 2 + 0.05);
    g.add(door);

    const winMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.15,
      metalness: 0.2,
    });
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.18), winMat);
    winL.position.set(-4.2 - w * 0.28, 2.0, -1.0 + d / 2 + 0.05);
    g.add(winL);

    if (houseTier >= 2) {
      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 2.4, 0.85),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 })
      );
      chimney.position.set(-4.2 + w * 0.26, h + 1.4, -1.4);
      chimney.castShadow = true;
      g.add(chimney);
    }
    if (houseTier === 3) {
      const crest = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.18 })
      );
      crest.position.set(-4.2, h + 3.45, -1.0);
      g.add(crest);
    }
  }

  // Built Structures inside plot
  if (builtStructures.includes('horta')) {
    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.28, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.95 })
    );
    soil.position.set(4.5, 0.18, -2.5);
    g.add(soil);
    const cropColor = cropState === 'ready' ? 0xfacc15 : cropState === 'growing' ? 0x4ade80 : 0x16a34a;
    const cropMat = new THREE.MeshStandardMaterial({ color: cropColor, roughness: 0.7 });
    for (let r = -1; r <= 1; r++) {
      for (let c = -1.5; c <= 1.5; c += 1) {
        const plant = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), cropMat);
        plant.position.set(4.5 + c * 1.25, 0.45, -2.5 + r * 1.0);
        plant.castShadow = true;
        g.add(plant);
      }
    }
  }

  if (builtStructures.includes('cozinha')) {
    const oven = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 2.0, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.8 })
    );
    oven.position.set(2.5, 1.05, 2.8);
    oven.castShadow = true;
    const flue = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.42, 1.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 })
    );
    flue.position.set(2.5, 2.6, 2.8);
    g.add(oven, flue);
  }

  if (builtStructures.includes('galinheiro')) {
    const coop = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.9, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xd97706, map: woodTex, roughness: 0.78 })
    );
    coop.position.set(6.4, 1.0, 2.8);
    coop.castShadow = true;
    const coopRoof = new THREE.Mesh(
      new THREE.ConeGeometry(2.0, 1.1, 4),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
    );
    coopRoof.rotation.y = Math.PI / 4;
    coopRoof.position.set(6.4, 2.45, 2.8);
    g.add(coop, coopRoof);
  }

  if (builtStructures.includes('parque_pet')) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.12, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.4, metalness: 0.2 })
    );
    hoop.position.set(-4.2, 1.15, 4.4);
    hoop.castShadow = true;
    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.2, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 })
    );
    ramp.position.set(-0.8, 0.5, 4.4);
    ramp.rotation.z = 0.25;
    g.add(hoop, ramp);
  }

  return g;
}

export function buildFountain3D(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 0.85,
  });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.7, 24), stoneMat);
  rim.position.y = 0.35;
  rim.castShadow = true;
  rim.receiveShadow = true;
  g.add(rim);

  const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.52, 24), waterMat);
  basinWater.position.y = 0.48;
  g.add(basinWater);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 2.4, 16), stoneMat);
  pillar.position.y = 1.3;
  pillar.castShadow = true;
  g.add(pillar);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.7, 0.5, 18), stoneMat);
  bowl.position.y = 2.4;
  bowl.castShadow = true;
  g.add(bowl);

  const jet = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), waterMat);
  jet.position.y = 2.95;
  g.add(jet);
  g.userData.jet = jet;
  return g;
}

export function buildShopBuilding3D(roofHex: number): THREE.Group {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 4.2, 5.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 })
  );
  walls.position.y = 2.1;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 1.1, 6.0),
    new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.55 })
  );
  awning.position.y = 4.6;
  awning.castShadow = true;
  g.add(awning);

  const windowGlass = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.0, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.1, metalness: 0.3 })
  );
  windowGlass.position.set(0, 1.8, 2.72);
  g.add(windowGlass);

  return g;
}

export function buildArenaStadium3D(): THREE.Group {
  const g = new THREE.Group();
  const track = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 5.4, 28),
    new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.72, side: THREE.DoubleSide })
  );
  track.rotation.x = -Math.PI / 2;
  track.position.y = 0.06;
  g.add(track);

  const infield = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 28),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })
  );
  infield.rotation.x = -Math.PI / 2;
  infield.position.y = 0.05;
  g.add(infield);

  const archMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.45, metalness: 0.25 });
  [-3.8, 3.8].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.6, 10), archMat);
    post.position.set(px, 1.8, 0);
    post.castShadow = true;
    g.add(post);
  });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 0.35), archMat);
  banner.position.set(0, 3.6, 0);
  banner.castShadow = true;
  g.add(banner);

  return g;
}

export function buildShowcasePavilion3D(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const podium = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.9, 0.5, 24),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.38, metalness: 0.15 })
  );
  podium.position.y = 0.25;
  podium.castShadow = true;
  podium.receiveShadow = true;
  g.add(podium);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.1, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.88, roughness: 0.2 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.52;
  g.add(ring);

  // Showcase Pet wearing Modo Avançado Royal Crown + Hero Cape!
  const advPet = buildPet3D('puppy', 'adulto', 'coroa_real', shadowTex);
  advPet.position.set(-0.75, 0.5, 0.2);
  advPet.rotation.y = 0.35;
  g.add(advPet);

  // Second Showcase Pet wearing Capa de Herói
  const heroPet = buildPet3D('kitten', 'adulto', 'capa_super', shadowTex);
  heroPet.position.set(0.85, 0.5, -0.2);
  heroPet.rotation.y = -0.45;
  g.add(heroPet);

  g.userData.showcasePets = [advPet, heroPet];
  return g;
}
