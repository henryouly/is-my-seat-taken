export type VenueType =
  | 'bus'
  | 'cinema'
  | 'cafe'
  | 'train'
  | 'plane'
  | 'banquet'
  | 'library'
  | 'ferry'
  | 'diner'
  | 'jazz'
  | 'chalet'
  | 'greenhouse'
  | 'opera'
  | 'park'
  | 'rooftop'
  | 'observatory';

export type SeatTag =
  | 'window'
  | 'aisle'
  | 'front_row'
  | 'back_row'
  | 'extra_legroom'
  | 'forward_facing';

export type TraitType =
  | 'perfume'
  | 'smelly'
  | 'noisy'
  | 'chatty'
  | 'tall_hat'
  | 'sleepy';

export type CharacterShape =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'capsule'
  | 'diamond'
  | 'pentagon';

export type PreferenceRule =
  | { type: 'seat_tag'; tag: SeatTag; label: string }
  | { type: 'not_blocked'; label: string }
  | { type: 'sit_next_to'; targetId: string; label: string }
  | { type: 'same_table'; targetId: string; label: string }
  | { type: 'avoid_character'; targetId: string; label: string }
  | { type: 'avoid_trait'; trait: TraitType; label: string }
  | { type: 'want_trait_neighbor'; trait: TraitType; label: string }
  | { type: 'no_neighbors'; label: string };

export interface SeatDef {
  id: string;
  label: string;
  x: number;
  z: number;
  rotationY: number;
  tags: SeatTag[];
  adjacentSeatIds: string[];
  tableGroup?: string;
  blockedBySeatId?: string;
  elevation?: number;
}

export interface CharacterDef {
  id: string;
  name: string;
  shape: CharacterShape;
  color: string;
  accentColor: string;
  bio: string;
  traits: TraitType[];
  rules: PreferenceRule[];
}

export interface LevelDef {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  venue: VenueType;
  parMoves: number;
  hintNote: string;
  seats: SeatDef[];
  characters: CharacterDef[];
}

/** Map of seatId -> characterId */
export type SeatAssignments = Record<string, string>;

export interface RuleEvalResult {
  rule: PreferenceRule;
  satisfied: boolean;
  reason?: string;
  conflictSeatIds: string[];
}

export interface CharacterEvalResult {
  characterId: string;
  seatId: string | null;
  isSeated: boolean;
  isHappy: boolean;
  rules: RuleEvalResult[];
  conflictSeatIds: string[];
}

export interface LevelEvalState {
  characters: Record<string, CharacterEvalResult>;
  seatedCount: number;
  happyCount: number;
  totalCharacters: number;
  isComplete: boolean;
}

export interface HintSuggestion {
  characterId: string;
  targetSeatId: string;
  message: string;
}

export interface LevelProgress {
  completed: boolean;
  bestMoves: number | null;
  stars: number;
}

export interface SaveData {
  levels: Record<string, LevelProgress>;
  muted: boolean;
  lastLevelId: string | null;
}

export const TRAIT_META: Record<
  TraitType,
  { label: string; shortLabel: string; color: string }
> = {
  perfume: { label: 'Strong floral perfume', shortLabel: 'Perfume', color: '#D67AB1' },
  smelly: { label: 'Garlic snack aroma', shortLabel: 'Garlic', color: '#88A65E' },
  noisy: { label: 'Loud headphones', shortLabel: 'Loud Music', color: '#E07A5F' },
  chatty: { label: 'Loves to chat', shortLabel: 'Chatty', color: '#E9B44C' },
  tall_hat: { label: 'Wears a very tall hat', shortLabel: 'Tall Hat', color: '#6B5B95' },
  sleepy: { label: 'Nods off easily', shortLabel: 'Sleepy', color: '#6B9AC4' },
};

export const SEAT_TAG_META: Record<SeatTag, { label: string; shortLabel: string }> = {
  window: { label: 'Window seat', shortLabel: 'Window' },
  aisle: { label: 'Aisle seat', shortLabel: 'Aisle' },
  front_row: { label: 'Front row', shortLabel: 'Front' },
  back_row: { label: 'Back row', shortLabel: 'Back' },
  extra_legroom: { label: 'Extra legroom', shortLabel: 'Legroom' },
  forward_facing: { label: 'Forward-facing', shortLabel: 'Forward' },
};
