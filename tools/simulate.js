// 模擬真人玩（第 2 階段 6j）：從 Lv1 開始放置，掉落照遊戲原本的機率，每隔幾分鐘「看一次背包」把比較好的裝備換上。
// 用法：NODE_PATH=$(npm root -g) node tools/simulate.js [分鐘=60] [每幾分鐘換裝=10] [每個職業跑幾次=3]
// 輸出：每次的第一次喝水、第一次倒下（分鐘）、倒下次數、最後等級、身上裝備；最後印兩個職業的中位數。
// 怎麼判斷「比較好」：把那件試穿，算「傷害 × 坦度」的粗略分數（見 score），比現在高就換。真人不一定這樣換，只是估計。
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..");
const [MIN = 60, EVERY = 10, REPS = 3] = process.argv.slice(2).map(Number);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

async function runOne(browser, port, cls) {
  const page = await browser.newPage();
  page.on("pageerror", e => console.error("頁面錯誤", e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.goto(`http://localhost:${port}/`);
  await page.waitForTimeout(200);
  await page.click(`.classCard[data-id="${cls}"]`); await page.click("#startBtn"); await page.waitForTimeout(100);
  const r = await page.evaluate(([MIN, EVERY, MON]) => {
    const S = G.S, h = G.hero;
    // 試別的怪物數值：MON="lifeGrowth=0.2,attackGrowth=0.4"（只影響這次模擬，不改檔案）
    for (const kv of (MON || "").split(",").filter(Boolean)) { const [k, v] = kv.split("="); for (const m of DATA.monsters) m[k] = +v; }
    G.render = G.feed = G.drawBag = G.showDeath = () => {}; // 不畫畫面，跑比較快
    // 粗略分數：每秒傷害 × 有效生命
    const score = () => {
      let dps;
      if (h.attacksPerSec) { const [lo, hi] = G.attackRange(h); dps = (lo + hi) / 2 * h.attacksPerSec * (1 + G.critChance(h, "basic")); }
      else { const id = G.heroSkills(h)[0]; dps = G.spellMult(h, id) * G.castSpeedMult(h) * (1 + G.critChance(h, id)); }
      const res = (h.res.fire + h.res.cold + h.res.lightning + h.res.chaos) / 4;
      const ehp = (h.maxLife + h.maxES) / (1 - res / 100 * 0.5) * (1 + h.armour / 200) * (1 + h.evasion / 400);
      return dps * ehp;
    };
    const tryUpgrade = () => {
      let changed = true;
      while (changed) {
        changed = false;
        for (const it of [...S.bag]) {
          if (G.equipProblem(h, it)) continue;
          for (const slot of G.slotsFor(it)) {
            const before = score(), old = S.equip[slot], hp = S.hp, mp = S.mp, es = S.es;
            if (G.equipItem(S, h, it.uid, slot)) continue;
            if (score() > before * 1.001) { changed = true; break; }
            // 沒比較好：換回去
            if (old) G.equipItem(S, h, old.uid, slot); else G.unequip(S, h, slot);
            S.hp = hp; S.mp = mp; S.es = es;
          }
          if (changed) break;
        }
      }
      S.bag.splice(40); // 背包上限還沒做（#7），先只留 40 件免得變慢
    };
    const log = { firstPot: null, firstDeath: null, deaths: 0 };
    const pot0 = S.potions;
    S.revives = 0; // 倒下自己算：每次倒下記一筆，直接復活（照 src/revive.js）
    let t = 0, next = EVERY * 60, maxMon = 0; const lowHp = []; // 每 10 分鐘最低血量 %
    while (t < MIN * 60) {
      G.step(0.05); t += 0.05;
      if (log.firstPot === null && S.potions < pot0) log.firstPot = +(t / 60).toFixed(1);
      if (S.dead) { log.deaths++; if (log.firstDeath === null) log.firstDeath = +(t / 60).toFixed(1); G.revive(S, h, DATA.rules); }
      maxMon = Math.max(maxMon, S.monsters.length);
      const w = Math.floor(t / 600); lowHp[w] = Math.min(lowHp[w] ?? 100, Math.round(S.hp / h.maxLife * 100));
      if (t >= next) { tryUpgrade(); next += EVERY * 60; }
    }
    return { ...log, lowHp: lowHp.join(","), lv: h.level, potionsLeft: S.potions, maxMon,
      gear: Object.entries(S.equip).filter(([, v]) => v).map(([k, v]) => `${G.EQUIP_SLOTS[k]}:${DATA.loot.rarityName[v.rarity]}${v.name}(i${v.ilvl})`).join(" "),
      life: h.maxLife, armour: h.armour, res: [h.res.fire, h.res.cold, h.res.lightning, h.res.chaos].join("/") };
  }, [MIN, EVERY, process.env.MON]);
  await page.close();
  return r;
}

(async () => {
  await new Promise(ok => srv.listen(0, ok));
  const port = srv.address().port, browser = await chromium.launch();
  const median = a => { const b = a.filter(x => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : "沒發生"; };
  for (const cls of (process.env.CLS || "witch,duelist").split(",")) {
    const runs = await Promise.all(Array.from({ length: REPS }, () => runOne(browser, port, cls)));
    runs.forEach((r, i) => console.log(`${cls} #${i + 1}`, JSON.stringify(r)));
    console.log(`${cls} 中位數：第一次喝水 ${median(runs.map(r => r.firstPot))} 分、第一次倒下 ${median(runs.map(r => r.firstDeath))} 分、倒下 ${median(runs.map(r => r.deaths))} 次、Lv ${median(runs.map(r => r.lv))}\n`);
  }
  await browser.close(); srv.close();
})();
