// ============================================================
//  ИГРА «КЛИКЕР» — финальная версия.
//  Криты, золотые монеты, 6 улучшений, перерождение (престиж),
//  рекорд, достижения, график дохода. Всё в localStorage.
// ============================================================

const SAVE_KEY = "clicker-save-v3";
const OLD_KEYS = ["clicker-save-v2", "clicker-save"];

// ---------- Настройки ----------
const CRIT_CHANCE = 0.1;    // 10% кликов — критические
const CRIT_MULT = 10;       // крит даёт ×10
const PRESTIGE_BONUS = 0.2; // +20% к доходу за каждую звезду
const FIRST_STAR_AT = 1000; // сколько нужно заработать за забег для 1-й звезды

// ---------- Улучшения ----------
// type: "click" — прибавка за клик, "auto" — доход в секунду.
const UPGRADES = [
  { id: "autoclick", type: "auto",  name: "🤖 Автоклик",      desc: "в секунду", baseCost: 10,   costMult: 1.5, amount: 1 },
  { id: "finger",    type: "click", name: "💪 Сильный палец", desc: "за клик",   baseCost: 25,   costMult: 2.0, amount: 1 },
  { id: "farm",      type: "auto",  name: "🌾 Ферма",         desc: "в секунду", baseCost: 150,  costMult: 1.7, amount: 8 },
  { id: "mega",      type: "click", name: "🦾 Мега-палец",    desc: "за клик",   baseCost: 250,  costMult: 2.5, amount: 5 },
  { id: "factory",   type: "auto",  name: "🏭 Фабрика",       desc: "в секунду", baseCost: 2000, costMult: 1.9, amount: 50 },
  { id: "cyber",     type: "click", name: "⚡ Кибер-рука",    desc: "за клик",   baseCost: 5000, costMult: 3.0, amount: 25 },
];

// ---------- Состояние игры ----------
let score = 0;            // монеты текущего забега
let levels = {};          // id улучшения -> сколько куплено
let totalClicks = 0;      // кликов за всё время
let lifetimeEarned = 0;   // заработано за всё время
let runEarned = 0;        // заработано за текущий забег (для звёзд)
let crits = 0;            // критических ударов за всё время
let goldenCaught = 0;     // пойманных золотых монет
let prestigeStars = 0;    // всего звёзд перерождения
let rebirths = 0;         // сколько раз перерождались
let record = 0;           // лучший счёт за всё время
let recordDate = 0;       // когда поставлен рекорд
const unlocked = new Set(); // id открытых достижений

// ---------- Достижения ----------
const ACHIEVEMENTS = [
  { id: "first-click", name: "Первый клик",       desc: "Сделай первый клик",              check: () => totalClicks >= 1 },
  { id: "hundred",     name: "Сотня",             desc: "Заработай 100 монет всего",       check: () => lifetimeEarned >= 100 },
  { id: "thousand",    name: "Тысячник",          desc: "Заработай 1 000 монет всего",     check: () => lifetimeEarned >= 1000 },
  { id: "million",     name: "Миллионер",         desc: "Заработай 1 000 000 монет всего", check: () => lifetimeEarned >= 1000000 },
  { id: "clicker",     name: "Кликер-маньяк",     desc: "Сделай 100 кликов",               check: () => totalClicks >= 100 },
  { id: "shopper",     name: "Шопоголик",         desc: "Купи 10 улучшений",               check: () => totalLevels() >= 10 },
  { id: "crit",        name: "Критический удар",  desc: "Получи первый крит",              check: () => crits >= 1 },
  { id: "golden",      name: "Золотая лихорадка", desc: "Поймай золотую монету",           check: () => goldenCaught >= 1 },
  { id: "flow",        name: "Поток",             desc: "Достигни 100 монет в секунду",    check: () => perSecondValue() >= 100 },
  { id: "rebirth1",    name: "Новая жизнь",       desc: "Переродись впервые",              check: () => rebirths >= 1 },
  { id: "rebirth10",   name: "Круговорот",        desc: "Переродись 10 раз",               check: () => rebirths >= 10 },
];

