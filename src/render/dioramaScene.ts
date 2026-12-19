import * as THREE from 'three';
import { getPreferredSeatIdsForCharacter } from '../game/rules';
import {
  HintSuggestion,
  LevelDef,
  LevelEvalState,
  SeatAssignments,
} from '../game/types';
import { CharacterActor, createCharacterActor } from './characterMesh';
import { getTraitParticleTexture } from './faceTextures';
import { HIGHLIGHT_COLORS, VENUE_THEMES } from './palette';
import { buildVenueDiorama, SeatVisual } from './venueBuilder';
import { InteractiveProp } from './venueDecor';

export interface SceneCallbacks {
  onAssignSeat: (characterId: string, seatId: string) => void;
  onUnseatCharacter: (characterId: string) => void;
  onSelectCharacter: (characterId: string | null) => void;
  onHoverCharacter: (characterId: string | null) => void;
  onHoverSeat: (seatId: string | null) => void;
  onPokeCharacter: (characterId: string) => void;
  onTriggerProp: (toast: string) => void;
  onPickupSound: () => void;
}

interface SparkleBurst {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

export class DioramaScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private ambientLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;

  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.45);
  private dragIntersect = new THREE.Vector3();

  private venueGroup: THREE.Group | null = null;
  private seatVisuals = new Map<string, SeatVisual>();
  private actors = new Map<string, CharacterActor>();
  private animatedProps: Array<(elapsed: number) => void> = [];
  private interactiveProps: InteractiveProp[] = [];
  private propBounces: Array<{ obj: THREE.Object3D; baseScale: THREE.Vector3; t: number }> = [];
  private confetti: ConfettiPiece[] = [];
  private confettiGroup = new THREE.Group();
  private sparkles: SparkleBurst[] = [];

  private currentLevel: LevelDef | null = null;
  private currentAssignments: SeatAssignments = {};
  private currentEval: LevelEvalState | null = null;
  private activeHint: HintSuggestion | null = null;

  private selectedCharacterId: string | null = null;
  private hoveredCharacterId: string | null = null;
  private hoveredSeatId: string | null = null;
  private draggingCharacterId: string | null = null;
  private dragStartClient = { x: 0, y: 0 };
  private dragStartedFromTray = false;
  private dragHasMoved = false;

  // Camera framing & subtle zoom/pan
  private frustumSize = 8.4;
  private zoomLevel = 1.0;
  private baseCamPos = new THREE.Vector3(8.5, 11.2, -9.2);
  private camTarget = new THREE.Vector3(0, 0.35, 0.15);
  private camOrbitOffset = 0;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private callbacks: SceneCallbacks;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf4ecdc);

    const aspect = this.getAspect();
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.1,
      80
    );
    this.updateCameraTransform();

    // Cozy warm sunlit lighting rig
    this.ambientLight = new THREE.HemisphereLight(0xfff9ee, 0xd4c2aa, 0.9);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4e0, 1.35);
    this.sunLight.position.set(6.5, 13.5, -5.5);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 35;
    const d = 7.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);

    // Soft cool rim fill from opposite side for crisp toy silhouette separation
    const rimLight = new THREE.DirectionalLight(0xd8e8f8, 0.42);
    rimLight.position.set(-8, 6, 8);
    this.scene.add(rimLight);

    this.scene.add(this.confettiGroup);

    this.bindEvents();
    this.handleResize();
    this.lastTime = performance.now();
    this.animate(this.lastTime);
  }

  private getAspect(): number {
    const rect = this.container.getBoundingClientRect();
    return Math.max(rect.width, 1) / Math.max(rect.height, 1);
  }

  private updateCameraTransform(): void {
    const aspect = this.getAspect();
    const size = this.frustumSize / this.zoomLevel;
    this.camera.left = (-size * aspect) / 2;
    this.camera.right = (size * aspect) / 2;
    this.camera.top = size / 2;
    this.camera.bottom = -size / 2;
    this.camera.updateProjectionMatrix();

    const radius = Math.hypot(this.baseCamPos.x, this.baseCamPos.z);
    const baseAngle = Math.atan2(this.baseCamPos.z, this.baseCamPos.x);
    const ang = baseAngle + this.camOrbitOffset;
    this.camera.position.set(
      Math.cos(ang) * radius,
      this.baseCamPos.y,
      Math.sin(ang) * radius
    );
    this.camera.lookAt(this.camTarget);
  }

  public loadLevel(
    level: LevelDef,
    assignments: SeatAssignments,
    evalState: LevelEvalState
  ): void {
    this.clearCurrentLevel();
    this.currentLevel = level;
    this.activeHint = null;
    this.selectedCharacterId = null;
    this.hoveredCharacterId = null;
    this.draggingCharacterId = null;

    const theme = VENUE_THEMES[level.venue];
    this.scene.background = new THREE.Color(theme.sceneBg);
    this.ambientLight.intensity = theme.ambientIntensity;
    this.sunLight.color.setHex(theme.sunColor);
    this.sunLight.intensity = theme.sunIntensity;

    // Frame camera nicely to venue footprint
    const wideVenues = new Set([
      'cafe',
      'banquet',
      'library',
      'chalet',
      'greenhouse',
      'park',
      'jazz',
      'diner',
    ]);
    if (level.venue === 'observatory') {
      this.frustumSize = 10.2;
    } else if (wideVenues.has(level.venue)) {
      this.frustumSize = 9.6;
    } else {
      this.frustumSize = 8.6;
    }
    this.zoomLevel = 1.0;
    this.camOrbitOffset = 0;
    this.updateCameraTransform();

    // Build 3D venue
    const built = buildVenueDiorama(level);
    this.venueGroup = built.group;
    this.seatVisuals = built.seats;
    this.animatedProps = built.animatedProps;
    this.interactiveProps = built.interactiveProps;
    this.propBounces = [];
    this.scene.add(this.venueGroup);

    // Create 3D character actors (hidden until seated or dragged!)
    for (const ch of level.characters) {
      const actor = createCharacterActor(ch);
      actor.root.visible = false;
      this.scene.add(actor.root);
      this.actors.set(ch.id, actor);
    }

    this.syncState(assignments, evalState, null);
  }

  public syncState(
    assignments: SeatAssignments,
    evalState: LevelEvalState,
    selectedCharacterId: string | null
  ): void {
    this.currentAssignments = { ...assignments };
    this.currentEval = evalState;
    this.selectedCharacterId = selectedCharacterId;

    const charToSeat = new Map<string, string>();
    for (const [seatId, charId] of Object.entries(assignments)) {
      charToSeat.set(charId, seatId);
    }

    for (const [charId, actor] of this.actors.entries()) {
      const seatId = charToSeat.get(charId);
      const charEval = evalState.characters[charId];
      const isDraggingThis = this.draggingCharacterId === charId;

      if (isDraggingThis) {
        actor.root.visible = true;
        actor.isDragging = true;
        actor.setMood('picked');
        actor.setStatusBadge(null);
        continue;
      }

      actor.isDragging = false;
      if (seatId) {
        const seatVisual = this.seatVisuals.get(seatId);
        if (seatVisual) {
          const prevHappy = actor.isHappy;
          const wasSeated = actor.isSeated;
          const wasHiddenOrMoved =
            !actor.root.visible ||
            actor.targetPos.distanceTo(
              new THREE.Vector3(seatVisual.seat.x, seatVisual.seatTopY, seatVisual.seat.z)
            ) > 0.05;

          if (!actor.root.visible) {
            // Fresh drop-in animation from slightly above
            actor.root.position.set(
              seatVisual.seat.x,
              seatVisual.seatTopY + 1.15,
              seatVisual.seat.z
            );
            actor.root.visible = true;
          }
          actor.targetPos.set(seatVisual.seat.x, seatVisual.seatTopY, seatVisual.seat.z);
          actor.targetRotY = seatVisual.seat.rotationY;
          actor.isSeated = true;
          actor.isHappy = Boolean(charEval?.isHappy);
          actor.setMood(actor.isHappy ? 'happy' : 'unhappy');
          actor.setStatusBadge(actor.isHappy ? 'happy' : 'unhappy');
          if (wasHiddenOrMoved) {
            actor.triggerLandingBounce();
            if (wasSeated) {
              actor.triggerHopArc();
            }
          }
          if (actor.isHappy && !prevHappy) {
            this.spawnHappySparkles(seatVisual.seat.x, seatVisual.seatTopY + 0.9, seatVisual.seat.z);
          }
        }
      } else {
        actor.root.visible = false;
        actor.isSeated = false;
        actor.isHappy = false;
        actor.setMood('neutral');
        actor.setStatusBadge(null);
      }
    }

    this.refreshSeatHighlights();
  }

  public setHint(hint: HintSuggestion | null): void {
    this.activeHint = hint;
    this.refreshSeatHighlights();
  }

  public setExternalHoverCharacter(characterId: string | null): void {
    if (this.draggingCharacterId) return;
    if (this.hoveredCharacterId !== characterId) {
      this.hoveredCharacterId = characterId;
      this.refreshSeatHighlights();
    }
  }

  public startDragFromTray(characterId: string, clientX: number, clientY: number): void {
    const actor = this.actors.get(characterId);
    if (!actor) return;

    this.draggingCharacterId = characterId;
    this.dragStartedFromTray = true;
    this.dragHasMoved = false;
    this.dragStartClient = { x: clientX, y: clientY };

    this.updatePointerFromClient(clientX, clientY);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragIntersect)) {
      actor.root.position.set(this.dragIntersect.x, 1.35, this.dragIntersect.z);
      actor.targetPos.set(this.dragIntersect.x, 1.15, this.dragIntersect.z);
    }

    actor.root.visible = true;
    actor.isDragging = true;
    actor.targetRotY = Math.PI;
    actor.setMood('picked');
    actor.setStatusBadge(null);
    this.callbacks.onSelectCharacter(characterId);
    this.callbacks.onPickupSound();
    this.refreshSeatHighlights();
  }

  public resetCamera(): void {
    this.zoomLevel = 1.0;
    this.camOrbitOffset = 0;
    this.updateCameraTransform();
  }

  public rotateCamera(deltaRadians: number): void {
    this.camOrbitOffset = Math.max(-0.55, Math.min(0.55, this.camOrbitOffset + deltaRadians));
    this.updateCameraTransform();
  }

  public spawnHappySparkles(x: number, y: number, z: number): void {
    const tex = getTraitParticleTexture('sparkle');
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      sprite.scale.set(0.24, 0.24, 1);
      sprite.renderOrder = 12;
      this.confettiGroup.add(sprite);
      const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      this.sparkles.push({
        sprite,
        vel: new THREE.Vector3(Math.cos(ang) * 1.15, 1.45 + Math.random() * 0.7, Math.sin(ang) * 1.15),
        life: 0.72,
        maxLife: 0.72,
      });
    }
  }

  public spawnCelebrationConfetti(): void {
    const colors = [0xeb7a63, 0xf2b84b, 0x6ca87a, 0x5c9ead, 0xb57edc, 0xf4a261];
    for (let i = 0; i < 60; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.24), mat);
      mesh.position.set(
        (Math.random() - 0.5) * 3.2,
        1.6 + Math.random() * 1.6,
        (Math.random() - 0.5) * 3.2
      );
      this.confettiGroup.add(mesh);
      this.confetti.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 3.8,
          2.6 + Math.random() * 3.2,
          (Math.random() - 0.5) * 3.8
        ),
        rotVel: new THREE.Vector3(
          Math.random() * 8,
          Math.random() * 8,
          Math.random() * 8
        ),
        life: 2.2 + Math.random() * 1.1,
      });
    }
  }

  private refreshSeatHighlights(): void {
    if (!this.currentLevel) return;

    const focusCharId =
      this.draggingCharacterId ?? this.hoveredCharacterId ?? this.selectedCharacterId;
    const focusChar = focusCharId
      ? this.currentLevel.characters.find((c) => c.id === focusCharId) ?? null
      : null;

    const preferredIds = focusChar
      ? new Set(getPreferredSeatIdsForCharacter(this.currentLevel, focusChar))
      : new Set<string>();

    const conflictIds = new Set<string>();
    if (focusCharId && this.currentEval?.characters[focusCharId]) {
      for (const cid of this.currentEval.characters[focusCharId].conflictSeatIds) {
        conflictIds.add(cid);
      }
    }

    for (const [seatId, sv] of this.seatVisuals.entries()) {
      const isHovered = this.hoveredSeatId === seatId;
      const isHint = this.activeHint?.targetSeatId === seatId;
      const isConflict = conflictIds.has(seatId);
      const isPreferred = preferredIds.has(seatId);

      if (isHovered && (this.draggingCharacterId || this.selectedCharacterId)) {
        sv.ringMat.color.setHex(HIGHLIGHT_COLORS.hover);
        sv.ringMat.opacity = 0.95;
        sv.cushionMat.color.copy(sv.baseCushionColor).lerp(new THREE.Color(0xfff2cf), 0.25);
      } else if (isHint) {
        sv.ringMat.color.setHex(HIGHLIGHT_COLORS.hint);
        sv.ringMat.opacity = 0.88;
        sv.cushionMat.color.copy(sv.baseCushionColor).lerp(new THREE.Color(0xcce7ff), 0.25);
      } else if (isConflict) {
        sv.ringMat.color.setHex(HIGHLIGHT_COLORS.conflict);
        sv.ringMat.opacity = 0.82;
        sv.cushionMat.color.copy(sv.baseCushionColor).lerp(new THREE.Color(0xffb4ab), 0.22);
      } else if (isPreferred) {
        sv.ringMat.color.setHex(HIGHLIGHT_COLORS.preferred);
        sv.ringMat.opacity = 0.58;
        sv.cushionMat.color.copy(sv.baseCushionColor);
      } else if (isHovered) {
        sv.ringMat.color.setHex(HIGHLIGHT_COLORS.selected);
        sv.ringMat.opacity = 0.45;
        sv.cushionMat.color.copy(sv.baseCushionColor);
      } else {
        sv.ringMat.opacity = 0;
        sv.cushionMat.color.copy(sv.baseCushionColor);
      }
    }
  }

  private clearCurrentLevel(): void {
    if (this.venueGroup) {
      this.scene.remove(this.venueGroup);
      this.venueGroup = null;
    }
    for (const actor of this.actors.values()) {
      this.scene.remove(actor.root);
    }
    this.actors.clear();
    this.seatVisuals.clear();
    this.animatedProps = [];
    this.interactiveProps = [];
    this.propBounces = [];
  }

  private updatePointerFromClient(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private hitTestSeat(): string | null {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hitMeshes = Array.from(this.seatVisuals.values()).map((sv) => sv.hitMesh);
    const hits = this.raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.seatId as string) ?? null;
    }
    return null;
  }

  private hitTestSeatedCharacter(): string | null {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const roots = Array.from(this.actors.values())
      .filter((a) => a.root.visible && a.id !== this.draggingCharacterId)
      .map((a) => a.visualGroup);
    const hits = this.raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj) {
        if (obj.userData?.type === 'character' && obj.userData.characterId) {
          return obj.userData.characterId as string;
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  private hitTestInteractiveProp(): InteractiveProp | null {
    if (this.interactiveProps.length === 0) return null;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const meshes = this.interactiveProps.map((p) => p.mesh);
    const hits = this.raycaster.intersectObjects(meshes, true);
    if (hits.length === 0) return null;
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      const found = this.interactiveProps.find((p) => p.mesh === obj);
      if (found) return found;
      obj = obj.parent;
    }
    return null;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.updatePointerFromClient(e.clientX, e.clientY);

      const hitCharId = this.hitTestSeatedCharacter();
      const hitSeatId = this.hitTestSeat();

      // If an unseated tray character is currently selected and user clicks ANY seat -> place immediately
      const selectedActor = this.selectedCharacterId
        ? this.actors.get(this.selectedCharacterId)
        : null;
      if (this.selectedCharacterId && selectedActor && !selectedActor.isSeated && hitSeatId) {
        this.callbacks.onAssignSeat(this.selectedCharacterId, hitSeatId);
        return;
      }

      // If a seated character is clicked/grabbed -> begin dragging them (or select)
      const occupantId =
        hitCharId ?? (hitSeatId ? this.currentAssignments[hitSeatId] ?? null : null);

      if (occupantId) {
        this.draggingCharacterId = occupantId;
        this.dragStartedFromTray = false;
        this.dragHasMoved = false;
        this.dragStartClient = { x: e.clientX, y: e.clientY };

        const actor = this.actors.get(occupantId);
        if (actor) {
          actor.isDragging = true;
          actor.setMood('picked');
          actor.setStatusBadge(null);
          actor.targetPos.y = Math.max(actor.targetPos.y, 1.15);
        }
        this.callbacks.onSelectCharacter(occupantId);
        this.callbacks.onPickupSound();
        this.refreshSeatHighlights();
        return;
      }

      // Click-to-place: if a seated character is selected and player clicks an empty seat
      if (this.selectedCharacterId && hitSeatId) {
        this.callbacks.onAssignSeat(this.selectedCharacterId, hitSeatId);
        return;
      }

      // Check clickable miniature venue easter-egg props!
      if (!hitSeatId && !hitCharId) {
        const hitProp = this.hitTestInteractiveProp();
        if (hitProp) {
          const target = hitProp.bounceTarget ?? hitProp.mesh;
          const existing = this.propBounces.find((b) => b.obj === target);
          if (existing) {
            existing.t = 1.0;
          } else {
            this.propBounces.push({ obj: target, baseScale: target.scale.clone(), t: 1.0 });
          }
          const worldPos = new THREE.Vector3();
          target.getWorldPosition(worldPos);
          this.spawnHappySparkles(worldPos.x, worldPos.y + 0.35, worldPos.z);
          this.callbacks.onTriggerProp(hitProp.toast);
          return;
        }
        this.callbacks.onSelectCharacter(null);
      }
    });

    window.addEventListener('pointermove', (e) => {
      this.updatePointerFromClient(e.clientX, e.clientY);

      if (this.draggingCharacterId) {
        const dist = Math.hypot(
          e.clientX - this.dragStartClient.x,
          e.clientY - this.dragStartClient.y
        );
        if (dist > 6) this.dragHasMoved = true;

        const actor = this.actors.get(this.draggingCharacterId);
        const seatId = this.hitTestSeat();
        if (seatId !== this.hoveredSeatId) {
          this.hoveredSeatId = seatId;
          this.callbacks.onHoverSeat(seatId);
        }

        if (actor) {
          if (seatId && this.seatVisuals.has(seatId)) {
            const sv = this.seatVisuals.get(seatId)!;
            actor.targetPos.set(sv.seat.x, sv.seatTopY + 0.58, sv.seat.z);
          } else {
            this.raycaster.setFromCamera(this.pointerNDC, this.camera);
            if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragIntersect)) {
              actor.targetPos.set(this.dragIntersect.x, 1.12, this.dragIntersect.z);
            }
          }
        }
        this.renderer.domElement.style.cursor = 'grabbing';
        this.refreshSeatHighlights();
        return;
      }

      // Passive hover detection on canvas
      const rect = this.renderer.domElement.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (!inside) return;

      const seatId = this.hitTestSeat();
      const charId = this.hitTestSeatedCharacter() ?? (seatId ? this.currentAssignments[seatId] ?? null : null);

      const changed = seatId !== this.hoveredSeatId || charId !== this.hoveredCharacterId;
      if (seatId !== this.hoveredSeatId) {
        this.hoveredSeatId = seatId;
        this.callbacks.onHoverSeat(seatId);
      }
      if (charId !== this.hoveredCharacterId) {
        this.hoveredCharacterId = charId;
        this.callbacks.onHoverCharacter(charId);
      }

      if (charId) {
        this.renderer.domElement.style.cursor = 'grab';
      } else if (seatId && this.selectedCharacterId) {
        this.renderer.domElement.style.cursor = 'pointer';
      } else if (!seatId && this.hitTestInteractiveProp()) {
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.renderer.domElement.style.cursor = 'default';
      }

      if (changed) {
        this.refreshSeatHighlights();
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.draggingCharacterId) return;
      const charId = this.draggingCharacterId;
      const startedFromTray = this.dragStartedFromTray;
      const hasMoved = this.dragHasMoved;

      this.draggingCharacterId = null;
      this.dragStartedFromTray = false;
      this.renderer.domElement.style.cursor = 'default';

      this.updatePointerFromClient(e.clientX, e.clientY);
      const dropSeatId = this.hitTestSeat();

      if (dropSeatId) {
        this.callbacks.onAssignSeat(charId, dropSeatId);
      } else if (startedFromTray && !hasMoved) {
        // Simple click on tray card -> select character for click-to-place!
        this.syncState(this.currentAssignments, this.currentEval!, charId);
        this.callbacks.onSelectCharacter(charId);
      } else if (!startedFromTray && !hasMoved) {
        // Simple click on already-seated character -> keep seated, select, and playful poke twirl!
        this.syncState(this.currentAssignments, this.currentEval!, charId);
        const actor = this.actors.get(charId);
        if (actor?.isSeated) {
          actor.triggerPoke();
          this.callbacks.onPokeCharacter(charId);
        }
        this.callbacks.onSelectCharacter(charId);
      } else {
        // Dragged off the venue -> return character to waiting tray
        this.callbacks.onUnseatCharacter(charId);
      }
    });

    dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.08 : 0.08;
        this.zoomLevel = Math.max(0.75, Math.min(1.45, this.zoomLevel + delta));
        this.updateCameraTransform();
      },
      { passive: false }
    );

    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = (): void => {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(rect.width, 1);
    const h = Math.max(rect.height, 1);
    this.renderer.setSize(w, h, false);
    this.updateCameraTransform();
  };

  private animate = (now: number): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    for (const actor of this.actors.values()) {
      if (actor.root.visible) {
        actor.update(dt, this.elapsed);
      }
    }

    for (const anim of this.animatedProps) {
      anim(this.elapsed);
    }

    // Playful squash-bounce for clicked venue easter-egg props
    for (let i = this.propBounces.length - 1; i >= 0; i--) {
      const b = this.propBounces[i];
      b.t = Math.max(0, b.t - dt * 3.2);
      const bump = Math.sin(b.t * Math.PI * 2) * b.t * 0.25;
      b.obj.scale.set(
        b.baseScale.x * (1 + bump),
        b.baseScale.y * (1 + bump * 1.2),
        b.baseScale.z * (1 + bump)
      );
      if (b.t <= 0) {
        b.obj.scale.copy(b.baseScale);
        this.propBounces.splice(i, 1);
      }
    }

    // Pulse active hint ring
    if (this.activeHint) {
      const sv = this.seatVisuals.get(this.activeHint.targetSeatId);
      if (sv) {
        const s = 1 + Math.sin(this.elapsed * 6) * 0.09;
        sv.ring.scale.set(s, s, 1);
      }
    }

    // Update mini happy sparkle bursts
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life -= dt;
      s.vel.y -= 2.8 * dt;
      s.sprite.position.addScaledVector(s.vel, dt);
      const ratio = Math.max(0, s.life / s.maxLife);
      const sc = 0.28 * Math.sin(ratio * Math.PI);
      s.sprite.scale.set(sc, sc, 1);
      (s.sprite.material as THREE.SpriteMaterial).opacity = ratio;
      if (s.life <= 0) {
        this.confettiGroup.remove(s.sprite);
        (s.sprite.material as THREE.Material).dispose();
        this.sparkles.splice(i, 1);
      }
    }

    // Update celebration confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vel.y -= 7.5 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rotVel.x * dt;
      c.mesh.rotation.y += c.rotVel.y * dt;
      c.mesh.rotation.z += c.rotVel.z * dt;
      if (c.life <= 0) {
        this.confettiGroup.remove(c.mesh);
        c.mesh.geometry.dispose();
        (c.mesh.material as THREE.Material).dispose();
        this.confetti.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
