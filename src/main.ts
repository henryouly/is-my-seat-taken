import './style.css';
import { SoundEngine } from './audio/soundEngine';
import { MoveHistory } from './game/history';
import { LEVELS } from './game/levels';
import { getHighestUnlockedLevelIndex, isLevelUnlocked } from './game/progression';
import { evaluateLevelState, getCharacterSeatId } from './game/rules';
import { getSmartHint } from './game/solver';
import {
  loadSaveData,
  persistSaveData,
  recordLevelCompletion,
} from './game/storage';
import {
  HintSuggestion,
  LevelDef,
  SaveData,
  SeatAssignments,
} from './game/types';
import { DioramaScene } from './render/dioramaScene';
import { GameHUD } from './ui/hud';

class IsMySeatTakenApp {
  private saveData: SaveData;
  private sound: SoundEngine;
  private scene: DioramaScene;
  private hud: GameHUD;

  private currentLevelIndex = 0;
  private assignments: SeatAssignments = {};
  private history = new MoveHistory();
  private selectedCharacterId: string | null = null;
  private hoveredCharacterId: string | null = null;
  private activeHint: HintSuggestion | null = null;
  private moves = 0;
  private levelCompletedThisRun = false;

  constructor() {
    this.saveData = loadSaveData();
    this.sound = new SoundEngine(this.saveData.muted);

    if (this.saveData.lastLevelId) {
      const idx = LEVELS.findIndex((l) => l.id === this.saveData.lastLevelId);
      if (idx >= 0 && isLevelUnlocked(LEVELS, idx, this.saveData)) {
        this.currentLevelIndex = idx;
      } else {
        this.currentLevelIndex = getHighestUnlockedLevelIndex(LEVELS, this.saveData);
      }
    }

    const canvasHost = document.getElementById('canvas-container')!;
    this.scene = new DioramaScene(canvasHost, {
      onAssignSeat: (charId, seatId) => this.assignCharacterToSeat(charId, seatId),
      onUnseatCharacter: (charId) => this.unseatCharacter(charId),
      onSelectCharacter: (charId) => this.selectCharacter(charId),
      onHoverCharacter: (charId) => this.hoverCharacterFromScene(charId),
      onHoverSeat: (seatId) => this.hoverSeatFromScene(seatId),
      onPokeCharacter: () => this.sound.playPoke(),
      onTriggerProp: (toast) => {
        this.sound.playPropToy();
        this.hud.showToast(toast);
      },
      onPickupSound: () => this.sound.playPickup(),
    });

    this.hud = new GameHUD({
      onSelectLevel: (levelId) => {
        const idx = LEVELS.findIndex((l) => l.id === levelId);
        if (idx >= 0 && isLevelUnlocked(LEVELS, idx, this.saveData)) {
          this.loadLevelByIndex(idx);
        } else if (idx > 0) {
          const prev = LEVELS[idx - 1];
          this.hud.showToast(`Solve ${prev.index}. ${prev.title} first to unlock!`);
        }
      },
      onStartDragCharacter: (charId, x, y) => {
        this.scene.startDragFromTray(charId, x, y);
      },
      onSelectCharacter: (charId) => this.selectCharacter(charId),
      onHoverCharacter: (charId) => {
        this.hoveredCharacterId = charId;
        this.scene.setExternalHoverCharacter(charId);
        this.refreshInspectorOnly();
      },
      onUnseatCharacter: (charId) => this.unseatCharacter(charId),
      onRequestHint: () => this.requestHint(),
      onUndoMove: () => this.undoLastMove(),
      onResetLevel: () => this.resetCurrentLevel(),
      onToggleMute: () => this.toggleMute(),
      onRotateCamera: (delta) => this.scene.rotateCamera(delta),
      onResetCamera: () => this.scene.resetCamera(),
      onNextLevel: () => {
        const nextIdx = (this.currentLevelIndex + 1) % LEVELS.length;
        this.loadLevelByIndex(nextIdx);
      },
    });

    this.hud.setMuted(this.sound.isMuted());
    this.bindKeyboardShortcuts();
    this.loadLevelByIndex(this.currentLevelIndex);
    this.registerOfflineServiceWorker();
  }

