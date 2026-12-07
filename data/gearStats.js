// 詞綴怎麼變成角色數值（第 2 階段 #6）。key 是 data/affixes.js、data/items.js 裡的 template（文字裡的 # 依序對到 stats）。
// stats 裡寫 null 的那個數字「還沒有作用」；整條都 null 或不在這張表 → 背包、裝備頁標灰色「還沒有作用」。
// local: true ＝ 只算在這把武器身上（POE2 的 local 詞綴，例如武器上的「增加 % 物理傷害」只加這把武器的傷害）。
// 範圍型（附加 # 至 #）的兩個數字用 _min、_max 結尾。照 POE2；Gary 可以改。
window.DATA = window.DATA || {};
DATA.gearStats = {
  // ── 武器本身（local）──
  "附加#至#物理傷害": { stats: ["add_phys_min", "add_phys_max"], local: true },
  "附加#至#火焰傷害": { stats: ["add_fire_min", "add_fire_max"], local: true },
  "附加#至#冰冷傷害": { stats: ["add_cold_min", "add_cold_max"], local: true },
  "附加#至#閃電傷害": { stats: ["add_lightning_min", "add_lightning_max"], local: true },
  "增加#%物理傷害": { stats: ["inc_phys_local"], local: true },
  "增加#%物理傷害+#命中值": { stats: ["inc_phys_local", null], local: true },  // 命中還沒做
  "增加#%攻擊速度": { stats: ["inc_aps_local"], local: true },
  "每擊中一名敵人，獲得#生命": { stats: ["life_on_hit"], local: true },     // 用這把武器攻擊時

  // ── 攻擊 ──
  "攻擊附加#至#物理傷害": { stats: ["add_phys_min", "add_phys_max"] },       // 戒指：加到攻擊上（不吃武器的 local %）
  "攻擊附加#至#火焰傷害": { stats: ["add_fire_min", "add_fire_max"] },
  "攻擊附加#至#冰冷傷害": { stats: ["add_cold_min", "add_cold_max"] },
  "攻擊附加#至#閃電傷害": { stats: ["add_lightning_min", "add_lightning_max"] },
  "增加#%攻擊元素傷害": { stats: ["inc_attack_ele"] },

  // ── 傷害類型（攻擊、法術都吃）──
  "增加#%火焰傷害": { stats: ["inc_fire"] },
  "增加#%冰冷傷害": { stats: ["inc_cold"] },
  "增加#%閃電傷害": { stats: ["inc_lightning"] },
  "增加#%混沌傷害": { stats: ["inc_chaos"] },

  // ── 法術 ──
  "增加#%法術傷害": { stats: ["inc_spell"] },
  "增加#%法術傷害+#最大魔力": { stats: ["inc_spell", "mana"] },
  "增加#%法術物理傷害": { stats: ["inc_spell_phys"] },
  "獲得等同於傷害#%的額外火焰傷害": { stats: ["extra_dmg"] },   // 法術傷害再乘 (1 + #%)
  "獲得等同於傷害#%的額外冰冷傷害": { stats: ["extra_dmg"] },
  "獲得等同於傷害#%的額外閃電傷害": { stats: ["extra_dmg"] },
  "增加#%施法速度": { stats: ["cast_speed"] },

  // ── 技能寶石等級 ──
  "全部法術技能等級+#": { stats: ["gem_法術"] },
  "全部混沌法術技能等級+#": { stats: ["gem_混沌法術"] },
  "全部物理法術技能等級+#": { stats: ["gem_物理法術"] },
  "全部火焰法術技能等級+#": { stats: ["gem_火焰法術"] },
  "全部冰冷法術技能等級+#": { stats: ["gem_冰冷法術"] },
  "全部閃電法術技能等級+#": { stats: ["gem_閃電法術"] },
  "全部近戰技能的等級+#": { stats: ["gem_近戰"] },

  // ── 生命、魔力、能力值 ──
  "+#最大生命": { stats: ["life"] },
  "增加#%最大生命": { stats: ["inc_life"] },
  "+#最大魔力": { stats: ["mana"] },
  "增加#%最大魔力": { stats: ["inc_mana"] },
  "+#點力量": { stats: ["str"] },        // 每點 +2 生命（data/character.js）
  "+#點智慧": { stats: ["int"] },        // 每點 +2 魔力
  "+#點全部能力值": { stats: ["all_attr"] },
  "#每秒生命回復": { stats: ["life_regen"] },
  "增加#%魔力回復率": { stats: ["inc_mana_regen"] },
  "增加#%魔力回復率增加#%照亮範圍": { stats: ["inc_mana_regen", null] },
  "每個被擊殺的敵人，獲得#生命": { stats: ["life_on_kill"] },
  "每個被擊殺的敵人，獲得#魔力": { stats: ["mana_on_kill"] }
};
