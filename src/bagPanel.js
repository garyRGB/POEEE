// 「背包」頁：只負責把 S.bag 列出來（新的在最上面），點一件展開看詞綴、按「穿上」（第 2 階段 #5，規則在 src/equip.js）。
window.G = window.G || {};

// 一件物品的詞綴清單：灰色是底材內建，藍色是擲出來的（標前綴／後綴、第幾階）。裝備頁也用這個
G.itemMods = function (it) {
  // 還沒有作用的詞綴（data/gearStats.js 沒對到）標灰色，後面寫「還沒有作用」
  const off = a => G.modActive(a) ? "" : ` <em class="na">還沒有作用</em>`;
  const imp = it.implicits.map(a => `<li class="imp${G.modActive(a) ? "" : " dead"}">${G.affixText(a)}${off(a)}</li>`);
  const exp = it.affixes.map(a => `<li${G.modActive(a) ? "" : ` class="dead"`}>${G.affixText(a)} <em>${a.kind === "prefix" ? "前綴" : "後綴"} T${a.tier}</em>${off(a)}</li>`);
  const rows = [...imp, ...(imp.length && exp.length ? [`<li class="sep"></li>`] : []), ...exp];
  return `<ul class="mods">${rows.join("") || `<li class="imp">沒有詞綴</li>`}</ul>`;
};
// 需求：不夠的標紅；屬性現在不擋（data/rules.js 的 equip.checkAttributes），標「先不擋」
G.itemReqText = function (hero, it) {
  return `<p class="reqs">需求：${G.itemReqs(hero, it).map(r =>
    `<span class="${r.ok ? "" : r.blocks ? "bad" : "warn"}">${r.name} ${r.need}${r.ok || r.blocks ? "" : "（先不擋）"}</span>`).join("　")}</p>`;
};

G.setupBagPanel = function (S, hero) {
  const $ = id => document.getElementById(id);
  let openUid = null; // 現在展開的那件
  let msg = "";       // 穿上失敗的原因

  // 展開後的按鈕：穿上；戒指兩格都滿就給「換左／換右」
  const buttons = it => {
    const why = G.equipProblem(hero, it);
    if (why) return `<p class="hint bad">${why}，穿不上</p>`;
    const slots = G.slotsFor(it);
    if (slots.length > 1 && slots.every(k => S.equip[k]))
      return `<div class="equipActs">${slots.map(k => `<button class="btn gold" data-equip="${it.uid}" data-slot="${k}">換掉${G.EQUIP_SLOTS[k]}</button>`).join("")}</div>`;
    const cur = slots.length === 1 && S.equip[slots[0]];
    return `<div class="equipActs"><button class="btn gold" data-equip="${it.uid}">${cur ? `穿上（換下 ${cur.name}）` : "穿上"}</button></div>`;
  };

  const draw = () => {
    const list = $("bagList");
    $("bagCount").textContent = S.bag.length;
    $("bagMsg").textContent = msg;
    if (!S.bag.length) { list.innerHTML = `<p class="hint">背包是空的。打怪大約每 ${Math.round(1 / DATA.loot.dropChance)} 隻會掉 1 件裝備。</p>`; return; }
    list.innerHTML = S.bag.map(it => {
      const b = G.findItem(it.itemClass, it.baseId), cls = DATA.items[it.itemClass].name, open = openUid === it.uid;
      const n = it.affixes.length ? `・${it.affixes.length} 條詞綴` : "";
      const bad = G.equipProblem(hero, it) ? " cant" : "";
      return `<div class="bagItem ${it.rarity}${open ? " open" : ""}${bad}" data-uid="${it.uid}"><b>${it.name}</b>` +
        `<small>${DATA.loot.rarityName[it.rarity]}・${cls}・物品等級 ${it.ilvl}・需求 Lv${b.reqLevel}${n}</small>` +
        (open ? G.itemMods(it) + G.itemReqText(hero, it) + buttons(it) : "") + `</div>`;
    }).join("");
  };

  $("bagList").onclick = e => {
    const btn = e.target.closest("[data-equip]");
    if (btn) {
      const err = G.equipItem(S, hero, +btn.dataset.equip, btn.dataset.slot);
      msg = err && err !== "pick" ? err : "";
      if (!err) { openUid = null; if (G.drawEquip) G.drawEquip(); G.render(S, hero); }
      draw();
      return;
    }
    const el = e.target.closest(".bagItem");
    if (!el) return;
    openUid = openUid === +el.dataset.uid ? null : +el.dataset.uid;
    msg = "";
    draw();
  };
  G.drawBag = draw;
  $("bagBtn").disabled = false;
  $("bagBtn").onclick = () => { msg = ""; draw(); $("bagSheet").hidden = false; };
  draw();
};
