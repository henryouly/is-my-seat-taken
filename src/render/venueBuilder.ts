import * as THREE from 'three';
import { LevelDef, SeatDef } from '../game/types';
import { buildExtraVenueStage } from './extraVenues';
import {
  createCheckerTexture,
  createForwardArrowTexture,
  createWoodPlankTexture,
} from './faceTextures';
import { VENUE_THEMES } from './palette';
import {
  addDriftingParticles,
  addLuggageSuitcase,
  addMiniatureCloud,
  addMiniatureTree,
  addPopcornBucket,
  addSteamWisps,
  addWeddingCake,
  InteractiveProp,
} from './venueDecor';

export interface SeatVisual {
  seat: SeatDef;
  group: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  cushionMat: THREE.MeshStandardMaterial;
  baseCushionColor: THREE.Color;
  hitMesh: THREE.Mesh;
  seatTopY: number;
}

export interface VenueBuildResult {
  group: THREE.Group;
  seats: Map<string, SeatVisual>;
  animatedProps: Array<(elapsed: number) => void>;
  interactiveProps: InteractiveProp[];
}

function addRoundedBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  color: number,
  x: number,
  y: number,
  z: number,
  roughness = 0.72
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness })
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createSeatMesh(
  seat: SeatDef,
  venue: LevelDef['venue'],
  cushionColorHex: number,
  frameColorHex: number
): SeatVisual {
  const group = new THREE.Group();
  const elev = seat.elevation ?? 0;
  group.position.set(seat.x, elev, seat.z);

  // Inner rotated chair geometry
  const chairGroup = new THREE.Group();
  chairGroup.rotation.y = seat.rotationY;
  group.add(chairGroup);

  const cushionMat = new THREE.MeshStandardMaterial({
    color: cushionColorHex,
    roughness: 0.65,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColorHex,
    roughness: 0.7,
  });

  const isCafeOrBanquet =
    venue === 'cafe' ||
    venue === 'banquet' ||
    venue === 'library' ||
    venue === 'jazz' ||
    venue === 'chalet' ||
    venue === 'greenhouse' ||
    venue === 'diner';
  const isPicnicCushion = venue === 'park';

  // Chair legs / pedestal (picnic mats use flat cozy floor cushions!)
  if (isPicnicCushion) {
    const matBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.14, 18), cushionMat);
    matBase.position.y = 0.09;
    matBase.castShadow = true;
    matBase.receiveShadow = true;
    chairGroup.add(matBase);
  } else if (isCafeOrBanquet) {
    const legGeo = new THREE.CylinderGeometry(0.035, 0.03, 0.34, 8);
    const offsets = [
      [-0.24, -0.24],
      [0.24, -0.24],
      [-0.24, 0.24],
      [0.24, 0.24],
    ];
    for (const [lx, lz] of offsets) {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(lx, 0.17, lz);
      leg.castShadow = true;
      chairGroup.add(leg);
    }
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.56), frameMat);
    base.position.y = 0.11;
    base.castShadow = true;
    base.receiveShadow = true;
    chairGroup.add(base);
  }

  // Seat cushion & backrest (omitted on flat sakura picnic cushions)
  if (!isPicnicCushion) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.66), cushionMat);
    cushion.position.y = 0.3;
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    chairGroup.add(cushion);

    // Backrest sits at -z in local space (behind a character facing +z)
    const backHeight =
      venue === 'plane' || venue === 'cinema' || venue === 'opera' || venue === 'observatory'
        ? 0.58
        : 0.46;
    const backrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, backHeight, 0.13),
      cushionMat
    );
    backrest.position.set(0, 0.3 + backHeight * 0.48, -0.29);
    backrest.rotation.x = -0.09;
    backrest.castShadow = true;
    backrest.receiveShadow = true;
    chairGroup.add(backrest);
  }

  // Armrests for cinema, plane, opera, rooftop, observatory
  if (
    venue === 'cinema' ||
    venue === 'plane' ||
    venue === 'opera' ||
    venue === 'rooftop' ||
    venue === 'observatory'
  ) {
    const armGeo = new THREE.BoxGeometry(0.08, 0.24, 0.56);
    const leftArm = new THREE.Mesh(armGeo, frameMat);
    leftArm.position.set(-0.37, 0.42, 0.02);
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.37;
    chairGroup.add(leftArm, rightArm);
  }

  // Subtle floor directional arrow for forward-facing train & ferry seats
  if ((venue === 'train' || venue === 'ferry') && seat.tags.includes('forward_facing')) {
    const arrowMat = new THREE.MeshBasicMaterial({
      map: createForwardArrowTexture(),
      transparent: true,
      depthWrite: false,
    });
    const arrow = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.54), arrowMat);
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.set(0, 0.025, 0.54);
    chairGroup.add(arrow);
  }

  // Extra legroom green stripe indicator for airplane bulkhead seats
  if (seat.tags.includes('extra_legroom')) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x68b588,
      transparent: true,
      opacity: 0.45,
    });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.24), mat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(0, 0.022, 0.58);
    chairGroup.add(strip);
  }

  // Interactive glowing highlight ring on floor around seat
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf2b84b,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  // Invisible generous raycast hit box for buttery smooth drag/click targeting
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.15, 0.92),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.55;
  hitMesh.userData = { type: 'seat', seatId: seat.id };
  group.add(hitMesh);

  return {
    seat,
    group,
    ring,
    ringMat,
    cushionMat,
    baseCushionColor: new THREE.Color(cushionColorHex),
    hitMesh,
    seatTopY: elev + (isPicnicCushion ? 0.18 : 0.36),
  };
}

