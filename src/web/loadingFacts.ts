import type { Lang } from "./i18n";

export interface LoadingFact {
  zh: string;
  en: string;
}

export const LOADING_FACTS: LoadingFact[] = [
  { zh: "星界竞技场共有 17+ 名可选角色。", en: "Star Arena has 17+ playable characters." },
  { zh: "对局中有 100 种不同的卡牌。", en: "There are 100 different cards in the game." },
  { zh: "团队模式第 4 回合起将解锁更强力的进攻牌。", en: "After round 3, team mode unlocks stronger offensive cards." },
  { zh: "死灵术士在阵亡后仍可使用「复活队友」。", en: "Necromancers can use Raise Ally even when dead." },
  { zh: "烈焰刺客的「烟幕逃脱」可以给自己加盾。", en: "Flame Assassin's Smoke Escape grants a temporary shield." },
  { zh: "铁壁守卫的「守护怒吼」能减少本回合受到的伤害。", en: "Iron Guardian's Guardian Roar reduces damage taken this turn." },
  { zh: "暗影法师的「暗影箭」可以吸血。", en: "Shadow Mage's Shadow Bolt can heal himself." },
  { zh: "光明祭司的「神圣之盾」能抵挡一次致命伤害。", en: "Light Priest's Divine Shield can block one lethal hit." },
  { zh: "风暴箭手的「脱战」可以在受到攻击时后撤。", en: "Storm Archer's Disengage lets you retreat when attacked." },
  { zh: "冰霜女巫的「冰甲」能减免接下来受到的伤害。", en: "Frost Witch's Ice Armor reduces incoming damage." },
  { zh: "大地守护者的「石墙」是强力的自保技能。", en: "Earth Warden's Stone Wall is a strong defensive skill." },
  { zh: "嗜血狂战的「血性」在低血量时伤害更高。", en: "Blood Berserker's Rage deals more damage when low on HP." },
  { zh: "时空戏法的「延迟」可以让对手技能进入更长冷却。", en: "Time Trickster's Delay extends enemy skill cooldowns." },
  { zh: "剧毒炼金师的「解毒剂」可以清除己方负面效果。", en: "Poison Alchemist's Antidote clears negative effects from allies." },
  { zh: "风舞者的「顺风」能为本回合己方提供增益。", en: "Wind Dancer's Tailwind buffs your side for the turn." },
  { zh: "雷霆武僧的「链式闪电」可以弹射多个目标。", en: "Thunder Monk's Chain Lightning bounces between targets." },
  { zh: "死灵术士的「死亡标记」能对残血目标造成额外伤害。", en: "Necromancer's Death Mark deals extra damage to wounded targets." },
  { zh: "驯兽师的「鹰眼」可以窥探对手手牌。", en: "Beast Tamer's Eagle Scout can peek at enemy hands." },
  { zh: "幻术师的「镜像」能制造分身吸收伤害。", en: "Illusionist's Mirror Image creates a decoy that soaks damage." },
  { zh: "刃舞者的「刀锋之舞」可对多人造成伤害。", en: "Blade Dancer's Dance of Blades hits multiple enemies." },
  { zh: "符文铁匠的「符文爆发」根据已放置符文造成伤害。", en: "Runesmith's Rune Burst scales with placed runes." },
  { zh: "圣阳骑士的「光辉」能治疗并伤害敌人。", en: "Sun Paladin's Radiance heals allies and damages foes." },
  { zh: "虚空猎手的「虚空步」可以短暂隐匿。", en: "Void Hunter's Void Step lets you go invisible briefly." },
  { zh: "瘟疫医生的「医者药水」能恢复己方生命。", en: "Plague Doctor's Doctor Tonic restores ally HP." },
  { zh: "为什么程序员总在加载？因为他们在等 bug 自己修好。", en: "Why do programmers love loading? They're waiting for bugs to fix themselves." },
  { zh: "加载条走到 99% 停住，是程序在思考人生。", en: "When the bar stops at 99%, the code is having an existential crisis." },
  { zh: "盾牌吸收伤害的顺序：先盾后血，别搞反。", en: "Shield absorbs damage before HP. Order matters." },
  { zh: "技能升级阶段手牌不能出，但可以思考人生。", en: "You can't play cards during skill upgrade—only contemplate life." },
  { zh: "第 3 回合后团队模式会「觉醒」，进攻牌会变强。", en: "After round 3, team mode 'awakens' and offensive cards get stronger." },
  { zh: "神将需要兑换码解锁，一般人选不到。", en: "Divine General requires a redeem code. Not for everyone." },
  { zh: "个人模式 4 人乱斗，团队模式 4v4。", en: "Personal mode: 4-player brawl. Team mode: 4v4." },
  { zh: "击杀会给你额外经验，死了先走会扣更多分。", en: "Kills grant bonus XP. Dying first costs more rank." },
  { zh: "中途退出或重启会固定扣 20 经验，别轻易放弃。", en: "Quitting or restarting mid-game costs 20 XP. Don't give up." },
  { zh: "防御阶段你可以出防牌或防技能，也可以硬吃伤害。", en: "In defense phase you can use defense cards/skills or take the hit." },
  { zh: "冷却中的技能会显示 CD 数字，每回合减 1。", en: "Skills on cooldown show a number that decreases each turn." },
  { zh: "手牌数量每回合抽到等于最大生命值。", en: "You draw cards each turn until hand size equals max HP." },
  { zh: "火焰、冰霜、雷电、毒……不同卡牌有不同标签。", en: "Fire, frost, thunder, poison… cards have different tags." },
  { zh: "死灵术士：我死了也能拉人，没想到吧。", en: "Necromancer: I can raise allies from the grave. Surprise." },
  { zh: "加载时多看看这些小知识，进局后你就是大佬。", en: "Read these tips while loading; you'll be a pro in-game." },
  { zh: "段位从黑土到星石，你卡在第几层？", en: "Ranks from Black Dirt to Godly StarStone. Where are you stuck?" },
  { zh: "升级技能要消耗「技能点」，来自上回合受到的伤害。", en: "Skill points come from damage taken last turn. Pain pays off." },
  { zh: "一张好防牌能救你一命，别乱丢。", en: "A good defense card can save your life. Don't waste it." },
  { zh: "团队模式队友全灭时，死灵可以尝试复活翻盘。", en: "When your team is wiped, Necromancer can try to revive and turn the tide." },
  { zh: "暴击不存在，但「下次伤害减免」存在。", en: "No crits here, but 'next damage reduction' is real." },
  { zh: "「无视下次伤害」和「免死一次」是两回事。", en: "'Ignore next damage' and 'survive lethal once' are different." },
  { zh: "加载条卡在中间？那是「真实感」设计。", en: "Bar stuttering? That's 'realism' by design." },
  { zh: "星界没有平局，只有活下来的那一个或一队。", en: "No draws in Star Arena—only the last one or team standing." },
  { zh: "火焰刺客血少伤害高，别被她秒了。", en: "Flame Assassin: low HP, high burst. Don't get one-shot." },
  { zh: "铁壁守卫血多盾厚，打他要做好持久战。", en: "Iron Guardian has tons of HP and shield. Prepare for a long fight." },
  { zh: "光明祭司能奶能打，先杀奶妈是常识。", en: "Light Priest heals and damages. Kill the healer first—common sense." },
  { zh: "冰霜女巫的控场很烦，尽量先手压她。", en: "Frost Witch's control is annoying. Try to pressure her first." },
  { zh: "嗜血狂战越残越猛，别让他撑到残局。", en: "Blood Berserker gets stronger when low. Don't let him reach endgame." },
  { zh: "时空戏法会拖你技能 CD，很搞心态。", en: "Time Trickster extends your cooldowns. Tilting." },
  { zh: "剧毒炼金师的毒可以叠，注意解毒。", en: "Poison Alchemist's poison stacks. Bring antidote." },
  { zh: "刃舞者连招多，小心被一套带走。", en: "Blade Dancer has combos. Watch out for one-shots." },
  { zh: "符文铁匠需要时间铺符文，前期压他。", en: "Runesmith needs time to set runes. Pressure early." },
  { zh: "虚空猎手爆发高，脆皮小心被标记。", en: "Void Hunter has high burst. Squishies beware the mark." },
  { zh: "瘟疫医生能弱化你，解 debuff 很重要。", en: "Plague Doctor weakens you. Cleansing debuffs matters." },
  { zh: "为什么加载要等？因为服务器在数你的段位分。", en: "Why wait for loading? The server is counting your rank points." },
  { zh: "据说每局都有隐藏的「幸运儿」随机数。", en: "Rumor: every match has a hidden 'lucky' RNG seed." },
  { zh: "手牌上限等于最大生命，血多牌也多。", en: "Max hand size equals max HP. More blood, more cards." },
  { zh: "弃牌堆用完了会洗回抽牌堆，无限循环。", en: "When the draw pile is empty, the discard pile is shuffled back. Infinite loop." },
  { zh: "团队模式同队不会误伤，放心 AOE。", en: "In team mode you can't hit allies. AOE away." },
  { zh: "个人模式没有队友，全是敌人。", en: "In personal mode there are no allies—only enemies." },
  { zh: "击杀数会影响结算经验，多拿人头。", en: "Kill count affects end-of-game XP. Get those kills." },
  { zh: "死了别急着退，看看死灵能不能把你拉起来。", en: "Don't quit when dead—see if Necro can raise you." },
  { zh: "技能描述里的数字会随等级变化，记得升级。", en: "Skill numbers scale with level. Remember to upgrade." },
  { zh: "防御阶段可以「承受伤害」跳过，省牌。", en: "You can 'take the hit' in defense phase to save cards." },
  { zh: "火焰、暗影、光明、自然……技能属性很多。", en: "Fire, shadow, light, nature… skills have many flavors." },
  { zh: "加载时想想这局要玩什么套路。", en: "While loading, plan your strategy for this match." },
  { zh: "段位掉下去可以再打上来，别心态崩。", en: "You can climb back after dropping rank. Don't tilt." },
  { zh: "免费解锁次数可以用来解锁未拥有的角色。", en: "Free unlock tokens can unlock roles you don't own yet." },
  { zh: "用户名会显示在局内，起个帅的。", en: "Your username shows in-game. Make it cool." },
  { zh: "战报会保留最近 20 条，复盘用。", en: "Battle log keeps the last 20 lines. For review." },
  { zh: "第 1 回合每人只有 1 点技能点。", en: "Round 1 everyone gets only 1 skill point." },
  { zh: "受到伤害越多，下回合技能点越多。", en: "More damage taken = more skill points next turn." },
  { zh: "神将的技能在 3 回合后能升到 10 级。", en: "Divine General's skills can reach level 10 after round 3." },
  { zh: "普通角色技能 3 回合内最高 3 级，之后可到 10 级。", en: "Normal roles: skills cap at 3 before round 4, then can go to 10." },
  { zh: "为什么游戏叫星界？因为打完了眼冒金星。", en: "Why 'Star Arena'? Because you see stars after a match." },
  { zh: "加载 0% 时你在排队，100% 时你在战场。", en: "At 0% you're in queue. At 100% you're on the battlefield." },
  { zh: "没有抽到好牌？下一回合会更好。大概。", en: "Bad draw? Next turn will be better. Maybe." },
  { zh: "团队 A 和团队 B，颜色不一样别打错人。", en: "Team A and Team B—different colors. Don't hit the wrong side." },
  { zh: "回合顺序：抽牌 → 技能升级 → 行动。", en: "Turn order: Draw → Skill Upgrade → Action." },
  { zh: "行动阶段可以出牌、用技能，也可以结束回合。", en: "In action phase you can play cards, use skills, or end turn." },
  { zh: "多试试不同角色，每个都有特色。", en: "Try different roles. Each has a unique playstyle." },
  { zh: "卡牌有单点、多目标、AOE，看准再出。", en: "Cards can be single-target, multi-target, or AOE. Choose wisely." },
  { zh: "冷却 0 的技能本回合就能用。", en: "Skills at 0 cooldown can be used this turn." },
  { zh: "复活起来的单位只有 1 血 1 盾，别马上又死。", en: "Revived units have 1 HP and 1 shield. Don't die again instantly." },
  { zh: "死灵术士复活自己也算「复活队友」。", en: "Necromancer reviving himself still counts as 'Raise Ally.'" },
  { zh: "加载条会随机卡一下，不是你的网坏了。", en: "The loading bar sometimes stutters. Your internet is probably fine." },
  { zh: "连胜会加更多段位经验，冲就完事。", en: "Winning streaks give more rank XP. Just climb." },
  { zh: "黑土、木板、硬石、熔铁、钻石……段位名字很接地气。", en: "Black Dirt, Plank Wood, Hard Stone, Melted Iron, Diamond… rank names are down-to-earth." },
  { zh: "达到最高段位后还能记录「神将胜场」。", en: "At the highest rank you can track 'Godly wins.'" },
  { zh: "帮助里有规则和卡牌说明，新手必读。", en: "Help has rules and card descriptions. Newbies must read." },
  { zh: "设置里可以改语言和背景，个性化你的界面。", en: "Settings let you change language and background. Make it yours." },
  { zh: "兑换码在设置里输入，解锁神将等福利。", en: "Redeem codes are in settings. Unlock Divine General and more." },
  { zh: "本局经验 = 基础 ± 击杀加成，输了也有击杀补偿。", en: "XP = base ± kill bonus. You get something even when you lose." },
  { zh: "先死的人扣更多分，所以尽量别第一个倒。", en: "First to die loses more points. So try not to go down first." },
  { zh: "技能点用不完不会留到下一回合。", en: "Unused skill points don't carry over." },
  { zh: "手牌在技能升级阶段不能出，只能升级技能。", en: "You can't play cards during skill upgrade—only upgrade skills." },
  { zh: "防御牌和防御技能可以抵挡一次攻击。", en: "Defense cards and skills can block one attack." },
  { zh: "多人攻击你时会多次进入防御阶段。", en: "You enter defense phase once per attack targeting you." },
  { zh: "重新开始会回到模式选择，当前对局结束。", en: "Restart returns you to mode select. Current game ends." },
  { zh: "退出游戏（死后）会结算并显示本局数据。", en: "Exit game (when dead) shows settlement and this match's stats." },
  { zh: "约 100 条小知识在加载时随机出现，你看到第几条了？", en: "About 100 tips appear randomly while loading. Which number are you on?" },
  { zh: "孙", en: "孙" },
  { zh: "圣", en: "圣" },
  { zh: "毓", en: "毓" },
  { zh: "真", en: "真" },
  { zh: "帅", en: "帅" },
  { zh: "你知道吗？成功的兑换码可以解锁一位很厉害的角色！", en: "Did you know? A valid redeem code can unlock a very powerful character!" },
];

const FACT_COUNT = LOADING_FACTS.length;

export function getLoadingFact(index: number, lang: Lang): string {
  const fact = LOADING_FACTS[Math.abs(index) % FACT_COUNT];
  return lang === "zh" ? fact.zh : fact.en;
}

export function getRandomLoadingFactIndex(): number {
  return Math.floor(Math.random() * FACT_COUNT);
}

/** Random index in [0, FACT_COUNT) that is not equal to `except`. Ensures no same fact twice in a row. */
export function getRandomLoadingFactIndexExcept(except: number): number {
  if (FACT_COUNT <= 1) return 0;
  const safeExcept = ((except % FACT_COUNT) + FACT_COUNT) % FACT_COUNT;
  let idx = Math.floor(Math.random() * (FACT_COUNT - 1));
  if (idx >= safeExcept) idx += 1;
  return idx;
}
