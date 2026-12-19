import * as THREE from 'three';

export interface InteractiveProp {
  id: string;
  label: string;
  toast: string;
  mesh: THREE.Object3D;
  bounceTarget?: THREE.Object3D;
}

export function addSteamWisps(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  animatedProps: Array<(elapsed: number) => void>,
  color = 0xffffff
): void {
  const puffs: THREE.Mesh[] = [];
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.52,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.045 - i * 0.008, 8, 8), mat);
    puff.position.set(x, y + i * 0.09, z);
    puff.userData.phase = i * 1.1;
    parent.add(puff);
    puffs.push(puff);
  }
  animatedProps.push((t) => {
    for (const p of puffs) {
      const cycle = ((t * 0.55 + (p.userData.phase as number)) % 1.8) / 1.8;
      p.position.y = y + cycle * 0.42;
      p.position.x = x + Math.sin(cycle * Math.PI * 3 + (p.userData.phase as number)) * 0.05;
      const s = Math.sin(cycle * Math.PI);
      p.scale.setScalar(Math.max(0.01, s));
    }
  });
}

export function addDriftingParticles(
  parent: THREE.Object3D,
  options: {
    count: number;
    color: number;
    size: number;
    xRange: [number, number];
    yRange: [number, number];
    zRange: [number, number];
    speedY?: number;
    speedX?: number;
    speedZ?: number;
    emissive?: boolean;
  },
  animatedProps: Array<(elapsed: number) => void>
): void {
  const mat = options.emissive
    ? new THREE.MeshBasicMaterial({ color: options.color })
    : new THREE.MeshBasicMaterial({
        color: options.color,
        transparent: true,
        opacity: 0.82,
      });
  const geo = new THREE.SphereGeometry(options.size, 7, 7);
  const items: Array<{
    mesh: THREE.Mesh;
    bx: number;
    by: number;
    bz: number;
    phase: number;
  }> = [];

  for (let i = 0; i < options.count; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    const bx =
      options.xRange[0] + Math.random() * (options.xRange[1] - options.xRange[0]);
    const by =
      options.yRange[0] + Math.random() * (options.yRange[1] - options.yRange[0]);
    const bz =
      options.zRange[0] + Math.random() * (options.zRange[1] - options.zRange[0]);
    mesh.position.set(bx, by, bz);
    parent.add(mesh);
    items.push({ mesh, bx, by, bz, phase: i * 1.37 + Math.random() * 2 });
  }

  const xSpan = Math.max(0.01, options.xRange[1] - options.xRange[0]);
  const ySpan = Math.max(0.01, options.yRange[1] - options.yRange[0]);
  const zSpan = Math.max(0.01, options.zRange[1] - options.zRange[0]);

  animatedProps.push((t) => {
    for (const it of items) {
      if (options.speedY) {
        const rawY = it.by - options.yRange[0] + t * options.speedY;
        const wrappedY = ((rawY % ySpan) + ySpan) % ySpan;
        it.mesh.position.y = options.yRange[0] + wrappedY;
      } else {
        it.mesh.position.y = it.by + Math.sin(t * 1.9 + it.phase) * 0.14;
      }

      if (options.speedX) {
        const rawX = it.bx - options.xRange[0] + t * options.speedX;
        const wrappedX = ((rawX % xSpan) + xSpan) % xSpan;
        it.mesh.position.x = options.xRange[0] + wrappedX;
      } else {
        it.mesh.position.x = it.bx + Math.cos(t * 1.4 + it.phase) * 0.12;
      }

      if (options.speedZ) {
        const rawZ = it.bz - options.zRange[0] + t * options.speedZ;
        const wrappedZ = ((rawZ % zSpan) + zSpan) % zSpan;
        it.mesh.position.z = options.zRange[0] + wrappedZ;
      } else {
        it.mesh.position.z = it.bz + Math.sin(t * 1.2 + it.phase) * 0.12;
      }

      const twinkle = 0.65 + Math.sin(t * 3.5 + it.phase) * 0.35;
      it.mesh.scale.setScalar(twinkle);
    }
  });
}

export function addMiniatureCloud(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1
): THREE.Group {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const puffs = [
    [0, 0, 0, 0.22],
    [-0.18, -0.04, 0.04, 0.15],
    [0.18, -0.03, -0.04, 0.16],
  ];
  for (const [px, py, pz, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), mat);
    m.position.set(px, py, pz);
    cloud.add(m);
  }
  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);
  parent.add(cloud);
  return cloud;
}

export function addMiniatureTree(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  leafColor = 0x73a86b,
  scale = 1
): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.09, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0x7a5438, roughness: 0.85 })
  );
  trunk.position.y = 0.27;
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 10),
    new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.75 })
  );
  crown.position.y = 0.72;
  tree.add(trunk, crown);
  tree.position.set(x, y, z);
  tree.scale.setScalar(scale);
  parent.add(tree);
  return tree;
}

export function addPopcornBucket(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number
): THREE.Group {
  const g = new THREE.Group();
  const tub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.08, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0xd95555, roughness: 0.55 })
  );
  tub.position.y = 0.11;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.09, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.55 })
  );
  stripe.position.y = 0.12;
  g.add(tub, stripe);

  const popMat = new THREE.MeshStandardMaterial({ color: 0xffe494, roughness: 0.75 });
  for (let i = 0; i < 4; i++) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), popMat);
    const a = (i / 4) * Math.PI * 2;
    k.position.set(Math.cos(a) * 0.045, 0.23 + (i % 2) * 0.02, Math.sin(a) * 0.045);
    g.add(k);
  }
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function addLuggageSuitcase(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  color: number,
  rotY = 0
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.5),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
  );
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x5c3e29, roughness: 0.7 });
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.05), strapMat);
  strap1.position.z = -0.14;
  const strap2 = strap1.clone();
  strap2.position.z = 0.14;
  g.add(body, strap1, strap2);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
  return g;
}

export function addWeddingCake(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number
): THREE.Group {
  const g = new THREE.Group();
  const cakeMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.45 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4a6b4, roughness: 0.5 });

  // Pedestal table
  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.52, 16),
    new THREE.MeshStandardMaterial({ color: 0xf5ece0, roughness: 0.7 })
  );
  stand.position.y = 0.26;
  stand.castShadow = true;
  g.add(stand);

  // 3 tiers
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 16), cakeMat);
  t1.position.y = 0.61;
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 16), cakeMat);
  t2.position.y = 0.78;
  const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 16), cakeMat);
  t3.position.y = 0.93;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.04, 16), trimMat);
  ribbon.position.y = 0.56;
  const topper = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf2c45a, roughness: 0.3, metalness: 0.3 })
  );
  topper.position.y = 1.05;

  g.add(t1, t2, t3, ribbon, topper);
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
