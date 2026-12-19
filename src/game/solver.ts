import {
  buildCharacterMap,
  buildSeatMap,
  evaluateLevelState,
  getCharacterSeatId,
} from './rules';
import {
  CharacterDef,
  HintSuggestion,
  LevelDef,
  PreferenceRule,
  SeatAssignments,
  SeatDef,
} from './types';

function seatSatisfiesStaticRules(char: CharacterDef, seat: SeatDef): boolean {
  for (const rule of char.rules) {
    if (rule.type === 'seat_tag' && !seat.tags.includes(rule.tag)) {
      return false;
    }
  }
  return true;
}

/**
 * Checks whether placing `char` at `seat` is consistent with already-assigned seats.
 * Both directions (char's rules AND already-placed characters' rules) are checked early
 * so backtracking prunes invalid branches immediately.
 */
function isConsistentPartial(
  char: CharacterDef,
  seat: SeatDef,
  assignments: SeatAssignments,
  seatMap: Map<string, SeatDef>,
  charMap: Map<string, CharacterDef>
): boolean {
  // 1. Check char's own rules against currently placed neighbors/targets
  for (const rule of char.rules) {
    if (!checkRulePartial(rule, seat, assignments, seatMap, charMap)) {
      return false;
    }
  }

  // 2. Check existing placed characters whose constraints could be violated by placing `char` here
  for (const [otherSeatId, otherCharId] of Object.entries(assignments)) {
    const otherSeat = seatMap.get(otherSeatId);
    const otherChar = charMap.get(otherCharId);
    if (!otherSeat || !otherChar) continue;

    // Temporarily consider assignments + { [seat.id]: char.id }
    for (const rule of otherChar.rules) {
      if (rule.type === 'avoid_character' && rule.targetId === char.id) {
        if (otherSeat.adjacentSeatIds.includes(seat.id)) return false;
      }
      if (rule.type === 'avoid_trait' && char.traits.includes(rule.trait)) {
        if (otherSeat.adjacentSeatIds.includes(seat.id)) return false;
      }
      if (rule.type === 'no_neighbors') {
        if (otherSeat.adjacentSeatIds.includes(seat.id)) return false;
      }
      if (rule.type === 'not_blocked' && otherSeat.blockedBySeatId === seat.id) {
        if (char.traits.includes('tall_hat')) return false;
      }
      if (rule.type === 'sit_next_to' && rule.targetId === char.id) {
        if (!otherSeat.adjacentSeatIds.includes(seat.id)) return false;
      }
      if (rule.type === 'same_table' && rule.targetId === char.id) {
        if (!otherSeat.tableGroup || otherSeat.tableGroup !== seat.tableGroup) return false;
      }
    }
  }

  return true;
}

function checkRulePartial(
  rule: PreferenceRule,
  seat: SeatDef,
  assignments: SeatAssignments,
  seatMap: Map<string, SeatDef>,
  charMap: Map<string, CharacterDef>
): boolean {
  switch (rule.type) {
    case 'seat_tag':
      return seat.tags.includes(rule.tag);

    case 'not_blocked': {
      if (!seat.blockedBySeatId) return true;
      const frontId = assignments[seat.blockedBySeatId];
      if (!frontId) return true;
      return !charMap.get(frontId)?.traits.includes('tall_hat');
    }

    case 'sit_next_to': {
      const targetSeatId = getCharacterSeatId(assignments, rule.targetId);
      if (!targetSeatId) return seat.adjacentSeatIds.length > 0;
      return seat.adjacentSeatIds.includes(targetSeatId);
    }

    case 'same_table': {
      if (!seat.tableGroup) return false;
      const targetSeatId = getCharacterSeatId(assignments, rule.targetId);
      if (!targetSeatId) return true;
      return seatMap.get(targetSeatId)?.tableGroup === seat.tableGroup;
    }

    case 'avoid_character': {
      const targetSeatId = getCharacterSeatId(assignments, rule.targetId);
      if (!targetSeatId) return true;
      return !seat.adjacentSeatIds.includes(targetSeatId);
    }

    case 'avoid_trait': {
      for (const adjId of seat.adjacentSeatIds) {
        const occId = assignments[adjId];
        if (occId && charMap.get(occId)?.traits.includes(rule.trait)) {
          return false;
        }
      }
      return true;
    }

    case 'want_trait_neighbor': {
      // Can only fail early if seat has no adjacent seats at all
      return seat.adjacentSeatIds.length > 0;
    }

    case 'no_neighbors': {
      for (const adjId of seat.adjacentSeatIds) {
        if (assignments[adjId]) return false;
      }
      return true;
    }
  }
}

