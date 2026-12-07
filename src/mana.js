// 回復：只負責「每秒回魔、每秒回血（裝備的生命回復，第 2 階段 #6）」。放技能扣魔力是技能系統。不碰畫面。
window.G = window.G || {};
G.manaTick = function (S, hero, dt) {
  if (S.dead) return;
  S.mp = Math.min(hero.maxMana, S.mp + hero.manaRegen * dt);
  if (hero.lifeRegen) S.hp = Math.min(hero.maxLife, S.hp + hero.lifeRegen * dt);
};
