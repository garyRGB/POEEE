// 「裝備」頁：只負責畫 10 格菱形和穿著的東西；點有東西的格子看詞綴、按「卸下」。規則在 src/equip.js。
window.G = window.G || {};
G.setupEquipPanel = function (S, hero) {
  const $ = id => document.getElementById(id);
  // 四排：武器、頭部、副手 ／ 手套、胸甲、項鍊 ／ 戒指、腰帶、戒指 ／ 鞋子。key 有值的是第 2 階段已經能穿的格子
  const DOLL = [["weapon", "武器"], [null, "頭部"], ["offhand", "副手"], [null, "手套"], ["body", "胸甲"], [null, "項鍊"],
    ["ring1", "戒指"], [null, "腰帶"], ["ring2", "戒指"], ["", ""], [null, "鞋子"], ["", ""]];
  let picked = null, msg = "";

  const draw = () => {
    $("doll").innerHTML = DOLL.map(([k, n]) => {
      if (k === "") return "<div></div>";
      if (k === "offhand" && hero.twoHanded) return `<div class="slot off" data-key="offhand"><b>副手<small>雙手武器停用</small></b></div>`;
      const it = k && S.equip[k];
      if (!it) return `<div class="slot" ${k ? `data-key="${k}"` : ""}><b>${n}</b></div>`;
      return `<div class="slot has ${it.rarity}${picked === k ? " picked" : ""}" data-key="${k}"><b>${n}<small>${it.name}</small></b></div>`;
    }).join("");
    const it = picked && S.equip[picked];
    $("equipDetail").innerHTML = it
      ? `<div class="bagItem ${it.rarity} open"><b>${it.name}</b><small>${G.EQUIP_SLOTS[picked]}・物品等級 ${it.ilvl}</small>${G.itemMods(it)}` +
        (picked === "weapon" ? `<p class="hint">武器不能卸下，只能從背包換一把。</p>` : `<div class="equipActs"><button class="btn line" data-unequip="${picked}">卸下（放回背包）</button></div>`) + `</div>`
      : `<p class="hint">${msg || "點有裝備的格子看詞綴。要穿新的：到「背包」點一件，按「穿上」。"}</p>`;
  };

  $("doll").onclick = e => {
    const el = e.target.closest(".slot.has");
    if (!el) return;
    picked = picked === el.dataset.key ? null : el.dataset.key;
    msg = "";
    draw();
  };
  $("equipDetail").onclick = e => {
    const btn = e.target.closest("[data-unequip]");
    if (!btn) return;
    const err = G.unequip(S, hero, btn.dataset.unequip);
    msg = err || "已放回背包。";
    picked = null;
    draw(); G.drawBag(); G.render(S, hero);
  };
  G.drawEquip = draw;
  $("equipBtn").onclick = () => { picked = null; msg = ""; draw(); $("equipSheet").hidden = false; };
  draw();
};
