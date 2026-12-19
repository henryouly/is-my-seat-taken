import { isLevelUnlocked } from '../game/progression';
import { getCharacterQuip } from '../game/quips';
import {
  CharacterDef,
  HintSuggestion,
  LevelDef,
  LevelEvalState,
  SaveData,
  SeatAssignments,
  SeatDef,
  SEAT_TAG_META,
  TRAIT_META,
} from '../game/types';
import { ICONS, renderCharacterAvatarSvg } from './icons';

export interface HudCallbacks {
  onSelectLevel: (levelId: string) => void;
  onStartDragCharacter: (charId: string, clientX: number, clientY: number) => void;
  onSelectCharacter: (charId: string | null) => void;
  onHoverCharacter: (charId: string | null) => void;
  onUnseatCharacter: (charId: string) => void;
  onRequestHint: () => void;
  onUndoMove: () => void;
  onResetLevel: () => void;
  onToggleMute: () => void;
  onRotateCamera: (delta: number) => void;
  onResetCamera: () => void;
  onNextLevel: () => void;
}

export class GameHUD {
  private callbacks: HudCallbacks;
  private levelTitleEl: HTMLElement;
  private levelSubEl: HTMLElement;
  private happyMeterEl: HTMLElement;
  private movesEl: HTMLElement;
  private undoBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;
  private inspectorEl: HTMLElement;
  private trayEl: HTMLElement;
  private trayCountEl: HTMLElement;
  private toastEl: HTMLElement;
  private seatTooltipEl: HTMLElement;
  private levelModalEl: HTMLElement;
  private levelGridEl: HTMLElement;
  private winModalEl: HTMLElement;
  private winStarsEl: HTMLElement;
  private winSummaryEl: HTMLElement;
  private winNextBtn: HTMLButtonElement;

  private toastTimer: number | null = null;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;

    this.levelTitleEl = document.getElementById('hud-level-title')!;
    this.levelSubEl = document.getElementById('hud-level-subtitle')!;
    this.happyMeterEl = document.getElementById('hud-happy-meter')!;
    this.movesEl = document.getElementById('hud-moves')!;
    this.undoBtn = document.getElementById('btn-undo') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.inspectorEl = document.getElementById('character-inspector')!;
    this.trayEl = document.getElementById('waiting-tray-list')!;
    this.trayCountEl = document.getElementById('waiting-tray-count')!;
    this.toastEl = document.getElementById('hint-toast')!;
    this.seatTooltipEl = document.getElementById('seat-tooltip')!;
    this.levelModalEl = document.getElementById('level-modal')!;
    this.levelGridEl = document.getElementById('level-grid')!;
    this.winModalEl = document.getElementById('win-modal')!;
    this.winStarsEl = document.getElementById('win-stars')!;
    this.winSummaryEl = document.getElementById('win-summary')!;
    this.winNextBtn = document.getElementById('btn-next-level') as HTMLButtonElement;