// ---------- Элементы страницы ----------
const scoreEl = document.getElementById("score");
const perClickEl = document.getElementById("per-click");
const perSecondEl = document.getElementById("per-second");
const critChanceEl = document.getElementById("crit-chance");
const critMultEl = document.getElementById("crit-mult");
const recordEl = document.getElementById("record");
const lifetimeEl = document.getElementById("lifetime");
const clickBtn = document.getElementById("click-btn");
const shopEl = document.getElementById("shop");
const starsEl = document.getElementById("stars");
const rebirthsEl = document.getElementById("rebirths");
const prestigeMultEl = document.getElementById("prestige-mult");
const prestigeHintEl = document.getElementById("prestige-hint");
const prestigeBtn = document.getElementById("prestige-btn");
const achGridEl = document.getElementById("achievements");
const achCountEl = document.getElementById("ach-count");
const toastBox = document.getElementById("toasts");
const chartEl = document.getElementById("chart");
const resetBtn = document.getElementById("reset-btn");

// ---------- Вычисления ----------
function prestigeMultiplier() {
  return 1 + PRESTIGE_BONUS * prestigeStars;
}

function basePerClick() {
  let value = 1;
  for (const u of UPGRADES) {
    if (u.type === "click") value += u.amount * (levels[u.id] || 0);
  }
  return value;
}

function perClickValue() {
  return basePerClick() * prestigeMultiplier();
}

function basePerSecond() {
  let value = 0;
  for (const u of UPGRADES) {
    if (u.type === "auto") value += u.amount * (levels[u.id] || 0);
  }
  return value;
}

function perSecondValue() {
  return basePerSecond() * prestigeMultiplier();
}

function totalLevels() {
  return Object.values(levels).reduce((sum, n) => sum + n, 0);
}

function costOf(upgrade) {
  const level = levels[upgrade.id] || 0;
  return Math.ceil(upgrade.baseCost * Math.pow(upgrade.costMult, level));
}

// Сколько звёзд дадут за текущий забег
function prestigeGain() {
  return Math.floor(Math.sqrt(runEarned / FIRST_STAR_AT));
}

// ---------- Форматирование ----------
function formatNumber(n) {
  return Math.floor(n).toLocaleString("ru-RU");
}

function formatValue(n) {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? formatNumber(rounded) : rounded.toLocaleString("ru-RU");
}

// Начисление монет: обновляет и статистику забега/всей игры
function earn(amount) {
  score += amount;
  runEarned += amount;
  lifetimeEarned += amount;
}

// ---------- Отрисовка ----------
function updateUI() {
  // Рекорд — максимальный счёт за всё время
  if (score > record) {
    record = score;
    recordDate = Date.now();
  }

  scoreEl.textContent = formatNumber(score);
  perClickEl.textContent = formatValue(perClickValue());
  perSecondEl.textContent = formatValue(perSecondValue());
  critChanceEl.textContent = Math.round(CRIT_CHANCE * 100) + "%";
  critMultEl.textContent = CRIT_MULT;
  recordEl.textContent = formatNumber(record);
  recordEl.title = recordDate ? new Date(recordDate).toLocaleString("ru-RU") : "";
  lifetimeEl.textContent = formatNumber(lifetimeEarned);

  renderShop();
  renderPrestige();
  checkAchievements();
  renderAchievements();
  saveGame();
}

function renderShop() {
  shopEl.innerHTML = UPGRADES.map((u) => {
    const level = levels[u.id] || 0;
    const cost = costOf(u);
    const disabled = score < cost ? "disabled" : "";
    return `<button class="upgrade" data-id="${u.id}" ${disabled}>
      <span class="name">${u.name}</span>
      <span class="desc">+${u.amount} ${u.desc} · куплено: ${level}</span>
      <span class="cost">${formatNumber(cost)}</span>
    </button>`;
  }).join("");
}

function renderPrestige() {
  const gain = prestigeGain();

  starsEl.textContent = prestigeStars;
  rebirthsEl.textContent = rebirths;
  prestigeMultEl.textContent = "×" + formatValue(prestigeMultiplier());

  prestigeBtn.disabled = gain < 1;
  prestigeBtn.textContent = gain > 0 ? `Переродиться (+${gain} ⭐)` : "Переродиться";

  if (gain < 1) {
    const need = Math.max(0, Math.ceil(FIRST_STAR_AT - runEarned));
    prestigeHintEl.textContent =
      `Заработай ещё ${formatNumber(need)} монет в этом забеге, чтобы получить первую звезду. ` +
      `Каждая звезда даёт +${Math.round(PRESTIGE_BONUS * 100)}% к доходу.`;
  } else {
    prestigeHintEl.textContent =
      `За этот забег дадут ${gain} ⭐. Монеты и улучшения сбросятся, ` +
      `а рекорд, достижения и бонус к доходу останутся.`;
  }
}

