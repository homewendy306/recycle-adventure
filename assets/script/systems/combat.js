import {GARBAGE, WEAPONS} from '../data.js';
import {CONFIG} from '../config.js';

export function hit(target, weaponId, skill = false, options = {}) {
  const weapon = WEAPONS[weaponId];
  const correct = (weapon.battleCategory??GARBAGE[weapon.garbageId].category) === GARBAGE[target.garbageId].category;
  const categoryMultiplier = correct ? CONFIG.correctMultiplier : CONFIG.wrongMultiplier;
  const skillMultiplier = skill ? weapon.skillMultiplier : 1;
  const damage = Math.max(1, Math.round(
    weapon.damage * skillMultiplier * categoryMultiplier * (options.attackMultiplier ?? 1)
  ));
  target.hp = Math.max(correct || options.allowWrongKill ? 0 : 1, target.hp - damage);
  return {damage, correct};
}