    this.injectStaticIcons();
    this.bindButtons();
  }

  private injectStaticIcons(): void {
    document.getElementById('icon-map')!.innerHTML = ICONS.map;
    document.getElementById('icon-hint')!.innerHTML = ICONS.hint;
    document.getElementById('icon-undo')!.innerHTML = ICONS.undo;
    document.getElementById('icon-reset')!.innerHTML = ICONS.reset;
    document.getElementById('icon-rot-l')!.innerHTML = ICONS.rotateLeft;
    document.getElementById('icon-rot-r')!.innerHTML = ICONS.rotateRight;
    document.getElementById('icon-offline')!.innerHTML = ICONS.offline;
  }

  private bindButtons(): void {
    document.getElementById('btn-levels')!.addEventListener('click', () => {
      this.levelModalEl.classList.add('open');
    });
    document.getElementById('btn-close-levels')!.addEventListener('click', () => {
      this.levelModalEl.classList.remove('open');
    });
    this.levelModalEl.addEventListener('click', (e) => {
      if (e.target === this.levelModalEl) {
        this.levelModalEl.classList.remove('open');
      }
    });

    document.getElementById('btn-hint')!.addEventListener('click', () => {
      this.callbacks.onRequestHint();
    });
    this.undoBtn.addEventListener('click', () => {
      this.callbacks.onUndoMove();
    });
    document.getElementById('btn-reset')!.addEventListener('click', () => {
      this.callbacks.onResetLevel();
    });
    this.muteBtn.addEventListener('click', () => {
      this.callbacks.onToggleMute();
    });
    document.getElementById('btn-rot-left')!.addEventListener('click', () => {
      this.callbacks.onRotateCamera(-0.22);
    });
    document.getElementById('btn-rot-right')!.addEventListener('click', () => {
      this.callbacks.onRotateCamera(0.22);
    });
    document.getElementById('btn-cam-reset')!.addEventListener('click', () => {
      this.callbacks.onResetCamera();
    });

    this.winNextBtn.addEventListener('click', () => {
      this.hideWinModal();
      this.callbacks.onNextLevel();
    });
    document.getElementById('btn-replay-level')!.addEventListener('click', () => {
      this.hideWinModal();
      this.callbacks.onResetLevel();
    });
  }

  public setUndoEnabled(enabled: boolean): void {
    this.undoBtn.disabled = !enabled;
  }

  public renderSeatTooltip(seat: SeatDef | null): void {
    if (!seat) {
      this.seatTooltipEl.classList.remove('visible');
      return;
    }
    const tagsHtml = seat.tags
      .map((t) => `<span class="seat-tip-tag">${SEAT_TAG_META[t].shortLabel}</span>`)
      .join('');
    this.seatTooltipEl.innerHTML = `<span>${seat.label}</span>${tagsHtml}`;
    this.seatTooltipEl.classList.add('visible');
  }

  public setMuted(muted: boolean): void {
    this.muteBtn.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn;
    this.muteBtn.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
    this.muteBtn.title = muted ? 'Unmute audio (M)' : 'Mute audio (M)';
  }

  public renderLevelHeader(level: LevelDef, evalState: LevelEvalState, moves: number): void {
    this.levelTitleEl.textContent = `${level.index}. ${level.title}`;
    this.levelSubEl.textContent = level.subtitle;
    this.happyMeterEl.textContent = `${evalState.happyCount} / ${evalState.totalCharacters} Happy`;
    this.happyMeterEl.classList.toggle('all-happy', evalState.isComplete);
    this.movesEl.textContent = `Moves: ${moves}`;
  }

  public renderWaitingTray(
    level: LevelDef,
    evalState: LevelEvalState,
    selectedCharId: string | null,
    activeHint: HintSuggestion | null
  ): void {
    const unseated = level.characters.filter((c) => !evalState.characters[c.id]?.isSeated);
    const seatedUnhappy = level.characters.filter(
      (c) => evalState.characters[c.id]?.isSeated && !evalState.characters[c.id]?.isHappy
    );

    if (unseated.length > 0) {
      this.trayCountEl.textContent = `${unseated.length} waiting to be seated — drag onto a seat or click to place`;
    } else if (seatedUnhappy.length > 0) {
      this.trayCountEl.textContent = `Everyone is seated, but ${seatedUnhappy.length} ${
        seatedUnhappy.length === 1 ? 'guest is' : 'guests are'
      } unhappy — drag seats to swap!`;
    } else {
      this.trayCountEl.textContent = `All ${level.characters.length} guests are seated and happy!`;
    }

    this.trayEl.innerHTML = '';

    const orderedChars: Array<{ char: CharacterDef; state: 'waiting' | 'unhappy' | 'happy' }> = [
      ...unseated.map((char) => ({ char, state: 'waiting' as const })),
      ...seatedUnhappy.map((char) => ({ char, state: 'unhappy' as const })),
      ...level.characters
        .filter((c) => evalState.characters[c.id]?.isSeated && evalState.characters[c.id]?.isHappy)
        .map((char) => ({ char, state: 'happy' as const })),
    ];

    for (const item of orderedChars) {
      const { char, state } = item;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `tray-card state-${state}`;
      if (selectedCharId === char.id) card.classList.add('selected');
      if (activeHint?.characterId === char.id) card.classList.add('hinted');

      const mood = state === 'happy' ? 'happy' : state === 'unhappy' ? 'unhappy' : 'neutral';
      const traitBadges = char.traits
        .map(
          (t) =>
            `<span class="mini-trait-dot" style="background:${TRAIT_META[t].color}" title="${TRAIT_META[t].label}"></span>`
        )
        .join('');

      const statusText =
        state === 'waiting' ? 'Waiting' : state === 'happy' ? 'Happy ✓' : 'Unhappy !';

      card.innerHTML = `
        <div class="tray-avatar">
          ${renderCharacterAvatarSvg(char, mood)}
          ${traitBadges ? `<div class="mini-trait-row">${traitBadges}</div>` : ''}
        </div>
        <div class="tray-card-meta">
          <span class="tray-card-name">${char.name}</span>
          <span class="tray-card-status">${statusText}</span>
        </div>
      `;

      card.addEventListener('pointerenter', () => {
        this.callbacks.onHoverCharacter(char.id);
      });
      card.addEventListener('pointerleave', () => {
        this.callbacks.onHoverCharacter(null);
      });

      card.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        if (state === 'waiting') {
          this.callbacks.onStartDragCharacter(char.id, e.clientX, e.clientY);
        } else {
          // Clicking an already-seated character selects & inspects them
          this.callbacks.onSelectCharacter(char.id);
        }
      });

      this.trayEl.appendChild(card);
    }
  }

  public renderInspector(
    level: LevelDef,
    assignments: SeatAssignments,
    evalState: LevelEvalState,
    focusCharId: string | null
  ): void {
    if (!focusCharId) {
      this.inspectorEl.innerHTML = `
        <div class="inspector-empty">
          <div class="inspector-empty-title">Cozy Seating Tip</div>
          <p>${level.hintNote}</p>
          <div class="inspector-keys">Drag characters onto seats · Drop on another guest to swap · Hover anyone to inspect</div>
        </div>
      `;
      return;
    }

    const char = level.characters.find((c) => c.id === focusCharId);
    const charEval = evalState.characters[focusCharId];
    if (!char || !charEval) return;

    const seat = charEval.seatId
      ? level.seats.find((s) => s.id === charEval.seatId)
      : null;

    const mood = !charEval.isSeated
      ? 'neutral'
      : charEval.isHappy
        ? 'happy'
        : 'unhappy';

    const traitsHtml = char.traits
      .map(
        (t) =>
          `<span class="trait-pill" style="--pill-color:${TRAIT_META[t].color}">${TRAIT_META[t].label}</span>`
      )
      .join('');

    const rulesHtml = charEval.rules
      .map((rr) => {
        const cls = !charEval.isSeated
          ? 'rule-pending'
          : rr.satisfied
            ? 'rule-pass'
            : 'rule-fail';
        const icon = !charEval.isSeated
          ? '•'
          : rr.satisfied
            ? ICONS.check
            : ICONS.cross;
        const reason =
          charEval.isSeated && !rr.satisfied && rr.reason
            ? `<div class="rule-reason">${rr.reason}</div>`
            : '';
        return `
          <li class="rule-item ${cls}">
            <span class="rule-icon">${icon}</span>
            <div class="rule-text">
              <div>${rr.rule.label}</div>
              ${reason}
            </div>
          </li>
        `;
      })
      .join('');

    const seatedCount = Object.values(assignments).includes(char.id);
    const quip = getCharacterQuip(char, charEval);
    const quipHtml = quip
      ? `<div class="inspector-quip ${charEval.isHappy ? 'quip-happy' : 'quip-unhappy'}">${quip}</div>`
      : '';

    this.inspectorEl.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-header">
          <div class="inspector-avatar">${renderCharacterAvatarSvg(char, mood)}</div>
          <div class="inspector-title-block">
            <div class="inspector-name-row">
              <h3>${char.name}</h3>
              <span class="inspector-seat-tag">${seat ? seat.label : 'Waiting'}</span>
            </div>
            <p class="inspector-bio">${char.bio}</p>
          </div>
        </div>
        ${quipHtml}
        ${traitsHtml ? `<div class="inspector-traits">${traitsHtml}</div>` : ''}
        <ul class="inspector-rules">${rulesHtml}</ul>
        ${
          seatedCount
            ? `<button type="button" class="btn-unseat" id="btn-unseat-current">Return ${char.name} to tray</button>`
            : ''
        }
      </div>
    `;

    const unseatBtn = document.getElementById('btn-unseat-current');
    if (unseatBtn) {
      unseatBtn.addEventListener('click', () => {
        this.callbacks.onUnseatCharacter(char.id);
      });
    }
  }

  public renderLevelSelector(
    levels: LevelDef[],
    currentLevelId: string,
    saveData: SaveData
  ): void {
    this.levelGridEl.innerHTML = '';

    levels.forEach((lvl, idx) => {
      const progress = saveData.levels[lvl.id];
      const unlocked = isLevelUnlocked(levels, idx, saveData);
      const stars = progress?.stars ?? 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-select-card';
      if (lvl.id === currentLevelId) card.classList.add('active');
      if (progress?.completed) card.classList.add('completed');
      if (!unlocked) {
        card.classList.add('locked');
        card.setAttribute('aria-disabled', 'true');
      }

      const rightBadgeHtml = unlocked
        ? `<div class="level-stars">${[1, 2, 3]
            .map(
              (n) =>
                `<span class="star-icon ${n <= stars ? 'filled' : ''}">${ICONS.star}</span>`
            )
            .join('')}</div>`
        : `<span class="lock-badge" title="Locked">${ICONS.lock}</span>`;

      const metaHtml = unlocked
        ? `
          <span>${lvl.characters.length} guests · ${lvl.seats.length} seats</span>
          ${
            progress?.bestMoves != null
              ? `<span class="level-best">Best: ${progress.bestMoves} moves</span>`
              : `<span class="level-par">Par: ${lvl.parMoves}</span>`
          }
        `
        : `<span class="level-locked-hint">Solve Level ${lvl.index - 1} to unlock</span>`;

      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-num">Level ${lvl.index}</span>
          ${rightBadgeHtml}
        </div>
        <div class="level-card-title">${lvl.title}</div>
        <div class="level-card-meta">
          ${metaHtml}
        </div>
      `;

      card.addEventListener('click', () => {
        if (!unlocked) {
          const prevLevel = levels[idx - 1];
          this.showToast(`Solve ${prevLevel.index}. ${prevLevel.title} first to unlock!`);
          return;
        }
        this.levelModalEl.classList.remove('open');
        this.callbacks.onSelectLevel(lvl.id);
      });

      this.levelGridEl.appendChild(card);
    });
  }

  public showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 3600);
  }

  public showWinModal(level: LevelDef, moves: number, hasNextLevel: boolean): void {
    const stars = moves <= level.parMoves ? 3 : moves <= level.parMoves + 3 ? 2 : 1;
    this.winStarsEl.innerHTML = [1, 2, 3]
      .map(
        (n) =>
          `<span class="win-star ${n <= stars ? 'filled' : ''}">${ICONS.star}</span>`
      )
      .join('');

    this.winSummaryEl.textContent = `Everyone at ${level.title} is settled in happily in ${moves} moves (Par ${level.parMoves}).`;
    this.winNextBtn.innerHTML = hasNextLevel
      ? `Next Venue ${ICONS.chevronRight}`
      : `Play Campaign Again ${ICONS.chevronRight}`;

    this.winModalEl.classList.add('open');
  }

  public hideWinModal(): void {
    this.winModalEl.classList.remove('open');
  }
}
