import * as THREE from 'three';
import { VenueType } from '../game/types';
import { createCheckerTexture, createWoodPlankTexture } from './faceTextures';
import { VenueTheme } from './palette';
import { InteractiveProp } from './venueDecor';

export interface VenueHelperApi {
  addBox: (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    color: number,
    x: number,
    y: number,
    z: number,
    roughness?: number
  ) => THREE.Mesh;
  addWindowWall: (
    parent: THREE.Object3D,
    x: number,
    zStart: number,
    zEnd: number,
    wallColor: number,
    glassColor?: number,
    paneCount?: number
  ) => void;
}

export function buildExtraVenueStage(
  venue: VenueType,
  group: THREE.Group,
  theme: VenueTheme,
  animatedProps: Array<(elapsed: number) => void>,
  interactiveProps: InteractiveProp[],
  api: VenueHelperApi
): boolean {
  void interactiveProps;
  const { addBox, addWindowWall } = api;

  switch (venue) {
    case 'library': {
      addBox(group, 7.2, 0.42, 6.2, theme.baseColor, -0.1, -0.22, 0.15);
      const woodTex = createWoodPlankTexture('#CEAD86', '#B39068');
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(6.7, 0.08, 5.7),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75 })
      );
      floor.position.set(-0.1, 0.0, 0.15);
      floor.receiveShadow = true;
      group.add(floor);

      // Sunlit reading windows on -x
      addWindowWall(group, -3.4, -2.5, 2.75, theme.wallColor, 0xd4ebf7, 3);
      // Tall mahogany bookshelf wall on +z
      addBox(group, 6.8, 2.25, 0.36, 0x694730, -0.1, 1.12, 2.86);
      const bookColors = [0xd46a5a, 0x4c8a6d, 0xe8b54c, 0x5a7fa6, 0x9b6ba8, 0xc97b54];
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = 0.55 + shelf * 0.58;
        addBox(group, 6.3, 0.07, 0.4, 0x523522, -0.1, sy - 0.22, 2.72);
        for (let b = 0; b < 18; b++) {
          const bx = -2.95 + b * 0.34;
          const bh = 0.32 + ((b + shelf) % 3) * 0.06;
          addBox(group, 0.22, bh, 0.22, bookColors[(b + shelf * 2) % bookColors.length], bx, sy, 2.7, 0.7);
        }
      }

      // Two oak study tables with iconic glowing green glass banker's lamps
      const addStudyTable = (tz: number) => {
        addBox(group, 2.45, 0.09, 0.85, 0x9e7147, 0.7, 0.58, tz, 0.55);
        addBox(group, 0.14, 0.56, 0.65, 0x6b492e, -0.35, 0.28, tz);
        addBox(group, 0.14, 0.56, 0.65, 0x6b492e, 1.75, 0.28, tz);
        // Banker's lamp
        addBox(group, 0.12, 0.22, 0.12, 0xd4a84f, 0.7, 0.72, tz, 0.35);
        const shade = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.12, 0.18),
          new THREE.MeshStandardMaterial({
            color: 0x3b8f64,
            emissive: 0x4ebd80,
            emissiveIntensity: 0.55,
            roughness: 0.25,
          })
        );
        shade.position.set(0.7, 0.86, tz);
        group.add(shade);
      };
      addStudyTable(-1.05);
      addStudyTable(1.35);
      return true;
    }

    case 'ferry': {
      // Soft shimmering harbor water slab beneath wooden ferry hull
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x5fa9c9,
        roughness: 0.25,
        metalness: 0.08,
      });
      const water = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 7.0), waterMat);
      water.position.set(0, -0.32, -0.15);
      water.receiveShadow = true;
      group.add(water);
      animatedProps.push((t) => {
        water.position.y = -0.32 + Math.sin(t * 2.1) * 0.03;
      });

      // Teak ferry deck
      const woodTex = createWoodPlankTexture('#D9BE99', '#BC9F79');
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.24, 6.1),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 })
      );
      deck.position.set(0, -0.06, -0.15);
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);

      // White hull gunwales & brass rails (-x tall railing, +x cutaway railing)
      addBox(group, 0.18, 0.72, 6.0, 0xf7f5ef, -2.78, 0.4, -0.15);
      addBox(group, 0.18, 0.42, 6.0, 0xf7f5ef, 2.78, 0.25, -0.15);
      addBox(group, 5.7, 1.35, 0.22, 0xf7f5ef, 0, 0.72, 2.82);
      // Red & white marine accent stripe
      addBox(group, 0.22, 0.12, 6.05, 0xde6555, -2.8, 0.56, -0.15);
      addBox(group, 0.22, 0.12, 6.05, 0xde6555, 2.8, 0.34, -0.15);

      // Cute orange lifebuoys on side & aft wall
      const buoyMat = new THREE.MeshStandardMaterial({ color: 0xeb6a54, roughness: 0.5 });
      for (const bz of [-1.2, 1.1]) {
        const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 10, 20), buoyMat);
        buoy.rotation.y = Math.PI / 2;
        buoy.position.set(-2.65, 0.65, bz);
        group.add(buoy);
      }

      // Bow captain helm console at -z
      addBox(group, 1.5, 0.58, 0.45, 0x6b4b34, 0, 0.34, -2.9);
      const helm = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.04, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.4 })
      );
      helm.position.set(0, 0.76, -2.82);
      helm.rotation.x = Math.PI / 4;
      group.add(helm);

      // Center sheltered cabin table
      addBox(group, 1.65, 0.08, 0.74, 0xa87449, 0, 0.58, 0.5, 0.55);
      addBox(group, 0.16, 0.54, 0.16, 0x4e3929, 0, 0.28, 0.5);
      return true;
    }

    case 'diner': {
      addBox(group, 6.8, 0.42, 6.2, theme.baseColor, -0.2, -0.22, 0.15);
      const checkerTex = createCheckerTexture('#FAF7F0', '#383635', 10);
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(6.3, 0.08, 5.7),
        new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.65 })
      );
      floor.position.set(-0.2, 0.0, 0.15);
      floor.receiveShadow = true;
      group.add(floor);

      // Sunlit street windows on -x + cherry red stripe
      addWindowWall(group, -3.28, -2.6, 2.85, theme.wallColor, 0xc9e8f6, 3);
      addBox(group, 0.24, 0.14, 5.5, 0xd95555, -3.26, 0.55, 0.15);
      // Pastel mint back wall on +z
      addBox(group, 6.45, 2.05, 0.22, theme.wallColor, -0.2, 1.02, 2.95);

      // Two retro diner booth tables (chrome rim + glossy white laminate top)
      const addBoothTable = (tz: number) => {
        addBox(group, 1.65, 0.09, 0.66, 0xfffaf0, -1.55, 0.58, tz, 0.3);
        addBox(group, 1.7, 0.04, 0.7, 0xc8d2da, -1.55, 0.56, tz, 0.25);
        addBox(group, 0.14, 0.54, 0.14, 0xb8c2ca, -1.55, 0.28, tz, 0.3);
        // Cute milkshake glass
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.045, 0.18, 12),
          new THREE.MeshStandardMaterial({ color: 0xf7a8b8, roughness: 0.25 })
        );
        cup.position.set(-1.35, 0.72, tz);
        group.add(cup);
      };
      addBoothTable(-1.15);
      addBoothTable(1.42);

      // Curved retro soda counter behind the chrome stools (+x)
      addBox(group, 0.72, 0.82, 3.2, 0xd4555a, 2.45, 0.41, 0.0);
      addBox(group, 0.84, 0.09, 3.32, 0xfaf5eb, 2.42, 0.84, 0.0, 0.3);

      // Glowing miniature jukebox in the back-right corner!
      addBox(group, 0.78, 1.35, 0.62, 0x6e353b, 2.15, 0.68, 2.45);
      const jukeArchMat = new THREE.MeshStandardMaterial({
        color: 0xffd570,
        emissive: 0xf29f4b,
        emissiveIntensity: 0.75,
      });
      const jukeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.6, 16, 1, false, 0, Math.PI), jukeArchMat);
      jukeTop.rotation.x = Math.PI / 2;
      jukeTop.rotation.z = Math.PI;
      jukeTop.position.set(2.15, 1.35, 2.45);
      group.add(jukeTop);
      animatedProps.push((t) => {
        jukeArchMat.emissiveIntensity = 0.55 + Math.sin(t * 4.5) * 0.28;
      });
      return true;
    }

    case 'jazz': {
      addBox(group, 7.2, 0.44, 6.2, theme.baseColor, 0, -0.22, 0.15);
      const woodTex = createWoodPlankTexture('#875C4A', '#694335');
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(6.7, 0.08, 5.7),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68 })
      );
      floor.position.set(0, 0.0, 0.15);
      floor.receiveShadow = true;
      group.add(floor);

      // Velvet walls (-x and +z) with golden brass sconces
      addBox(group, 0.24, 2.15, 5.8, theme.wallColor, -3.38, 1.08, 0.15);
      addBox(group, 6.9, 2.15, 0.24, theme.wallColor, 0, 1.08, 2.95);
      for (const sx of [-2.1, 0, 2.1]) {
        addBox(group, 0.16, 0.36, 0.1, 0xf5c469, sx, 1.48, 2.78, 0.25);
      }

      // Low brass-trimmed semicircular stage apron at -z + miniature golden piano
      const stage = new THREE.Mesh(
        new THREE.CylinderGeometry(1.65, 1.72, 0.22, 24, 1, false, -Math.PI / 2, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x5c3638, roughness: 0.6 })
      );
      stage.position.set(0, 0.11, -2.55);
      group.add(stage);
      addBox(group, 0.72, 0.42, 0.46, 0x262022, -0.45, 0.43, -2.52, 0.3);
      addBox(group, 0.58, 0.06, 0.12, 0xfaf5eb, -0.45, 0.46, -2.28, 0.2);

      // Warm amber stage light glow
      const spot = new THREE.PointLight(0xffcb78, 1.8, 7.5);
      spot.position.set(0, 1.65, -2.1);
      group.add(spot);
      animatedProps.push((t) => {
        spot.intensity = 1.65 + Math.sin(t * 2.8) * 0.25;
      });

      // Candlelit round cabaret tables
      const addCabaretTable = (tx: number, tz: number, r: number) => {
        const cloth = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r * 1.06, 0.58, 22),
          new THREE.MeshStandardMaterial({ color: 0xf4e6d2, roughness: 0.75 })
        );
        cloth.position.set(tx, 0.3, tz);
        cloth.castShadow = true;
        cloth.receiveShadow = true;
        group.add(cloth);
        const candle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.14, 10),
          new THREE.MeshStandardMaterial({
            color: 0xffe49c,
            emissive: 0xffb347,
            emissiveIntensity: 0.9,
          })
        );
        candle.position.set(tx, 0.66, tz);
        group.add(candle);
      };
      addCabaretTable(0, -1.65, 0.34);
      addCabaretTable(-1.7, 0.95, 0.62);
      addCabaretTable(1.7, 0.95, 0.62);
      return true;
    }

    case 'chalet': {
      // Snow-rimmed alpine lodge plinth
      addBox(group, 7.8, 0.44, 6.2, theme.baseColor, 0.15, -0.22, 0.05);
      const woodTex = createWoodPlankTexture('#C79F76', '#A87F58');
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.08, 5.6),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 })
      );
      floor.position.set(0.15, 0.0, 0.05);
      floor.receiveShadow = true;
      group.add(floor);

      // Snowy mountain panorama window (-x) & timber log wall (+z)
      addWindowWall(group, -3.45, -2.6, 2.75, theme.wallColor, 0xd2ecfa, 3);
      addBox(group, 0.36, 0.14, 5.3, 0xfafcff, -3.45, 0.68, 0.05, 0.9); // Snow on sill!
      addBox(group, 7.35, 2.1, 0.26, theme.wallColor, 0.15, 1.05, 2.8);

      // Stone hearth fireplace on back wall (+z) behind H1 & H2!
      addBox(group, 2.1, 1.95, 0.68, 0x8f8a84, 0, 0.98, 2.55, 0.9);
      addBox(group, 2.28, 0.16, 0.78, 0x6b472e, 0, 1.48, 2.55);
      addBox(group, 1.15, 0.78, 0.35, 0x29211d, 0, 0.44, 2.38);
      const fireMat = new THREE.MeshStandardMaterial({
        color: 0xffa83b,
        emissive: 0xff6b24,
        emissiveIntensity: 1.1,
      });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 8), fireMat);
      flame.position.set(0, 0.42, 2.32);
      group.add(flame);
      const hearthLight = new THREE.PointLight(0xff9442, 2.0, 7);
      hearthLight.position.set(0, 0.9, 1.95);
      group.add(hearthLight);
      animatedProps.push((t) => {
        const f = 0.85 + Math.sin(t * 9.5) * 0.12 + Math.cos(t * 14.2) * 0.08;
        hearthLight.intensity = 1.9 * f;
        flame.scale.set(1, f, 1);
      });

      // Rustic timber tables with warm fondue pots
      const addChaletTable = (tx: number, tz: number, r: number) => {
        const top = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r, 0.09, 20),
          new THREE.MeshStandardMaterial({ color: 0xa67349, roughness: 0.6 })
        );
        top.position.set(tx, 0.58, tz);
        top.castShadow = true;
        top.receiveShadow = true;
        group.add(top);
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.12, 0.55, 10),
          new THREE.MeshStandardMaterial({ color: 0x634129, roughness: 0.75 })
        );
        leg.position.set(tx, 0.28, tz);
        group.add(leg);
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.12, 0.14, 12),
          new THREE.MeshStandardMaterial({ color: 0xd95b48, roughness: 0.35 })
        );
        pot.position.set(tx, 0.69, tz);
        group.add(pot);
      };
      addChaletTable(-2.45, -0.35, 0.44);
      addChaletTable(-0.35, -0.8, 0.62);
      addChaletTable(2.05, -0.8, 0.62);
      return true;
    }

    case 'greenhouse': {
      addBox(group, 7.9, 0.42, 6.4, theme.baseColor, 0, -0.22, 0.25);
      const checkerTex = createCheckerTexture('#EFE6D5', '#DFD3BC', 12);
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(7.4, 0.08, 5.9),
        new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.8 })
      );
      floor.position.set(0, 0.0, 0.25);
      floor.receiveShadow = true;
      group.add(floor);

      // Victorian sage-green glass walls on -x AND +z!
      addWindowWall(group, -3.7, -2.6, 3.1, theme.wallColor, 0xd4f0f5, 4);
      // Glass back wall (+z)
      addBox(group, 7.5, 0.55, 0.18, theme.wallColor, 0, 0.28, 3.12);
      addBox(group, 7.5, 0.2, 0.2, theme.wallColor, 0, 1.9, 3.12);
      const backGlass = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 1.25, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xd4f0f5, transparent: true, opacity: 0.42 })
      );
      backGlass.position.set(0, 1.22, 3.12);
      group.add(backGlass);
      for (let i = -3; i <= 3; i++) {
        addBox(group, 0.14, 1.32, 0.2, theme.wallColor, i * 1.15, 1.22, 3.12);
      }

      // Potted lush botanical plants in corners
      const addPottedPlant = (px: number, pz: number, flowerColor: number) => {
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.17, 0.36, 12),
          new THREE.MeshStandardMaterial({ color: 0xc97353, roughness: 0.75 })
        );
        pot.position.set(px, 0.22, pz);
        pot.castShadow = true;
        group.add(pot);
        const foliage = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 12, 12),
          new THREE.MeshStandardMaterial({ color: 0x5c9662, roughness: 0.7 })
        );
        foliage.position.set(px, 0.62, pz);
        foliage.castShadow = true;
        group.add(foliage);
        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 10, 10),
          new THREE.MeshStandardMaterial({ color: flowerColor, roughness: 0.5 })
        );
        bloom.position.set(px + 0.12, 0.88, pz);
        group.add(bloom);
      };
      addPottedPlant(-3.2, 2.55, 0xf296ab);
      addPottedPlant(3.2, 2.55, 0xf7d070);
      addPottedPlant(-3.2, -2.2, 0xffffff);

      // 3 wicker round tea tables with porcelain teapots
      const addTeaTable = (tx: number, tz: number) => {
        const top = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.56, 0.56, 20),
          new THREE.MeshStandardMaterial({ color: 0xe6d4b5, roughness: 0.72 })
        );
        top.position.set(tx, 0.3, tz);
        top.castShadow = true;
        top.receiveShadow = true;
        group.add(top);
        const teapot = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 12, 12),
          new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.25 })
        );
        teapot.position.set(tx, 0.67, tz);
        group.add(teapot);
      };
      addTeaTable(-2.05, -0.8);
      addTeaTable(2.05, -0.8);
      addTeaTable(0.0, 1.35);
      return true;
    }

    case 'opera': {
      addBox(group, 6.2, 0.45, 6.4, theme.baseColor, 0, -0.24, 0.05);
      // 3 grand velvet stepped balcony tiers
      addBox(group, 5.6, 0.12, 1.75, theme.floorColor, 0, 0.0, -1.65);
      addBox(group, 5.6, 0.42, 1.7, 0x94404d, 0, 0.15, 0.0);
      addBox(group, 5.6, 0.72, 1.85, 0x9e4654, 0, 0.3, 1.65);

      // Gilded royal brass balcony rail along the front (-z)
      addBox(group, 5.5, 0.32, 0.16, 0x692530, 0, 0.22, -2.55);
      addBox(group, 5.6, 0.1, 0.22, 0xf0c25e, 0, 0.42, -2.55, 0.3);
      // Velvet side & rear walls with golden columns
      addBox(group, 0.24, 2.45, 5.9, theme.wallColor, -2.92, 1.2, 0.05);
      addBox(group, 6.0, 2.45, 0.24, theme.wallColor, 0, 1.2, 2.92);
      for (const gz of [-1.6, 0.0, 1.6]) {
        addBox(group, 0.16, 2.3, 0.16, 0xe8bc5b, -2.75, 1.15, gz, 0.3);
      }
      // Golden center aisle runner
      addBox(group, 0.78, 0.04, 5.1, 0xe6bc63, 0, 0.68, 0.05);

      // Warm golden orchestra stage footlight glow from below-front
      const stageGlow = new THREE.PointLight(0xffd78a, 1.8, 9);
      stageGlow.position.set(0, 1.2, -2.85);
      group.add(stageGlow);
      return true;
    }

    case 'park': {
      // Lush springtime grass lawn plinth
      addBox(group, 7.6, 0.42, 6.4, theme.baseColor, 0, -0.22, 0.05);
      addBox(group, 7.2, 0.08, 6.0, theme.floorColor, 0, 0.0, 0.05);

      // Shimmering turquoise koi pond along -x edge (near K3, K4, P1!)
      const pond = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.06, 4.8),
        new THREE.MeshStandardMaterial({ color: 0x6dc2d6, roughness: 0.18, metalness: 0.08 })
      );
      pond.position.set(-3.2, 0.04, 0.15);
      group.add(pond);
      // Tiny swimming orange koi dots!
      const koi1 = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.045, 0.1, 6, 10),
        new THREE.MeshStandardMaterial({ color: 0xf27949, roughness: 0.4 })
      );
      koi1.rotation.x = Math.PI / 2;
      koi1.position.set(-3.2, 0.09, 0.2);
      group.add(koi1);
      animatedProps.push((t) => {
        koi1.position.z = 0.2 + Math.sin(t * 0.9) * 1.1;
        koi1.position.x = -3.2 + Math.cos(t * 1.8) * 0.18;
      });

      // Two woven hanami picnic mats with bento boxes
      const addPicnicMat = (mx: number, mz: number, color: number) => {
        addBox(group, 2.35, 0.05, 2.35, color, mx, 0.05, mz, 0.85);
        addBox(group, 0.48, 0.16, 0.36, 0x3b2d26, mx, 0.15, mz, 0.5); // Bento box
        addBox(group, 0.42, 0.04, 0.3, 0xe86b58, mx, 0.24, mz, 0.4);
      };
      addPicnicMat(-1.7, 0.85, 0xf2e4cf);
      addPicnicMat(1.7, 0.85, 0xf7dde3);

      // Charming wooden pergola posts along back edge (+z) + blooming pink Sakura trees!
      const sakuraClusters: THREE.Group[] = [];
      const addSakuraTree = (tx: number, tz: number) => {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.2, 1.55, 10),
          new THREE.MeshStandardMaterial({ color: 0x6e4b3a, roughness: 0.85 })
        );
        trunk.position.set(tx, 0.78, tz);
        trunk.castShadow = true;
        group.add(trunk);

        const canopy = new THREE.Group();
        canopy.position.set(tx, 1.75, tz);
        const pinkShades = [0xf7b2c4, 0xf59ab3, 0xfce0e7];
        const offsets = [
          [0, 0.1, 0, 0.62],
          [-0.42, -0.05, 0.15, 0.45],
          [0.42, 0.02, -0.1, 0.48],
        ];
        offsets.forEach(([ox, oy, oz, r], idx) => {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(r, 12, 12),
            new THREE.MeshStandardMaterial({ color: pinkShades[idx], roughness: 0.7 })
          );
          puff.position.set(ox, oy, oz);
          puff.castShadow = true;
          canopy.add(puff);
        });
        group.add(canopy);
        sakuraClusters.push(canopy);
      };
      addSakuraTree(-2.75, 2.55);
      addSakuraTree(0.0, 2.7);
      addSakuraTree(2.85, 2.55);

      animatedProps.push((t) => {
        sakuraClusters.forEach((c, idx) => {
          c.rotation.z = Math.sin(t * 1.4 + idx * 1.3) * 0.045;
        });
      });
      return true;
    }

    case 'rooftop': {
      addBox(group, 6.4, 0.44, 6.4, theme.baseColor, 0, -0.24, 0.05);
      // Terracotta roof deck + tiered risers
      addBox(group, 5.8, 0.1, 1.8, theme.floorColor, 0, 0.0, -1.65);
      addBox(group, 5.8, 0.34, 1.7, 0xc2876d, 0, 0.12, 0.0);
      addBox(group, 5.8, 0.58, 1.85, 0xc99177, 0, 0.24, 1.65);

      // Brick parapet wall along +z and low skyline ledge along -x
      addBox(group, 6.0, 1.25, 0.3, theme.wallColor, 0, 0.62, 2.95);
      addBox(group, 0.26, 0.68, 5.9, theme.wallColor, -2.95, 0.34, 0.05);
      addBox(group, 0.22, 0.42, 5.9, theme.wallColor, 2.95, 0.21, 0.05);

      // Distant twilight city skyline silhouettes peeking up along -x!
      const bldgColors = [0x58526e, 0x695f7a, 0x4f4b66];
      for (let i = 0; i < 4; i++) {
        const bz = -2.1 + i * 1.4;
        const bh = 1.15 + (i % 2) * 0.55;
        addBox(group, 0.45, bh, 0.95, bldgColors[i % bldgColors.length], -3.45, bh / 2 - 0.1, bz, 0.85);
        // Tiny warm glowing apartment windows
        addBox(group, 0.06, 0.14, 0.14, 0xffe08a, -3.2, bh * 0.62, bz - 0.18, 0.2);
        addBox(group, 0.06, 0.14, 0.14, 0xffe08a, -3.2, bh * 0.62, bz + 0.18, 0.2);
      }

      // Open-air glowing cinema screen apron at -z
      addBox(group, 4.6, 0.28, 0.28, 0x3b3545, 0, 0.14, -2.85);
      const screenMat = new THREE.MeshStandardMaterial({
        color: 0xfff7e6,
        emissive: 0xffd794,
        emissiveIntensity: 0.72,
      });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.22, 0.1), screenMat);
      bar.position.set(0, 0.34, -2.8);
      group.add(bar);

      // Overhead warm festoon string lights along back parapet
      const bulbs: THREE.MeshStandardMaterial[] = [];
      for (const px of [-2.6, 2.6]) {
        addBox(group, 0.09, 2.3, 0.09, 0x3a3238, px, 1.2, 2.8);
      }
      for (let i = 0; i <= 6; i++) {
        const bx = -2.4 + i * 0.8;
        const dip = Math.sin((i / 6) * Math.PI) * 0.22;
        const bMat = new THREE.MeshStandardMaterial({
          color: 0xfff0b5,
          emissive: 0xffc85c,
          emissiveIntensity: 0.9,
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), bMat);
        bulb.position.set(bx, 2.25 - dip, 2.75);
        group.add(bulb);
        bulbs.push(bMat);
      }
      animatedProps.push((t) => {
        bulbs.forEach((m, idx) => {
          m.emissiveIntensity = 0.65 + Math.sin(t * 3.1 + idx) * 0.3;
        });
      });
      return true;
    }

    case 'observatory': {
      // Circular brass & midnight-indigo planetarium dome base!
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(4.05, 4.2, 0.44, 36),
        new THREE.MeshStandardMaterial({ color: theme.baseColor, roughness: 0.65 })
      );
      plinth.position.set(0, -0.24, 0.05);
      plinth.receiveShadow = true;
      group.add(plinth);

      // Stepped crescent floor tiers
      addBox(group, 6.4, 0.1, 1.85, theme.floorColor, 0, 0.0, -1.7);
      addBox(group, 6.8, 0.4, 1.85, 0x323d5e, 0, 0.15, 0.0);
      addBox(group, 6.8, 0.7, 1.85, 0x3a476e, 0, 0.3, 1.75);

      // Golden brass celestial floor ring inlay
      const starRing = new THREE.Mesh(
        new THREE.RingGeometry(3.45, 3.62, 48),
        new THREE.MeshBasicMaterial({ color: 0xf2c45a, side: THREE.DoubleSide })
      );
      starRing.rotation.x = -Math.PI / 2;
      starRing.position.set(0, 0.04, 0.05);
      group.add(starRing);

      // Curved observatory rear wall ribs + brass telescope peeking out -x dome slit
      addBox(group, 0.24, 2.1, 5.8, theme.wallColor, -3.55, 1.05, 0.05);
      addBox(group, 7.2, 2.1, 0.24, theme.wallColor, 0, 1.05, 2.95);
      const scope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.24, 1.8, 16),
        new THREE.MeshStandardMaterial({ color: 0xd9aa4c, roughness: 0.3, metalness: 0.4 })
      );
      scope.rotation.z = Math.PI / 3;
      scope.position.set(-3.2, 1.85, 1.2);
      group.add(scope);

      // Orbiting miniature glowing planetarium mobile in front center (-z)!
      const mobileGroup = new THREE.Group();
      mobileGroup.position.set(0, 0.85, -2.95);
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffe28a,
          emissive: 0xffb83d,
          emissiveIntensity: 0.95,
        })
      );
      mobileGroup.add(sun);

      const planet1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0x6ec3e6, emissive: 0x3c89b5, emissiveIntensity: 0.5 })
      );
      planet1.position.set(0.62, 0.08, 0);
      const planet2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xeb846c, emissive: 0xb84c35, emissiveIntensity: 0.4 })
      );
      planet2.position.set(-0.95, -0.05, 0.25);
      const satRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.025, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xf7d88b })
      );
      satRing.rotation.x = Math.PI / 2.6;
      planet2.add(satRing);

      mobileGroup.add(planet1, planet2);
      group.add(mobileGroup);

      const domeLight = new THREE.PointLight(0xffd780, 1.7, 9);
      domeLight.position.set(0, 1.35, -2.6);
      group.add(domeLight);

      animatedProps.push((t) => {
        mobileGroup.rotation.y = t * 0.75;
        sun.scale.setScalar(1 + Math.sin(t * 2.5) * 0.06);
      });
      return true;
    }

    default:
      return false;
  }
}
