// 詞綴怎麼變成角色數值（第 2 階段 #6）。key 是 data/affixes.js、data/items.js 裡的 template（文字裡的 # 依序對到 stats）。
// stats 裡寫 null 的那個數字「還沒有作用」；整條都 null 或不在這張表 → 背包、裝備頁標灰色「還沒有作用」。
// 「L:」開頭 ＝ local：只算在這件物品自己身上（POE2 規則：武器上的「增加 % 物理傷害」只加這把武器；胸甲上的「+ 護甲值」「增加 % 護甲值」只加這件胸甲）。
// 範圍型（附加 # 至 #）的兩個數字用 _min、_max 結尾。照 POE2；Gary 可以改。
window.DATA = window.DATA || {};
DATA.gearStats = {
  // ── 武器本身（local）──
  "附加#至#物理傷害": { stats: ["L:add_phys_min", "L:add_phys_max"] },
  "附加#至#火焰傷害": { stats: ["L:add_fire_min", "L:add_fire_max"] },
  "附加#至#冰冷傷害": { stats: ["L:add_cold_min", "L:add_cold_max"] },
  "附加#至#閃電傷害": { stats: ["L:add_lightning_min", "L:add_lightning_max"] },
  "增加#%物理傷害": { stats: ["L:inc_phys"] },
  "增加#%物理傷害+#命中值": { stats: ["L:inc_phys", "accuracy"] },
  "增加#%攻擊速度": { stats: ["L:inc_aps"] },
  "+#%暴擊率": { stats: ["L:add_crit"] },                       // 武器：加在底材暴擊率上（5% ＋ 1.5% ＝ 6.5%）
  "每擊中一名敵人，獲得#生命": { stats: ["L:life_on_hit"] },     // 用這把武器攻擊時
  "以#%物理傷害偷取生命": { stats: ["L:life_leech"] },           // 用這把武器攻擊時
  "以#%物理傷害偷取魔力": { stats: ["L:mana_leech"] },
  "必定擊中": { stats: [], flag: "L:always_hit" },                // 錘的內建：攻擊不會被閃避
  "減少#%能力值需求": { stats: ["L:less_attr_req"] },

  // ── 攻擊 ──
  "攻擊附加#至#物理傷害": { stats: ["add_phys_min", "add_phys_max"] },       // 戒指：加到攻擊上（不吃武器的 local %）
  "攻擊附加#至#火焰傷害": { stats: ["add_fire_min", "add_fire_max"] },
  "攻擊附加#至#冰冷傷害": { stats: ["add_cold_min", "add_cold_max"] },
  "攻擊附加#至#閃電傷害": { stats: ["add_lightning_min", "add_lightning_max"] },
  "增加#%攻擊元素傷害": { stats: ["inc_attack_ele"] },
  "+#%的暴擊傷害加成": { stats: ["crit_bonus"] },                 // 攻擊、法術的暴擊傷害加成（基礎 100%）都加
  "+#命中值": { stats: ["accuracy"] },
  "以#%物理攻擊傷害偷取生命": { stats: ["life_leech"] },          // 戒指：攻擊的物理傷害
  "以#%物理攻擊傷害偷取魔力": { stats: ["mana_leech"] },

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
  "增加#%法術暴擊率": { stats: ["inc_spell_crit"] },
  "增加#%法術暴擊傷害加成": { stats: ["inc_spell_crit_bonus"] },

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
  "+#點敏捷": { stats: ["dex"] },        // 每點 +8 命中值
  "+#點智慧": { stats: ["int"] },        // 每點 +2 魔力
  "+#點全部能力值": { stats: ["all_attr"] },
  "#每秒生命回復": { stats: ["life_regen"] },
  "每秒回復#%生命": { stats: ["life_regen_pct"] },
  "增加#%魔力回復率": { stats: ["inc_mana_regen"] },
  "增加#%魔力回復率增加#%照亮範圍": { stats: ["inc_mana_regen", null] },
  "每個被擊殺的敵人，獲得#生命": { stats: ["life_on_kill"] },
  "每個被擊殺的敵人，獲得#魔力": { stats: ["mana_on_kill"] },

  // ── 抗性（上限 75%，data/character.js 的 maxResPct）──
  "+#%火焰抗性": { stats: ["res_fire"] },
  "+#%冰冷抗性": { stats: ["res_cold"] },
  "+#%閃電抗性": { stats: ["res_lightning"] },
  "+#%混沌抗性": { stats: ["res_chaos"] },
  "+#%全元素抗性": { stats: ["res_ele"] },
  "+#%火焰與冰冷抗性": { stats: ["res_fire_cold"] },
  "+#%最大全元素抗性": { stats: ["max_res_ele"] },
  "+#%最大全部抗性": { stats: ["max_res_all"] },

  // ── 護甲、閃避、能量護盾：在防具上是 local（只加這件），在戒指上是 global ──
  "+#護甲值": { stats: ["L:add_armour"] },
  "+#閃避值": { stats: ["L:add_evasion"] },
  "+#最大能量護盾": { stats: ["L:add_es"] },
  "+#護甲值+#閃避值": { stats: ["L:add_armour", "L:add_evasion"] },
  "+#護甲值+#最大能量護盾": { stats: ["L:add_armour", "L:add_es"] },
  "+#閃避值+#最大能量護盾": { stats: ["L:add_evasion", "L:add_es"] },
  "增加#%護甲值": { stats: ["L:inc_armour"] },
  "增加#%閃避值": { stats: ["L:inc_evasion"] },
  "增加#%能量護盾": { stats: ["L:inc_es"] },
  "增加#%護甲值和閃避": { stats: ["L:inc_ar_ev"] },
  "增加#%護甲值和能量護盾": { stats: ["L:inc_ar_es"] },
  "增加#%閃避和能量護盾": { stats: ["L:inc_ev_es"] },
  "增加#%護甲值、閃避和能量護盾": { stats: ["L:inc_def"] },
  "+#護甲值增加#%護甲值": { stats: ["L:add_armour", "L:inc_armour"] },
  "+#閃避值增加#%閃避值": { stats: ["L:add_evasion", "L:inc_evasion"] },
  "+#最大能量護盾增加#%能量護盾": { stats: ["L:add_es", "L:inc_es"] },
  "+#護甲值+#閃避值增加#%護甲值和閃避": { stats: ["L:add_armour", "L:add_evasion", "L:inc_ar_ev"] },
  "+#護甲值+#最大能量護盾增加#%護甲值和能量護盾": { stats: ["L:add_armour", "L:add_es", "L:inc_ar_es"] },
  "+#閃避值+#最大能量護盾增加#%閃避和能量護盾": { stats: ["L:add_evasion", "L:add_es", "L:inc_ev_es"] },
  "增加#%護甲值+#最大生命": { stats: ["L:inc_armour", "life"] },
  "增加#%閃避值+#最大生命": { stats: ["L:inc_evasion", "life"] },
  "增加#%能量護盾+#最大生命": { stats: ["L:inc_es", "life"] },
  "增加#%護甲值和閃避+#最大生命": { stats: ["L:inc_ar_ev", "life"] },
  "增加#%護甲值和能量護盾+#最大生命": { stats: ["L:inc_ar_es", "life"] },
  "增加#%閃避和能量護盾+#最大生命": { stats: ["L:inc_ev_es", "life"] },
  "+#%的護甲值也會套用至元素傷害": { stats: ["armour_to_ele"] },
  "獲得等同#%閃避值的偏斜值": { stats: ["deflect_pct"] },
  "增加#%能量護盾充能率": { stats: ["inc_es_recharge"] },

  // ── 其他 ──
  "#至#點物理荊棘傷害": { stats: ["thorns_min", "thorns_max"] },  // 被近戰打到時反彈給那隻怪
  "增加#%找到的物品稀有度": { stats: ["rarity"] },                 // 掉落時魔法、稀有的權重 ×(1＋#%)
  "生命值所受的#%傷害由魔力扣除": { stats: ["mind_over_matter"] },
  "+#精魂": { stats: [null] },                         // 還沒有精魂技能
  "暈眩門檻+#": { stats: [null] },                     // 怪物還不會暈眩角色
  "增加#%暈眩門檻": { stats: [null] },
  "增加#%暈眩累積": { stats: [null] },                 // 怪物還不會被暈眩
  "增加#%暈眩持續時間": { stats: [null] },
  "減少#%你身上的流血持續時間": { stats: [null] },     // 怪物還不會造成異常狀態
  "減少#%你身上的中毒持續時間": { stats: [null] },
  "減少#%你身上的點燃持續時間": { stats: [null] }
};
