// 怪物資料。沒有關卡：怪物等級＝角色等級，等級越高越強。
// 生命 ＝ baseLife ×（1 ＋ lifeGrowth ×（等級 − 1）），攻擊同理（第 2 階段 #2 改：角色照 POE2 成長變慢，怪物也要跟著放慢）。
// 新手目標：Lv 1 角色 2～3 下打死一隻；被 8 隻貼身圍住也能撐 20 秒以上。
window.DATA = window.DATA || {};
DATA.monsters = [
  {
    id: "rotting_corpse",
    name: "腐屍",
    baseLife: 20,            // Lv 1 生命
    lifeGrowth: 0.12,        // 每升 1 級，生命多 Lv1 的幾倍（1 ＝ 跟等級成正比）。第 2 階段 #2 模擬定（角色照 POE2 成長變慢）
    baseAttack: 0.6,         // Lv 1 攻擊（原本 1；角色 Lv1 生命從 80～120 降到 42～50）
    attackGrowth: 0.25,      // 每升 1 級，攻擊多 Lv1 的幾倍
    attacksPerSec: 0.1,      // 每秒攻擊次數（不隨等級變）
    firstAttackSec: 1.0,     // 走到角色身邊後幾秒打第一下（之後照攻速）
    moveSpeed: 1.2,          // 每秒走幾公尺
    meleeRangeM: 0.9,        // 離角色多近才出手（公尺，中心到中心）
    radiusM: 0.3,            // 怪物大小（半徑）
    baseExp: 5,              // 每級經驗
    gold: [2, 4],            // 每級金幣範圍
    reviveDropChance: 0.002, // 掉復活道具的機率（0.2%，約 500 隻掉 1 個）。#19 模擬：1 小時約打 2800 隻、倒下 6～10 次；5% 會撿到 140 個，等於不會死
    // ── 第 2 階段 #6 防禦（Claude 定：雲端連不到 poe2db，等連得到再照 POE2 怪物資料改）──
    weight: 4,               // 出現權重：腐屍 4、其他 4 種各 1 → 一半是純物理
    damage: { phys: 1 },     // 一下傷害的類型比例（加起來 1）：物理吃護甲；火、冰、電吃抗性（可加護甲轉元素）；混沌吃混沌抗性、扣能量護盾 2 倍
    baseAccuracy: 40,        // 命中：對角色閃避。40 以上時，沒穿閃避裝的角色（基礎閃避 27）一定被打中
    accuracyGrowth: 0.3,     // 每級多 Lv1 的幾倍
    baseEvasion: 30,         // 閃避：角色的攻擊可能打不中（法術不會）
    evasionGrowth: 0.3
  }
];
// 其他 4 種：數值跟腐屍一樣，只差傷害類型（Claude 定，讓抗性有用；名字是暫定）
for (const [id, name, damage] of [
  ["burning_corpse", "焦屍", { phys: 0.5, fire: 0.5 }],
  ["frozen_corpse", "霜屍", { phys: 0.5, cold: 0.5 }],
  ["storm_corpse", "雷屍", { phys: 0.5, lightning: 0.5 }],
  ["plague_corpse", "瘟屍", { phys: 0.5, chaos: 0.5 }]
]) DATA.monsters.push({ ...DATA.monsters[0], id, name, damage, weight: 1 });