function renderAchievements() {
  achCountEl.textContent = `${unlocked.size}/${ACHIEVEMENTS.length}`;
  achGridEl.innerHTML = ACHIEVEMENTS.map((a) => {
    const on = unlocked.has(a.id);
    return `<div class="ach ${on ? "on" : ""}">
      <div class="ach-name">${on ? "🏆" : "🔒"} ${a.name}</div>
      <div class="ach-desc">${a.desc}</div>
    </div>`;
  }).join("");
}

// ---------- Действия игрока ----------
function handleClick() {
  const isCrit = Math.random() < CRIT_CHANCE;
  const gain = perClickValue() * (isCrit ? CRIT_MULT : 1);

  earn(gain);
  totalClicks += 1;
  if (isCrit) crits += 1;

  floatText(isCrit ? `КРИТ +${formatNumber(gain)}` : `+${formatNumber(gain)}`, isCrit);
  updateUI();
}

function buyUpgrade(id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade) return;

  const cost = costOf(upgrade);
  if (score < cost) return;

  score -= cost;
  levels[id] = (levels[id] || 0) + 1;
  updateUI();
}

function doPrestige() {
  const gain = prestigeGain();
  if (gain < 1) return;

  const ok = confirm(
    `Переродиться и получить ${gain} ⭐?\n\n` +
    `Монеты и улучшения сбросятся. Рекорд, достижения и бонус к доходу останутся.`
  );
  if (!ok) return;

  prestigeStars += gain;
  rebirths += 1;
  score = 0;
  levels = {};
  runEarned = 0;
  history.length = 0;

  removeGoldenCoin();
  scheduleGoldenCoin();

  showToast(`⭐ Перерождение! +${gain} звёзд`, "ach");
  pushHistory();
  updateUI();
  drawChart();
}

