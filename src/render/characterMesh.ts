import * as THREE from 'three';
import { CharacterDef, CharacterShape } from '../game/types';
import {
  FaceMood,
  getFaceTexture,
  getStatusBadgeTexture,
  getTraitParticleTexture,
} from './faceTextures';

export interface CharacterActor {
  id: string;
  def: CharacterDef;
  root: THREE.Group;
  visualGroup: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  faceMat: THREE.MeshBasicMaterial;
  badgeSprite: THREE.Sprite;
  scentPuffs: THREE.Mesh[];
  traitSprites: THREE.Sprite[];
  mood: FaceMood;
  targetPos: THREE.Vector3;
  targetRotY: number;
  bouncePhase: number;
  squash: number;
  hopProgress: number;
  pokeSpin: number;
  isDragging: boolean;
  isSeated: boolean;
  isHappy: boolean;
  setMood: (mood: FaceMood) => void;
  setStatusBadge: (status: 'happy' | 'unhappy' | null) => void;
  triggerLandingBounce: () => void;
  triggerHopArc: () => void;
  triggerPoke: () => void;
  update: (dt: number, elapsed: number) => void;
}

function createRoundedPolygonGeometry(
  shapeType: Exclude<CharacterShape, 'circle' | 'capsule'>,
  depth = 0.42
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (shapeType === 'square') {
    const w = 0.34;
    const h = 0.36;
    const r = 0.1;
    shape.moveTo(-w + r, -h);
    shape.lineTo(w - r, -h);
    shape.quadraticCurveTo(w, -h, w, -h + r);
    shape.lineTo(w, h - r);
    shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w + r, h);
    shape.quadraticCurveTo(-w, h, -w, h - r);
    shape.lineTo(-w, -h + r);
    shape.quadraticCurveTo(-w, -h, -w + r, -h);
  } else if (shapeType === 'triangle') {
    shape.moveTo(0, 0.42);
    shape.quadraticCurveTo(0.08, 0.42, 0.38, -0.28);
    shape.quadraticCurveTo(0.41, -0.36, 0.31, -0.36);
    shape.lineTo(-0.31, -0.36);
    shape.quadraticCurveTo(-0.41, -0.36, -0.38, -0.28);
    shape.quadraticCurveTo(-0.08, 0.42, 0, 0.42);
  } else if (shapeType === 'diamond') {
    shape.moveTo(0, 0.42);
    shape.quadraticCurveTo(0.08, 0.38, 0.36, 0.04);
    shape.quadraticCurveTo(0.39, 0, 0.36, -0.04);
    shape.quadraticCurveTo(0.08, -0.38, 0, -0.4);
    shape.quadraticCurveTo(-0.08, -0.38, -0.36, -0.04);
    shape.quadraticCurveTo(-0.39, 0, -0.36, 0.04);
    shape.quadraticCurveTo(-0.08, 0.38, 0, 0.42);
  } else {
    // pentagon
    const sides = 5;
    const radius = 0.4;
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 4,
  });
  geo.center();
  return geo;
}

