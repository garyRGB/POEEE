// 穿裝備：只負責「哪一格穿著什麼、能不能穿、穿上／卸下」。不碰畫面。
// 格子：weapon、body、ring1、ring2（第 2 階段先做這 4 格，其他 6 格之後）。物品來自 src/loot.js。
// 規則照 POE2：等級不夠穿不上；雙手武器時副手停用；換上新的，舊的回背包。屬性需求要不要擋看 data/rules.js 的 equip.checkAttributes。
window.G = window.G || {};
(function () {
  const ATTR = [["reqStr", "str", "力量"], ["reqDex", "dex", "敏捷"], ["reqInt", "int", "智慧"]];
  G.EQUIP_SLOTS = { weapon: "武器", body: "胸甲", ring1: "左戒指", ring2: "右戒指" };

  const base = it => G.findItem(it.itemClass, it.baseId);

  // 開局武器也是一件真的裝備（普通、物品等級 1），之後可以換掉
  G.initEquip = function (S, hero) {
    const w = hero.cls.startWeapon, b = G.findItem(w.itemClass, w.id);
    S.equip = { weapon: G.makeBaseItem(w.itemClass, b, 1), body: null, ring1: null, ring2: null };
    G.applyEquip(S, hero);
  };

  // 穿著的東西 → 角色數值（src/gear.js 算詞綴：武器 local、角色 global），再照等級重算生命、魔力
  G.applyEquip = function (S, hero) {
    const w = S.equip.weapon, t = G.gearTotals(S.equip);
    hero.gear = t.global;
    hero.weapon = G.effectiveWeapon(base(w), t.local, t.global);
    hero.twoHanded = DATA.items[w.itemClass].hands === 2;
    G.applyLevel(hero);
    S.hp = Math.min(S.hp, hero.maxLife); // 脫掉加生命的裝備，血不會超過上限
    S.mp = Math.min(S.mp, hero.maxMana);
    S.es = Math.min(S.es || 0, hero.maxES);
  };

  // 物品的需求：[{ 名稱, 要多少, 角色有多少, 夠不夠, 會不會擋 }]
  G.itemReqs = function (hero, it) {
    const b = base(it), out = [{ name: "等級", need: b.reqLevel, have: hero.level, blocks: true }];
    const less = 1 - (G.itemTotals(it).local.less_attr_req || 0) / 100; // 「減少 % 能力值需求」
    for (const [k, a, n] of ATTR) if (b[k]) out.push({ name: n, need: Math.round(b[k] * less), have: hero[a], blocks: DATA.rules.equip.checkAttributes });
    return out.map(r => ({ ...r, ok: r.have >= r.need }));
  };
  // 穿不上的原因（穿得上回傳 null）
  G.equipProblem = function (hero, it) {
    const bad = G.itemReqs(hero, it).filter(r => !r.ok && r.blocks);
    return bad.length ? bad.map(r => `${r.name}不夠（要 ${r.need}，現在 ${r.have}）`).join("、") : null;
  };

  // 這件可以穿到哪幾格（戒指有 2 格）
  G.slotsFor = it => it.slot === "ring" ? ["ring1", "ring2"] : [it.slot];

  // 從背包穿上 uid 這件。slot 沒給：戒指先找空格，兩格都滿就要玩家選（回傳 "pick"）
  G.equipItem = function (S, hero, uid, slot) {
    const i = S.bag.findIndex(x => x.uid === uid);
    if (i < 0) return "背包裡沒有這件";
    const it = S.bag[i], slots = G.slotsFor(it);
    const why = G.equipProblem(hero, it);
    if (why) return why;
    if (!slot) slot = slots.find(k => !S.equip[k]) || (slots.length > 1 ? null : slots[0]);
    if (!slot) return "pick";
    if (!slots.includes(slot)) return "這件不能穿在這格";
    const old = S.equip[slot];
    S.bag.splice(i, 1);
    if (old) S.bag.unshift(old); // 換下來的放回背包最上面
    S.equip[slot] = it;
    G.applyEquip(S, hero);
    return null;
  };

  // 卸下放回背包。武器格不能空著（空手攻擊之後再做），只能換
  G.unequip = function (S, hero, slot) {
    if (slot === "weapon") return "武器不能卸下，只能從背包換一把";
    const it = S.equip[slot];
    if (!it) return "這格是空的";
    S.equip[slot] = null;
    S.bag.unshift(it);
    G.applyEquip(S, hero);
    return null;
  };
})();