// ---------- Визуальные эффекты ----------
function floatText(text, isCrit) {
  const area = document.querySelector(".click-area");
  const el = document.createElement("span");
  el.className = "float" + (isCrit ? " crit" : "");
  el.textContent = text;
  el.style.left = 50 + (Math.random() * 20 - 10) + "%";
  area.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function showToast(text, kind = "") {
  const el = document.createElement("div");
  el.className = "toast " + kind;
  el.textContent = text;
  toastBox.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ---------- Золотая монета ----------
let goldenTimer = null;

function removeGoldenCoin() {
  const coin = document.querySelector(".golden-coin");
  if (coin) coin.remove();
}

function scheduleGoldenCoin() {
  if (goldenTimer) clearTimeout(goldenTimer);
  const delay = 15000 + Math.random() * 15000; // раз в 15–30 секунд
  goldenTimer = setTimeout(() => {
    spawnGoldenCoin();
    scheduleGoldenCoin();
  }, delay);
}

function goldenBonus() {
  return Math.max(
    10,
    Math.ceil(perSecondValue() * 30),
    Math.ceil(perClickValue() * 20)
  );
}

function spawnGoldenCoin() {
  if (document.querySelector(".golden-coin")) return;

  const coin = document.createElement("button");
  coin.className = "golden-coin";
  coin.textContent = "🪙";
  coin.title = "Поймай меня!";

  const margin = 70;
  coin.style.left = margin + Math.random() * (window.innerWidth - margin * 2) + "px";
  coin.style.top = margin + Math.random() * (window.innerHeight - margin * 2) + "px";

  coin.addEventListener("click", () => {
    const bonus = goldenBonus();
    earn(bonus);
    goldenCaught += 1;
    showToast(`🪙 Золотая монета: +${formatNumber(bonus)}`, "gold");
    coin.remove();
    updateUI();
  });

  document.body.appendChild(coin);
  setTimeout(() => coin.remove(), 8000); // исчезает через 8 секунд
}

// ---------- Достижения ----------
function checkAchievements() {
  for (const a of ACHIEVEMENTS) {
    if (unlocked.has(a.id)) continue;
    if (a.check()) {
      unlocked.add(a.id);
      showToast(`🏆 Достижение: ${a.name}`, "ach");
    }
  }
}

// ---------- График ----------
const history = []; // { t, score }

function pushHistory() {
  history.push({ t: Date.now(), score });
  if (history.length > 120) history.shift();
}

function drawChart() {
  const ctx = chartEl.getContext("2d");
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const w = chartEl.clientWidth;
  const h = chartEl.clientHeight;
  if (w === 0 || h === 0) return;

  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  if (chartEl.width !== bw || chartEl.height !== bh) {
    chartEl.width = bw;
    chartEl.height = bh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // сетка
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = (h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  if (history.length < 2) return;

  const values = history.map((p) => p.score);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const pad = 8;
  const stepX = w / (history.length - 1);
  const point = (i) => ({
    x: i * stepX,
    y: h - pad - ((history[i].score - min) / range) * (h - pad * 2),
  });

  // заливка под линией
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "rgba(255,209,102,0.35)");
  grad.addColorStop(1, "rgba(255,209,102,0)");
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i < history.length; i++) {
    const p = point(i);
    ctx.lineTo(p.x, p.y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // линия
  ctx.beginPath();
  for (let i = 0; i < history.length; i++) {
    const p = point(i);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.stroke();

  // последняя точка
  const last = point(history.length - 1);
  ctx.beginPath();
  ctx.arc(last.x, last.y, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd166";
  ctx.fill();
}

// ---------- Сохранение / загрузка ----------
function saveGame() {
  const data = {
    score,
    levels,
    totalClicks,
    lifetimeEarned,
    runEarned,
    crits,
    goldenCaught,
    prestigeStars,
    rebirths,
    record,
    recordDate,
    unlocked: [...unlocked],
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // в некоторых браузерах localStorage недоступен для file:// — не страшно
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);

    const num = (value, fallback) =>
      typeof value === "number" && Number.isFinite(value) ? value : fallback;

    score = num(data.score, 0);
    totalClicks = num(data.totalClicks, 0);
    lifetimeEarned = num(data.lifetimeEarned, 0);
    runEarned = num(data.runEarned, 0);
    crits = num(data.crits, 0);
    goldenCaught = num(data.goldenCaught, 0);
    prestigeStars = num(data.prestigeStars, 0);
    rebirths = num(data.rebirths, 0);
    record = num(data.record, 0);
    recordDate = num(data.recordDate, 0);

    if (data.levels && typeof data.levels === "object") {
      for (const u of UPGRADES) {
        if (typeof data.levels[u.id] === "number" && data.levels[u.id] >= 0) {
          levels[u.id] = data.levels[u.id];
        }
      }
    }

    if (Array.isArray(data.unlocked)) {
      const known = new Set(ACHIEVEMENTS.map((a) => a.id));
      for (const id of data.unlocked) {
        if (known.has(id)) unlocked.add(id);
      }
    }
  } catch {
    // повреждённое сохранение — начинаем заново
  }
}

function resetGame() {
  score = 0;
  levels = {};
  totalClicks = 0;
  lifetimeEarned = 0;
  runEarned = 0;
  crits = 0;
  goldenCaught = 0;
  prestigeStars = 0;
  rebirths = 0;
  record = 0;
  recordDate = 0;
  unlocked.clear();
  history.length = 0;

  removeGoldenCoin();
  try {
    for (const key of [SAVE_KEY, ...OLD_KEYS]) localStorage.removeItem(key);
  } catch {
    // localStorage может быть недоступен — игнорируем
  }

  pushHistory();
  updateUI();
  drawChart();
  scheduleGoldenCoin();
}

// ---------- Подписки на события ----------
clickBtn.addEventListener("click", handleClick);
shopEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button.upgrade");
  if (btn) buyUpgrade(btn.dataset.id);
});
prestigeBtn.addEventListener("click", doPrestige);
resetBtn.addEventListener("click", resetGame);
window.addEventListener("resize", drawChart);

// ---------- Главный цикл: раз в секунду ----------
setInterval(() => {
  const income = perSecondValue();
  if (income > 0) earn(income);

  pushHistory();
  updateUI();
  drawChart();
}, 1000);

// ---------- Старт ----------
loadGame();
pushHistory();
updateUI();
drawChart();
scheduleGoldenCoin();
