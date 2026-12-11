# Hallowed design notes

A running record of design decisions. **We design first and build only when asked.**
Each section says whether it is settled, open or parked.

---

## How we work

- Talk through each system before any code is written.
- Claude says back how it understood each idea and asks about anything unclear.
- Build only after the design is agreed and the user asks for it.

---

## Attributes: settled

Six attributes. Each one describes the hero, with no class involved.

| Attribute | Meaning |
| --- | --- |
| **Strength** | How strong the hero is |
| **Dexterity** | How quick the hero is |
| **Endurance** | How hardy the hero is |
| **Intellect** | How smart the hero is |
| **Awareness** | How aware the hero is |
| **Charisma** | How social the hero is; their presence everywhere |

Renamed along the way: Agility → Dexterity, Vitality → Endurance, Perception → Awareness, Presence → Charisma. Spirit was dropped.

### Outside combat (later)

- Every attribute will get gathering or crafting skills that train it. Not designed yet: combat comes first.
- **Awareness** drives exploring checks (see Exploring).
- **Charisma** drives social situations in towns.

---

## Growth: settled (mastery parked)

- Attributes grow **by use**. Every action feeds a skill, and each skill is tied to an attribute.
- **Combat and exploring** are the main sources of attribute XP.
- **Gathering** trains attributes slowly. For now, gathering skills only train attributes; attributes don't make gathering faster or better.
- In combat, the XP from a hit is split by the weapon's attribute weights.
- Two progress tracks per attribute: **experience** (normal levels) and **mastery** (much slower).
  - Mastery is parked for its own pass. It sets up a **rebirth** system: rebirth resets levels and keeps mastery.
- The **hero level** will become a summary of attribute levels once all attributes exist.

---

## Combat stats: settled (some splits may be readjusted)

Some stats come from two attributes. The default split is ⅔ / ⅓; some stats have their own mix. All numbers get tuned in playtesting.

| Combat stat | Attributes |
| --- | --- |
| Physical damage | Strength / Dexterity, by class + weapon weights |
| Physical attack speed (shorter basic attack times) | Dexterity |
| Critical strike chance | Awareness ⅔, Dexterity ⅓ |
| Critical strike damage | Strength |
| Armour pen | Strength ⅔, Dexterity ⅓ |
| HP | Endurance |
| HP regen | Endurance |
| Tenacity | Endurance ½, Charisma ½ (one combined stat) |
| Haste (shorter cast times and cooldowns for abilities and spells) | Dexterity ½, Intellect ½ |
| Magical attack power | Intellect |
| Healing and shield power | Awareness |
| Magic pen | Awareness ⅔, Intellect ⅓ |
| Magic resistance | Endurance ⅔, Intellect ⅓ |
| Evasion | Dexterity ⅔, Awareness ⅓ |
| Accuracy | Awareness ⅔, Dexterity ⅓ |
| Armour | Gear |
| Cooldowns | Class and gear, shortened further by haste |

- **No mana.** Spells and abilities run on cooldowns.
- **Timing.**
  - Basic martial attacks: their attack time is shortened by attack speed (Dexterity).
  - Martial abilities, spells and magical attacks all have wind-up or cast times. Haste shortens those, and their cooldowns.
- **Cooldown reduction.** Haste, class and gear each apply in turn, not added together (20% then 10% = 28% shorter). Each extra source counts for a little less.
- **Cooldown floor.** A cooldown can never drop below 50% of its base length. To be revisited once cast times exist and the game can be played.
- **Physical vs magical damage.** Armour reduces physical damage and magic resistance reduces magical damage.
- **Armour** comes from gear. **Magic resistance** comes mostly from gear, plus the attributes above.
- **Tenacity** resists all debuffs. Endurance is a hardy body; Charisma is a strong will against mental debuffs.

### Attribute summary

- **Strength:** physical damage, crit damage, most armour pen.
- **Dexterity:** physical damage, attack speed, most evasion, half of haste, some crit chance, armour pen and accuracy.
- **Endurance:** HP, HP regen, half of tenacity, most magic resistance.
- **Intellect:** magical attack power, half of haste, some magic resistance and magic pen.
- **Awareness:** healing and shield power, most crit chance, accuracy and magic pen, some evasion.
- **Charisma:** half of tenacity, baseline threat (see Threat). Otherwise social, unless a class uses it.

---

## Damage model: settled

**The class decides how hard you hit. The weapon decides what you learn, and adds its own scaling.**

- Classes have attribute weights, like weapons do. Examples: a mage is 100% Intellect; a warrior is 100% Strength; others mix two attributes.
- Weapons have attribute weights too. They:
  - add to damage (class weights and weapon weights add together), and
  - set how each hit's XP is split between attributes.
- This gives a natural trade-off. A weapon that matches the class does the most damage. An off-class weapon lets a hero train other attributes at the cost of some damage. A class gets more from a 70/30 weapon that matches it than from a 50/50 one.
- Heavy and big weapons can total **more than 100%** scaling. Their trade-off is a slower attack speed. This also leaves room for enchanted weapons.

Worked example: warrior (class 100% Strength), 40 Strength, 20 Dexterity.

| Weapon | Strength scaling | Dexterity scaling | Bonus damage |
| --- | --- | --- | --- |
| 70/30 axe | (1.0 + 0.7) × 40 = 68 | 0.3 × 20 = 6 | 74 |
| 50/50 sword | (1.0 + 0.5) × 40 = 60 | 0.5 × 20 = 10 | 70 |
| 0/100 dagger | 1.0 × 40 = 40 | 1.0 × 20 = 20 | 60 |

Numbers are only illustrative; real values get tuned in playtesting.

### Base damage

- **Plain attacks:** the weapon's base damage, plus scaling.
- **Martial abilities:** a percentage of weapon damage plus scaling (for example, Cleave does 150% weapon damage). A better weapon makes every ability stronger.
- **Spells:** their own base value plus spell damage (for example, Arcane Blast does 123 + spell damage). Casting weapons (staves, tomes and so on) add spell power and set what the spell trains.
- **Heals and shields:** work like spell attacks: a base value plus **healing power**, with cast times and cooldowns shortened by haste.
  - Healing power is its own number, separate from spell power. A healer's damage spells shouldn't hit as hard as a full damage caster's.
  - Gear can favour a type of caster (damage or healing).
  - **Shields** absorb damage. Each lasts a set time or until it is used up, whichever comes first.

---

## Magic schools: settled as class flavour

Magic schools belong to classes. Each caster class takes spell damage from a main attribute.

| School | How it works | Attribute |
| --- | --- | --- |
| Arcane | Understands the fundamentals of magic | Intellect |
| Holy | Reads the signs, or communes with a god, depending on class | Awareness or Charisma |
| Primal | Hears and invokes the spirits of the world | Awareness |
| Pact | Barters with an otherworldly being | Charisma |
| Birthright | A natural affinity; wills magic without fully understanding it | Charisma + Intellect |

---

## Combat training map (agreed)

Every combat action trains an attribute. Amounts are in relative units, multiplied by an enemy-level factor and the class's bonus XP; numbers get tuned in playtesting.

| Action | Trains | Units |
| --- | --- | --- |
| Weapon hit (basic attack or martial ability) | Weapon weights, split by proportion | 1 per hit (2 for an ability) |
| Spell or magic bolt that deals damage | Casting weapon weights, split by proportion | 1 per bolt (2 for a spell) |
| Kill | Weapon weights | 5 |
| Crit | Awareness | 0.5 extra |
| Dodge | Dexterity ⅔, Awareness ⅓ (same as evasion) | 1.5 |
| Block | Shield weights | 1.5 |
| Taking a hit | Endurance | 1 per 5% of max HP lost |
| Heal or shield cast | Awareness (healing power) | 1 per 5% of the target's max HP restored or shielded |
| Resisting a debuff | Endurance ½, Charisma ½ (same as tenacity) | 2 |
| Taunt or challenge | Charisma | 2 |
| Using any ability or spell | Intellect | 0.5 extra ("the more you do something, the easier it gets") |

- **Enemy-level factor:** XP × (enemy combat level ÷ hero combat level), capped, so farming weak enemies gives little.
- **Weights over 100%** (heavy weapons) split XP by proportion; they don't give extra XP.
- **Class bonus XP** multiplies XP for the class's attributes (for example Strength +25% for a Squire).
- **Class XP comes from two places:**
  - A share of all attribute XP earned, with main-attribute XP counting 1.5×.
  - **Winning a fight:** every hero in the fight gets class XP directly, scaled by the enemies' levels. Everyone shares it, so healers and tanks level as well as whoever lands the kills.
- Heals and shields train Awareness. Every ability or spell used gives a little Intellect.

---

## Threat: in progress

Threat decides who each combatant attacks. It is the whole fight as the sum of its parts: attack style, damage type, melee or ranged, armour, skills used, and who is hitting hardest.

### Settled

- **Everyone follows the same rules.** Heroes and enemies use the same threat calculation.
- **Enemies have the same attributes as heroes**, so they are calculated the same way.
- **Everyone keeps their own threat tracker.** Each combatant has its own view of who to attack.
- **Threat changes during the fight** and slowly fades back toward each combatant's baseline.
- **Raises threat:**
  - **Damage share.** Threat from damage depends on each combatant's share of their team's damage. Above about 30% of the team's damage, they pull more threat than normal. Above about 60%, they pull more than an average tank.
  - Share is measured over the **whole fight so far**. Revisit if fights start lasting longer.
  - Taunts.
  - Armour type.
  - Killing enemies.
  - Heals and shields.
- **Lowers threat:** some abilities, classes and equipment.
- **Melee vs ranged (fighting style):**
  - Melee combatants generate more threat. Ranged generate less, because they are harder to reach.
  - Armour and skills let a tank pull more threat than, say, a dagger-wielding rogue.
