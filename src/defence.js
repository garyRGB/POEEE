// 防禦：只負責「怪物打角色一下，最後扣多少」。照 POE2 的順序：閃避 → 偏斜 → 護甲／抗性減傷 → 能量護盾 → 魔力（心靈） → 生命。
// 公式來源（雲端連不到 poe2db，2026-12-07 查 maxroll、mobalytics、poe2.dev）：
//   閃避：怪物命中機率 ＝ 1.25 × 命中 ÷（命中 ＋ 0.3 × 閃避），限制在 5%～100%；用「熵」決定（不是每下各擲一次）
//   偏斜：機率 ＝ 150 ×（1 − 命中 ÷（命中 ＋ 0.12 × 偏斜值））%，最多 95%；偏斜的那下傷害少 40%
//   護甲：物理減傷 ＝ 護甲 ÷（護甲 ＋ 12 × 這下傷害），最多 90%
//   抗性：上限 75%（data/character.js 的 maxResPct）；放置遊戲沒有章節，不扣章節懲罰（Claude 定）
//   能量護盾：先扣護盾；混沌傷害扣護盾 2 倍；4 秒沒被打到才開始充能，每秒 12.5%
window.G = window.G || {};
(function () {
  const ELE = ["fire", "cold", "lightning"];
  const R = () => DATA.rules.defence;

  // 角色的防禦數值（裝備加總 → hero），G.applyLevel 會呼叫
  G.applyDefence = function (hero) {
    const c = DATA.character, g = hero.gear || {};
    hero.armour = g.armour || 0;
    hero.evasion = c.evasionBase + (g.evasion || 0);
    hero.maxES = g.es || 0;
    hero.deflection = Math.round(hero.evasion * (g.deflect_pct || 0) / 100);
    hero.accuracy = c.accuracyPerLevel * hero.level + c.accuracyPerDex * hero.dex + (g.accuracy || 0);
    const capEle = c.maxResPct + (g.max_res_ele || 0) + (g.max_res_all || 0), capChaos = c.maxResPct + (g.max_res_all || 0);
    hero.resRaw = {}; hero.res = {};
    for (const t of ELE) hero.resRaw[t] = (g["res_" + t] || 0) + (g.res_ele || 0) + (t !== "lightning" ? g.res_fire_cold || 0 : 0);
    hero.resRaw.chaos = g.res_chaos || 0;
    for (const t of ELE) hero.res[t] = Math.min(capEle, hero.resRaw[t]);
    hero.res.chaos = Math.min(capChaos, hero.resRaw.chaos);
    hero.resCap = { ele: capEle, chaos: capChaos };
    hero.esRechargePct = R().esRechargePctPerSec * (1 + (g.inc_es_recharge || 0) / 100);
    hero.armourToEle = g.armour_to_ele || 0;
    hero.momPct = g.mind_over_matter || 0;
    hero.thorns = g.thorns_min ? [g.thorns_min, g.thorns_max] : null;
  };

  // 怪物這一下打不打得中（攻擊才看閃避）：熵——累積命中機率，滿 100 才中
  G.hitChance = (acc, eva) => Math.max(R().minHitPct, Math.min(100, 125 * acc / (acc + 0.3 * eva)));
  G.deflectChance = (acc, def) => def ? Math.min(R().maxDeflectPct, 150 * (1 - acc / (acc + 0.12 * def))) : 0;
  G.armourReduction = (armour, dmg) => armour > 0 && dmg > 0 ? Math.min(R().maxArmourPct / 100, armour / (armour + 12 * dmg)) : 0;

  // 一下傷害（每種類型各多少）→ 減完的傷害
  G.mitigate = function (hero, dmg) {
    const out = {};
    for (const t in dmg) {
      let v = dmg[t];
      if (t === "phys") v *= 1 - G.armourReduction(hero.armour, v);
      else if (t === "chaos") v *= 1 - hero.res.chaos / 100;
      else {
        if (hero.armourToEle) v *= 1 - G.armourReduction(hero.armour * hero.armourToEle / 100, v);
        v *= 1 - hero.res[t] / 100;
      }
      out[t] = v;
    }
    return out;
  };

  // 怪物 m 打角色一下。killed：荊棘打死的怪
  G.monsterHit = function (S, hero, m, killed) {
    const e = R();
    // 閃避
    if (S.entropy == null) S.entropy = Math.floor(Math.random() * 100);
    S.entropy += G.hitChance(m.accuracy, hero.evasion);
    if (S.entropy < 100) { S.evades = (S.evades || 0) + 1; return "evade"; }
    S.entropy -= 100;
    // 傷害分類型
    let dmg = {};
    for (const t in m.damage) dmg[t] = m.attack * m.damage[t];
    // 偏斜
    if (Math.random() * 100 < G.deflectChance(m.accuracy, hero.deflection)) { for (const t in dmg) dmg[t] *= 1 - e.deflectLessPct / 100; S.deflects = (S.deflects || 0) + 1; }
    dmg = G.mitigate(hero, dmg);
    // 能量護盾（混沌扣 2 倍）→ 心靈（部分從魔力扣）→ 生命
    let toLife = 0;
    for (const t in dmg) {
      let v = dmg[t];
      if (S.es > 0) {
        const k = t === "chaos" ? 2 : 1, take = Math.min(S.es, v * k);
        S.es -= take; v -= take / k;
      }
      toLife += v;
    }
    if (hero.momPct && S.mp > 0) { const take = Math.min(S.mp, toLife * hero.momPct / 100); S.mp -= take; toLife -= take; }
    S.hp -= toLife;
    S.esDelay = e.esRechargeDelaySec;
    if (S.hp <= 0) { S.hp = 0; S.dead = true; }
    // 荊棘：被近戰打到時反彈物理傷害
    if (hero.thorns && !S.dead) G.hitMonster(S, m, Math.round(hero.thorns[0] + Math.random() * (hero.thorns[1] - hero.thorns[0])), killed);
    return "hit";
  };

  // 能量護盾充能：4 秒沒被打到才開始
  G.esTick = function (S, hero, dt) {
    if (!hero.maxES || S.dead) { S.es = Math.min(S.es || 0, hero.maxES || 0); return; }
    if (S.esDelay > 0) { S.esDelay -= dt; return; }
    S.es = Math.min(hero.maxES, (S.es || 0) + hero.maxES * hero.esRechargePct / 100 * dt);
  };

  // 角色攻擊打不打得中怪（法術不會被閃避）；錘的「必定擊中」不會失手
  G.heroHits = function (hero, m) {
    if (hero.weapon.alwaysHit || !m.evasion) return true;
    return Math.random() * 100 < G.hitChance(hero.accuracy, m.evasion);
  };

  // 「角色」頁的防禦列
  G.defenceRows = function (hero) {
    const rows = [["護甲", hero.armour], ["閃避", hero.evasion]];
    if (hero.maxES) rows.push(["能量護盾", hero.maxES]);
    if (hero.deflection) rows.push(["偏斜值", hero.deflection]);
    rows.push(["命中", hero.accuracy]);
    const r = t => `${hero.res[t]}%${hero.resRaw[t] > hero.res[t] ? `（${hero.resRaw[t]}）` : ""}`;
    rows.push(["火／冰／電抗", `${r("fire")}／${r("cold")}／${r("lightning")}`], ["混沌抗性", r("chaos")]);
    if (hero.thorns) rows.push(["荊棘", hero.thorns.join("～")]);
    return rows;
  };
})();
