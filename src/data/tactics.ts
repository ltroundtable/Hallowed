import type { ConditionId, FocusRule, RetreatRule } from '../engine/types';

export const CONDITIONS: Record<ConditionId, { name: string; desc: string; unlock?: string }> = {
  always: { name: 'Always', desc: 'Whenever it’s ready.' },
  fight_start: { name: 'Fight start', desc: 'In the first 3 seconds of a fight.' },
  boss: { name: 'Boss fight', desc: 'Fighting a region’s guardian.' },
  enemies_2: { name: '2+ enemies', desc: 'At least two enemies standing.' },
  enemies_3: { name: '3+ enemies', desc: 'At least three enemies standing.' },
  self_hurt: { name: 'Self below 50%', desc: 'This hero is below half HP.' },
  ally_hurt: { name: 'Ally below 60%', desc: 'Any ally is below 60% HP.' },
  ally_critical: { name: 'Ally below 30%', desc: 'Any ally is below 30% HP.' },
  party_hurt: { name: 'Party below 60%', desc: 'The party’s average HP is below 60%.' },
  being_attacked: { name: 'Being attacked', desc: 'An enemy is attacking this hero.' },
  ally_attacked: { name: 'Back line attacked', desc: 'An enemy is attacking a ranged ally.' },
  enemy_casting: { name: 'Enemy winding up', desc: 'An enemy is casting or winding up an attack.' },
  target_healthy: { name: 'Target above 50%', desc: 'The current target is above half HP.' },
  target_low: { name: 'Target below 35%', desc: 'The current target is below 35% HP.' },
  target_weak_other: { name: 'Target weak to other set', desc: 'The target is known to be weak to the other weapon set’s damage.' },
  target_resists_mine: { name: 'Target resists my weapon', desc: 'The target is known to resist this weapon’s damage.' },
  target_weak_ammo: { name: 'Target weak to the ammo', desc: 'The target is known to be weak to the ammo’s damage.', unlock: 'thornback' },
  slipped: { name: 'Enemy slipped through', desc: 'A melee enemy got past the holders.', unlock: 'golem' },
};

export const FOCUS_RULES: Record<FocusRule, string> = {
  none: 'No focus',
  weakest: 'Weakest enemy',
  casters: 'Casters first',
  ranged: 'Ranged first',
  strongest: 'Strongest enemy',
  boss: 'The boss',
};

export const RETREAT_RULES: Record<RetreatRule, string> = {
  off: 'Never retreat',
  avg_low: 'When party HP averages under 25%',
  tank_down: 'When the Guard drops',
};