- **Reach without lines.** There is no front or back line. Attack type (melee or ranged) does that job:
  - An enemy melee fighter with the hero tank in its face struggles to reach the hero archer, even if the archer has more threat.
  - An enemy mage attacks from range, so it can go straight for the hero archer.
  - Melee attackers can still get past a tank to the back line, for example two goblins when the tank can only hold one.
- **Charisma** sets baseline threat. The class decides whether high Charisma raises or lowers it.
- **Holding attackers.** Each melee fighter can hold a limited number of melee attackers: one to start, raised to two or three by tank armour and skills. Anyone beyond the limit is free to go after ranged targets.
  - An enemy that slips through draws more threat from the ranged heroes and melee damage dealers, so they turn on it.
- **Combat triangle (rock, paper, scissors):** melee beats ranged, ranged beats magic, magic beats melee.
  - **15% to start.** A hit from the favoured side does +15% damage; a hit from the unfavoured side does −15%. One modifier per hit, so "deal more, take less" is the same rule seen from both sides. Tune in playtesting.
  - Example: a melee fighter takes more damage from magic and less from ranged.
  - Each style has natural strengths, weaknesses and targets it tends to focus.
  - **The main-hand weapon sets both tags, per hero:**
    - **Reach** (melee or ranged) decides holding and whether a fighter makes melee-level or ranged-level threat.
    - **Triangle class** (melee, ranged or magic) decides the damage matchups, for everything the hero deals and takes.
    - Melee weapons are melee; bows, crossbows, launchers and thrown weapons are ranged; staffs and main-hand implements are magic.
    - **Caster melee weapons** (runeblade, kris, sickle, ritual blade, totem axe, ceremonial mace, sceptre) are **magic with melee reach**: a warlock with a runeblade is magic but gets held by tanks.
  - Swapping weapons can win a matchup (for example a bow against enemy casters). Enemies work the same way: their weapon decides how they fight.
  - *Replaces the earlier rule that the specialisation set the triangle class.*
- **Picking a target:** a weighted pick from each combatant's tracker. The top target is most likely, but others can be chosen.
- Classes and equipment will mean revisiting threat and combat automation often as each section is built.
- **Skills can steer targeting.** Examples: a tank skill that forces enemies onto the tank; a rogue "dueling" status that locks a rogue and one enemy onto each other.

---

## Enemies: settled outline

- Enemies have the same six attributes as heroes and use the same formulas.
- **Average enemies** use a simpler setup: a base stat total for their type, plus equipment that sets their bonuses and attack style. A goblin with a bow fights differently, and has different stats, from a goblin with a sword and shield.
- **Elites and bosses** can get custom classes or attribute scaling.

---

## Classes: in progress

### Approach

- Develop each class on its own first, then assign its class attributes. Don't build classes around attributes.
- Build one **class ladder** template: what a class starts with at level 1 and what it gains as it levels. Then fill in the ladder for each class.
- Start with the **base classes**. Rebirth classes come later, when we playtest rebirth.
- **Two levels:**
  - **Class level** has its own experience track. The ladder follows class level.
    - Class XP is a share of all the attribute XP the hero earns, with extra for the class's main attribute. Starting numbers (to tune): every attribute XP point gives 1 class XP; main-attribute XP gives 1.5.
    - Class level resets on rebirth. Whether classes have mastery is undecided.
  - **Combat level** shows how strong the hero is in a fight. It blends class level and the average of the six attributes, with class level counting more.
    - Formula: combat level = 0.6 × class level + 0.4 × attribute average, rounded down. (Agreed.) Both run 1–100, so combat level does too.
    - Examples: a new hero (class 1, attributes 1) = 1. Class 50, attributes averaging 30 = 42. Class 100, attributes averaging 60 = 84.
- **Every hero starts with all six attributes at 1** (class level 1). Classes instead grant **bonus XP** to their class attributes.
- **Gear is limited by class.** Each class has allowed gear types; specialisations can expand them.
- **Level cap: 100** for everything: class level, attribute experience and mastery, and every combat, gathering and crafting skill.
- **Rebirth is optional.** It basically restarts the game, keeping only mastery levels. So a class can go all the way to level 100.

### Class ladder template

**Blueprint contents** (what goes on every ladder; where each sits comes later):

- **Level 1:** class attributes (weights and bonus XP), allowed gear, threat modifier.
- **Signature mechanic:** one per class. Either it is the level 1 active, or it replaces it and active 1 moves later.
- **Actives:** four per class. Each gets an **upgrade choice** (pick one of the options) **10 levels after** the active is gained.
- **Combat passives:** three per class (party auras count here), plus **one choice to upgrade one of them**.
- **Skill passives:** two or three, for exploring, gathering and crafting. They **upgrade automatically**, with no choices. They also grow the class's skill strengths.
- **Specialisation:** the hero's style of fighting.
  - Mostly built around weapons or schools of magic. Some revolve around armour, shields, threat or holding enemies.
  - Three specialisation milestones: choose one; then upgrade it or pick a second; then do whichever you didn't. End result: two specialisations, the first upgraded.
- **Tactics:** slots unlock as the hero levels (2 at level 1, up to 10).
- **Capstone** at level 75 and a **capstone upgrade** at 100.
- **Class skill strengths:** each class is better at a few skills (for example an Initiate at enchanting, a Scout at hunting or thieving). They start small and grow through the skill passives. (Enchanting, hunting and thieving are future skills.)

**Draft placement v3** (every 5 levels):

| Level | Reward | Tactic slots |
| --- | --- | --- |
| 1 | Class attributes, allowed gear, threat modifier, **signature mechanic** | 2 |
| 5 | Active 1 | 2 |
| 10 | Specialisation 1: choose a specialisation | 2 |
| 15 | Active 1 upgrade choice | 2 |
| 20 | Combat passive 1 | 3 |
| 25 | Skill passive 1 | 3 |
| 30 | Active 2 | 4 |
| 35 | Combat passive 2 | 4 |
| 40 | Active 2 upgrade choice | 5 |
| 45 | Specialisation 2: upgrade your first, or pick a new one | 5 |
| 50 | Active 3 | 6 |
| 55 | Skill passive 2 | 6 |
| 60 | Active 3 upgrade choice | 7 |
| 65 | Specialisation 3: whichever you didn't take at 45 | 7 |
| 70 | Combat passive 3 | 8 |
| 75 | **Capstone** | 8 |
| 80 | Active 4 | 9 |
| 85 | Skill passive 3 | 9 |
| 90 | Active 4 upgrade choice | 10 |
| 95 | Combat passive upgrade choice | 10 |
| 100 | **Capstone upgrade** | 10 |

- **Signature mechanic** stays separate at level 1 for now. Watch it against specialisations: specialisations may take over its role, tying it to fighting style rather than class.
- **Specialisations:** by level 65 every hero has two specialisations with the first one upgraded. The order (upgrade first, or second style first) is the player's choice at 45.
- Each active's upgrade choice comes 10 levels after it.
- Skill passives grow a little every level after they are gained. How much is decided later.
- A tactic slot unlocks every 10 levels from 20 to 90.

Decided by other things, not the ladder:

- **Reach and triangle class:** both set by the main-hand weapon.
- **Base cooldown reduction:** by attributes (haste).

### Base classes

One base class leans on each attribute.

| Attribute | Class | Concept |
| --- | --- | --- |
| Strength | **Squire** | The generic fighter/warrior. Focuses on weapons, mainly melee. |
| Dexterity | **Scout** | The elusive fighter: up close with nimble weapons, or launching arrows from the back. |
| Endurance | **Guard** | The generic tank: heavy armour, shields, soaking up threat and damage. |
| Intellect | **Initiate** | An initiate mage, learning the fundamentals of Arcane magic. |
| Awareness | **Acolyte** | A magic user learning the fundamentals of healing and aiding allies. |
| Charisma | **Songweaver** | Casts through instruments or singing: damage, heal, buff or debuff as the moment calls for. |

### Squire (agreed)

**Identity: the weapon master.** Fights with more weapon families than anyone, and switches weapons mid-fight to hit whatever the enemy is weak to.

**Level 1**

| Item | Draft |
| --- | --- |
| Main attribute | Strength |
| Class attribute weights | STR 100% |
| Bonus XP | Strength +25%, Endurance +10% |
| Allowed weapons | Swords, axes, bludgeons, polearms, knives (daggers), shields, **bows** (thrown weapons in those families included) |
| Allowed armour | Medium and heavy |
| Threat modifier | Normal. High Charisma raises it (a squire who stands out draws the eye). |
| Signature mechanic (agreed) | **Arsenal:** carries a second weapon set and can swap mid-fight. Swaps are set through tactics (for example "enemy weak to bludgeoning → swap to the mace"). |

**Ladder**

| Level | Reward | Draft |
| --- | --- | --- |
| 5 | Active 1 | **Power Strike:** a heavy blow for 150% weapon damage. |
| 10 | Specialisation 1 | Choose from: **offensive** Heavy Weapons, Duelist, Dual Wielder, Lancer, Sharpshooter, Thrower, Warleader; **defensive** Shielded, Defensive, Protection. |
| 15 | Active 1 upgrade (pick one) | **Crushing:** also wears down the target's armour for a while. **Swift:** shorter wind-up and cooldown. |
| 20 | Combat passive 1 | **Shoulder to Shoulder (aura):** allies attacking the same enemy as the Squire hit it harder. |
| 25 | Skill passive 1 | **Strong Back:** better woodcutting and mining yields, growing every level. |
| 30 | Active 2 | **Cleave:** hits the target and every enemy fighting the Squire up close for 80% weapon damage. |
| 35 | Combat passive 2 | **Battle-hardened:** the first hit each fight that would drop the Squire below half HP is halved. |
| 40 | Active 2 upgrade (pick one) | **Wide Arc:** hits every enemy. **Rending:** leaves a bleed. |
| 45 | Specialisation 2 | Upgrade the first, or pick a second from the same list. |
| 50 | Active 3 | **Second Wind:** the Squire recovers a chunk of HP. Long cooldown. |
| 55 | Skill passive 2 | **Weapon Care:** smithing goes faster, growing every level. |
| 60 | Active 3 upgrade (pick one) | **Rally:** also heals the party a little. **Fury:** the next three attacks come faster. |
| 65 | Specialisation 3 | Whichever wasn't taken at 45. |
| 70 | Combat passive 3 | **Weapon Master:** the first hit after swapping weapon sets always crits. |
| 75 | **Capstone** | **Master-at-Arms:** swaps are instant, and every swap unleashes a free Power Strike. |
| 80 | Active 4 | **Arsenal Strike:** strikes once with each weapon set in a single move, each with its own damage type. |
| 85 | Skill passive 3 | **Trailbreaker:** the expedition explores faster while the Squire is in it, growing every level. |
| 90 | Active 4 upgrade (pick one) | **Toppling:** ends with a knockdown. **Spread:** each strike hits a different enemy. |
| 95 | Combat passive upgrade (pick one) | **Shoulder to Shoulder:** allies also take less damage from that enemy. **Battle-hardened:** triggers twice per fight. **Weapon Master:** the swap crit also staggers. |
| 100 | **Capstone upgrade** | **Third Set:** carries a third weapon set. |

