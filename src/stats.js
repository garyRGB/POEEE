// 角色數值（照 POE2）：只負責「這個等級、這把武器，角色的生命、魔力、攻擊是多少」。數字在 data/character.js、data/items.js。
//   生命 ＝ 28 ＋ 12 ×（等級 − 1）＋ 2 × 力量；魔力 ＝ 34 ＋ 4 ×（等級 − 1）＋ 2 × 智慧；每秒回魔 ＝ 最大魔力 × 4%
//   攻擊：傷害、攻速、暴擊來自手上的武器（POE2 法杖不能攻擊，女巫靠技能寶石的傷害）
window.G = window.G || {};
(function () {
  const C = () => DATA.character;
  const DMG = ["phys", "fire", "cold", "lightning", "chaos"];

  G.findItem = (itemClass, id) => DATA.items[itemClass].bases.find(b => b.id === id);

  // 武器一下的傷害範圍（各種傷害加總）
  G.weaponRange = function (w) {
    let lo = 0, hi = 0;
    for (const k of DMG) if (w && w[k]) { lo += w[k][0]; hi += w[k][1]; }
    return [lo, hi];
  };
  // 武器打一下：每種傷害各擲一次，再乘裝備的增加 %（src/gear.js）
  G.weaponRoll = function (hero) {
    let v = 0;
    for (const k of DMG) { const r = hero.weapon && hero.weapon[k]; if (r) v += (r[0] + Math.random() * (r[1] - r[0])) * G.attackTypeMult(hero, k); }
    return v;
  };

  G.applyLevel = function (hero) {
    const c = C(), a = c.classes[hero.id], L = hero.level, g = hero.gear || {}; // g：裝備加的（src/gear.js）
    const all = g.all_attr || 0;
    hero.str = a.str + (g.str || 0) + all; hero.dex = a.dex + (g.dex || 0) + all; hero.int = a.int + (g.int || 0) + all;
    hero.maxLife = Math.round((c.lifeBase + c.lifePerLevel * (L - 1) + c.lifePerStr * hero.str + (g.life || 0)) * (1 + (g.inc_life || 0) / 100) * (hero.lifeMult || 1));
    hero.maxMana = Math.round((c.manaBase + c.manaPerLevel * (L - 1) + c.manaPerInt * hero.int + (g.mana || 0)) * (1 + (g.inc_mana || 0) / 100));
    hero.manaRegen = +(hero.maxMana * c.manaRegenPctPerSec / 100 * (1 + (g.inc_mana_regen || 0) / 100)).toFixed(2);
    hero.lifeRegen = (g.life_regen || 0) + hero.maxLife * (g.life_regen_pct || 0) / 100;
    if (G.applyDefence) G.applyDefence(hero); // 護甲、閃避、抗性、能量護盾（src/defence.js）
    if (!hero.weapon) hero.weapon = G.findItem(hero.cls.startWeapon.itemClass, hero.cls.startWeapon.id);
    hero.attacksPerSec = hero.weapon.aps || 0;            // 法杖沒有攻速＝不能普通攻擊
    const [lo, hi] = G.weaponRange(hero.weapon);
    hero.attack = (lo + hi) / 2;                          // 顯示用：武器平均一下
  };
})();

// 選角卡片上的一行數值：Lv1 生命、魔力、起始武器
G.classCardStats = function (c) {
  const h = { id: c.id, level: 1, cls: c };
  G.applyLevel(h);
  const [lo, hi] = G.weaponRange(h.weapon);
  return `生命 ${h.maxLife}　魔力 ${h.maxMana}　${h.weapon.name}${h.attacksPerSec ? `（${lo}～${hi}・${h.attacksPerSec}/秒）` : ""}`;
};
