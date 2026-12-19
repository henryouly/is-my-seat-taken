import { CharacterDef, CharacterShape } from '../game/types';

export const ICONS = {
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z"/><path d="M9 4v14"/><path d="M15 6v14"/></svg>`,
  hint: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/></svg>`,
  undo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>`,
  reset: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  rotateLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 2v6h6"/><path d="M2.66 15.57a10 10 0 1 0 .57-8.38"/></svg>`,
  rotateRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6"/><path d="M21.34 15.57a10 10 0 1 1-.57-8.38"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  cross: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  offline: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z"/><polyline points="9 12 11 14 15 10"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
};

function getShapePath(shape: CharacterShape): string {
  switch (shape) {
    case 'circle':
      return `<circle cx="32" cy="34" r="22" />`;
    case 'square':
      return `<rect x="12" y="13" width="40" height="42" rx="10" />`;
    case 'triangle':
      return `<path d="M32 10 L54 52 Q55 55 51 55 L13 55 Q9 55 10 52 Z" />`;
    case 'capsule':
      return `<rect x="16" y="10" width="32" height="46" rx="16" />`;
    case 'diamond':
      return `<path d="M32 9 L55 34 L32 57 L9 34 Z" stroke-linejoin="round" />`;
    case 'pentagon':
      return `<polygon points="32,10 53,26 45,53 19,53 11,26" stroke-linejoin="round" />`;
  }
}

export function renderCharacterAvatarSvg(
  char: CharacterDef,
  mood: 'neutral' | 'happy' | 'unhappy' = 'neutral'
): string {
  const shapeSvg = getShapePath(char.shape);

  let faceSvg = `
    <circle cx="25" cy="33" r="2.7" fill="#2B241E"/>
    <circle cx="39" cy="33" r="2.7" fill="#2B241E"/>
    <path d="M27 40 Q32 45 37 40" fill="none" stroke="#2B241E" stroke-width="2.5" stroke-linecap="round"/>
  `;
  if (mood === 'happy') {
    faceSvg = `
      <path d="M21 34 Q25 29 29 34" fill="none" stroke="#2B241E" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M35 34 Q39 29 43 34" fill="none" stroke="#2B241E" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M26 39 Q32 47 38 39 Z" fill="#2B241E"/>
    `;
  } else if (mood === 'unhappy') {
    faceSvg = `
      <line x1="21" y1="28" x2="29" y2="31" stroke="#2B241E" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="43" y1="28" x2="35" y2="31" stroke="#2B241E" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="25" cy="34" r="2.4" fill="#2B241E"/>
      <circle cx="39" cy="34" r="2.4" fill="#2B241E"/>
      <path d="M27 44 Q32 39 37 44" fill="none" stroke="#2B241E" stroke-width="2.4" stroke-linecap="round"/>
    `;
  }

  let hatSvg = '';
  if (char.traits.includes('tall_hat')) {
    hatSvg = `
      <rect x="21" y="1" width="22" height="12" rx="2" fill="#352C3F" stroke="#2B241E" stroke-width="2"/>
      <rect x="16" y="11" width="32" height="4" rx="2" fill="#352C3F" stroke="#2B241E" stroke-width="2"/>
      <rect x="22" y="8" width="20" height="3" fill="#EEB856"/>
    `;
  } else if (char.traits.includes('noisy')) {
    hatSvg = `
      <path d="M12 31 A20 20 0 0 1 52 31" fill="none" stroke="#2B241E" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="7" y="27" width="6" height="12" rx="3" fill="#F2B84B" stroke="#2B241E" stroke-width="1.8"/>
      <rect x="51" y="27" width="6" height="12" rx="3" fill="#F2B84B" stroke="#2B241E" stroke-width="1.8"/>
    `;
  }

  return `
    <svg class="char-avatar-svg" viewBox="0 0 64 64" aria-hidden="true">
      <g fill="${char.color}" stroke="#2B241E" stroke-width="2.8">
        ${shapeSvg}
      </g>
      <ellipse cx="20" cy="39" rx="3.8" ry="2.2" fill="#F28A8A" opacity="0.55"/>
      <ellipse cx="44" cy="39" rx="3.8" ry="2.2" fill="#F28A8A" opacity="0.55"/>
      ${faceSvg}
      ${hatSvg}
    </svg>
  `;
}