function addWindowWall(
  parent: THREE.Object3D,
  x: number,
  zStart: number,
  zEnd: number,
  wallColor: number,
  glassColor = 0xb8dff2,
  paneCount = 3
): void {
  const length = zEnd - zStart;
  const midZ = (zStart + zEnd) / 2;

  // Lower wall skirt
  addRoundedBox(parent, 0.2, 0.65, length, wallColor, x, 0.325, midZ);
  // Top cornice beam
  addRoundedBox(parent, 0.22, 0.22, length, wallColor, x, 1.88, midZ);

  // Translucent sunlit glass sheet
  const glassMat = new THREE.MeshStandardMaterial({
    color: glassColor,
    transparent: true,
    opacity: 0.45,
    roughness: 0.15,
    metalness: 0.1,
  });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, length - 0.2), glassMat);
  glass.position.set(x, 1.22, midZ);
  parent.add(glass);

  // Window mullions
  for (let i = 0; i <= paneCount; i++) {
    const mz = zStart + (length / paneCount) * i;
    addRoundedBox(parent, 0.22, 1.25, 0.14, wallColor, x, 1.22, mz);
  }
}

export function buildVenueDiorama(level: LevelDef): VenueBuildResult {
  const theme = VENUE_THEMES[level.venue];
  const group = new THREE.Group();
  const seats = new Map<string, SeatVisual>();
  const animatedProps: Array<(elapsed: number) => void> = [];
  const interactiveProps: InteractiveProp[] = [];

  // 1. Venue-specific architectural diorama stage
  switch (level.venue) {
    case 'bus': {
      // Plinth base & road stripe
      addRoundedBox(group, 5.4, 0.4, 5.8, theme.baseColor, 0, -0.22, 0.05);
      addRoundedBox(group, 4.7, 0.1, 5.1, theme.floorColor, 0, 0.0, 0.05);
      // Warm cream aisle runner
      addRoundedBox(group, 0.9, 0.03, 4.6, 0xcabaa5, 0.42, 0.05, 0.05);
      // Tall left window wall (-x, back-left of isometric camera)
      addWindowWall(group, -2.35, -2.3, 2.4, theme.wallColor, 0xbfe4f7, 3);
      // Back bus bulkhead (+z, back-right of camera)
      addRoundedBox(group, 4.8, 1.95, 0.22, theme.wallColor, 0, 0.98, 2.5);
      addRoundedBox(group, 3.5, 0.72, 0.08, 0xc9e8f8, 0, 1.25, 2.46, 0.2);
      // Low cutaway right window sill (+x) so seats stay completely visible
      addRoundedBox(group, 0.16, 0.46, 4.8, theme.wallColor, 2.32, 0.23, 0.05);
      addRoundedBox(group, 0.08, 0.22, 4.6, 0xb8e0f5, 2.32, 0.56, 0.05, 0.2);
      // Yellow bus accent stripe along walls
      addRoundedBox(group, 0.24, 0.14, 4.85, theme.accentColor, -2.36, 0.55, 0.05);
      addRoundedBox(group, 0.19, 0.14, 4.85, theme.accentColor, 2.33, 0.36, 0.05);
      // Cute low front dashboard + steering wheel at -z (front of bus)
      addRoundedBox(group, 4.6, 0.42, 0.52, 0x5c6870, 0, 0.22, -2.28);
      const wheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.04, 10, 20),
        new THREE.MeshStandardMaterial({ color: 0x2d2a28, roughness: 0.5 })
      );
      wheel.position.set(-1.35, 0.62, -2.18);
      wheel.rotation.x = Math.PI / 3;
      group.add(wheel);
      // Cute yellow headlights on front nose
      addRoundedBox(group, 0.4, 0.2, 0.12, 0xffe494, -1.7, 0.18, -2.56, 0.2);
      addRoundedBox(group, 0.4, 0.2, 0.12, 0xffe494, 1.7, 0.18, -2.56, 0.2);
      // Cute miniature wheels peeking under plinth
      const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.24, 20);
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x35312e, roughness: 0.85 });
      for (const tz of [-1.4, 1.5]) {
        const tire = new THREE.Mesh(tireGeo, tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(2.42, -0.26, tz);
        group.add(tire);
      }
      // Ticket punch machine by front entry & swaying yellow bus hand-straps
      const ticketBox = addRoundedBox(group, 0.32, 0.56, 0.28, 0xe8b048, 1.78, 0.34, -1.95, 0.45);
      addRoundedBox(group, 0.24, 0.14, 0.12, 0x2f2a26, 1.78, 0.65, -1.95);
      interactiveProps.push({
        id: 'bus-wheel',
        label: 'Bus Horn',
        toast: 'Honk honk! Route 42 is right on schedule!',
        mesh: wheel,
        bounceTarget: wheel,
      });
      interactiveProps.push({
        id: 'bus-ticket',
        label: 'Ticket Puncher',
        toast: 'Ka-chunk! Fresh morning bus ticket punched!',
        mesh: ticketBox,
        bounceTarget: ticketBox,
      });

      // Gently swaying overhead hand straps along left window bar
      const straps: THREE.Mesh[] = [];
      const strapMat = new THREE.MeshStandardMaterial({ color: 0xf2c04c, roughness: 0.4 });
      for (const sz of [-1.4, -0.2, 1.0]) {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 14), strapMat);
        strap.position.set(-1.95, 1.56, sz);
        group.add(strap);
        straps.push(strap);
      }

      // Gliding sunlit street trees & fluffy clouds outside the -x bus windows!
      const passingTrees = [
        addMiniatureTree(group, -3.15, -0.1, -1.8, 0x76ad6b, 0.95),
        addMiniatureTree(group, -3.25, -0.1, 0.3, 0x89ba77, 1.1),
        addMiniatureTree(group, -3.1, -0.1, 2.0, 0x679e61, 0.9),
      ];
      const passingClouds = [
        addMiniatureCloud(group, -3.45, 1.95, -1.0, 0.9),
        addMiniatureCloud(group, -3.5, 2.15, 1.4, 0.75),
      ];
      animatedProps.push((t) => {
        straps.forEach((s, idx) => {
          s.rotation.z = Math.sin(t * 2.4 + idx * 0.9) * 0.18;
        });
        passingTrees.forEach((tr, idx) => {
          const z = (((-2.5 + idx * 1.85 + t * 0.85) % 5.4) + 5.4) % 5.4 - 2.6;
          tr.position.z = z;
        });
        passingClouds.forEach((cl, idx) => {
          const z = (((-2.2 + idx * 2.7 + t * 0.35) % 5.4) + 5.4) % 5.4 - 2.6;
          cl.position.z = z;
        });
      });
      break;
    }

    case 'cinema': {
      // Plush cinema base plinth
      addRoundedBox(group, 5.8, 0.45, 6.4, theme.baseColor, 0, -0.24, 0.15);
      // Tiered steps for Rows 1, 2, 3
      addRoundedBox(group, 5.2, 0.1, 1.75, theme.floorColor, 0, 0.0, -1.5);
      addRoundedBox(group, 5.2, 0.34, 1.65, 0x7a4a58, 0, 0.12, 0.1);
      addRoundedBox(group, 5.2, 0.58, 1.75, 0x855160, 0, 0.24, 1.7);
      // Warm golden step aisle strips
      addRoundedBox(group, 0.14, 0.04, 4.9, 0xf2c56b, -2.2, 0.55, 0.15);
      addRoundedBox(group, 0.14, 0.04, 4.9, 0xf2c56b, 2.2, 0.55, 0.15);
      // Back & left velvet theater walls
      addRoundedBox(group, 0.24, 2.35, 5.8, theme.wallColor, -2.72, 1.15, 0.15);
      addRoundedBox(group, 5.65, 2.35, 0.24, theme.wallColor, 0, 1.15, 2.95);
      // Art-deco golden wall sconces
      for (const sz of [-1.1, 0.5, 2.0]) {
        addRoundedBox(group, 0.12, 0.36, 0.16, 0xffd57e, -2.56, 1.45, sz, 0.2);
      }
      // Cutaway glowing silver cinema screen apron at -z (low so it never blocks seats!)
      addRoundedBox(group, 4.7, 0.28, 0.3, 0x382834, 0, 0.14, -2.8);
      const screenMat = new THREE.MeshStandardMaterial({
        color: 0xfff8e6,
        emissive: 0xffe4ad,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      });
      const screenBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.1), screenMat);
      screenBar.position.set(0, 0.36, -2.76);
      group.add(screenBar);
      // Gentle cinematic flicker glow + shimmering translucent projector beam!
      const screenLight = new THREE.PointLight(0xffe7ba, 1.6, 8);
      screenLight.position.set(0, 1.2, -2.4);
      group.add(screenLight);

      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfff2c9,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.65, 5.4, 16, 1, true), beamMat);
      beam.rotation.x = Math.PI / 2 - 0.18;
      beam.position.set(0, 1.45, 0.1);
      group.add(beam);

      // Cute cinema popcorn buckets & velvet rope stanchions
      const pop1 = addPopcornBucket(group, -2.18, 0.08, -1.55);
      const pop2 = addPopcornBucket(group, 2.18, 0.32, 0.08);
      interactiveProps.push({
        id: 'cinema-popcorn',
        label: 'Kettle Corn',
        toast: 'Crunch! Extra-buttery starlight popcorn!',
        mesh: pop1,
        bounceTarget: pop1,
      });
      interactiveProps.push({
        id: 'cinema-popcorn-2',
        label: 'Popcorn Bucket',
        toast: 'Shhh... the opening credits are starting!',
        mesh: pop2,
        bounceTarget: pop2,
      });
      // Brass stanchions framing rear entrance
      for (const sx of [-2.2, 2.2]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.05, 0.65, 10),
          new THREE.MeshStandardMaterial({ color: 0xe6bc5c, roughness: 0.3, metalness: 0.4 })
        );
        post.position.set(sx, 0.85, 2.58);
        group.add(post);
      }

      animatedProps.push((t) => {
        const flicker = 0.88 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 13.1) * 0.05;
        screenLight.intensity = 1.5 * flicker;
        screenMat.emissiveIntensity = 0.72 * flicker;
        beamMat.opacity = 0.07 + flicker * 0.03;
      });
      break;
    }

    case 'cafe': {
      // Warm Parisian checkered floor plinth
      addRoundedBox(group, 7.2, 0.42, 5.2, theme.baseColor, 0.05, -0.22, -0.1);
      const checkerTex = createCheckerTexture('#F5EBDC', '#E2D0B7', 10);
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(6.7, 0.08, 4.7),
        new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.75 })
      );
      floor.position.set(0.05, 0.0, -0.1);
      floor.receiveShadow = true;
      group.add(floor);

      // Sunlit French café windows along -x wall (behind W1, W2!)
      addWindowWall(group, -3.32, -2.4, 2.25, 0x6b8f78, 0xcbe8f6, 3);
      // Cozy cream back wall along +z with wooden espresso bar counter
      addRoundedBox(group, 6.85, 2.05, 0.22, theme.wallColor, 0.05, 1.02, 2.26);
      // Espresso counter & menu board on back wall
      addRoundedBox(group, 2.4, 0.78, 0.56, 0x7c543c, 1.55, 0.39, 1.85);
      addRoundedBox(group, 2.5, 0.08, 0.62, 0xf2e6d5, 1.55, 0.8, 1.85);
      addRoundedBox(group, 1.6, 0.75, 0.08, 0x35423b, 1.55, 1.48, 2.13);
      // Terracotta café awning trim over windows
      addRoundedBox(group, 0.42, 0.24, 4.65, 0xd9735b, -3.15, 2.02, -0.08);

      // Three cozy café tables matching seat tableGroups
      const buildRoundTable = (tx: number, tz: number, radius: number) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.09, 0.56, 12),
          new THREE.MeshStandardMaterial({ color: 0x5c3e2e, roughness: 0.7 })
        );
        leg.position.set(tx, 0.28, tz);
        leg.castShadow = true;
        group.add(leg);

        const top = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius, 0.08, 24),
          new THREE.MeshStandardMaterial({ color: 0xc98f5b, roughness: 0.55 })
        );
        top.position.set(tx, 0.58, tz);
        top.castShadow = true;
        top.receiveShadow = true;
        group.add(top);

        // Little ceramic coffee cup + golden croissant + rising steam wisps!
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.055, 0.1, 12),
          new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.3 })
        );
        cup.position.set(tx + 0.12, 0.66, tz - 0.08);
        group.add(cup);
        addSteamWisps(group, tx + 0.12, 0.74, tz - 0.08, animatedProps);

        const croissant = new THREE.Mesh(
          new THREE.TorusGeometry(0.07, 0.032, 8, 12, Math.PI * 1.15),
          new THREE.MeshStandardMaterial({ color: 0xdca048, roughness: 0.65 })
        );
        croissant.rotation.x = Math.PI / 2;
        croissant.position.set(tx - 0.14, 0.65, tz + 0.08);
        group.add(croissant);
      };

      buildRoundTable(-2.25, -0.15, 0.46); // Window 2-top
      buildRoundTable(0.05, -0.2, 0.68); // Center 4-top
      buildRoundTable(2.35, 0.05, 0.46); // Bar 2-top

      // Chrome vintage espresso machine & pastry glass dome on back counter!
      const espresso = addRoundedBox(group, 0.54, 0.44, 0.34, 0xc8d2da, 0.95, 1.05, 1.85, 0.25);
      addRoundedBox(group, 0.46, 0.12, 0.26, 0xd96b58, 0.95, 1.3, 1.85, 0.35);
      addSteamWisps(group, 0.95, 1.38, 1.85, animatedProps);
      const cloche = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.15 })
      );
      cloche.position.set(2.1, 0.85, 1.85);
      group.add(cloche);
      // Window flower boxes blooming outside the French glass!
      for (const fz of [-1.2, 0.9]) {
        addRoundedBox(group, 0.28, 0.22, 1.15, 0xb86b4b, -3.55, 0.65, fz);
        for (let i = -1; i <= 1; i++) {
          const bloom = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 8, 8),
            new THREE.MeshStandardMaterial({ color: i === 0 ? 0xf28c96 : 0xf7cf74, roughness: 0.7 })
          );
          bloom.position.set(-3.55, 0.82, fz + i * 0.32);
          group.add(bloom);
        }
      }
      interactiveProps.push({
        id: 'cafe-espresso',
        label: 'Espresso Machine',
        toast: 'Pssshhh! Freshly steamed oat cappuccino!',
        mesh: espresso,
        bounceTarget: espresso,
      });
      break;
    }

    case 'train': {
      // Coastal express wooden plank carriage floor
      addRoundedBox(group, 5.6, 0.42, 6.2, theme.baseColor, 0.05, -0.22, -0.15);
      const woodTex = createWoodPlankTexture('#D4B996', '#B99C76');
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(5.1, 0.08, 5.7),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 })
      );
      floor.position.set(0.05, 0.0, -0.15);
      floor.receiveShadow = true;
      group.add(floor);

      // Sage-green vintage train aisle carpet
      addRoundedBox(group, 0.85, 0.03, 5.4, 0x5b826f, 0.05, 0.05, -0.15);

      // Left panoramic coastal window wall (-x)
      addWindowWall(group, -2.55, -2.9, 2.65, theme.wallColor, 0x9cd4ed, 4);
      // Back carriage door wall (+z)
      addRoundedBox(group, 5.2, 2.0, 0.22, theme.wallColor, 0.05, 1.0, 2.72);
      addRoundedBox(group, 1.05, 1.65, 0.12, 0x8f6642, 0.05, 0.86, 2.64);
      // Low right cutaway window wall (+x)
      addRoundedBox(group, 0.16, 0.45, 5.6, theme.wallColor, 2.62, 0.22, -0.15);
      addRoundedBox(group, 0.08, 0.22, 5.4, 0x9cd4ed, 2.62, 0.56, -0.15, 0.2);

      // Booth tables between facing seats (Left booth & Right booth)
      const addBoothTable = (tx: number, tz: number) => {
        addRoundedBox(group, 1.5, 0.08, 0.72, 0xb57c4a, tx, 0.58, tz, 0.55);
        addRoundedBox(group, 0.16, 0.56, 0.16, 0x4e3b2e, tx, 0.28, tz);
        // Cute little warm table lamp
        const shade = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.18, 12),
          new THREE.MeshStandardMaterial({
            color: 0xffe4a0,
            emissive: 0xf7b955,
            emissiveIntensity: 0.45,
          })
        );
        shade.position.set(tx, 0.8, tz);
        group.add(shade);
      };
      addBoothTable(-1.35, 0.65);
      addBoothTable(1.45, 0.65);

      // Subtle brass luggage rail along left wall + vintage suitcases!
      addRoundedBox(group, 0.36, 0.06, 5.2, 0xd8a653, -2.28, 1.72, -0.15, 0.35);
      const bag1 = addLuggageSuitcase(group, -2.25, 1.86, -1.35, 0xc76d53, 0.08);
      addLuggageSuitcase(group, -2.25, 1.86, 0.85, 0x5c8aa6, -0.05);
      interactiveProps.push({
        id: 'train-luggage',
        label: 'Vintage Suitcase',
        toast: 'Packed with coastal postcards and striped sweaters!',
        mesh: bag1,
        bounceTarget: bag1,
      });

      // Shimmering coastal ocean strip & tiny white sailboat gliding outside -x windows!
      addRoundedBox(group, 0.9, 0.08, 5.6, 0x6ebbd9, -3.25, 0.25, -0.15, 0.2);
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.12, 0.56),
        new THREE.MeshStandardMaterial({ color: 0xd96b58, roughness: 0.6 })
      );
      const sail = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.56, 3),
        new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.5 })
      );
      sail.position.y = 0.34;
      boat.add(hull, sail);
      boat.position.set(-3.25, 0.38, 0);
      group.add(boat);
      animatedProps.push((t) => {
        boat.position.z = (((t * 0.48) % 5.2) + 5.2) % 5.2 - 2.6;
        boat.rotation.z = Math.sin(t * 2.6) * 0.1;
      });
      break;
    }

    case 'plane': {
      // Sleek pastel cloud-nine fuselage cutaway
      addRoundedBox(group, 5.6, 0.42, 6.2, theme.baseColor, 0, -0.22, 0);
      addRoundedBox(group, 5.0, 0.08, 5.7, theme.floorColor, 0, 0.0, 0);
      // Cabin aisle carpet
      addRoundedBox(group, 0.92, 0.03, 5.4, 0x5d8fc2, 0, 0.05, 0);

      // Curved-feel left cabin wall with glowing oval airplane windows (-x)
      addRoundedBox(group, 0.24, 1.95, 5.7, theme.wallColor, -2.55, 0.98, 0);
      addRoundedBox(group, 0.28, 0.35, 5.7, 0xdce4ed, -2.38, 1.88, 0); // Overhead bin lip
      const ovalWindowMat = new THREE.MeshStandardMaterial({
        color: 0xa7d8f7,
        emissive: 0x7cc3f0,
        emissiveIntensity: 0.35,
        roughness: 0.15,
      });
      for (const wz of [-1.75, 0, 1.75]) {
        const win = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.22, 8, 16), ovalWindowMat);
        win.rotation.y = Math.PI / 2;
        win.scale.set(0.25, 1, 1);
        win.position.set(-2.42, 1.15, wz);
        group.add(win);
      }

      // Back galley wall (+z)
      addRoundedBox(group, 5.2, 1.95, 0.22, theme.wallColor, 0, 0.98, 2.82);
      addRoundedBox(group, 1.2, 1.5, 0.1, 0xc3d1df, 0, 0.82, 2.72);
      // Low right cutaway wall (+x) with subtle window trim
      addRoundedBox(group, 0.18, 0.48, 5.7, theme.wallColor, 2.55, 0.24, 0);
      addRoundedBox(group, 0.1, 0.16, 5.5, 0xa7d8f7, 2.55, 0.56, 0, 0.2);

      // Low bulkhead wall at front (-z) showing generous Row 1 extra legroom!
      addRoundedBox(group, 2.0, 0.52, 0.16, 0xd8e1ea, -1.5, 0.26, -2.75);
      addRoundedBox(group, 2.0, 0.52, 0.16, 0xd8e1ea, 1.5, 0.26, -2.75);

      // Glowing amber cabin seatbelt indicator strip & stainless beverage cart!
      const signMat = new THREE.MeshStandardMaterial({
        color: 0xffd578,
        emissive: 0xf5b841,
        emissiveIntensity: 0.8,
      });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.08), signMat);
      sign.position.set(0, 1.72, 2.68);
      group.add(sign);

      const cart = new THREE.Group();
      addRoundedBox(cart, 0.58, 0.66, 0.84, 0xcad3dc, 0, 0.33, 0, 0.28);
      addRoundedBox(cart, 0.12, 0.18, 0.12, 0xf2a04b, -0.12, 0.75, -0.14, 0.3); // Orange juice pitcher
      addRoundedBox(cart, 0.1, 0.12, 0.1, 0xfffdf8, 0.14, 0.72, 0.12, 0.3); // Coffee cup
      cart.position.set(0, 0.06, 2.2);
      group.add(cart);
      interactiveProps.push({
        id: 'plane-cart',
        label: 'Beverage Cart',
        toast: 'Ding-dong! Complimentary pretzels & ginger ale!',
        mesh: cart,
        bounceTarget: cart,
      });

      // Fluffy clouds drifting serenely past the oval airplane windows!
      const skyClouds = [
        addMiniatureCloud(group, -3.25, 1.25, -1.8, 0.95),
        addMiniatureCloud(group, -3.45, 0.95, 0.5, 1.15),
        addMiniatureCloud(group, -3.2, 1.45, 2.1, 0.8),
      ];
      animatedProps.push((t) => {
        skyClouds.forEach((c, idx) => {
          c.position.z = (((-2.4 + idx * 2.0 + t * 0.62) % 6.0) + 6.0) % 6.0 - 3.0;
          c.position.y += Math.sin(t * 1.5 + idx) * 0.0012;
        });
      });
      break;
    }

    case 'banquet': {
      // Sunlit stone garden terrace over lush lawn base
      addRoundedBox(group, 7.6, 0.42, 6.2, theme.baseColor, 0, -0.22, 0.1);
      addRoundedBox(group, 6.8, 0.08, 5.4, theme.floorColor, 0, 0.0, 0.1);

      // Raised bridal dais for Head Table at +z
      addRoundedBox(group, 5.4, 0.22, 1.85, 0xd8cbb6, 0, 0.11, 1.85);

      // Garden hedge walls along -x and +z
      addRoundedBox(group, 0.45, 1.35, 5.8, theme.wallColor, -3.55, 0.68, 0.1, 0.9);
      addRoundedBox(group, 7.2, 1.35, 0.45, theme.wallColor, 0, 0.68, 2.95, 0.9);

      // Romantic floral wedding arch behind the Head Table!
      const archMat = new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.5 });
      const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 12), archMat);
      leftPost.position.set(-1.55, 1.2, 2.55);
      const rightPost = leftPost.clone();
      rightPost.position.x = 1.55;
      const archTop = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.09, 10, 28, Math.PI),
        archMat
      );
      archTop.position.set(0, 2.3, 2.55);
      group.add(leftPost, rightPost, archTop);

      // Pastel floral clusters + twinkling warm fairy bulbs on the arch
      const flowerColors = [0xf29aa6, 0xf7d794, 0xffffff, 0xe8a0bf];
      const fairyBulbs: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i <= 8; i++) {
        const ang = (i / 8) * Math.PI;
        const fx = Math.cos(ang) * 1.55;
        const fy = 2.3 + Math.sin(ang) * 1.55;
        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 10, 10),
          new THREE.MeshStandardMaterial({
            color: flowerColors[i % flowerColors.length],
            roughness: 0.65,
          })
        );
        bloom.position.set(fx, fy, 2.55);
        group.add(bloom);

        const bulbMat = new THREE.MeshStandardMaterial({
          color: 0xfff1b8,
          emissive: 0xffd269,
          emissiveIntensity: 0.85,
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bulbMat);
        bulb.position.set(fx * 0.92, fy - 0.1, 2.48);
        group.add(bulb);
        fairyBulbs.push(bulbMat);
      }

      animatedProps.push((t) => {
        fairyBulbs.forEach((mat, idx) => {
          mat.emissiveIntensity = 0.65 + Math.sin(t * 3.2 + idx * 0.8) * 0.35;
        });
      });

      // Head Table (long linen-draped table in front of H1..H4)
      addRoundedBox(group, 4.9, 0.56, 0.72, 0xfaf5ec, 0, 0.5, 1.18, 0.65);
      addRoundedBox(group, 4.96, 0.06, 0.28, 0xe8a5a8, 0, 0.79, 1.18, 0.6);

      // Rose & Olive round banquet tables with centerpiece vases
      const buildBanquetRound = (tx: number, tz: number, clothColor: number) => {
        const cloth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.66, 0.72, 0.58, 24),
          new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.75 })
        );
        cloth.position.set(tx, 0.3, tz);
        cloth.castShadow = true;
        cloth.receiveShadow = true;
        group.add(cloth);

        const bouquet = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 12, 12),
          new THREE.MeshStandardMaterial({ color: 0xf0929d, roughness: 0.6 })
        );
        bouquet.position.set(tx, 0.74, tz);
        group.add(bouquet);
      };
      buildBanquetRound(-1.65, -0.85, 0xfbf4ee);
      buildBanquetRound(1.65, -0.85, 0xf5f7ec);

      // 3-tier miniature wedding cake on side plinth + golden twilight fireflies!
      const cake = addWeddingCake(group, -2.85, 0.04, 1.95);
      interactiveProps.push({
        id: 'banquet-cake',
        label: 'Wedding Cake',
        toast: 'Three tiers of vanilla-berry bliss!',
        mesh: cake,
        bounceTarget: cake,
      });
      // Stone garden lantern bollards
      for (const lx of [-3.1, 3.1]) {
        addRoundedBox(group, 0.24, 0.65, 0.24, 0xc9bfb0, lx, 0.34, -2.1, 0.85);
        addRoundedBox(group, 0.16, 0.18, 0.16, 0xffe49c, lx, 0.74, -2.1, 0.2);
      }
      addDriftingParticles(
        group,
        {
          count: 14,
          color: 0xffe88a,
          size: 0.045,
          xRange: [-3.2, 3.2],
          yRange: [0.6, 2.3],
          zRange: [-2.2, 2.4],
          emissive: true,
        },
        animatedProps
      );
      break;
    }

    default: {
      buildExtraVenueStage(level.venue, group, theme, animatedProps, interactiveProps, {
        addBox: addRoundedBox,
        addWindowWall,
      });
      break;
    }
  }

  // 2. Build interactive seats
  for (const seat of level.seats) {
    const visual = createSeatMesh(seat, level.venue, theme.seatCushion, theme.seatFrame);
    group.add(visual.group);
    seats.set(seat.id, visual);
  }

  return { group, seats, animatedProps, interactiveProps };
}