Tactic slots follow the standard schedule (2 at level 1, one more every 10 levels from 20 to 90).

**Skill strengths:** woodcutting, mining and smithing. (Strong Back covers woodcutting and mining; Weapon Care is smithing; Trailbreaker is exploring.)

### Scout (agreed)

**Identity: the hunter.** Elusive and precise, up close with nimble weapons or from the back with a bow. Picks out one enemy and takes it apart.

**Level 1**

| Item | Draft |
| --- | --- |
| Main attribute | Dexterity |
| Class attribute weights | DEX 100% |
| Bonus XP | Dexterity +25%, Awareness +10% |
| Allowed weapons | Knives, swords, bows, crossbows, launchers (thrown weapons in those families included) |
| Allowed armour | Light and medium |
| Threat modifier | Low. High Charisma lowers it further (charming, not threatening). |
| Signature mechanic | **Quarry:** each fight the Scout picks a quarry (chosen through tactics: weakest, caster, highest threat and so on). The Scout crits the quarry more often and reveals its weaknesses to the party. When the quarry dies, a new one is picked and the Scout's next attack comes at once. |

**Ladder**

| Level | Reward | Draft |
| --- | --- | --- |
| 5 | Active 1 | **Aimed Strike:** a precise attack that can't miss and always crits the quarry. |
| 10 | Specialisation 1 | **Offensive:** Duelist, Dual Wielder, Sharpshooter, Thrower, Ambusher, Unarmed (opens fist weapons). **Defensive:** Evasive. |
| 15 | Active 1 upgrade (pick one) | **Hamstring:** also slows the target. **Double Tap:** hits twice. |
| 20 | Combat passive 1 | **Slippery:** the first attack from each enemy that reaches the Scout misses. |
| 25 | Skill passive 1 | **Tracker:** better hunting yields, growing every level. |
| 30 | Active 2 | **Flurry:** three quick hits at 60% weapon damage, each on a different enemy if possible. |
| 35 | Combat passive 2 | **Quick Recovery:** after dodging, the Scout's next attack comes at once. |
| 40 | Active 2 upgrade (pick one) | **Envenomed:** each hit poisons. **Focused:** all three hits land on the quarry. |
| 45 | Specialisation 2 | Upgrade the first, or pick a second from the same list. |
| 50 | Active 3 | **Vanish:** drops all threat and can't be targeted for a moment. |
| 55 | Skill passive 2 | **Light Fingers:** better thieving, growing every level. |
| 60 | Active 3 upgrade (pick one) | **Blinding Smoke:** nearby enemies' accuracy drops. **Reposition:** the next attack after Vanish crits. |
| 65 | Specialisation 3 | Whichever wasn't taken at 45. |
| 70 | Combat passive 3 | **Hunter's Focus:** the first hit on each new quarry always crits. |
| 75 | **Capstone** | **Apex Predator:** the Scout keeps two quarries at once. |
| 80 | Active 4 | **Deadeye:** a single strike on the quarry that hits harder the lower its HP. |
| 85 | Skill passive 3 | **Keen Eye:** exploring finds more caches and hidden spots, growing every level. |
| 90 | Active 4 upgrade (pick one) | **Mark Spreads:** if Deadeye kills, the next quarry is picked instantly and takes the next hit as a crit. **Pinning:** Deadeye stuns the target. |
| 95 | Combat passive upgrade (pick one) | **Slippery:** works twice per enemy. **Quick Recovery:** the dodge also restores a little HP. **Hunter's Focus:** the crit also leaves a bleed. |
| 100 | **Capstone upgrade** | **Kill Chain:** killing a quarry refreshes all of the Scout's cooldowns. |

Tactic slots follow the standard schedule.

**Skill strengths:** hunting, thieving and exploring.

### Guard (agreed)

**Identity: the wall.** Heavy armour and shields, soaking up threat and damage so nobody else has to. Gets stronger the more it is hit.

**Level 1**

| Item | Draft |
| --- | --- |
| Main attribute | Endurance |
| Class attribute weights | END 60% / STR 40% |
| Bonus XP | Endurance +25%, Strength +10% |
| Allowed weapons | Swords, axes, bludgeons, polearms, shields (thrown weapons in those families included) |
| Allowed armour | Medium and heavy |
| Threat modifier | High. High Charisma raises it further. |
| Holding | Holds one extra melee attacker. |
| Signature mechanic | **Resolve:** hits taken and blocks build Resolve. Resolve slowly turns into a shield on the Guard, and the Guard's abilities can spend it for stronger effects. |

**Ladder**

| Level | Reward | Draft |
| --- | --- | --- |
| 5 | Active 1 | **Challenge:** forces one enemy to attack the Guard for a few seconds. |
| 10 | Specialisation 1 | **Defensive:** Shielded, Taunting, Protection, Defensive. **Offensive:** Heavy Weapons, Lancer, Warleader. |
| 15 | Active 1 upgrade (pick one) | **Bellow:** challenges every enemy. **Hook:** also drags a ranged enemy into melee. |
| 20 | Combat passive 1 | **Heavy Footing:** can't be knocked down or knocked back. |
| 25 | Skill passive 1 | **Builder:** faster construction, growing every level. |
| 30 | Active 2 | **Shield Bash:** stuns and interrupts the target. Without a shield it becomes a shoulder charge. |
| 35 | Combat passive 2 | **Shield Wall (aura):** allies take less damage while the Guard is holding at least one enemy. |
| 40 | Active 2 upgrade (pick one) | **Concussion:** longer stun. **Resolve Bash:** spends Resolve for bonus damage. |
| 45 | Specialisation 2 | Upgrade the first, or pick a second from the same list. |
| 50 | Active 3 | **Fortify:** takes far less damage for a few seconds. |
| 55 | Skill passive 2 | **Homestead:** better farming yields, growing every level. |
| 60 | Active 3 upgrade (pick one) | **Share the Load:** the party also takes less damage during Fortify. **Unbreakable:** can't drop below 1 HP during Fortify. |
| 65 | Specialisation 3 | Whichever wasn't taken at 45. |
| 70 | Combat passive 3 | **Vengeful:** when an ally drops, the Guard gains full Resolve and challenges every enemy. |
| 75 | **Capstone** | **Unbroken Line:** while the Guard stands, no melee enemy can slip past it to the back line. |
| 80 | Active 4 | **Guardian's Oath:** for a while, the Guard takes every hit aimed at the most-hurt ally. |
| 85 | Skill passive 3 | **Night Watch:** the expedition is ambushed less often, growing every level. |
| 90 | Active 4 upgrade (pick one) | **Retaliate:** hits taken during the Oath strike back at the attacker. **Oath of All:** covers the whole party, taking a share of each hit. |
| 95 | Combat passive upgrade (pick one) | **Heavy Footing:** also immune to stuns. **Shield Wall:** also cuts magic damage. **Vengeful:** also restores some of the Guard's HP. |
| 100 | **Capstone upgrade** | **Aegis:** the Guard's Resolve shield also covers the whole party at half strength. |

Tactic slots follow the standard schedule.

**Skill strengths:** construction, farming and exploring (safety).

### Initiate (agreed)

**Identity: the student of magic.** Learns how magic and enemies work, then turns that understanding into damage. Starts with force; turns force into whatever an enemy is weakest to.

**Level 1**

| Item | Draft |
| --- | --- |
| Main attribute | Intellect |
| Class attribute weights | INT 100% |
| Bonus XP | Intellect +25%, Awareness +10% |
| Allowed weapons | Staffs, implements (wands, orbs, spellbooks), knives |
| Allowed armour | Light |
| Threat modifier | Low. High Charisma raises it (a showy caster draws attention). |
| Signature mechanic | **Analysis:** the Initiate studies one enemy at a time. Once an enemy is analysed, the Initiate's force spells against it count as the element it is weakest to (if it has a weakness). Analysed enemies stay analysed for the fight. |

**Ladder**