export function createCharacterActor(def: CharacterDef): CharacterActor {
  const root = new THREE.Group();
  root.userData = { type: 'character', characterId: def.id };

  const visualGroup = new THREE.Group();
  root.add(visualGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(def.color),
    roughness: 0.52,
    metalness: 0.04,
  });

  // 1. Main charming geometric toy body
  let bodyGeo: THREE.BufferGeometry;
  let bodyY = 0.56;
  let faceZ = 0.31;
  let faceY = 0.56;

  if (def.shape === 'circle') {
    bodyGeo = new THREE.SphereGeometry(0.39, 28, 24);
    bodyGeo.scale(1.0, 0.96, 0.8);
    bodyY = 0.54;
    faceZ = 0.32;
    faceY = 0.55;
  } else if (def.shape === 'capsule') {
    bodyGeo = new THREE.CapsuleGeometry(0.28, 0.32, 12, 24);
    bodyGeo.scale(1.05, 1.0, 0.86);
    bodyY = 0.6;
    faceZ = 0.27;
    faceY = 0.64;
  } else {
    bodyGeo = createRoundedPolygonGeometry(def.shape, 0.34);
    bodyY = 0.58;
    faceZ = 0.25;
    faceY = def.shape === 'triangle' ? 0.52 : 0.59;
  }

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.y = bodyY;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.userData = { type: 'character', characterId: def.id };
  visualGroup.add(bodyMesh);

  // 2. Cute espresso stubby feet
  const footMat = new THREE.MeshStandardMaterial({
    color: 0x2f2621,
    roughness: 0.7,
  });
  const footGeo = new THREE.CapsuleGeometry(0.065, 0.09, 6, 12);
  const leftFoot = new THREE.Mesh(footGeo, footMat);
  leftFoot.position.set(-0.14, 0.14, 0.02);
  leftFoot.castShadow = true;
  visualGroup.add(leftFoot);

  const rightFoot = new THREE.Mesh(footGeo, footMat);
  rightFoot.position.set(0.14, 0.14, 0.02);
  rightFoot.castShadow = true;
  visualGroup.add(rightFoot);

  // 3. Expressive 2.5D faceplate on front (+z in local space; rotated with seat)
  const faceMat = new THREE.MeshBasicMaterial({
    map: getFaceTexture('neutral'),
    transparent: true,
    depthWrite: false,
  });
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), faceMat);
  facePlane.position.set(0, faceY, faceZ);
  facePlane.renderOrder = 2;
  visualGroup.add(facePlane);

  // 4. Visual Trait Accessories (instantly readable on the 3D board!)
  const scentPuffs: THREE.Mesh[] = [];
  const traitSprites: THREE.Sprite[] = [];
  const headTopY = def.shape === 'capsule' ? 1.04 : 0.96;

  if (def.traits.includes('tall_hat')) {
    const hatGroup = new THREE.Group();
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x352c3f, roughness: 0.55 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xeeb856, roughness: 0.4 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 20), hatMat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.58, 20), hatMat);
    crown.position.y = 0.31;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.218, 0.09, 20), bandMat);
    band.position.y = 0.09;
    brim.castShadow = true;
    crown.castShadow = true;
    hatGroup.add(brim, crown, band);
    hatGroup.position.y = headTopY - 0.02;
    visualGroup.add(hatGroup);
  }

  if (def.traits.includes('noisy')) {
    // Chunky bright studio headphones
    const hpMat = new THREE.MeshStandardMaterial({ color: 0x2f2621, roughness: 0.45 });
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xf2b84b, roughness: 0.35 });
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.042, 10, 24, Math.PI),
      hpMat
    );
    band.position.y = bodyY + 0.08;
    const leftCup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 16), cupMat);
    leftCup.rotation.z = Math.PI / 2;
    leftCup.position.set(-0.38, bodyY + 0.05, 0);
    const rightCup = leftCup.clone();
    rightCup.position.x = 0.38;
    visualGroup.add(band, leftCup, rightCup);
  }

  if (def.traits.includes('perfume') || def.traits.includes('smelly')) {
    const isPerfume = def.traits.includes('perfume');
    const puffMat = new THREE.MeshBasicMaterial({
      color: isPerfume ? 0xd98ce0 : 0x99bd68,
      transparent: true,
      opacity: 0.65,
    });
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.075 - i * 0.012, 10, 10), puffMat);
      puff.userData.phase = i * 2.1;
      puff.position.set((i - 1) * 0.16, headTopY + 0.18 + i * 0.14, 0);
      visualGroup.add(puff);
      scentPuffs.push(puff);
    }
  }

  if (def.traits.includes('sleepy')) {
    // Cozy tilted pastel nightcap
    const capMat = new THREE.MeshStandardMaterial({ color: 0x6b8eb8, roughness: 0.65 });
    const pomMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.8 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 16), capMat);
    cone.position.set(0.05, headTopY + 0.08, -0.02);
    cone.rotation.z = -0.35;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), pomMat);
    pom.position.set(0.18, headTopY + 0.24, -0.02);
    visualGroup.add(cone, pom);
  }

  if (def.traits.includes('chatty')) {
    // Bright cheerful scarf/collar accent
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xf4c459, roughness: 0.5 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.048, 8, 20), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.28;
    visualGroup.add(scarf);
  }

  // Expressive floating trait micro-particles (music notes, Zzz, chat pips)
  const addTraitSprites = (kind: 'note' | 'zzz' | 'chat', count: number) => {
    const tex = getTraitParticleTexture(kind);
    for (let i = 0; i < count; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
      );
      sp.userData = { kind, phase: i * 1.45 + Math.random() * 0.6, side: i % 2 === 0 ? -1 : 1 };
      sp.scale.set(0.24, 0.24, 1);
      sp.renderOrder = 8;
      root.add(sp);
      traitSprites.push(sp);
    }
  };
  if (def.traits.includes('noisy')) addTraitSprites('note', 2);
  if (def.traits.includes('sleepy')) addTraitSprites('zzz', 2);
  if (def.traits.includes('chatty')) addTraitSprites('chat', 1);

  // 5. Floating status bubble sprite (happy checkmark / unhappy exclamation)
  const badgeMat = new THREE.SpriteMaterial({
    map: getStatusBadgeTexture('happy'),
    transparent: true,
    depthTest: false,
  });
  const badgeSprite = new THREE.Sprite(badgeMat);
  const badgeY = def.traits.includes('tall_hat') ? 1.88 : 1.38;
  badgeSprite.position.set(0.32, badgeY, 0);
  badgeSprite.scale.set(0.42, 0.42, 1);
  badgeSprite.visible = false;
  badgeSprite.renderOrder = 10;
  root.add(badgeSprite);

  const actor: CharacterActor = {
    id: def.id,
    def,
    root,
    visualGroup,
    leftFoot,
    rightFoot,
    faceMat,
    badgeSprite,
    scentPuffs,
    traitSprites,
    mood: 'neutral',
    targetPos: new THREE.Vector3(),
    targetRotY: Math.PI,
    bouncePhase: Math.random() * Math.PI * 2,
    squash: 0,
    hopProgress: 0,
    pokeSpin: 0,
    isDragging: false,
    isSeated: false,
    isHappy: false,
    setMood(mood: FaceMood) {
      if (this.mood === mood) return;
      this.mood = mood;
      this.faceMat.map = getFaceTexture(mood);
      this.faceMat.needsUpdate = true;
    },
    setStatusBadge(status) {
      if (!status) {
        this.badgeSprite.visible = false;
        return;
      }
      this.badgeSprite.visible = true;
      (this.badgeSprite.material as THREE.SpriteMaterial).map = getStatusBadgeTexture(status);
      (this.badgeSprite.material as THREE.SpriteMaterial).needsUpdate = true;
    },
    triggerLandingBounce() {
      this.squash = 1.0;
    },
    triggerHopArc() {
      this.hopProgress = 1.0;
    },
    triggerPoke() {
      this.pokeSpin = 1.0;
      this.squash = 0.9;
    },
    update(dt: number, elapsed: number) {
      // Smooth spring position interpolation
      const lerpSpeed = this.isDragging ? 22 : 12;
      const alpha = 1 - Math.exp(-lerpSpeed * dt);
      this.root.position.lerp(this.targetPos, alpha);

      // Smooth Y rotation interpolation (shortest angle) + joyful poke twirl
      let diff = this.targetRotY - this.visualGroup.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.visualGroup.rotation.y += diff * Math.min(1, dt * 12);

      if (this.pokeSpin > 0.001) {
        const prev = this.pokeSpin;
        this.pokeSpin = Math.max(0, this.pokeSpin - dt * 2.8);
        this.visualGroup.rotation.y += (prev - this.pokeSpin) * Math.PI * 2;
      }

      // Parabolic vertical hop arc when swapping or moving seats
      let hopArcY = 0;
      if (this.hopProgress > 0.001) {
        this.hopProgress = Math.max(0, this.hopProgress - dt * 3.1);
        hopArcY = Math.sin(this.hopProgress * Math.PI) * 0.68;
      }

      // Decay landing squash-and-stretch
      if (this.squash > 0.001) {
        this.squash = Math.max(0, this.squash - dt * 3.8);
      }
      const squashWave = Math.sin(this.squash * Math.PI * 2.2) * this.squash * 0.22;

      if (this.isDragging) {
        // Wiggling dangling feet & gentle pendulum sway!
        this.visualGroup.scale.set(0.94, 1.09, 0.94);
        this.visualGroup.rotation.z = Math.sin(elapsed * 14 + this.bouncePhase) * 0.12;
        this.leftFoot.rotation.x = Math.sin(elapsed * 18) * 0.55;
        this.rightFoot.rotation.x = -Math.sin(elapsed * 18) * 0.55;
        this.visualGroup.position.y = Math.sin(elapsed * 8) * 0.04;
      } else {
        this.leftFoot.rotation.x *= 0.85;
        this.rightFoot.rotation.x *= 0.85;

        if (this.isSeated && this.isHappy) {
          // Joyful rhythmic cozy bounce + hop arc
          const hop = Math.abs(Math.sin(elapsed * 4.2 + this.bouncePhase)) * 0.07;
          this.visualGroup.position.y = hop + hopArcY;
          this.visualGroup.rotation.z = Math.sin(elapsed * 4.2 + this.bouncePhase) * 0.045;
          this.visualGroup.scale.set(
            1 + squashWave * 0.8,
            1 - squashWave + hop * 0.4,
            1 + squashWave * 0.8
          );
        } else if (this.isSeated && !this.isHappy) {
          // Periodic little grumpy head-shake + hop arc
          const shakeCycle = Math.sin(elapsed * 2.2 + this.bouncePhase);
          const shake = shakeCycle > 0.65 ? Math.sin(elapsed * 28) * 0.09 : 0;
          this.visualGroup.position.y = hopArcY;
          this.visualGroup.rotation.z = shake;
          this.visualGroup.scale.set(1 + squashWave, 1 - squashWave, 1 + squashWave);
        } else {
          // Gentle idle breathing
          const breath = Math.sin(elapsed * 2.8 + this.bouncePhase) * 0.025;
          this.visualGroup.position.y = hopArcY;
          this.visualGroup.rotation.z = 0;
          this.visualGroup.scale.set(
            1 - breath * 0.5 + squashWave,
            1 + breath - squashWave,
            1 - breath * 0.5 + squashWave
          );
        }
      }

      // Animate floating status badge bob
      if (this.badgeSprite.visible) {
        const baseBadgeY = this.def.traits.includes('tall_hat') ? 1.88 : 1.38;
        this.badgeSprite.position.y =
          baseBadgeY + hopArcY + Math.sin(elapsed * 5 + this.bouncePhase) * 0.06;
      }

      // Animate rising scent puffs for perfume / garlic characters
      for (const puff of this.scentPuffs) {
        const p = ((elapsed * 0.55 + (puff.userData.phase as number)) % 2.4) / 2.4;
        puff.position.y = 0.92 + p * 0.85;
        puff.position.x = Math.sin(p * Math.PI * 3 + (puff.userData.phase as number)) * 0.16;
        const scale = Math.sin(p * Math.PI) * 1.1;
        puff.scale.setScalar(Math.max(0.01, scale));
      }

      // Animate trait micro-particles (music notes, Zzz, chat pips) when seated
      for (const sp of this.traitSprites) {
        sp.visible = this.isSeated && !this.isDragging;
        if (!sp.visible) continue;
        const kind = sp.userData.kind as string;
        const phase = sp.userData.phase as number;
        const side = sp.userData.side as number;
        if (kind === 'chat') {
          const pulse = 0.5 + Math.sin(elapsed * 2.6 + phase) * 0.5;
          sp.position.set(-0.36, 1.24 + Math.sin(elapsed * 4 + phase) * 0.05, 0.05);
          const sc = 0.18 + pulse * 0.08;
          sp.scale.set(sc, sc, 1);
          (sp.material as THREE.SpriteMaterial).opacity = 0.45 + pulse * 0.5;
        } else {
          const speed = kind === 'note' ? 0.65 : 0.42;
          const p = ((elapsed * speed + phase) % 2.2) / 2.2;
          sp.position.set(
            side * (0.28 + p * 0.24) + Math.sin(p * Math.PI * 2) * 0.08,
            1.02 + p * 0.78,
            0.05
          );
          const sc = Math.sin(p * Math.PI) * (kind === 'note' ? 0.26 : 0.22);
          sp.scale.set(Math.max(0.01, sc), Math.max(0.01, sc), 1);
          (sp.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI) * 0.92;
        }
      }
    },
  };

  return actor;
}
