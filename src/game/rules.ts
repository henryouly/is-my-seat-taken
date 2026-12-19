import {
  CharacterDef,
  CharacterEvalResult,
  LevelDef,
  LevelEvalState,
  PreferenceRule,
  RuleEvalResult,
  SeatAssignments,
  SeatDef,
  SEAT_TAG_META,
  TRAIT_META,
} from './types';

export function buildCharacterMap(level: LevelDef): Map<string, CharacterDef> {
  const map = new Map<string, CharacterDef>();
  for (const ch of level.characters) {
    map.set(ch.id, ch);
  }
  return map;
}

export function buildSeatMap(level: LevelDef): Map<string, SeatDef> {
  const map = new Map<string, SeatDef>();
  for (const seat of level.seats) {
    map.set(seat.id, seat);
  }
  return map;
}

export function getCharacterSeatId(
  assignments: SeatAssignments,
  characterId: string
): string | null {
  for (const [seatId, occupantId] of Object.entries(assignments)) {
    if (occupantId === characterId) {
      return seatId;
    }
  }
  return null;
}

function evaluateSingleRule(
  rule: PreferenceRule,
  seat: SeatDef,
  assignments: SeatAssignments,
  seatMap: Map<string, SeatDef>,
  charMap: Map<string, CharacterDef>
): RuleEvalResult {
  switch (rule.type) {
    case 'seat_tag': {
      const ok = seat.tags.includes(rule.tag);
      return {
        rule,
        satisfied: ok,
        reason: ok ? undefined : `Needs ${SEAT_TAG_META[rule.tag].label.toLowerCase()}`,
        conflictSeatIds: ok ? [] : [seat.id],
      };
    }

    case 'not_blocked': {
      if (!seat.blockedBySeatId) {
        return { rule, satisfied: true, conflictSeatIds: [] };
      }
      const frontOccupantId = assignments[seat.blockedBySeatId];
      if (!frontOccupantId) {
        return { rule, satisfied: true, conflictSeatIds: [] };
      }
      const frontChar = charMap.get(frontOccupantId);
      const blocked = Boolean(frontChar?.traits.includes('tall_hat'));
      return {
        rule,
        satisfied: !blocked,
        reason: blocked ? `${frontChar?.name}'s tall hat blocks the view!` : undefined,
        conflictSeatIds: blocked ? [seat.blockedBySeatId] : [],
      };
    }

    case 'sit_next_to': {
      const targetSeatId = getCharacterSeatId(assignments, rule.targetId);
      const targetChar = charMap.get(rule.targetId);
      if (!targetSeatId) {
        return {
          rule,
          satisfied: false,
          reason: `Waiting for ${targetChar?.name ?? 'friend'} to be seated`,
          conflictSeatIds: [],
        };
      }
      const ok = seat.adjacentSeatIds.includes(targetSeatId);
      return {
        rule,
        satisfied: ok,
        reason: ok ? undefined : `Too far from ${targetChar?.name ?? 'friend'}`,
        conflictSeatIds: ok ? [] : [targetSeatId],
      };
    }

    case 'same_table': {
      const targetSeatId = getCharacterSeatId(assignments, rule.targetId);
      const targetChar = charMap.get(rule.targetId);
      if (!targetSeatId) {
        return {
          rule,
          satisfied: false,
          reason: `Waiting for ${targetChar?.name ?? 'friend'} at the table`,
          conflictSeatIds: [],
        };
      }
      const targetSeat = seatMap.get(targetSeatId);
      const ok = Boolean(seat.tableGroup && targetSeat?.tableGroup === seat.tableGroup);
      return {
        rule,
        satisfied: ok,
        reason: ok ? undefined : `Not at the same table as ${targetChar?.name ?? 'friend'}`,
        conflictSeatIds: ok ? [] : [targetSeatId],
      };
    }

    case 'avoid_character': {
      const targetSeatId = getCharacterSeatId(assignments, rule.targetId);
      const targetChar = charMap.get(rule.targetId);
      if (!targetSeatId) {
        return { rule, satisfied: true, conflictSeatIds: [] };
      }
      const tooClose = seat.adjacentSeatIds.includes(targetSeatId);
      return {
        rule,
        satisfied: !tooClose,
        reason: tooClose ? `Too close to ${targetChar?.name ?? 'rival'}!` : undefined,
        conflictSeatIds: tooClose ? [targetSeatId] : [],
      };
    }

    case 'avoid_trait': {
      const conflicts: string[] = [];
      for (const adjId of seat.adjacentSeatIds) {
        const occId = assignments[adjId];
        if (!occId) continue;
        const occ = charMap.get(occId);
        if (occ?.traits.includes(rule.trait)) {
          conflicts.push(adjId);
        }
      }
      const ok = conflicts.length === 0;
      return {
        rule,
        satisfied: ok,
        reason: ok
          ? undefined
          : `Bothered by ${TRAIT_META[rule.trait].shortLabel.toLowerCase()} nearby`,
        conflictSeatIds: conflicts,
      };
    }

    case 'want_trait_neighbor': {
      let found = false;
      for (const adjId of seat.adjacentSeatIds) {
        const occId = assignments[adjId];
        if (!occId) continue;
        const occ = charMap.get(occId);
        if (occ?.traits.includes(rule.trait)) {
          found = true;
          break;
        }
      }
      return {
        rule,
        satisfied: found,
        reason: found
          ? undefined
          : `Wants a ${TRAIT_META[rule.trait].shortLabel.toLowerCase()} neighbor`,
        conflictSeatIds: [],
      };
    }

    case 'no_neighbors': {
      const occupiedNeighbors = seat.adjacentSeatIds.filter((adjId) => Boolean(assignments[adjId]));
      const ok = occupiedNeighbors.length === 0;
      return {
        rule,
        satisfied: ok,
        reason: ok ? undefined : 'Wants empty adjacent seats for space',
        conflictSeatIds: occupiedNeighbors,
      };
    }
  }
}

