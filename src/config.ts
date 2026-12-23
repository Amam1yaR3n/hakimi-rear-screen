const ENDLESS_START = 360;
const endlessGrowth = (t: number) => 1 + Math.max(0, t - ENDLESS_START) / 120;
const enemySpeed = (t: number, elite = false) => {
    const originalSpeed = (42 + Math.min(70, t * .12)) * Math.sqrt(endlessGrowth(t));
    if (t <= ENDLESS_START) return originalSpeed;
    const speedAtEndlessStart = 42 + Math.min(70, ENDLESS_START * .12);
    // Reduce all speed gained after six minutes, including the remaining base-speed ramp.
    return speedAtEndlessStart + (originalSpeed - speedAtEndlessStart) * (elite ? .25 : .5);
};
// Keep enough logical space for the menus; expand the other axis to fill the screen.
export let W = 640, H = 572;
// Compatibility for existing consumers: the playable area now starts at the left edge.
export const SAFE = 0;
export const ANCHOR = { x: W / 2, y: H / 2 };
export function resizeViewport(width: number, height: number) {
    const scale = Math.min(width / 640, height / 572);
    W = width / scale;
    H = height / scale;
    ANCHOR.x = W / 2;
    ANCHOR.y = H / 2;
}
export const ELITE_HISS = {
    firstDelay: 4, chaseDuration: 5, recovery: .6, damageMultiplier: 1.5,
    circle: { radius: 240, windup: 1.8, halfAngle: Math.PI },
    cone: { radius: 520, windup: 1.8, halfAngle: 35 * Math.PI / 180 },
} as const;
export const KANGAROO = { firstDelay: 4, triggerRadius: 300, windup: .4, tracking: 1, lock: .8, falling: .2, radius: 110, recovery: .8, cooldown: 5, damageMultiplier: 1.5 } as const;
export const NIULAI = { firstDelay: 4, triggerRadius: 520, tracking: 1.2, lock: .6, length: 600, width: 100, speed: 900, recovery: .8, cooldown: 5, damageMultiplier: 1.5 } as const;
export const NAIWA = { triggerRadius: 220, chaseDuration: 1, recovery: 2.6 } as const;
export const CFG = { duration: ENDLESS_START, speed: 142, pickup: 52, ricePickup: 110, baseHP: 100, enemyCap: 420, spawnInterval: (t: number) => Math.max(.065, .55 - t * .0015) * .9, enemyHP: (t: number, elite = false) => 14 * (elite ? 12 : 1) * (1 + t / (elite ? 40 : 45)) * (1 + .8 * (t / 600) ** 2) * endlessGrowth(t), xpNeed: (level: number) => Math.round(7 + level * 2.5), contactDamage: 10, enemySpeed, enemyDamage: (t: number) => 10 * (1 + Math.max(0, t - 180) / 420) * endlessGrowth(t), itemDrops: { heal: .00525, magnet: .002, bomb: .0015 } };
export type Item = {
    name: string; short: string; color: string; desc: string;
    kind: 'weapon' | 'passive'; maxLevel: number; upgrades?: string[]; evo?: string;
    /** @deprecated Type compatibility for existing consumers; no item defines or uses this field. */
    prerequisite?: number;
};
export const ID = { hiss: 0, aura: 1, claw: 2, cooldown: 3, recovery: 4, health: 5, paw: 6, gum: 7, truck: 8, attack: 9, amount: 10, revive: 11, move: 12, xp: 13, pickup: 14, duration: 15, projectileSpeed: 16, range: 17, ear: 18, chicken: 19, luck: 20, bean: 21, honey: 22, mambo: 23, banana: 24, dart: 25, tornado: 26 } as const;
export const ITEMS: Item[] = [
    { name: '哈气', short: '气', color: '#badd6c', desc: '瞄准最近敌人释放扇形声波', kind: 'weapon', maxLevel: 8, evo: '哈气永动机' },
    { name: '老吴光环', short: '环', color: '#b8a4e5', desc: '持续灼伤身边的敌人', kind: 'weapon', maxLevel: 8, evo: '老吴结界' },
    { name: '基米挠', short: '挠', color: '#ee9773', desc: '横向挥爪，扫开近处敌人', kind: 'weapon', maxLevel: 8, evo: '超级基米挠' },
    { name: '冷却缩减', short: '冷', color: '#deded0', desc: '每级减少 8% 攻击冷却', kind: 'passive', maxLevel: 5 },
    { name: '生命恢复', short: '愈', color: '#e5a7bf', desc: '每级每秒恢复 0.35 生命', kind: 'passive', maxLevel: 5 },
    { name: '心心容器', short: '心', color: '#e87864', desc: '每级增加 20 最大生命', kind: 'passive', maxLevel: 5 },
    { name: '小白手套', short: '爪', color: '#f4f1e8', desc: '白色猫爪从天而降，范围拍击', kind: 'weapon', maxLevel: 8, evo: '小白连环拍' },
    { name: '口香糖', short: '糖', color: '#efa9ca', desc: '糖块绕身旋转，接触造成伤害', kind: 'weapon', maxLevel: 8, evo: '永恒口香糖' },
    { name: '大运', short: '运', color: '#86c6db', desc: '召唤大卡车，撞击沿途敌人', kind: 'weapon', maxLevel: 8, evo: '大运车队' },
    { name: '攻击力', short: '攻', color: '#eaa57b', desc: '伤害每级＋10%，叮咚鸡除外', kind: 'passive', maxLevel: 5 },
    { name: '子弹数量', short: '多', color: '#e7cc7d', desc: '数量＋1，光环、大运、叮咚鸡、曼波除外', kind: 'passive', maxLevel: 2 },
    { name: '复活', short: '生', color: '#eabed6', desc: '一次半血复活，三秒无敌', kind: 'passive', maxLevel: 0 },
    { name: '速度', short: '速', color: '#afd58c', desc: '移动速度及哈基蜜海成长每级＋10%', kind: 'passive', maxLevel: 5 },
    { name: '经验加成', short: '经', color: '#ddd48c', desc: '每级获取经验增加 10%', kind: 'passive', maxLevel: 5 },
    { name: '吸取范围', short: '吸', color: '#a6d8cc', desc: '每级吸取范围增加 20%', kind: 'passive', maxLevel: 5 },
    { name: '持续时间', short: '时', color: '#b7b7e1', desc: '糖块、卡车、猫耳、哈基蜜、曼波、龙卷风持续＋10%', kind: 'passive', maxLevel: 5 },
    { name: '子弹速度', short: '飞', color: '#9bbce1', desc: '糖块、卡车、猫耳、绿豆、香蕉、手里剑、龙卷风速度及哈基蜜海成长＋10%', kind: 'passive', maxLevel: 5 },
    { name: '攻击范围', short: '范', color: '#b1d6a3', desc: '范围每级＋10%，叮咚鸡除外', kind: 'passive', maxLevel: 5 },
    { name: '妙脆角', short: '耳', color: '#c9b69a', desc: '旋转猫耳向上抛射，穿透沿途敌人', kind: 'weapon', maxLevel: 8, evo: '妙脆角·满天脆' },
    { name: '叮咚鸡', short: '鸡', color: '#f1ce75', desc: '突脸清屏，概率保留本次击杀掉落', kind: 'weapon', maxLevel: 8, evo: '叮咚鸡·开饭' },
    { name: '幸运', short: '幸', color: '#98cf8b', desc: '提高掉率、多项宝箱、双倍经验球与天堂手里剑暴击概率', kind: 'passive', maxLevel: 5 },
    { name: '南北绿豆', short: '豆', color: '#a4d277', desc: '瞄准最近敌人，逐颗发射穿透绿豆', kind: 'weapon', maxLevel: 8, evo: '南北绿豆机关炮',
      upgrades: ['自动瞄准，发射绿豆', '每批数量＋1', '批次间隔－0.1秒', '伤害＋10', '每批数量＋1', '可命中敌人数＋1', '每批数量＋1', '伤害＋10，间隔－0.1秒'] },
    { name: '哈基蜜', short: '蜜', color: '#edbd58', desc: '哈基蜜罐落地留下持续伤害的哈基蜜池', kind: 'weapon', maxLevel: 8, evo: '哈基蜜海',
      upgrades: ['落罐生成哈基蜜池', '数量＋1，基础半径＋20%', '伤害＋10，持续＋0.5秒', '数量＋1，基础半径＋20%', '伤害＋10，持续＋0.5秒', '数量＋1，基础半径＋20%', '伤害＋5', '伤害＋5，基础半径＋20%'] },
    { name: '曼波', short: '♪', color: '#c5a3e8', desc: '纵向音波贯穿敌群，持续跟随角色', kind: 'weapon', maxLevel: 8, evo: '超级曼波',
      upgrades: ['释放纵向音符波', '宽度＋40像素', '持续＋0.5秒，间隔＋0.75秒', '宽度＋10，伤害＋10', '持续＋0.5秒，间隔＋0.75秒', '宽度＋10，伤害＋10', '持续＋0.5秒，间隔＋0.75秒', '宽度＋10，伤害＋10'] },
    { name: '香蕉', short: '蕉', color: '#efce59', desc: '朝最后移动方向连续投掷直线香蕉', kind: 'weapon', maxLevel: 8, evo: '香蕉风暴',
      upgrades: ['朝移动方向投掷香蕉', '每批数量＋1', '批次间隔－0.1秒', '伤害＋10', '每批数量＋1', '可命中敌人数＋1', '每批数量＋1', '伤害＋10，间隔－0.1秒'] },
    { name: '手里剑', short: '剑', color: '#d7dce5', desc: '瞄准最近敌人，旋转穿透后反向回旋', kind: 'weapon', maxLevel: 8, evo: '天堂手里剑',
      upgrades: ['发射穿透回旋手里剑', '每批数量＋1', '伤害＋10，弹速＋10%', '判定半径＋2，间隔－0.1秒', '每批数量＋1', '伤害＋10，弹速＋10%', '每批数量＋1', '伤害＋10，半径＋1，间隔－0.1秒'] },
    { name: '龙卷风', short: '风', color: '#b7d9df', desc: '瞄准最近敌人发射缓慢直行的龙卷风，持续伤害附近敌人', kind: 'weapon', maxLevel: 8, evo: '超级龙卷风',
      upgrades: ['瞄准最近敌人，发射龙卷风', '每次伤害＋4', '伤害半径＋10', '每次伤害＋4', '每次伤害＋4', '持续时间＋1秒', '发射间隔－0.5秒', '每次伤害＋4，半径＋10'] },
];
export type CharacterId = 'hakimi' | 'banana-cat' | 'salary-cat' | 'dai-cat';
export const CHARACTERS: { id: CharacterId; name: string; initialWeapon: number; sprite: number }[] = [
    { id: 'hakimi', name: '妙脆角猫', initialWeapon: ID.ear, sprite: 0 },
    { id: 'banana-cat', name: '香蕉猫', initialWeapon: ID.banana, sprite: 5 },
    { id: 'salary-cat', name: '月薪猫', initialWeapon: ID.tornado, sprite: 15 },
    { id: 'dai-cat', name: '呆猫', initialWeapon: ID.dart, sprite: 7 },
];
export function isCharacterId(value: unknown): value is CharacterId { return CHARACTERS.some(character => character.id === value); }
export function characterConfig(id: CharacterId) { return CHARACTERS.find(character => character.id === id)!; }
