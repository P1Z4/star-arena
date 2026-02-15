import { CardTemplate } from "../models";

// Utility to help build card templates
function makeCard(
  id: string,
  name: string,
  description: string,
  category: CardTemplate["category"],
  effectScriptId: string,
  baseParams: Record<string, number | string | boolean>,
  tags: string[]
): CardTemplate {
  return { id, name, description, category, effectScriptId, baseParams, tags };
}

/**
 * 100 different cards, grouped by rough type.
 * Many share effectScriptId implementations but differ in numbers and tags.
 */
export const CARD_TEMPLATES: CardTemplate[] = [
  // --- Single-target damage (10) ---
  makeCard(
    "card_fire_bolt_1",
    "Fire Bolt I",
    "Deal 1 damage to a single target.",
    "Damage",
    "card_damage_single",
    { damage: 1 },
    ["damage", "single", "fire"]
  ),
  makeCard(
    "card_fire_bolt_2",
    "Fire Bolt II",
    "Deal 2 damage to a single target.",
    "Damage",
    "card_damage_single",
    { damage: 2 },
    ["damage", "single", "fire"]
  ),
  makeCard(
    "card_fire_bolt_3",
    "Fire Bolt III",
    "Deal 3 damage to a single target.",
    "Damage",
    "card_damage_single",
    { damage: 3 },
    ["damage", "single", "fire"]
  ),
  makeCard(
    "card_shadow_dart_1",
    "Shadow Dart I",
    "Deal 1 damage and heal 1 HP.",
    "Mixed",
    "card_damage_and_heal_self",
    { damage: 1, heal: 1 },
    ["damage", "heal", "shadow"]
  ),
  makeCard(
    "card_shadow_dart_2",
    "Shadow Dart II",
    "Deal 2 damage and heal 1 HP.",
    "Mixed",
    "card_damage_and_heal_self",
    { damage: 2, heal: 1 },
    ["damage", "heal", "shadow"]
  ),
  makeCard(
    "card_shadow_dart_3",
    "Shadow Dart III",
    "Deal 3 damage and heal 2 HP.",
    "Mixed",
    "card_damage_and_heal_self",
    { damage: 3, heal: 2 },
    ["damage", "heal", "shadow"]
  ),
  makeCard(
    "card_light_spear_1",
    "Light Spear I",
    "Deal 1 piercing damage (ignores shields).",
    "Damage",
    "card_piercing_damage_single",
    { damage: 1 },
    ["damage", "single", "piercing"]
  ),
  makeCard(
    "card_light_spear_2",
    "Light Spear II",
    "Deal 2 piercing damage (ignores shields).",
    "Damage",
    "card_piercing_damage_single",
    { damage: 2 },
    ["damage", "single", "piercing"]
  ),
  makeCard(
    "card_light_spear_3",
    "Light Spear III",
    "Deal 3 piercing damage (ignores shields).",
    "Damage",
    "card_piercing_damage_single",
    { damage: 3 },
    ["damage", "single", "piercing"]
  ),
  makeCard(
    "card_finishing_blow",
    "Finishing Blow",
    "Deal 2 damage, or 4 damage if target is at 2 HP or less.",
    "Damage",
    "card_execute_style",
    { baseDamage: 2, executeThreshold: 2, executeDamage: 4 },
    ["damage", "execute"]
  ),

  // --- AoE / multi-target damage (10) ---
  makeCard(
    "card_flame_wave_1",
    "Flame Wave I",
    "Deal 1 damage to all other players.",
    "Damage",
    "card_damage_all",
    { damage: 1 },
    ["damage", "aoe", "fire"]
  ),
  makeCard(
    "card_flame_wave_2",
    "Flame Wave II",
    "Deal 2 damage to all other players.",
    "Damage",
    "card_damage_all",
    { damage: 2 },
    ["damage", "aoe", "fire"]
  ),
  makeCard(
    "card_thunder_chain_1",
    "Thunder Chain I",
    "Deal 1 damage to three random opponents.",
    "Damage",
    "card_damage_multi_random",
    { damage: 1, targets: 3 },
    ["damage", "random", "lightning"]
  ),
  makeCard(
    "card_thunder_chain_2",
    "Thunder Chain II",
    "Deal 2 damage to two random opponents.",
    "Damage",
    "card_damage_multi_random",
    { damage: 2, targets: 2 },
    ["damage", "random", "lightning"]
  ),
  makeCard(
    "card_quake_1",
    "Quake I",
    "Deal 1 damage to all others and 1 damage to yourself.",
    "Mixed",
    "card_damage_all_with_self",
    { damageOthers: 1, damageSelf: 1 },
    ["damage", "aoe", "self_cost"]
  ),
  makeCard(
    "card_quake_2",
    "Quake II",
    "Deal 2 damage to all others and 1 damage to yourself.",
    "Mixed",
    "card_damage_all_with_self",
    { damageOthers: 2, damageSelf: 1 },
    ["damage", "aoe", "self_cost"]
  ),
  makeCard(
    "card_arrow_rain_1",
    "Arrow Rain I",
    "Deal 1 damage to up to 3 chosen targets.",
    "Damage",
    "card_damage_multiple_chosen",
    { damage: 1, maxTargets: 3 },
    ["damage", "multi"]
  ),
  makeCard(
    "card_arrow_rain_2",
    "Arrow Rain II",
    "Deal 2 damage to up to 2 chosen targets.",
    "Damage",
    "card_damage_multiple_chosen",
    { damage: 2, maxTargets: 2 },
    ["damage", "multi"]
  ),
  makeCard(
    "card_plague_spray",
    "Plague Spray",
    "Apply poison (1 per turn for 2 turns) to all others.",
    "Damage",
    "card_poison_all",
    { poisonPerTurn: 1, duration: 2 },
    ["damage", "dot", "poison"]
  ),
  makeCard(
    "card_meteor_shower",
    "Meteor Shower",
    "Deal 3 damage to all others.",
    "Damage",
    "card_damage_all",
    { damage: 3 },
    ["damage", "aoe", "fire"]
  ),

  // --- Healing & self-defence (20) ---
  makeCard(
    "card_small_heal",
    "Small Heal",
    "Restore 1 HP.",
    "SelfDefence",
    "card_heal_self",
    { heal: 1 },
    ["heal", "self"]
  ),
  makeCard(
    "card_medium_heal",
    "Medium Heal",
    "Restore 2 HP.",
    "SelfDefence",
    "card_heal_self",
    { heal: 2 },
    ["heal", "self"]
  ),
  makeCard(
    "card_big_heal",
    "Big Heal",
    "Restore 3 HP.",
    "SelfDefence",
    "card_heal_self",
    { heal: 3 },
    ["heal", "self"]
  ),
  makeCard(
    "card_regen_1",
    "Regeneration I",
    "Heal 1 HP at the end of each of the next 2 turns.",
    "SelfDefence",
    "card_regen_self",
    { healPerTurn: 1, duration: 2 },
    ["heal", "over_time"]
  ),
  makeCard(
    "card_regen_2",
    "Regeneration II",
    "Heal 1 HP at the end of each of the next 3 turns.",
    "SelfDefence",
    "card_regen_self",
    { healPerTurn: 1, duration: 3 },
    ["heal", "over_time"]
  ),
  makeCard(
    "card_shield_1",
    "Shield I",
    "Gain 2 points of shield this turn.",
    "SelfDefence",
    "card_shield_self",
    { shield: 2, duration: 1 },
    ["shield", "self"]
  ),
  makeCard(
    "card_shield_2",
    "Shield II",
    "Gain 3 points of shield this turn.",
    "SelfDefence",
    "card_shield_self",
    { shield: 3, duration: 1 },
    ["shield", "self"]
  ),
  makeCard(
    "card_barrier_1",
    "Barrier I",
    "Gain 2 shield for 2 turns.",
    "SelfDefence",
    "card_shield_self",
    { shield: 2, duration: 2 },
    ["shield", "over_time"]
  ),
  makeCard(
    "card_barrier_2",
    "Barrier II",
    "Gain 3 shield for 2 turns.",
    "SelfDefence",
    "card_shield_self",
    { shield: 3, duration: 2 },
    ["shield", "over_time"]
  ),
  makeCard(
    "card_holy_barrier",
    "Holy Barrier",
    "Ignore the next instance of damage.",
    "SelfDefence",
    "card_one_hit_immunity",
    { stacks: 1 },
    ["shield", "immunity"]
  ),
  makeCard(
    "card_reflect_1",
    "Reflective Guard I",
    "Gain 2 shield and reflect 1 damage to the attacker.",
    "SelfDefence",
    "card_shield_and_reflect",
    { shield: 2, reflect: 1 },
    ["shield", "reflect"]
  ),
  makeCard(
    "card_reflect_2",
    "Reflective Guard II",
    "Gain 3 shield and reflect 1 damage to the attacker.",
    "SelfDefence",
    "card_shield_and_reflect",
    { shield: 3, reflect: 1 },
    ["shield", "reflect"]
  ),
  makeCard(
    "card_purify",
    "Purify",
    "Remove one negative effect and heal 1 HP.",
    "SelfDefence",
    "card_cleanse_and_heal",
    { heal: 1, cleanseCount: 1 },
    ["cleanse", "heal"]
  ),
  makeCard(
    "card_iron_will",
    "Iron Will",
    "For this turn, reduce damage taken by 50%.",
    "SelfDefence",
    "card_damage_reduction",
    { reductionPercent: 50, duration: 1 },
    ["reduction"]
  ),
  makeCard(
    "card_feather_dodge",
    "Feather Dodge",
    "Your next received damage is reduced to 0.",
    "SelfDefence",
    "card_one_hit_immunity",
    { stacks: 1 },
    ["dodge"]
  ),
  makeCard(
    "card_emergency_kit",
    "Emergency Kit",
    "If you are at 2 HP or less, heal 2 HP; otherwise heal 1.",
    "SelfDefence",
    "card_conditional_heal",
    { lowHpThreshold: 2, lowHpHeal: 2, normalHeal: 1 },
    ["heal", "conditional"]
  ),
  makeCard(
    "card_second_chance",
    "Second Chance",
    "If you would die this turn, instead stay at 1 HP.",
    "SelfDefence",
    "card_cheat_death",
    { duration: 1 },
    ["cheat_death"]
  ),
  makeCard(
    "card_draining_guard",
    "Draining Guard",
    "Gain 2 shield. If it absorbs damage, heal 1 HP.",
    "SelfDefence",
    "card_shield_then_heal",
    { shield: 2, heal: 1 },
    ["shield", "heal"]
  ),
  makeCard(
    "card_blood_pact",
    "Blood Pact",
    "Lose 1 HP now, gain 3 shield.",
    "SelfDefence",
    "card_hp_to_shield",
    { hpCost: 1, shield: 3 },
    ["self_cost", "shield"]
  ),
  makeCard(
    "card_safeguard",
    "Safeguard",
    "For the next 2 turns, reduce all damage taken by 25%.",
    "SelfDefence",
    "card_damage_reduction",
    { reductionPercent: 25, duration: 2 },
    ["reduction", "over_time"]
  ),

  // --- Buffs (damage/utility) (25) ---
  makeCard(
    "card_attack_buff_1",
    "Battle Cry I",
    "Increase your damage by 1 for this turn.",
    "Buff",
    "card_buff_damage",
    { bonusDamage: 1, duration: 1 },
    ["buff", "damage"]
  ),
  makeCard(
    "card_attack_buff_2",
    "Battle Cry II",
    "Increase your damage by 2 for this turn.",
    "Buff",
    "card_buff_damage",
    { bonusDamage: 2, duration: 1 },
    ["buff", "damage"]
  ),
  makeCard(
    "card_attack_buff_3",
    "Battle Cry III",
    "Increase your damage by 2 for the next 2 turns.",
    "Buff",
    "card_buff_damage",
    { bonusDamage: 2, duration: 2 },
    ["buff", "damage"]
  ),
  makeCard(
    "card_focus_1",
    "Focus I",
    "Your next single-target damage card deals +2 damage.",
    "Buff",
    "card_next_attack_boost",
    { bonusDamage: 2 },
    ["buff", "next_attack"]
  ),
  makeCard(
    "card_focus_2",
    "Focus II",
    "Your next single-target damage card deals +3 damage.",
    "Buff",
    "card_next_attack_boost",
    { bonusDamage: 3 },
    ["buff", "next_attack"]
  ),
  makeCard(
    "card_draw_boost_1",
    "Insight I",
    "Next draw phase, draw 1 extra card.",
    "Buff",
    "card_extra_draw_next",
    { extraCards: 1 },
    ["buff", "draw"]
  ),
  makeCard(
    "card_draw_boost_2",
    "Insight II",
    "Next draw phase, draw 2 extra cards.",
    "Buff",
    "card_extra_draw_next",
    { extraCards: 2 },
    ["buff", "draw"]
  ),
  makeCard(
    "card_cd_reduce_1",
    "Quick Meditation I",
    "Reduce remaining cooldown of all your skills by 1.",
    "Buff",
    "card_reduce_cd_all",
    { amount: 1 },
    ["buff", "cooldown"]
  ),
  makeCard(
    "card_cd_reduce_2",
    "Quick Meditation II",
    "Reduce remaining cooldown of all your skills by 2.",
    "Buff",
    "card_reduce_cd_all",
    { amount: 2 },
    ["buff", "cooldown"]
  ),
  makeCard(
    "card_temp_hp_1",
    "Fortify I",
    "Until end of turn, treat your max HP as +1 when drawing.",
    "Buff",
    "card_temp_hand_increase",
    { bonusHandSlots: 1 },
    ["buff", "draw"]
  ),
  makeCard(
    "card_temp_hp_2",
    "Fortify II",
    "Until end of turn, treat your max HP as +2 when drawing.",
    "Buff",
    "card_temp_hand_increase",
    { bonusHandSlots: 2 },
    ["buff", "draw"]
  ),
  makeCard(
    "card_guardian_spirit",
    "Guardian Spirit",
    "Your next two received damage instances are reduced by 1.",
    "Buff",
    "card_flat_reduction",
    { reduction: 1, stacks: 2 },
    ["buff", "reduction"]
  ),
  makeCard(
    "card_shared_pain",
    "Shared Pain",
    "Next time you take damage, also deal 1 damage to all others.",
    "Buff",
    "card_retal_all_on_hit",
    { damage: 1 },
    ["buff", "retaliation"]
  ),
  makeCard(
    "card_channel_power",
    "Channel Power",
    "Skip your next action phase to gain 3 skill points.",
    "Buff",
    "card_gain_skill_points_later",
    { skillPoints: 3 },
    ["buff", "skill_points"]
  ),
  makeCard(
    "card_insightful_strike",
    "Insightful Strike",
    "Your next damage card also draws 1 card.",
    "Buff",
    "card_next_attack_draw",
    { draw: 1 },
    ["buff", "next_attack", "draw"]
  ),
  makeCard(
    "card_momentum",
    "Momentum",
    "If you deal damage this turn, reduce one random skill's cooldown by 1.",
    "Buff",
    "card_cd_on_damage",
    { cdReduction: 1 },
    ["buff", "cooldown"]
  ),
  makeCard(
    "card_overcharge",
    "Overcharge",
    "Your cards that deal damage this turn deal +1 extra damage.",
    "Buff",
    "card_buff_damage_cards",
    { bonusDamage: 1 },
    ["buff", "damage"]
  ),
  makeCard(
    "card_protection_of_light",
    "Protection of Light",
    "You cannot go below 1 HP this turn.",
    "Buff",
    "card_cheat_death",
    { duration: 1 },
    ["buff", "cheat_death"]
  ),
  makeCard(
    "card_shroud_of_shadow",
    "Shroud of Shadow",
    "For this turn, opponents cannot target you with cards.",
    "Buff",
    "card_untargetable_cards",
    { duration: 1 },
    ["buff", "untargetable"]
  ),
  makeCard(
    "card_high_ground",
    "High Ground",
    "Increase your damage by 1 and reduce damage taken by 1 this turn.",
    "Buff",
    "card_buff_damage_and_reduction",
    { bonusDamage: 1, flatReduction: 1 },
    ["buff", "damage", "reduction"]
  ),
  makeCard(
    "card_berserk_focus",
    "Berserk Focus",
    "If you are at 3 HP or less, your damage this turn is increased by 2.",
    "Buff",
    "card_conditional_damage_buff",
    { threshold: 3, bonusDamage: 2 },
    ["buff", "conditional"]
  ),
  makeCard(
    "card_spirit_link",
    "Spirit Link",
    "Half of the damage you take this turn is also dealt to a chosen target.",
    "Buff",
    "card_share_damage",
    { sharePercent: 50 },
    ["buff", "retaliation"]
  ),
  makeCard(
    "card_precision_aim",
    "Precision Aim",
    "Your next damage card ignores shields.",
    "Buff",
    "card_next_attack_piercing",
    { piercing: true },
    ["buff", "next_attack"]
  ),
  makeCard(
    "card_swift_hands",
    "Swift Hands",
    "You may play one additional card this action phase (if there is a future limit).",
    "Buff",
    "card_extra_card_play",
    { extraCards: 1 },
    ["buff", "utility"]
  ),

  // --- Control / debuff cards (35) ---
  makeCard(
    "card_silence_1",
    "Silence I",
    "Target cannot use skills in the next action phase.",
    "Control",
    "card_silence",
    { duration: 1 },
    ["control", "silence"]
  ),
  makeCard(
    "card_silence_2",
    "Silence II",
    "Target cannot use skills in the next 2 action phases.",
    "Control",
    "card_silence",
    { duration: 2 },
    ["control", "silence"]
  ),
  makeCard(
    "card_stun_1",
    "Stun I",
    "Target skips their next action phase.",
    "Control",
    "card_stun",
    { duration: 1 },
    ["control", "stun"]
  ),
  makeCard(
    "card_stun_2",
    "Stun II",
    "Target skips their next 2 action phases.",
    "Control",
    "card_stun",
    { duration: 2 },
    ["control", "stun"]
  ),
  makeCard(
    "card_root_1",
    "Root I",
    "Target cannot play cards in the next action phase.",
    "Control",
    "card_root_cards",
    { duration: 1 },
    ["control"]
  ),
  makeCard(
    "card_root_2",
    "Root II",
    "Target cannot play cards in the next 2 action phases.",
    "Control",
    "card_root_cards",
    { duration: 2 },
    ["control"]
  ),
  makeCard(
    "card_disarm_1",
    "Disarm I",
    "Target's damage is reduced by 1 this turn.",
    "Control",
    "card_debuff_damage",
    { amount: 1, duration: 1 },
    ["control", "debuff"]
  ),
  makeCard(
    "card_disarm_2",
    "Disarm II",
    "Target's damage is reduced by 2 this turn.",
    "Control",
    "card_debuff_damage",
    { amount: 2, duration: 1 },
    ["control", "debuff"]
  ),
  makeCard(
    "card_weakness_mark_1",
    "Weakness Mark I",
    "Target takes +1 damage from all sources this turn.",
    "Control",
    "card_vulnerability_mark",
    { bonusDamageTaken: 1, duration: 1 },
    ["control", "mark"]
  ),
  makeCard(
    "card_weakness_mark_2",
    "Weakness Mark II",
    "Target takes +1 damage from all sources for the next 2 turns.",
    "Control",
    "card_vulnerability_mark",
    { bonusDamageTaken: 1, duration: 2 },
    ["control", "mark"]
  ),
  makeCard(
    "card_blind",
    "Blind",
    "Target's next single-target damage card hits a random player instead.",
    "Control",
    "card_redirect_next_attack",
    {},
    ["control", "redirect"]
  ),
  makeCard(
    "card_misfortune",
    "Misfortune",
    "Target draws 1 fewer card next draw phase (min 1).",
    "Control",
    "card_reduce_next_draw",
    { amount: 1 },
    ["control", "draw"]
  ),
  makeCard(
    "card_exhaustion",
    "Exhaustion",
    "Increase all of target's skill cooldowns by 1.",
    "Control",
    "card_increase_cd_all",
    { amount: 1 },
    ["control", "cooldown"]
  ),
  makeCard(
    "card_confusion_aura",
    "Confusion Aura",
    "For this turn, all single-target damage cards must target random opponents.",
    "Control",
    "card_global_random_targets",
    { duration: 1 },
    ["control", "global"]
  ),
  makeCard(
    "card_lock_down",
    "Lock Down",
    "Target cannot gain shield this turn.",
    "Control",
    "card_prevent_shield",
    { duration: 1 },
    ["control"]
  ),
  makeCard(
    "card_cancel_buff",
    "Cancel Buff",
    "Remove one positive effect from a target.",
    "Control",
    "card_dispel_buff",
    { removeCount: 1 },
    ["control", "dispel"]
  ),
  makeCard(
    "card_seal_cards",
    "Seal Cards",
    "Target cannot play more than 1 card in the next action phase.",
    "Control",
    "card_limit_cards_play",
    { maxCards: 1, duration: 1 },
    ["control", "limit"]
  ),
  makeCard(
    "card_taunt",
    "Taunt",
    "Until your next action phase, if target plays a single-target damage card, it must target you.",
    "Control",
    "card_force_target_you",
    { duration: 1 },
    ["control", "taunt"]
  ),
  makeCard(
    "card_peace_field",
    "Peace Field",
    "This turn, no player can deal more than 2 damage in a single hit.",
    "Control",
    "card_cap_single_hit_damage",
    { cap: 2, duration: 1 },
    ["control", "global"]
  ),
  makeCard(
    "card_slow_time",
    "Slow Time",
    "Targets of your choice (up to 2) draw 1 fewer card next draw phase.",
    "Control",
    "card_multi_reduce_next_draw",
    { amount: 1, maxTargets: 2 },
    ["control", "draw"]
  ),
  makeCard(
    "card_chain_binding",
    "Chain Binding",
    "Two chosen targets cannot target each other next action phase.",
    "Control",
    "card_prevent_mutual_target",
    {},
    ["control"]
  ),
  makeCard(
    "card_mark_of_fear",
    "Mark of Fear",
    "If target drops to 2 HP or less this turn, they skip their next action phase.",
    "Control",
    "card_fear_trigger",
    { threshold: 2 },
    ["control", "conditional"]
  ),
  makeCard(
    "card_nullify_card",
    "Nullify Card",
    "Cancel the effect of a card just played by a target (server-side reaction).",
    "Control",
    "card_counter_card",
    {},
    ["control", "counter"]
  ),
  makeCard(
    "card_nullify_skill",
    "Nullify Skill",
    "Cancel the effect of a skill just used by a target.",
    "Control",
    "card_counter_skill",
    {},
    ["control", "counter"]
  ),
  makeCard(
    "card_forced_draw",
    "Forced Draw",
    "Target draws 2 cards immediately (can overfill temporarily), then discards 1 at random.",
    "Control",
    "card_forced_draw_and_discard",
    { draw: 2, discardRandom: 1 },
    ["control", "hand"]
  ),
  makeCard(
    "card_forced_discard",
    "Forced Discard",
    "Target must discard 2 random cards from their hand.",
    "Control",
    "card_forced_discard_random",
    { discardRandom: 2 },
    ["control", "hand"]
  ),
  makeCard(
    "card_mirror_curse",
    "Mirror Curse",
    "Next time target plays a damage card, they also take 1 damage.",
    "Control",
    "card_retaliate_on_card_play",
    { damage: 1 },
    ["control", "retaliation"]
  ),
  makeCard(
    "card_decay",
    "Decay",
    "For the next 2 turns, target heals 1 less HP whenever they would heal.",
    "Control",
    "card_reduce_heal",
    { reduceAmount: 1, duration: 2 },
    ["control", "healing"]
  ),
  makeCard(
    "card_mark_of_weakness",
    "Mark of Weakness",
    "If target survives this turn, they start next turn with 1 less card in hand.",
    "Control",
    "card_future_hand_penalty",
    { handPenalty: 1 },
    ["control", "hand"]
  ),
  makeCard(
    "card_hush_field",
    "Hush Field",
    "For this turn, skills that deal damage can deal at most 1 damage.",
    "Control",
    "card_cap_skill_damage",
    { cap: 1, duration: 1 },
    ["control", "global"]
  ),
  makeCard(
    "card_shock",
    "Shock",
    "Deal 1 damage and make target discard 1 random card.",
    "Control",
    "card_damage_and_discard",
    { damage: 1, discardRandom: 1 },
    ["control", "damage", "hand"]
  ),
  makeCard(
    "card_void_leak",
    "Void Leak",
    "Increase all sources of damage to target by 1 this turn, but they draw 1 extra card next turn.",
    "Control",
    "card_risky_mark",
    { bonusDamageTaken: 1, extraDrawNext: 1 },
    ["control", "mark", "draw"]
  ),
  makeCard(
    "card_entangle",
    "Entangle",
    "Target cannot both play cards and use skills next action phase; they must choose only one type.",
    "Control",
    "card_limit_action_type",
    { duration: 1 },
    ["control", "limit"]
  ),
  makeCard(
    "card_siphon_power",
    "Siphon Power",
    "Target loses 1 skill point next upgrade phase, you gain 1.",
    "Control",
    "card_steal_skill_point",
    { amount: 1 },
    ["control", "skill_points"]
  ),
  makeCard(
    "card_judgement_call",
    "Judgement Call",
    "Choose a target; if they dealt the most damage last turn, they cannot act this turn.",
    "Control",
    "card_punish_top_dps",
    {},
    ["control", "conditional"]
  ),
];

