// 回復：只負責「每秒回魔、每秒回血（裝備的生命回復，第 2 階段 #6）」。放技能扣魔力是技能系統。不碰畫面。
window.G = window.G || {};
G.manaTick = function (S, hero, dt) {
  if (S.dead) return;
  S.mp = Math.min(hero.maxMana, S.mp + hero.manaRegen * dt);
  if (hero.lifeRegen) S.hp = Math.min(hero.maxLife, S.hp + hero.lifeRegen * dt);
  // 偷取（src/gear.js）：每筆 1 秒內回完；滿了就整個停掉（POE2）
  if (S.leech && S.leech.length) {
    for (const l of S.leech) {
      const step = l.left * Math.min(1, dt / l.t);
      l.left -= step; l.t -= dt;
      if (l.kind === "hp") S.hp = Math.min(hero.maxLife, S.hp + step); else S.mp = Math.min(hero.maxMana, S.mp + step);
    }
    S.leech = S.leech.filter(l => l.t > 0 && l.left > 0.001);
    if (S.hp >= hero.maxLife) S.leech = S.leech.filter(l => l.kind !== "hp");
    if (S.mp >= hero.maxMana) S.leech = S.leech.filter(l => l.kind !== "mp");
  }
  if (G.esTick) G.esTick(S, hero, dt); // 能量護盾充能（src/defence.js）
};
