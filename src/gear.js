// 裝備數值：只負責「穿著的裝備加了角色什麼」。對照表在 data/gearStats.js；不碰畫面。
// 照 POE2：「L:」local 詞綴只改那件物品自己（武器的傷害、攻速、暴擊；防具的護甲、閃避、能量護盾）；其他詞綴加到角色身上（global）。
// 戒指上的 L: 防禦詞綴（例：+閃避值）沒有自己的防禦可以改，直接加到角色身上。
window.G = window.G || {};
(function () {
  const TYPES = ["phys", "fire", "cold", "lightning"];
  const mapOf = mod => DATA.gearStats[mod.template];
  const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };

  // 這條詞綴有沒有作用（背包、裝備頁用來標灰色）
  G.modActive = mod => { const m = mapOf(mod); return !!(m && (m.flag || m.stats.some(Boolean))); };

  // 一件物品的詞綴 → { local, global }
  G.itemTotals = function (it) {
    const local = {}, global = {}, kind = DATA.items[it.itemClass].slot; // weapon / body / ring
    for (const mod of [...it.implicits, ...it.affixes]) {
      const m = mapOf(mod);
      if (!m) continue;
      if (m.flag) add(m.flag.startsWith("L:") ? local : global, m.flag.replace("L:", ""), 1);
      m.stats.forEach((k, i) => {
        if (!k) return;
        const isLocal = k.startsWith("L:") && kind !== "ring";
        add(isLocal ? local : global, k.replace("L:", ""), mod.values[i]);
      });
    }
    return { local, global };
  };

  // 防具自己的護甲、閃避、能量護盾：(底材 ＋ local 附加) ×(1 ＋ local 增加 %)
  G.itemDefence = function (it) {
    const b = G.findItem(it.itemClass, it.baseId), L = G.itemTotals(it).local;
    const f = (base, addK, incs) => Math.round(((b[base] || 0) + (L[addK] || 0)) * (1 + incs.reduce((t, k) => t + (L[k] || 0), 0) / 100));
    return {
      armour: f("armour", "add_armour", ["inc_armour", "inc_ar_ev", "inc_ar_es", "inc_def"]),
      evasion: f("evasion", "add_evasion", ["inc_evasion", "inc_ar_ev", "inc_ev_es", "inc_def"]),
      es: f("energyShield", "add_es", ["inc_es", "inc_ar_es", "inc_ev_es", "inc_def"])
    };
  };

  // 穿著的全部裝備 → { local（武器）, global（角色，含防具算好的護甲、閃避、能量護盾）}
  G.gearTotals = function (equip) {
    let local = {};
    const global = {};
    for (const [slot, it] of Object.entries(equip)) {
      if (!it) continue;
      const t = G.itemTotals(it);
      for (const k in t.global) add(global, k, t.global[k]);
      if (slot === "weapon") local = t.local;
      else if (DATA.items[it.itemClass].slot !== "ring") {
        const d = G.itemDefence(it);
        add(global, "armour", d.armour); add(global, "evasion", d.evasion); add(global, "es", d.es);
      }
    }
    // 戒指的 +閃避值（L: 變成 global 的 add_evasion）也算進角色閃避
    for (const [k, to] of [["add_armour", "armour"], ["add_evasion", "evasion"], ["add_es", "es"]]) if (global[k]) { add(global, to, global[k]); delete global[k]; }
    return { local, global };
  };

  // 武器實際的數值：底材 ＋ local 附加 → × local 增加 % → ＋ 戒指的「攻擊附加」；暴擊率 ＝ 底材 ＋ local
  G.effectiveWeapon = function (base, local, global) {
    const w = { ...base };
    for (const t of TYPES) {
      const lo = (base[t] ? base[t][0] : 0) + (local[`add_${t}_min`] || 0), hi = (base[t] ? base[t][1] : 0) + (local[`add_${t}_max`] || 0);
      const inc = t === "phys" ? 1 + (local.inc_phys || 0) / 100 : 1;
      const a = Math.round(lo * inc) + (global[`add_${t}_min`] || 0), b = Math.round(hi * inc) + (global[`add_${t}_max`] || 0);
      if (a || b) w[t] = [a, b]; else delete w[t];
    }
    if (base.aps) w.aps = +(base.aps * (1 + (local.inc_aps || 0) / 100)).toFixed(2);
    w.crit = +((base.crit || 0) + (local.add_crit || 0)).toFixed(2);
    w.lifeOnHit = local.life_on_hit || 0;
    w.lifeLeech = (local.life_leech || 0) + (global.life_leech || 0);
    w.manaLeech = (local.mana_leech || 0) + (global.mana_leech || 0);
    w.alwaysHit = !!local.always_hit;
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

  // 暴擊（POE2）：攻擊看武器暴擊率、法術看寶石暴擊率 ×(1＋增加 % 法術暴擊率)；暴擊時傷害 ×(1＋暴擊傷害加成)，基礎加成 100%。
  // 回傳這一下的倍率（1 或 1＋加成）。一次出手擲一次（範圍技能打到的每隻同一個結果）。持續傷害（瘟疫）不會暴擊
  G.critChance = function (hero, id) {
    const g = hero.gear || {};
    if (!id || id === "basic" || !(DATA.skills.gems[id].tags || []).includes("法術")) return (hero.weapon.crit || 0) / 100;
    return (DATA.skills.gems[id].critPct || 0) * (1 + (g.inc_spell_crit || 0) / 100) / 100;
  };
  G.critMult = function (S, hero, id) {
    const g = hero.gear || {}, spell = id && id !== "basic" && (DATA.skills.gems[id].tags || []).includes("法術");
    if (Math.random() >= G.critChance(hero, id)) return 1;
    const bonus = (DATA.character.critBonusPct + (g.crit_bonus || 0)) * (spell ? 1 + (g.inc_spell_crit_bonus || 0) / 100 : 1);
    S.crits = (S.crits || 0) + 1;
    S.fx.push({ type: "crit", x: 0, y: 0, age: 0, life: 0.5 });
    return 1 + bonus / 100;
  };

  // 偷取（POE2）：攻擊打出的物理傷害 × 偷取 %，1 秒內回完；生命／魔力滿了就停（S.leech 由 src/mana.js 每步回復）
  G.leechOnHit = function (S, hero, dmg) {
    const w = hero.weapon;
    if (!(w.lifeLeech || w.manaLeech) || !dmg) return;
    const [plo, phi] = w.phys || [0, 0], [lo, hi] = G.weaponRange(w), phys = hi + lo ? dmg * (plo + phi) / (lo + hi) : 0;
    S.leech = S.leech || [];
    if (w.lifeLeech) S.leech.push({ kind: "hp", left: phys * w.lifeLeech / 100, t: 1 });
    if (w.manaLeech) S.leech.push({ kind: "mp", left: phys * w.manaLeech / 100, t: 1 });
  };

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
  // 武器攻擊打中 n 隻：擊中回生命、偷取
  G.gearOnHit = function (S, hero, n, dmg) {
    if (S.dead || !n) return;
    const v = hero.weapon.lifeOnHit || 0;
    if (v) S.hp = Math.min(hero.maxLife, S.hp + v * n);
    if (dmg) G.leechOnHit(S, hero, dmg * n);
  };
})();

// 「角色」頁多列出裝備加成（有才列）
G.gearStatRows = function (hero) {
  const g = hero.gear || {}, rows = [];
  if (hero.attacksPerSec) rows.push(["攻擊暴擊率", (hero.weapon.crit || 0) + "%"]);
  if (hero.lifeRegen) rows.push(["生命回復", +hero.lifeRegen.toFixed(1) + "/秒"]);
  if (g.inc_spell) rows.push(["法術傷害", `+${g.inc_spell}%`]);
  if (g.cast_speed) rows.push(["施法速度", `+${g.cast_speed}%`]);
  if (g.crit_bonus) rows.push(["暴擊傷害加成", `+${DATA.character.critBonusPct + g.crit_bonus}%`]);
  if (hero.weapon.lifeLeech) rows.push(["生命偷取", hero.weapon.lifeLeech + "%"]);
  if (hero.weapon.manaLeech) rows.push(["魔力偷取", hero.weapon.manaLeech + "%"]);
  if (g.life_on_kill) rows.push(["擊殺回血", g.life_on_kill]);
  if (g.mana_on_kill) rows.push(["擊殺回魔", g.mana_on_kill]);
  return rows.concat(G.defenceRows ? G.defenceRows(hero) : []);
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