  private get currentLevel(): LevelDef {
    return LEVELS[this.currentLevelIndex];
  }

  private loadLevelByIndex(index: number): void {
    this.currentLevelIndex = index;
    this.assignments = {};
    this.history.clear();
    this.selectedCharacterId = null;
    this.hoveredCharacterId = null;
    this.activeHint = null;
    this.moves = 0;
    this.levelCompletedThisRun = false;

    this.saveData.lastLevelId = this.currentLevel.id;
    persistSaveData(this.saveData);

    const evalState = evaluateLevelState(this.currentLevel, this.assignments);
    this.scene.loadLevel(this.currentLevel, this.assignments, evalState);
    this.hud.hideWinModal();
    this.refreshAllUI(evalState);
  }

  private assignCharacterToSeat(characterId: string, targetSeatId: string): void {
    const level = this.currentLevel;
    const prevSeatId = getCharacterSeatId(this.assignments, characterId);
    const displacedCharId = this.assignments[targetSeatId] ?? null;

    // No-op if dropped back onto exact same seat
    if (prevSeatId === targetSeatId) {
      const evalState = evaluateLevelState(level, this.assignments);
      this.scene.syncState(this.assignments, evalState, characterId);
      this.refreshAllUI(evalState);
      return;
    }

    const prevEval = evaluateLevelState(level, this.assignments);
    this.history.push(this.assignments);

    // Clear source seat if moving from another seat
    if (prevSeatId) {
      delete this.assignments[prevSeatId];
    }

    // If target seat was occupied, smoothly swap them if moving from a seat,
    // or bump the displaced guest back to the waiting tray if placing from tray
    if (displacedCharId && displacedCharId !== characterId) {
      if (prevSeatId) {
        this.assignments[prevSeatId] = displacedCharId;
      }
    }

    this.assignments[targetSeatId] = characterId;
    this.moves += 1;
    this.activeHint = null;
    this.scene.setHint(null);
    this.selectedCharacterId = characterId;

    const evalState = evaluateLevelState(level, this.assignments);
    this.scene.syncState(this.assignments, evalState, this.selectedCharacterId);
    this.refreshAllUI(evalState);

    // Cozy reactive sound feedback
    if (evalState.isComplete && !this.levelCompletedThisRun) {
      this.levelCompletedThisRun = true;
      this.sound.playLevelComplete();
      this.scene.spawnCelebrationConfetti();
      this.saveData = recordLevelCompletion(
        this.saveData,
        level.id,
        this.moves,
        level.parMoves
      );
      persistSaveData(this.saveData);
      this.hud.renderLevelSelector(LEVELS, level.id, this.saveData);
      window.setTimeout(() => {
        if (this.levelCompletedThisRun) {
          this.hud.showWinModal(
            level,
            this.moves,
            this.currentLevelIndex < LEVELS.length - 1
          );
        }
      }, 680);
    } else if (evalState.happyCount > prevEval.happyCount) {
      this.sound.playHappyChime();
    } else if (!evalState.characters[characterId]?.isHappy) {
      this.sound.playUnhappyBlip();
    } else {
      this.sound.playDrop();
    }
  }

  private unseatCharacter(characterId: string): void {
    const seatId = getCharacterSeatId(this.assignments, characterId);
    if (!seatId) {
      const evalState = evaluateLevelState(this.currentLevel, this.assignments);
      this.scene.syncState(this.assignments, evalState, this.selectedCharacterId);
      return;
    }
    this.history.push(this.assignments);
    delete this.assignments[seatId];
    this.moves += 1;
    this.activeHint = null;
    this.scene.setHint(null);
    this.sound.playDrop();

    const evalState = evaluateLevelState(this.currentLevel, this.assignments);
    this.scene.syncState(this.assignments, evalState, this.selectedCharacterId);
    this.refreshAllUI(evalState);
  }

  private selectCharacter(characterId: string | null): void {
    this.selectedCharacterId = characterId;
    const evalState = evaluateLevelState(this.currentLevel, this.assignments);
    this.scene.syncState(this.assignments, evalState, this.selectedCharacterId);
    this.refreshAllUI(evalState);
  }

