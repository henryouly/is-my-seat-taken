import { CharacterDef, CharacterEvalResult } from './types';

const HAPPY_QUIPS = [
  '“Pure bliss — best seat in the house!”',
  '“Ahh, cozy perfection!”',
  '“Wouldn’t trade this spot for anything!”',
  '“Ten out of ten seating, thank you!”',
  '“Settled right in and smiling!”',
];

export function getCharacterQuip(
  char: CharacterDef,
  evalResult: CharacterEvalResult
): string | null {
  if (!evalResult.isSeated) return null;

  if (evalResult.isHappy) {
    let hash = 0;
    for (let i = 0; i < char.id.length; i++) {
      hash = (hash * 31 + char.id.charCodeAt(i)) >>> 0;
    }
    return HAPPY_QUIPS[hash % HAPPY_QUIPS.length];
  }

  const firstFailed = evalResult.rules.find((r) => !r.satisfied);
  if (!firstFailed) return null;

  switch (firstFailed.rule.type) {
    case 'not_blocked':
      return '“Whoa, that tall hat is like a skyscraper!”';
    case 'sit_next_to':
      return '“Hey, I’d love to sit right beside my buddy!”';
    case 'same_table':
      return '“Save me a spot at our group’s table!”';
    case 'avoid_character':
      return '“Uh-oh… way too close to my rival!”';
    case 'no_neighbors':
      return '“Could use a little elbow room here!”';
    case 'want_trait_neighbor':
      return '“Anyone nearby up for a lively chat?”';
    case 'avoid_trait':
      if (firstFailed.rule.trait === 'perfume') {
        return '“Achoo! That floral perfume is super strong!”';
      }
      if (firstFailed.rule.trait === 'smelly') {
        return '“Whew, somebody brought extra-bold garlic!”';
      }
      if (firstFailed.rule.trait === 'noisy') {
        return '“I can hear those beats through the floor!”';
      }
      if (firstFailed.rule.trait === 'sleepy') {
        return '“Careful, my neighbor’s nodding onto my shoulder!”';
      }
      return '“Shhh, hoping for a quieter neighbor!”';
    case 'seat_tag':
      if (firstFailed.rule.tag === 'window') {
        return '“I’d really love to gaze out the window!”';
      }
      if (firstFailed.rule.tag === 'extra_legroom') {
        return '“My knees are begging for extra legroom!”';
      }
      if (firstFailed.rule.tag === 'forward_facing') {
        return '“Oof… riding backward makes me dizzy!”';
      }
      return '“Not quite the spot I had my eye on!”';
  }
}