export function evaluateLevelState(
  level: LevelDef,
  assignments: SeatAssignments
): LevelEvalState {
  const seatMap = buildSeatMap(level);
  const charMap = buildCharacterMap(level);
  const characters: Record<string, CharacterEvalResult> = {};

  let seatedCount = 0;
  let happyCount = 0;

  for (const ch of level.characters) {
    const seatId = getCharacterSeatId(assignments, ch.id);
    if (!seatId) {
      characters[ch.id] = {
        characterId: ch.id,
        seatId: null,
        isSeated: false,
        isHappy: false,
        rules: ch.rules.map((rule) => ({
          rule,
          satisfied: false,
          conflictSeatIds: [],
        })),
        conflictSeatIds: [],
      };
      continue;
    }

    const seat = seatMap.get(seatId);
    if (!seat) {
      characters[ch.id] = {
        characterId: ch.id,
        seatId: null,
        isSeated: false,
        isHappy: false,
        rules: ch.rules.map((rule) => ({
          rule,
          satisfied: false,
          conflictSeatIds: [],
        })),
        conflictSeatIds: [],
      };
      continue;
    }

    seatedCount += 1;
    const ruleResults = ch.rules.map((rule) =>
      evaluateSingleRule(rule, seat, assignments, seatMap, charMap)
    );
    const isHappy = ruleResults.every((r) => r.satisfied);
    if (isHappy) {
      happyCount += 1;
    }

    const conflictSet = new Set<string>();
    for (const rr of ruleResults) {
      for (const cid of rr.conflictSeatIds) {
        conflictSet.add(cid);
      }
    }

    characters[ch.id] = {
      characterId: ch.id,
      seatId,
      isSeated: true,
      isHappy,
      rules: ruleResults,
      conflictSeatIds: Array.from(conflictSet),
    };
  }

  const totalCharacters = level.characters.length;
  const isComplete = seatedCount === totalCharacters && happyCount === totalCharacters;

  return {
    characters,
    seatedCount,
    happyCount,
    totalCharacters,
    isComplete,
  };
}

/**
 * Returns seat IDs that satisfy all static (non-social) seat requirements for a character.
 * Useful for gentle visual hints in the 3D diorama when dragging/selecting a character.
 */
export function getPreferredSeatIdsForCharacter(
  level: LevelDef,
  character: CharacterDef
): string[] {
  const staticTags = character.rules
    .filter((r): r is Extract<PreferenceRule, { type: 'seat_tag' }> => r.type === 'seat_tag')
    .map((r) => r.tag);

  if (staticTags.length === 0) return [];
  return level.seats
    .filter((seat) => staticTags.every((tag) => seat.tags.includes(tag)))
    .map((seat) => seat.id);
}
