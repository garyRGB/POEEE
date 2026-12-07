// 裝備數值：只負責「穿著的裝備加了角色什麼」。對照表在 data/gearStats.js；不碰畫面。
// 照 POE2：武器上的 local 詞綴只改這把武器（附加傷害先加、再乘增加 %）；其他詞綴加到角色身上（global）。
window.G = window.G || {};
(function () {
  const TYPES = ["phys", "fire", "cold", "lightning"];
  const mapOf = mod => DATA.gearStats[mod.template];

  // 這條詞綴有沒有作用（背包、裝備頁用來標灰色）
  G.modActive = mod => { const m = mapOf(mod); return !!(m && m.stats.some(Boolean)); };

  // 把一件物品的詞綴加進 local／global 兩個加總表
  const addMods = (it, local, global, isWeapon) => {
    for (const mod of [...it.implicits, ...it.affixes]) {
      const m = mapOf(mod);
      if (!m) continue;
      const to = m.local && isWeapon ? local : global;
      if (m.local && !isWeapon) continue; // local 詞綴不在武器上就沒用（目前資料不會發生）
      m.stats.forEach((k, i) => { if (k) to[k] = (to[k] || 0) + mod.values[i]; });
    }
  };

  // 穿著的全部裝備 → { local（武器）, global（角色）}
  G.gearTotals = function (equip) {
    const local = {}, global = {};
    for (const [slot, it] of Object.entries(equip)) if (it) addMods(it, local, global, slot === "weapon");
    return { local, global };
  };

  // 武器實際的數值：底材 ＋ local 附加 → × local 增加 % → ＋ 戒指的「攻擊附加」
  G.effectiveWeapon = function (base, local, global) {
    const w = { ...base };
    for (const t of TYPES) {
      const lo = (base[t] ? base[t][0] : 0) + (local[`add_${t}_min`] || 0), hi = (base[t] ? base[t][1] : 0) + (local[`add_${t}_max`] || 0);
      const inc = t === "phys" ? 1 + (local.inc_phys_local || 0) / 100 : 1;
      const glo = global[`add_${t}_min`] || 0, ghi = global[`add_${t}_max`] || 0;
      const a = Math.round(lo * inc) + glo, b = Math.round(hi * inc) + ghi;
      if (a || b) w[t] = [a, b]; else delete w[t];
    }
    if (base.aps) w.aps = +(base.aps * (1 + (local.inc_aps_local || 0) / 100)).toFixed(2);
    w.lifeOnHit = local.life_on_hit || 0;
    return w;
  };

  // 攻擊每種傷害的加成倍率（增加 % 加總）
  G.attackTypeMult = (hero, t) => {
    const g = hero.gear || {};
    if (t === "phys") return 1;
    if (t === "chaos") return 1 + (g.inc_chaos || 0) / 100;
    return 1 + ((g[`inc_${t}`] || 0) + (g.inc_attack_ele || 0)) / 100;
  };

  // 法術傷害倍率：增加 %（法術＋這招的傷害類型）加總，再乘「獲得額外傷害」
  const SPELL_TYPE = { 混沌: "inc_chaos", 物理: "inc_spell_phys", 火焰: "inc_fire", 冰冷: "inc_cold", 閃電: "inc_lightning" };
  G.spellMult = function (hero, id) {
    const g = hero.gear || {}, tags = DATA.skills.gems[id].tags || [];
    let inc = g.inc_spell || 0;
    for (const t of tags) if (SPELL_TYPE[t]) inc += g[SPELL_TYPE[t]] || 0;
    return (1 + inc / 100) * (1 + (g.extra_dmg || 0) / 100);
  };
  G.castSpeedMult = hero => 1 + ((hero.gear || {}).cast_speed || 0) / 100;

  // 技能寶石加幾級：「全部法術」看有沒有「法術」標籤；「混沌法術」要同時有「混沌」「法術」；「近戰」看「近戰」
  G.gemBonus = function (hero, id) {
    const g = hero && hero.gear, tags = DATA.skills.gems[id].tags || [];
    if (!g) return 0;
    let n = 0;
    for (const k in g) {
      if (!k.startsWith("gem_")) continue;
      const want = k.slice(4), ok = want === "法術" || want === "近戰" ? tags.includes(want) : tags.includes("法術") && tags.includes(want.replace("法術", ""));
      if (ok) n += g[k];
    }
    return n;
  };

  // 打死怪回生命、魔力
  G.gearOnKills = function (S, hero, killed) {
    const g = hero.gear || {};
    if (!killed.length || S.dead) return;
    S.hp = Math.min(hero.maxLife, S.hp + (g.life_on_kill || 0) * killed.length);
    S.mp = Math.min(hero.maxMana, S.mp + (g.mana_on_kill || 0) * killed.length);
  };
  // 武器攻擊打中一隻怪回生命
  G.gearOnHit = function (S, hero, n) {
    const v = hero.weapon.lifeOnHit || 0;
    if (v && n && !S.dead) S.hp = Math.min(hero.maxLife, S.hp + v * n);
  };
})();

// 「角色」頁多列出裝備加成（有才列）
G.gearStatRows = function (hero) {
  const g = hero.gear || {}, rows = [];
  if (hero.lifeRegen) rows.push(["生命回復", hero.lifeRegen + "/秒"]);
  if (g.inc_spell) rows.push(["法術傷害", `+${g.inc_spell}%`]);
  if (g.cast_speed) rows.push(["施法速度", `+${g.cast_speed}%`]);
  if (g.life_on_kill) rows.push(["擊殺回血", g.life_on_kill]);
  if (g.mana_on_kill) rows.push(["擊殺回魔", g.mana_on_kill]);
  return rows;
};

// 「角色」頁的武器傷害：每種傷害乘上增加 % 之後的範圍
G.attackRange = function (hero) {
  let lo = 0, hi = 0;
  for (const t of ["phys", "fire", "cold", "lightning", "chaos"]) {
    const r = hero.weapon[t];
    if (r) { const k = G.attackTypeMult(hero, t); lo += r[0] * k; hi += r[1] * k; }
  }
  return [Math.round(lo), Math.round(hi)];
};