  private hoverCharacterFromScene(characterId: string | null): void {
    this.hoveredCharacterId = characterId;
    this.refreshInspectorOnly();
  }

  private hoverSeatFromScene(seatId: string | null): void {
    const seat = seatId
      ? this.currentLevel.seats.find((s) => s.id === seatId) ?? null
      : null;
    this.hud.renderSeatTooltip(seat);
  }

  private undoLastMove(): void {
    const prev = this.history.undo();
    if (!prev) return;
    this.assignments = prev;
    this.moves = Math.max(0, this.moves - 1);
    this.activeHint = null;
    this.levelCompletedThisRun = false;
    this.scene.setHint(null);
    this.sound.playUndo();

    const evalState = evaluateLevelState(this.currentLevel, this.assignments);
    this.scene.syncState(this.assignments, evalState, this.selectedCharacterId);
    this.refreshAllUI(evalState);
  }

  private requestHint(): void {
    const hint = getSmartHint(this.currentLevel, this.assignments);
    if (!hint) {
      this.hud.showToast('Everyone is already happy!');
      return;
    }
    this.activeHint = hint;
    this.selectedCharacterId = hint.characterId;
    this.scene.setHint(hint);
    this.sound.playHint();
    this.hud.showToast(hint.message);

    const evalState = evaluateLevelState(this.currentLevel, this.assignments);
    this.scene.syncState(this.assignments, evalState, this.selectedCharacterId);
    this.refreshAllUI(evalState);
  }

  private resetCurrentLevel(): void {
    this.assignments = {};
    this.history.clear();
    this.selectedCharacterId = null;
    this.activeHint = null;
    this.moves = 0;
    this.levelCompletedThisRun = false;
    this.scene.setHint(null);
    this.sound.playDrop();

    const evalState = evaluateLevelState(this.currentLevel, this.assignments);
    this.scene.syncState(this.assignments, evalState, null);
    this.refreshAllUI(evalState);
  }

  private toggleMute(): void {
    const nextMuted = !this.sound.isMuted();
    this.sound.setMuted(nextMuted);
    this.hud.setMuted(nextMuted);
    this.saveData.muted = nextMuted;
    persistSaveData(this.saveData);
    if (!nextMuted) this.sound.playPickup();
  }

  private refreshAllUI(evalState = evaluateLevelState(this.currentLevel, this.assignments)): void {
    this.hud.renderLevelHeader(this.currentLevel, evalState, this.moves);
    this.hud.setUndoEnabled(this.history.canUndo());
    this.hud.renderWaitingTray(
      this.currentLevel,
      evalState,
      this.selectedCharacterId,
      this.activeHint
    );
    this.hud.renderInspector(
      this.currentLevel,
      this.assignments,
      evalState,
      this.hoveredCharacterId ?? this.selectedCharacterId
    );
    this.hud.renderLevelSelector(LEVELS, this.currentLevel.id, this.saveData);
  }

  private refreshInspectorOnly(): void {
    const evalState = evaluateLevelState(this.currentLevel, this.assignments);
    this.hud.renderInspector(
      this.currentLevel,
      this.assignments,
      evalState,
      this.hoveredCharacterId ?? this.selectedCharacterId
    );
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.selectCharacter(null);
      } else if (e.key === 'r' || e.key === 'R') {
        this.resetCurrentLevel();
      } else if (e.key === 'z' || e.key === 'Z') {
        this.undoLastMove();
      } else if (e.key === 'h' || e.key === 'H') {
        this.requestHint();
      } else if (e.key === 'm' || e.key === 'M') {
        this.toggleMute();
      } else if (e.key === 'ArrowLeft') {
        this.scene.rotateCamera(-0.15);
      } else if (e.key === 'ArrowRight') {
        this.scene.rotateCamera(0.15);
      }
    });
  }

  private registerOfflineServiceWorker(): void {
    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:')
    ) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // Silently ignore if running in an environment without SW support
        });
      });
    }
  }
}

new IsMySeatTakenApp();