| Level | Reward | Draft |
| --- | --- | --- |
| 5 | Active 1 | **Force Lance:** a strong single-target force spell. |
| 10 | Specialisation 1 | **Magic:** Fiery, Torrent, Grounded, Galed, Shadowed, Arcanist, Telekinesis (the Initiate's class-based specialisation). **Hybrid:** Spellblade (opens swords for runeblades). |
| 15 | Active 1 upgrade (pick one) | **Piercing:** passes through to a second enemy. **Quickened:** shorter cast time. |
| 20 | Combat passive 1 | **Composure:** spells can't be interrupted while no enemy is attacking the Initiate. |
| 25 | Skill passive 1 | **Ley Lines:** better siphoning yields, growing every level. |
| 30 | Active 2 | **Force Wave:** hits every enemy and interrupts casts. |
| 35 | Combat passive 2 | **Shared Insight (aura):** the party's magic against analysed enemies also uses their weakness. |
| 40 | Active 2 upgrade (pick one) | **Shockwave:** also knocks enemies down. **Lingering Field:** leaves a field that slows enemies. |
| 45 | Specialisation 2 | Upgrade the first, or pick a second from the same list. |
| 50 | Active 3 | **Barrier:** shields the ally under the most threat. |
| 55 | Skill passive 2 | **Enchanter:** better, faster enchanting, growing every level. |
| 60 | Active 3 upgrade (pick one) | **Reflective:** the barrier sends some magic damage back. **Widened:** a smaller barrier on every ally. |
| 65 | Specialisation 3 | Whichever wasn't taken at 45. |
| 70 | Combat passive 3 | **Counterspell:** the first enemy spell each fight is cancelled. |
| 75 | **Capstone** | **Grand Analysis:** every enemy is analysed the moment a fight starts. |
| 80 | Active 4 | **Disintegrate:** a slow, huge force beam on one target. |
| 85 | Skill passive 3 | **Antiquarian:** archeology turns up more, growing every level. |
| 90 | Active 4 upgrade (pick one) | **Chain:** the beam jumps to more enemies. **Annihilate:** ignores all resistances and shields. |
| 95 | Combat passive upgrade (pick one) | **Composure:** spells can never be interrupted. **Shared Insight:** also applies to the party's physical hits. **Counterspell:** cancels one enemy spell every so often, not just the first. |
| 100 | **Capstone upgrade** | **Perfect Understanding:** weaknesses the Initiate exploits take triple damage instead of double. |

Tactic slots follow the standard schedule.

**Skill strengths:** siphoning, enchanting and archeology.

### Acolyte (agreed)

**Identity: the reader of signs.** A healer who keeps the party alive by seeing harm coming before it lands.

**Level 1**

| Item | Draft |
| --- | --- |
| Main attribute | Awareness |
| Class attribute weights | AWA 100% |
| Bonus XP | Awareness +25%, Charisma +10% |
| Allowed weapons | Staffs, implements (wands, orbs, spellbooks, holy symbols), bludgeons |
| Allowed armour | Light and medium |
| Threat modifier | Low (healing still raises it). High Charisma lowers it (a calming presence). |
| Signature mechanic | **Omens:** the Acolyte reads the fight. When an enemy starts a big attack or ability, the Acolyte may see it coming and shield its target before it lands. The chance grows as the Acolyte levels. |

**Ladder**

| Level | Reward | Draft |
| --- | --- | --- |
| 5 | Active 1 | **Mend:** heals the most-hurt ally. |
| 10 | Specialisation 1 | **Healing and support:** Mending, Radiant, Torrent, Grounded. **Defensive:** Protection. **Hybrid:** Spellblade (ceremonial mace). |
| 15 | Active 1 upgrade (pick one) | **Renew:** also leaves regeneration. **Swift Mend:** shorter cast time. |
| 20 | Combat passive 1 | **Triage:** heals on allies below a quarter of their HP are instant. |
| 25 | Skill passive 1 | **Herbalist:** better foraging yields, growing every level. |
| 30 | Active 2 | **Ward:** shields an ally. |
| 35 | Combat passive 2 | **Blessed Presence (aura):** the party slowly regains HP during fights. |
| 40 | Active 2 upgrade (pick one) | **Lasting Ward:** the shield lasts longer. **Cleansing Ward:** also removes a debuff. |
| 45 | Specialisation 2 | Upgrade the first, or pick a second from the same list. |
| 50 | Active 3 | **Smite:** a force spell that heals the most-hurt ally for part of the damage dealt. |
| 55 | Skill passive 2 | **Stargazer:** faster astrology, growing every level. |
| 60 | Active 3 upgrade (pick one) | **Judgement:** also stuns. **Absolution:** heals for all of the damage dealt. |
| 65 | Specialisation 3 | Whichever wasn't taken at 45. |
| 70 | Combat passive 3 | **Guardian Spirit:** once per fight, an ally who would drop is kept at 1 HP. |
| 75 | **Capstone** | **Prophet:** Omens always trigger. |
| 80 | Active 4 | **Prayer of Healing:** heals the whole party. |
| 85 | Skill passive 3 | **Field Medic:** the expedition recovers faster when resting, growing every level. |
| 90 | Active 4 upgrade (pick one) | **Sheltering Prayer:** also shields the party. **Resurgence:** also revives one downed ally. |
| 95 | Combat passive upgrade (pick one) | **Triage:** works below half HP. **Blessed Presence:** also clears a debuff every so often. **Guardian Spirit:** works twice per fight. |
| 100 | **Capstone upgrade** | **Divine Foresight:** Omen shields also turn the blocked attack back on the attacker. |

Tactic slots follow the standard schedule.

**Skill strengths:** foraging, astrology and exploring (recovery).

### Songweaver (agreed)

**Identity: the performer.** Casts through instruments and song, changing the tune to whatever the moment calls for: damage, healing, buffs or debuffs.

**Level 1**

| Item | Draft |
| --- | --- |
| Main attribute | Charisma |
| Class attribute weights | CHA 100% |
| Bonus XP | Charisma +25%, Dexterity +10% |
| Allowed weapons | Implements (instruments, wands, holy symbols), knives, swords |
| Allowed armour | Light and medium |
| Threat modifier | Normal. High Charisma raises it (the performer is the centre of attention). |
| Signature mechanic | **Repertoire:** always plays one song, a party-wide aura. Tactics choose which song fits the moment. Starts with two: **Song of Valour** (the party hits harder) and **Song of Rest** (the party slowly heals). Switching songs takes a short pause. |

**Ladder**

| Level | Reward | Draft |
| --- | --- | --- |
| 5 | Active 1 | **Discord:** a blast of sound (force) that interrupts the target. |
| 10 | Specialisation 1 | **Unique:** Battle Hymns, Lullabies, Dirges, Ballads. **Shared:** Warleader, Spellblade (kris, rapier). |
| 15 | Active 1 upgrade (pick one) | **Resonance:** hits every enemy. **Dissonance:** also silences the target. |
| 20 | Combat passive 1 | **Crescendo:** songs grow stronger the longer they play; switching resets it. |
| 25 | Skill passive 1 | **Hearth Songs:** better cooking, growing every level. |
| 30 | Active 2 | **Rousing Chorus:** the party's next attacks come faster. |
| 35 | Combat passive 2 | **Third Song:** learns **Song of Dread** (enemies deal less damage). |
| 40 | Active 2 upgrade (pick one) | **Heroic:** also heals the party a little. **Rallying:** also removes a debuff from each ally. |
| 45 | Specialisation 2 | Upgrade the first, or pick a second from the same list. |
| 50 | Active 3 | **Lullaby:** puts an enemy to sleep until something hits it. |
| 55 | Skill passive 2 | **Animal Calls:** better husbandry, growing every level. |
| 60 | Active 3 upgrade (pick one) | **Mass Lullaby:** puts several enemies to sleep. **Nightmare:** enemies wake up afraid. |
| 65 | Specialisation 3 | Whichever wasn't taken at 45. |
| 70 | Combat passive 3 | **Captivating:** the first enemy to target the Songweaver each fight is charmed and attacks another enemy for a moment. |
| 75 | **Capstone** | **Duet:** plays two songs at once. |
| 80 | Active 4 | **Grand Finale:** ends the current song with a big burst of its effect (Valour: a party damage surge; Rest: a big heal; Dread: enemies are weakened). |
| 85 | Skill passive 3 | **Campfire Tales:** resting at camp also gives the party a little class XP, growing every level. |
| 90 | Active 4 upgrade (pick one) | **Encore:** the song restarts at full Crescendo. **Standing Ovation:** shortens every ally's cooldowns. |
| 95 | Combat passive upgrade (pick one) | **Crescendo:** builds twice as fast. **Third Song:** Dread also slows enemies. **Captivating:** works on the first two enemies. |
| 100 | **Capstone upgrade** | **Symphony:** plays all of its songs at once. |

Tactic slots follow the standard schedule.

**Skill strengths:** cooking, husbandry and camp rest.

**Unique Songweaver specialisations (draft):**

| Specialisation | What changes how they fight | Upgrade idea |
| --- | --- | --- |
| Battle Hymns | Allies' crits give them a short burst of haste while a song plays. | When Crescendo peaks, every ally's next attack is instant. |
| Lullabies | Every song also lulls: enemies sometimes skip attacks. | The hit that wakes a sleeping enemy deals extra damage. |
| Dirges | Every song also deals force damage over time to every enemy. | Enemies killed during a dirge frighten the others, lowering their damage. |
| Ballads | Every song also heals the party over time, growing with Crescendo. | Once per fight, the ballad revives an ally who drops. |

### Specialisations

- A **class ladder feature**: at **class level 10**, the hero picks a specialisation.
- Specialisations follow **fighting style** (for example weapon and shield, bow, dual wielding, a type of magic) and make the hero better at the style they pick.
- Two per class, maybe three if it makes sense.
- A specialisation can expand allowed gear. It does not set the triangle class.

### Class changes and rebirth

- A hero's class is **fixed until rebirth**.
- The starting party begins in base classes.
- After a rebirth, a hero can change class based on their **attribute mastery** scores. Example: a hero who starts as an Acolyte (Awareness) and builds Endurance mastery to a set point could become a Paladin or War Priest.

---

## Specialisations: in progress

### Settled

- **Mostly a shared list** of fighting styles. Some classes also get **unique specialisations** (the Songweaver is the clearest case; Telekinesis is probably class-based too).
- **No stacking numbers on numbers.** A specialisation should feel like the hero *picks a way of fighting*, not like a stat bonus.
- **Magic elements:** earth, water, air, fire, light, dark and psychic. Other magic damage falls into one of these (lightning is air, frost is water, and so on).
- Specialisations are purely about playstyle; the weapon sets the triangle class.
- Classes can offer **a wide choice** of specialisations (the Squire draft has ten). Whether the second specialisation can be upgraded: decided later.

### The styles

| Specialisation | Focus |
| --- | --- |
| **Duelist** | A melee weapon in one hand, nothing in the off hand |
| **Dual Wielder** | Melee weapons in both hands |
| **Heavy Weapons** | Two-handed melee weapons |
| **Sharpshooter** | Ranged weapons |
| **Thrower** | Thrown weapons |
| **Unarmed** | Fist weapons or unarmed fighting |
| **Shielded** | A shield in the off hand |
| **Taunting** | Redirecting threat to themselves |
| **Protection** | Protecting others from being hit (may overlap with Taunting) |
| **Defensive** | Shrugging off hits |
| **Fiery** | Fire magic |
| **Torrent** | Water magic |
| **Grounded** | Earth magic |
| **Galed** | Air magic |
| **Radiant** | Light magic |
| **Shadowed** | Dark magic |
| **Telekinesis** | Psychic magic (probably class-based) |
| **Evasive** | Dodging hits |
| **Mending** | Pure healing |
| **Lancer** | Polearm reach: controls the space around allies |
| **Spellblade** | Fighting and casting together (caster melee weapons) |
| **Ambusher** | Striking unseen, low threat |
| **Warleader** | Leading the party with auras and orders |
| **Arcanist** | Pure force magic |

### Mechanics

Each specialisation gives **one rule that changes how the hero fights**. The upgrade **adds a new effect to that rule**, not a bigger number. (Agreed.)

| Specialisation | What changes how they fight | Upgrade idea |
| --- | --- | --- |
| Duelist | Parries melee attacks and strikes back. Locks onto one enemy at a time (dueling status). | The locked enemy can only attack the duelist. |
| Dual Wielder | The off-hand strikes separately after the main hand; each hand trains its own weapon's attributes. | Every few hits becomes a flurry that hits twice and leaves a bleed. |
| Heavy Weapons | Hits cleave into a second enemy and stagger, interrupting casts. | Big hits break armour for the rest of the party. |
| Sharpshooter | Can pick any target; held enemies can't screen their back line from it. | A pinning shot stops an enemy slipping past your melee. |
| Thrower | Ranged attacks with no penalty up close; throws bounce to a second enemy. | More bounces, or a throw knocks an enemy down. |
| Unarmed | Fast hits that build a combo, released as a finisher. | The finisher stuns. |
| Shielded | Blocks hits completely; shield bash interrupts. Holds one extra attacker. | Blocking stuns or reflects. |
| Taunting | Makes enemies want you: taunts force targeting and draw much more threat. | Taunted enemies deal less damage. |
| Protection | Gets between enemies and allies: steps in to take hits meant for an ally (especially the Protect order's target), without pulling threat. Holds more attackers. | Intercepted hits are softened, or set up a counter. |
| Defensive | Survives the hits that land: any single hit over a share of max HP is cut down. A second wind once per fight. | A last stand: can't drop below 1 HP for a moment, once per fight. |
| Fiery | Burns that keep damaging and spread when the target dies. | Burning enemies explode. |
| Torrent | Frost slows enemy attacks and casts; water cleanses allies. | Enough slow freezes the enemy for a moment. |
| Grounded | Stone shields on allies, and knockdowns. | Tremors stagger every enemy. |
| Galed | Lightning chains between enemies; gusts interrupt. | More chains, plus a party speed boost. |
| Radiant | Heals and smites; cleanses debuffs. | Overhealing becomes shields. |
| Shadowed | Drains life and lays curses. Fear is a mental debuff (resisted by tenacity's Charisma half). | Curses spread to nearby enemies. |
| Telekinesis | Control: shoves enemies out of holds, confuses them into hitting each other, toys with threat. | Briefly takes over an enemy's mind. |
| Evasive | Each dodge sets up a quick counter-attack; hard to pin, so it draws less threat. | Several dodges in a row guarantee a crit. |
| Mending | Heals leave lingering regeneration; can revive a downed ally once per fight. | Heals also remove a debuff. |
| Lancer | attacks enemies engaging any ally; enemies slipping past to the back line take a hit first. | Enemies it hits can't switch targets for a moment. |
| Spellblade | each melee hit shortens the next spell's cast time; each spell makes the next melee hit add force damage. | Every few hits release a spell through the weapon without using its cooldown. |
| Ambusher | starts each fight hidden (can't be targeted) until its first attack, which always crits. | After a kill, slips back into hiding for a moment. |
| Warleader | the active party order also gives an aura (for example, under Focus target the party hits the focus harder; under Protect the protected ally takes less damage). | Enemy deaths shorten the party's cooldowns. |
| Arcanist | force spells can't be resisted (even by all-magic resistance) or blocked. | Every few spells, the next one hits every enemy. |

The four defensive styles are separated as: **Taunting** makes enemies want you; **Protection** gets between enemies and allies; **Shielded** stops hits outright; **Defensive** survives the hits that land.

### Damage tags

- Magic attacks go against magic resistance as usual. No separate rating per element.
- **Damage types:**
  - **Physical:** bludgeoning, piercing, slashing (D&D-style).
  - **Magical:** force (neutral; the default for casting weapons), earth, water, air, fire, light, dark, psychic.
- Combatants can carry simple tags per damage type, applied **after** the normal damage calculation:
  - **Resistant:** half damage.
  - **Immune:** no damage.
  - **Weak:** double damage.
  - **No tag:** normal damage.
- Example: a skeleton is resistant to piercing, neutral to slashing and weak to bludgeoning.
- **Heroes get tags too**, mainly through class or specialisation upgrades (and gear).
- **Category tags:** a combatant can also resist or be immune to **all magical damage** (the only way force is resisted).
- **Two damage types on one attack** (for example a flaming sword): the hit is split **half and half**, each half checked against its own tag. For now.
- **Tags stack with the triangle modifier** by multiplying: weak and favoured = 2 × 1.15 = 2.3× damage. (Like a double weakness in Pokémon.)

---

## Skills: in progress

Every skill feeds an attribute (attributes grow by use). Cap 100 for experience and mastery.

### Skill template: settled so far

- **Levels unlock, nothing else.** A gathering skill's level unlocks its next resource. A crafting skill's level unlocks more recipes. Levels don't make a skill faster or better (for now).
- **Attributes don't help skills.** Attributes already do a lot. If skills get bonuses later, they could come from the skill's own level or mastery instead.
- **Each skill has its own tab** (woodcutting in one, woodworking in another).
- **One skill at a time.** A hero works one skill at a time.
- **Gathering feeds crafting.** Woodcutting logs go to woodworking; hunting gives animal parts for leatherworking and a few other skills. Each skill's inputs and outputs are defined when we go over it.
- **Plan first, build later.** All skills are planned before building; the build can come in batches.
- **Exploring opens gathering.**
  - **Exploring takes the whole party** (every unlocked hero). The party either explores together or each hero works an idle gathering or crafting skill. Clicking Explore pulls every hero out of whatever they're doing. When exploring ends, the party rests at camp; nobody goes back to their old job on their own.
  - **Rested experience** (like WoW): a pool that drains.
    - Every 10 minutes a hero rests at camp with full HP, they gain 1% rested, up to 50%.
    - Only resting builds it. Gathering, crafting and other idle skills don't count.
    - While a hero has rested, all their experience is earned at 1.5×, and the extra comes out of the pool until it runs out.
    - 1% rested = 1% of the XP the hero needs for their next class level. Bonus XP from any source (class, attribute or skill) drains it.
  - Exploring runs on a timer. When the timer runs down, a random event from that area happens. (This is part of the exploring design, which is still to come.)
  - In a gathering event, the hero with the highest level in that skill does the gathering. It gives skill XP and resources, as long as someone in the party has the level. If nobody does, the event is skipped and the log says no one is skilled enough.
  - Each resource has to be gathered through exploring a set number of times before it unlocks for idle gathering in its skill's tab: **10 times at tier 1, plus 5 per tier after that** (the resource's own tier: oak 1, pine 2, willow 3, ghostwood 4 → 10, 15, 20, 25). Gathers by any hero count for the whole party.
  - Exploring feeds almost everything, but nobody has to wait for exploring to turn up enough of an item to craft with.
- **The tab lists resources, not spots.** Idle gathering is a little faster than gathering while exploring. A hero needs the resource's level to gather it idly.
- **Skill XP has its own curve.** Skills level faster than attributes, because everything feeds into attributes. Gathering levels slower than crafting, since crafting is already held back by the resources it needs.
- **Crafting repeats one recipe.** A crafter picks a recipe and keeps making it. A queue may come later, once we see how this plays.
- **Every hero works on their own.** Two heroes can chop the same tree, different trees, or one can chop while the other mines. There are no group bonuses. Speed comes only from tools and stations.
- **Tools:**
  - A hero can gather without one.
  - Tools are upgrades, not items. Once a tool is built, everyone doing that skill uses it.
  - They only speed up idle gathering. Gathering while exploring always takes the normal time.
- **Crafting stations:** one per crafting skill. Upgrading a station speeds up its craft.
- **Construction** builds and upgrades both tools and stations, using materials. Camp upgrades move to construction too; that waits until we design construction.
- **Skill XP trains the skill's attribute** with a share of it: small for gathering, a bit more for crafting. Exact shares set later.
- **Planning order:** tier 1 of every skill first, starting with woodcutting; later tiers after that.
- **Tiers:** a new tier every 10 levels (tier 1 from level 1, tier 2 from 11, and so on). How many tiers there are is open.
- **Each tier has a main resource and a rarer find.**
- **Refining is done by the crafting skills.** Some recipes take raw resources (a handle takes a log); others need refined ones (construction mostly uses planks).
- **Tools:**
  - Every gathering skill starts with no tool.
  - Tools are upgraded tier by tier with materials of that tier. Axes take metal for the head and wood for the handle.
  - Each tool tier makes idle gathering faster, reaching +25% at tier 10.
- **Two tabs, Gathering and Crafting.** Each opens into a list of its skills, and each skill has its own page. Astrology goes under Gathering.

### Woodcutting (in progress)

**Tier 1: Oak** (level 1, Whispering Woods)
- Main resource: **Oak Log**.
- Rarer find: **Bird's Nest**, opened like a chest. It gives seeds for farming (later), with a rare egg for cooking (later).

**Skill list (from the user):**

- **Gathering:** woodcutting, mining, foraging, fishing, siphoning (drawing magic out of the world), hunting, thieving, archeology, salvaging, farming, husbandry.
- **Crafting:** cooking, woodworking, leatherworking, smithing, tailoring, alchemy, jewelcrafting, engineering, enchanting, construction.
- **Other:** astrology (studying the planets and constellations), exploring.

**Attribute for each skill** (one each for now; the backup is a possible second attribute if we ever let skills feed two):

| Skill | Attribute | Backup |
| --- | --- | --- |
| Woodcutting | Strength | Endurance |
| Mining | Strength | Endurance |
| Smithing | Strength | Endurance |
| Salvaging | Strength | Dexterity |
| Thieving | Dexterity | Awareness |
| Woodworking | Dexterity | Strength |
| Leatherworking | Dexterity | Strength |
| Tailoring | Dexterity | Charisma |
| Fishing | Endurance | Awareness |
| Farming | Endurance | Strength |
| Construction | Endurance | Strength |
| Siphoning | Intellect | Awareness |
| Alchemy | Intellect | Awareness |
| Engineering | Intellect | Dexterity |
| Enchanting | Intellect | Charisma |
| Archeology | Intellect | Awareness |
| Foraging | Awareness | Endurance |
| Hunting | Awareness | Dexterity |
| Exploring | Awareness | Endurance |
| Jewelcrafting | Awareness | Dexterity |
| Astrology | Awareness | Intellect |
| Husbandry | Charisma | Endurance |
| Cooking | Charisma | Awareness |

--- | --- |
| Strength | Woodcutting, mining, smithing, salvaging |
| Dexterity | Thieving, woodworking, leatherworking, tailoring |
| Endurance | Fishing, farming, construction |
| Intellect | Siphoning, alchemy, engineering, enchanting, archeology |
| Awareness | Foraging, hunting, exploring, jewelcrafting, astrology |
| Charisma | Husbandry, cooking |

---

## Weapons and armour: in progress

### Tiers and requirements

- Weapons (and armour) come in **tiers**. Most, if not all, have an **attribute threshold** that climbs with tier, so a low-level hero can't equip the strongest gear until their attributes are up to it.

### Weapon families

Weapons come in **families**. **Each weapon sets everything itself** (attribute weights, damage, damage type, speed, reach, handedness); the family groups them (a shortsword and a rapier are both swords).

| Family | Notes |
| --- | --- |
| Swords | |
| Knives | Includes throwing knives |
| Axes | Includes throwing axes |
| Bludgeons | |
| Polearms | Includes javelins |
| Fist weapons | For unarmed / fist fighting |
| Shields | Off hand |
| Bows | |
| Crossbows | |
| Launchers | Slings and blowguns. Firearms maybe later (leaning no for now) |
| Staffs | |
| Implements | Wands, orbs, spellbooks, holy symbols, **instruments** and so on |

- **Thrown weapons** are not a family: they sit in the family they belong to (throwing knives are knives, javelins are polearms).
- **Family mastery:** each hero has a mastery track for each weapon family. It grants bonuses that **last through rebirth**. Bonuses designed in the mastery pass.
- **Weapon batches:** the user drafts the weapons in each family, **one family at a time**. Claude then writes stats for them and suggests a few that may be missing.
- **Weapon stat sheet** (draft fields): family, handedness, reach, damage type(s), base damage, attack speed, attribute weights, thrown or not, and a trait that makes it play differently.

### Swords (agreed)

Relative values for now; exact numbers get tuned in playtesting. Weights are Strength / Dexterity.

| Sword | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Shortsword | One | Piercing | Low | Fast | STR 40 / DEX 60 (100%) | **Light:** strikes at full speed in the off hand. |
| Longsword | One or two, **versatile** | Slashing | Medium | Normal | One hand: STR 60 / DEX 40 (100%). Two hands: STR 80 / DEX 40 (120%), a little slower. | **Measured:** every few swings can't be dodged. |
| Broadsword | One | Slashing | High for one hand | Slow | STR 90 / DEX 20 (110%) | **Wide blade:** its hits can't be parried. |
| Greatsword | Two | Slashing | High | Slow | STR 100 / DEX 30 (130%) | **Sweep:** every third swing hits all enemies engaging the wielder. |
| Rapier | One | Piercing | Low–medium | Fast | STR 20 / DEX 80 (100%) | **Precise:** its crits ignore armour. |
| Sabre | One | Slashing | Low–medium | Fast | STR 30 / DEX 70 (100%) | **Bleeding cuts:** hits can leave a bleed. |
| Estoc | Two | Piercing | Medium–high | Slow | STR 70 / DEX 50 (120%) | **Armour-breaker:** ignores the armour of heavy-armoured targets. |
| Runeblade | One | Half slashing, half force | Medium | Normal | STR 40 / INT 60 (100%) | **Spell-channel:** each hit shortens the wielder's spell cooldowns a little. |

- **Versatile** is a weapon property (like thrown and common), not a trait. Versatile weapons have a grip toggle so the player picks the grip. Two-handed counts for Heavy Weapons; one-handed with an empty off hand counts for Duelist.
- Runeblade: the slashing half goes against armour, the magic half against magic resistance.

### Knives (agreed)

| Knife | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Dagger | One, **common** | Piercing | Low | Fast | STR 20 / DEX 80 (100%) | **Opportunist:** more likely to crit against enemies fighting someone else. |
| Throwing knife | One, thrown (ranged) | Piercing | Low | Very fast | STR 10 / DEX 90 (100%) | **Fan of knives:** every few throws hits every enemy. |
| Stiletto | One | Piercing | Low | Fast | STR 10 / DEX 90 (100%) | **Coup de grâce:** always crits enemies below a quarter of their HP. |
| Sword breaker | Off hand only | Piercing | Low | Normal | STR 30 / DEX 70 (100%) | **Catch blade:** can catch an enemy's melee weapon, weakening their attacks for a few seconds. |
| Kris | One | Half piercing, half force | Low | Normal | DEX 30 / CHA 70 (100%), also adds spell power | **Ritual mark:** hits mark the enemy; the wielder's spells crit marked enemies. |
| Kukri | One | Slashing | Low–medium | Normal | STR 50 / DEX 50 (100%) | **Hamstring:** hits slow the enemy's attacks for a moment. |
| Karambit | One | Slashing | Low | Fast | STR 20 / DEX 80 (100%) | **Rending crits:** crits leave a bleed. |
| Darts | One, thrown (ranged) | Piercing | Very low | Very fast | STR 10 / DEX 90 (100%) | **Poisoned tips:** hits poison the target, damaging it over time (stacks). |
| Sickle | One | Half slashing, half force | Low | Normal | DEX 30 / AWA 70 (100%), also adds spell power | **Reaping arc:** hits heal the wielder's most-hurt ally a little. |
| Ritual blade | One | Half piercing, half force | Low | Normal | DEX 30 / INT 70 (100%), also adds spell power | **Unravel:** hits strip the enemy's magic resistance for a moment. |

- **Weapons and tools stay separate.** No weapon doubles as a gathering tool.
- Caster knives: kris (Charisma, pacts), sickle (Awareness, primal), ritual blade (Intellect, arcane).
- Poison from darts deals the dart's damage type (piercing) over time; no new damage type.

### Axes (agreed)

| Axe | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Handaxe | One | Slashing | Low–medium | Normal | STR 60 / DEX 40 (100%) | **Notch:** repeated hits on the same target wear its armour down; resets when switching target. |
| Throwing axe | One, thrown (ranged) | Slashing | Medium | Slow | STR 70 / DEX 50 (120%) | **Tomahawk:** thrown hits stagger, interrupting casts. |
| Bearded axe | One | Slashing | Medium | Normal | STR 70 / DEX 30 (100%) | **Hook:** drags a shield aside; the next hit on that enemy can't be blocked. |
| Battleaxe | One or two, **versatile** | Slashing | Medium–high | Slow | One hand: STR 80 / DEX 20 (100%). Two hands: STR 100 / DEX 20 (120%), a little slower. | **Cleave-through:** a kill carries leftover damage into the next enemy. |
| Greataxe | Two | Slashing | Very high | Very slow | STR 120 / DEX 20 (140%) | **Rampage:** killing an enemy makes the next swing come at once. |
| Double axe | Two | Slashing | Medium per strike | Slow | STR 100 / DEX 30 (130%) | **Twin blades:** every swing strikes twice at reduced damage. |
| War pick | One | Piercing | Medium | Normal | STR 80 / DEX 20 (100%) | **Puncture:** hits on armoured enemies leave a bleed that ignores armour. |
| Totem axe | One | Half slashing, half force | Low–medium | Normal | STR 30 / AWA 70 (100%), also adds spell power | **Ancestral call:** every few hits, the party gets a short burst of haste. |


### Bludgeons (agreed)

| Bludgeon | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Club | One, **common** | Bludgeoning | Low | Normal | STR 60 / DEX 40 (100%) | **Clobber:** hits on stunned or knocked-down enemies deal double damage. |
| Light hammer | One, melee or thrown | Bludgeoning | Low | Fast | STR 50 / DEX 50 (100%) | **Hurl:** thrown when no enemy is in reach. |
| Mace | One | Bludgeoning | Medium | Normal | STR 70 / DEX 30 (100%) | **Concussive:** crits stun briefly. |
| Ceremonial mace | One | Half bludgeoning, half force | Low–medium | Normal | STR 30 / AWA 70 (100%), also adds spell power | **Blessing:** hits give the wielder's most-hurt ally a small shield. |
| Sceptre | One | Half bludgeoning, half force | Low–medium | Normal | STR 30 / CHA 70 (100%), also adds spell power | **Edict:** every few hits, the enemy struck can't use abilities for a moment. |
| Nunchaku | One | Bludgeoning | Low | Very fast | STR 30 / DEX 70 (100%) | **Momentum:** each hit in a row comes a little faster; resets when the wielder is hit. |
| Flail | One | Bludgeoning | Medium | Normal | STR 70 / DEX 30 (100%) | **Over the guard:** can't be blocked by shields. |
| Morningstar | One | Bludgeoning or piercing | Medium | Normal | STR 70 / DEX 30 (100%) | **Spiked head:** each hit uses whichever of its two types the target is weaker to. |
| Warhammer | One | Bludgeoning | Medium–high | Slow | STR 90 / DEX 20 (110%) | **Ringing blow:** hits daze, lowering the enemy's accuracy briefly. |
| Bo staff | Two | Bludgeoning | Low | Fast | STR 40 / DEX 70 (110%) | **Deflect:** knocks aside some thrown and ranged attacks. |
| Meteor hammer | Two | Bludgeoning | Medium | Normal | STR 50 / DEX 60 (110%) | **Whirling reach:** can strike any enemy, not only those engaging the wielder. |
| Great club | Two | Bludgeoning | High | Slow | STR 110 / DEX 10 (120%) | **Shove:** hits knock the enemy back, breaking its hold on an ally. |
| Maul | Two | Bludgeoning | Very high | Very slow | STR 120 / DEX 10 (130%) | **Earthshaker:** every few swings knocks down every enemy engaging the wielder. |

- **Common** is a weapon property (like thrown), not a trait: every class can use common weapons regardless of gear limits. Club and dagger so far; more may get it.
- **Morningstar rule:** uses whichever of its two types the target is weaker to, instead of splitting the hit. The halberd uses it too.
- **Holy pair:** ceremonial mace (Awareness, reading the signs) and sceptre (Charisma, communing).
- Bo staff stays in bludgeons; the staffs family is for magic staves.

### Polearms (agreed)

| Polearm | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Spear | One or two, **versatile** | Piercing | Medium | Normal | One hand: STR 50 / DEX 50 (100%). Two hands: STR 60 / DEX 60 (120%). | **Reach:** can attack enemies engaging any ally, not only its own attackers. |
| Javelin | One, thrown (ranged) | Piercing | Medium | Slow | STR 60 / DEX 60 (120%) | **Pin:** hits stop the enemy switching targets for a moment. |
| Trident | One | Piercing | Medium | Normal | STR 50 / DEX 50 (100%) | **Skewer:** double damage against slowed enemies. |
| Glaive | Two | Slashing | Medium–high | Normal | STR 70 / DEX 50 (120%) | **Long sweep:** each hit also strikes one enemy engaging an ally. |
| Scythe | Two | Slashing | High | Slow | STR 70 / DEX 50 (120%) | **Reap:** kills restore some of the wielder's HP. |
| Pike | Two | Piercing | High | Slow | STR 80 / DEX 40 (120%) | **Wall of points:** holds one extra melee attacker. |
| Halberd | Two | Slashing or piercing (whichever hurts more) | High | Slow | STR 100 / DEX 30 (130%) | **Hook and pull:** drags a ranged enemy into melee with the wielder. |
| Gonfalon | Two | Piercing | Low–medium | Slow | STR 30 / CHA 80 (110%) | **Rallying standard (aura):** debuffs on allies wear off faster. |

- The gonfalon is a holy banner. Its aura is not tied to morale.

### Fist weapons (agreed)

Each fist weapon is a **pair worn on both hands** (one item).

| Fist weapon | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Hand wraps | Both (pair), **common** | Bludgeoning | Very low | Very fast | STR 40 / DEX 60 (100%) | **Flow:** every fourth hit strikes twice. |
| Brass knuckles | Both (pair) | Bludgeoning | Low | Fast | STR 70 / DEX 30 (100%) | **Haymaker:** crits knock the enemy down. |
| Cestus | Both (pair) | Bludgeoning | Low–medium | Normal | STR 60 / DEX 40 (100%) | **Guarded fists:** blocks some melee hits, like a small shield. |
| Claws | Both (pair) | Slashing | Low | Very fast | STR 20 / DEX 80 (100%) | **Frenzy:** attacks come faster while the wielder is below half HP. |
| Katar | Both (pair) | Piercing | Low–medium | Fast | STR 40 / DEX 60 (100%) | **Split blade:** crits strike twice. |
| Spiked gauntlets | Both (pair) | Bludgeoning or piercing (whichever hurts more) | Low–medium | Normal | STR 60 / DEX 40 (100%) | **Spiked guard:** enemies that hit the wielder in melee take a little damage back. |


### Shields (agreed)

Shields go in the off hand only. Extra stats: **block chance** (how often a hit is blocked), **block strength** (how much of a blocked hit is stopped), and a **penalty** for heavy shields. Weights set what blocking trains.

- Shields block **physical** attacks only, unless a trait says otherwise. Higher-tier magic-blocking shields can come later.
- Shields don't attack on their own. **Shield bash is a class ability.**
- The Shielded specialisation turns blocks into full blocks (see Specialisations).

| Shield | Block chance | Block strength | Penalty | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- |
| Buckler | Medium | Low | None | DEX 60 / END 40 (100%) | **Counter-guard:** after a block, the wielder's next attack comes at once. |
| Round shield | Medium | Medium | None | STR 40 / END 60 (100%) | **Bash back:** blocks can stagger the attacker. |
| Kite shield | Medium–high | Medium–high | Slightly lower evasion | STR 30 / END 70 (100%) | **Spellward:** can also block magical attacks. |
| Tower shield | High | High | Slower attacks, lower evasion | STR 40 / END 80 (120%) | **Bulwark:** holds one extra melee attacker. |
| Spiked shield | Medium | Low–medium | None | STR 60 / END 40 (100%) | **Barbed block:** blocks deal piercing damage back to the attacker. |


### Bows (agreed)

| Bow | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Shortbow | Two, ranged | Piercing | Low | Fast | STR 20 / DEX 80 (100%) | **Rapid shot:** every few shots fires two arrows. |
| Recurve bow | Two, ranged | Piercing | Medium | Fast | STR 30 / DEX 70 (100%) | **Steady aim:** can't miss enemies that are attacking someone else. |
| Composite bow | Two, ranged | Piercing | Medium–high | Normal | STR 40 / DEX 70 (110%) | **Penetrating:** shots pass through and hit a second enemy. |
| Longbow | Two, ranged | Piercing | High | Slow | STR 50 / DEX 70 (120%) | **Opening volley:** the first shot of each fight always crits. |
| Greatbow | Two, ranged | Piercing | Very high | Very slow | STR 80 / DEX 50 (130%) | **Knockdown:** hits knock the enemy down. |

- **Ammunition (hybrid):** bows shoot ordinary arrows for free (piercing). **Special arrows** are tracked by quantity and can add magic damage, debuffs or conditions.
  - Special arrows are **fired through tactics** (for example "fire arrows: enemy is weak to fire"). No quiver or ammo slot.
  - Special ammo is **crafted and found as loot**.
  - **Crossbows** get special bolts the same way. **Launchers** may get one or two special ammo types; bows stay the main special-ammo weapon.

### Crossbows (agreed)

Family idea: crossbows have **high base damage but low attribute scaling (under 100%)**, and slow reloads. Strong early and easy for anyone to use; bows overtake them as attributes grow.

| Crossbow | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Hand crossbow | One, ranged | Piercing | Low–medium | Normal | STR 10 / DEX 60 (70%) | **Off-hand shot:** can be held in the off hand beside a melee weapon, firing between swings. |
| Light crossbow | Two, ranged | Piercing | Medium–high | Slow | STR 20 / DEX 60 (80%) | **Loaded:** the first shot of each fight fires at once. |
| Repeating crossbow | Two, ranged | Piercing | Low | Fast bursts, long reload | STR 10 / DEX 60 (70%) | **Magazine:** fires a burst of three, then reloads. |
| Heavy crossbow | Two, ranged | Piercing | Very high | Very slow | STR 40 / DEX 50 (90%) | **Impact:** hits stagger, interrupting casts. |

- **Hand crossbow** can go in the off hand beside a melee weapon. Reach still comes from the main-hand weapon.

### Launchers (agreed)

Niche ranged weapons: launchers give ranged heroes **bludgeoning** damage (slings) and **crowd control** (blowgun). Bows stay the main ranged family.

| Launcher | Hands | Damage type | Base damage | Speed | Weights (total) | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Sling | One, ranged, **common** | Bludgeoning | Low–medium | Normal | STR 40 / DEX 60 (100%) | **Cracking shot:** crits interrupt casts. |
| Staff sling | Two, ranged | Bludgeoning | Medium–high | Slow | STR 70 / DEX 50 (120%) | **Splash:** each hit also strikes a second enemy for half damage. |
| Blowgun | Two, ranged | Piercing | Very low | Fast | DEX 100 (100%) | **Sleep dart:** every few shots puts an enemy to sleep until something hits it. |

- **Special ammo:** clay fire pots for slings (fire damage that splashes); venom darts for blowguns (poison that also reduces healing on the target).

### Casting weapons (staffs and implements)

**All weapons follow the same parameters**, whether melee, ranged or magic: attribute weights (added to the class's weights, and setting what each hit or cast trains), base damage, speed, damage type and a trait. Casting weapons add healing power. *(An earlier idea of flat values scaled only by the class was dropped.)*

- **Force damage:** a new, neutral magical damage type. It is the **default damage type for casting weapons**.
- **Force and resistance:** force is only resisted (or ignored) by combatants with a resistance or immunity to **all magical damage**.
- **Elemental versions:** once specialisations kick in, the same weapons get **craftable elemental versions** that deal **only the element**.
  - **Crafting** them is gated behind a skill level.
  - **Using** them is gated behind attribute thresholds.
  - Themes and more elements can be expanded later.
- **Caster melee weapons** (runeblade, kris, sickle, ritual blade, totem axe, ceremonial mace, sceptre) keep their caster attributes in their weights. Their magic half **starts as force**; elemental (and holy) versions come through crafting.
- **Between spells, the weapon decides what a caster does:** a staff or implement gives a basic magic attack; a caster melee weapon (runeblade, kris and so on) gives a melee attack.

### Staffs (agreed; force damage, different weight combinations)

| Staff | Weights (total) | Spell power | Healing power | Speed | Trait |
| --- | --- | --- | --- | --- | --- |
| Scholar's staff | INT 100 (100%) | Medium | Low | Normal | **Arcane surge:** every few bolts, the next spell casts instantly. |
| Pilgrim's staff | AWA 100 (100%) | Low–medium | Medium–high | Normal | **Benediction:** heals cast with it also remove a debuff. |
| Orator's staff | CHA 100 (100%) | Medium | Medium | Normal | **Zeal:** after each spell, the next bolt hits twice. |
| Sage's staff | INT 50 / AWA 50 (100%) | Medium | Medium | Normal | **Clarity:** every few bolts shorten all the wielder's spell cooldowns a little. |
| Mystic's staff | AWA 50 / CHA 50 (100%) | Medium | Medium | Normal | **Wild call:** every few bolts, a spirit beast appears and attacks once. |
| Sorcerer's staff | INT 50 / CHA 50 (100%) | Medium–high | Low | Normal | **Overflow:** crits splash to a second enemy. |
| Elder staff | INT 60 / AWA 40 / CHA 30 (130%) | High | Medium | Slow | **Gathering power:** every third bolt is a big blast. |

All deal **force** damage. Elemental versions come later.

### Implements (agreed)

All deal **force** damage. Same parameters as every other weapon.

- **Main-hand implements** (wands, one-handed instruments) give a basic magic attack between spells.
- **Off-hand implements** (orbs, spellbooks, holy symbols) don't attack: they add spell or healing power and a trait. They pair with a wand or a caster melee weapon (for example a kris and an orb).
- **Two-handed instruments** work like staffs.

| Implement | Type | Hands | Weights (total) | Spell power | Healing power | Speed | Trait |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Apprentice wand | Wand | Main hand | INT 100 (100%) | Low | Low | Fast | **Twin missile:** every few bolts fire two. |
| Willow wand | Wand | Main hand | AWA 100 (100%) | Low | Medium | Fast | **Growth:** heals cast with it leave a little regeneration. |
| Charmed wand | Wand | Main hand | CHA 100 (100%) | Low–medium | Low | Fast | **Beguile:** every few bolts make the target attack another enemy for a moment. |
| Crystal orb | Orb | Off hand | INT 70 / AWA 30 (100%) | Medium | Low | — | **Focus:** spells cast with it can't be interrupted. |
| Seer's orb | Orb | Off hand | AWA 100 (100%) | Low | Medium | — | **Foresight:** the first enemy attack each fight misses. |
| Tome of study | Spellbook | Off hand | INT 100 (100%) | Medium–high | Low | — | **Studied:** casting a different spell than the last one shortens its cast time. |
| Prayer book | Spellbook | Off hand | AWA 50 / CHA 50 (100%) | Low | Medium–high | — | **Psalm:** every third heal also heals the whole party at half strength. |
| Holy symbol | Holy symbol | Off hand | CHA 70 / AWA 30 (100%) | Low | Medium | — | **Sanctify:** shields cast with it also block one debuff. |
| Lute | Instrument | Two hands | CHA 100 (100%) | Medium | Medium | Normal | **Encore:** every few spells repeat at half strength. |
| War drum | Instrument | Two hands | CHA 60 / END 40 (100%) | Low–medium | Low | Slow | **Battle rhythm:** allies' basic attacks come a little faster. |
| Flute | Instrument | Main hand | CHA 60 / DEX 40 (100%) | Low–medium | Low | Fast | **Lull:** every few bolts make the target skip its next attack. |
| Horn | Instrument | Main hand | CHA 70 / STR 30 (100%) | Low | Low | Normal | **Rallying call:** once per fight, when an ally drops below a quarter of their HP, the party gets a burst of haste. |

### Armour

- **One armour set** (body armour) provides the main armour stat.
- **Accessory slots:** head, hands, feet, neck, **one ring**, cloak and belt. They hold special or magical items and can stay empty until such items are found.
- **Weights** (agreed):

| Weight | Gives | Costs |
| 

### Armour types (agreed)

Named types with a trait each, so light-armour classes don't all wear the same robes. **Light = cloth, medium = leather-based, heavy = metal.**

- Basic armour traits are **mild** ("sometimes glances off"). Full **resistances are saved for better, higher-tier armour**.
- Armour only reduces damage taken; it doesn't train attributes by itself.

| Armour | Weight | Armour | Magic resistance | Trait |
| --- | --- | --- | --- | --- |
| Robes | Light (cloth) | Very low | High | **Arcane lining:** the wearer's first spell each fight casts instantly. |
| Vestments | Light (cloth) | Very low | High | **Blessed:** the wearer's first heal each fight also shields. |
| Performer's garb | Light (cloth) | Low | Medium | **Captivating:** the first enemy to target the wearer each fight skips its attack. |
| Silk garb | Light (cloth) | Low | Medium | **Arrow-catcher:** piercing hits sometimes glance off for half damage. |
| Padded cloth | Light (cloth) | Low–medium | Low | **Padded:** bludgeoning hits sometimes glance off for half damage. |
| Leather armour | Medium (leather) | Medium | Medium | **Quiet:** lowers the wearer's threat. |
| Studded leather | Medium (leather) | Medium | Medium | **Studs:** slashing hits sometimes glance off for half damage. |
| Hide armour | Medium (leather) | Medium | Medium–high | **Weatherproof:** water hits sometimes glance off for half damage. |
| Brigandine | Medium (leather, riveted plates) | Medium–high | Low | **Riveted:** piercing hits sometimes glance off for half damage. |
| Chain mail | Heavy (metal) | High | Low | **Mail:** slashing hits often glance off; piercing hits sometimes slip through for extra damage. |
| Scale mail | Heavy (metal) | High | Low | **Scales:** piercing hits often glance off for half damage. |
| Plate armour | Heavy (metal) | Very high | Very low | **Plate:** slashing and piercing hits often glance off for half damage. |

--- | --- | --- |
| Light | Low armour, a bit more magic resistance, a bit more evasion | Least protection from physical hits |
| Medium | Balanced armour and magic resistance | No extras either way |
| Heavy | Most armour, more threat | Slower attack and cast times, lower evasion |

---

## Parked

- **Summoner class.** Summoning will be a class (probably a rebirth class), not a specialisation.

- **Weapon types.** Every type plays differently. Specific weapons get designed later.
- **Morale.** Ideas so far:
  - Every hero adds to a shared party morale score. Higher morale raises all stats a little, up to a cap.
  - It starts each fight at a baseline and moves during the fight. Hot and cold streaks may carry over.
  - Goes **up** on ally crits, kills and heals. Goes **down** on enemy crits and kills.
  - Which attribute (if any) feeds it is undecided.
- **Exploring checks.** Exploring events have checks. Passing gives XP and bonuses. Waiting until we discuss Awareness. Open: whose attribute counts (best member, party average, or a chosen member).
- **Charisma outside combat.** Ideas: better shop prices; a set of general skills tied to each attribute (would expand Charisma a lot, but adds many smaller skills to track). Back burner.
- **Achievements and progress unlocks.** Unlock extra tactic conditions and party orders. Not designed yet.
- **Mastery and rebirth.**
- **Gathering and crafting skills** for each attribute.

---

## Open questions

**Next: exploring.** On hold until the user has played the combat build.

- **Starting party.** A fresh game starts with 3 heroes (Squire, Scout, Acolyte); Initiate, Songweaver and Guard join as recruits in the Woods and Hills. Keep as is for now; revisit after skills.

---

## Current code vs. this design (Numbers v1)

The combat design above is built. Every constant is in `src/data/balance.ts`, and `docs/numbers.md` (generated by `npm run numbers`) lists every number in one place: classes, abilities, specs, weapons, armour, enemies and progression.

Choices made while attaching numbers (all open to change):

- **Encounters.** Ambushes hold up to party − 1 enemies until a region is 25% explored, up to the party's size until 50%, then party + 1 (5 at most). Enemy level is the region level plus 0–4, growing with exploration. Bosses fight at region level + 4 with 7× HP and twice the attribute budget.
- **Class XP.** Comes from attribute XP (main attribute counts 1.5×) plus a reward for winning: per enemy, 4 + 2.5 × its level (bosses ×6), scaled by the level factor.
- **Bestiary.** Ten kills of an enemy reveal its weaknesses and resistances for good.
- **Skill passives** for gathering and crafting skills that don't exist yet are shown but do nothing.
- **Spec order.** The order of the 45/65 picks isn't stored; only the specs themselves are.
- **Boss challenges** wait until no explorer is knocked out.
- **Auto tactics** drop weapon-swap rules before ability rules when a hero doesn't have enough slots yet.
- **Old saves** (version 2) convert: Warrior → Squire, Ranger → Scout, Mage → Initiate, Cleric → Acolyte. Heroes are rebuilt at a matching class level, gear is renamed, and anything a class can no longer use goes to the inventory.

Simulator (bot plays the whole game, seeds 42 / 7 / 99): all four guardians fall at about 5h05m–5h20m of game time with 0–4 wipes, nearly all early in the Woods. Guardian fights last 40–150 seconds.