/**
 * Solves the level using MRV (Most Constrained Variable first) backtracking.
 * Optional `fixedAssignments` tries to complete from the player's current board first.
 */
export function solveLevel(
  level: LevelDef,
  fixedAssignments: SeatAssignments = {}
): SeatAssignments | null {
  const seatMap = buildSeatMap(level);
  const charMap = buildCharacterMap(level);

  // Validate fixed assignments have valid seat/char IDs and don't immediately conflict
  const current: SeatAssignments = {};
  const placedChars = new Set<string>();

  for (const [seatId, charId] of Object.entries(fixedAssignments)) {
    const seat = seatMap.get(seatId);
    const ch = charMap.get(charId);
    if (!seat || !ch || placedChars.has(charId)) continue;
    if (!isConsistentPartial(ch, seat, current, seatMap, charMap)) {
      return null;
    }
    current[seatId] = charId;
    placedChars.add(charId);
  }

  const remainingChars = level.characters.filter((c) => !placedChars.has(c.id));

  // Precompute static candidate seats per character
  const staticDomains = new Map<string, SeatDef[]>();
  for (const ch of remainingChars) {
    const candidates = level.seats.filter((s) => seatSatisfiesStaticRules(ch, s));
    if (candidates.length === 0) return null;
    staticDomains.set(ch.id, candidates);
  }

  function backtrack(unplaced: CharacterDef[]): SeatAssignments | null {
    if (unplaced.length === 0) {
      const evaluation = evaluateLevelState(level, current);
      return evaluation.isComplete ? { ...current } : null;
    }

    // MRV heuristic: choose the unplaced character with the fewest valid available seats
    let bestIdx = 0;
    let bestCandidates: SeatDef[] | null = null;

    for (let i = 0; i < unplaced.length; i++) {
      const ch = unplaced[i];
      const domain = staticDomains.get(ch.id)!;
      const validNow = domain.filter(
        (seat) =>
          !current[seat.id] && isConsistentPartial(ch, seat, current, seatMap, charMap)
      );
      if (validNow.length === 0) {
        return null;
      }
      if (bestCandidates === null || validNow.length < bestCandidates.length) {
        bestCandidates = validNow;
        bestIdx = i;
        if (validNow.length === 1) break;
      }
    }

    const chosen = unplaced[bestIdx];
    const nextUnplaced = unplaced.filter((_, idx) => idx !== bestIdx);

    for (const seat of bestCandidates!) {
      current[seat.id] = chosen.id;
      const result = backtrack(nextUnplaced);
      if (result) return result;
      delete current[seat.id];
    }

    return null;
  }

  return backtrack(remainingChars);
}

/**
 * Generates a helpful single-step hint.
 * First attempts to complete from the player's current placements; if the current board
 * is in a dead-end, finds a full valid solution and suggests moving a misaligned character.
 */
export function getSmartHint(
  level: LevelDef,
  currentAssignments: SeatAssignments
): HintSuggestion | null {
  const evalState = evaluateLevelState(level, currentAssignments);
  if (evalState.isComplete) return null;

  const seatMap = buildSeatMap(level);
  const charMap = buildCharacterMap(level);

  // Try solving from current board first
  let solution = solveLevel(level, currentAssignments);
  if (!solution) {
    // Player is in a dead end — solve fresh and pick an unhappy or misplaced character
    solution = solveLevel(level);
  }
  if (!solution) return null;

  // Prefer suggesting an unseated character first, then an unhappy seated character, then any differing seat
  const candidates: Array<{ charId: string; targetSeatId: string; priority: number }> = [];

  for (const [seatId, charId] of Object.entries(solution)) {
    const currentSeat = getCharacterSeatId(currentAssignments, charId);
    if (currentSeat === seatId) continue;

    const charEval = evalState.characters[charId];
    let priority = 3;
    if (!charEval?.isSeated) priority = 1;
    else if (!charEval.isHappy) priority = 0; // Unhappy seated character is most helpful to fix
    else priority = 2;

    candidates.push({ charId, targetSeatId: seatId, priority });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.priority - b.priority);

  const pick = candidates[0];
  const ch = charMap.get(pick.charId)!;
  const seat = seatMap.get(pick.targetSeatId)!;

  return {
    characterId: pick.charId,
    targetSeatId: pick.targetSeatId,
    message: `Try seating ${ch.name} in ${seat.label}!`,
  };
}
