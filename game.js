// ============================================================
//  Игра «Кликер» — расширенная версия.
//  Клики, комбо, криты, типы золотых монет, задания, ежедневный
//  бонус, скидки, 14 улучшений, магазины звёзд и реликвий,
//  офлайн-доход, статистика, настройки, экспорт/импорт, PWA.
// ============================================================

const SAVE_KEY = "clicker-save-v4";
const OLD_KEYS = ["clicker-save-v3", "clicker-save-v2", "clicker-save"];
const DAY = 24 * 60 * 60 * 1000;

// ---------- Настройки баланса ----------
const CRIT_CHANCE = 0.08;
const CRIT_MULT = 8;
const FIRST_STAR_AT = 3000;
const OFFLINE_CAP_SECONDS = 8 * 60 * 60;
const OFFLINE_BASE_RATE = 0.4;

// Уровни перерождения: общее число звёзд даёт множитель к доходу.
const PRESTIGE_TIERS = [
  { stars: 0, mult: 1 },
  { stars: 10, mult: 1.5 },
  { stars: 25, mult: 2 },
  { stars: 50, mult: 3 },
  { stars: 100, mult: 4.5 },
  { stars: 200, mult: 7 },
  { stars: 400, mult: 11 },
  { stars: 800, mult: 18 },
];

// ---------- Улучшения ----------
// type:
//   click        — прибавка за клик
//   auto         — доход в секунду (clickBased — зависит от силы клика)
//   critChance   — +шанс крита
//   critMult     — +множитель крита
//   goldenFreq   — чаще золотые монеты
//   goldenBonus  — больше бонус золотых монет
const UPGRADES = [
  { id: "autoclick", type: "auto", clickBased: true, name: "🤖 Автоклик", baseCost: 20, costMult: 1.55, amount: 1 },
  { id: "finger", type: "click", name: "💪 Сильный палец", baseCost: 40, costMult: 2.0, amount: 1 },
  { id: "farm", type: "auto", name: "🌾 Ферма", baseCost: 300, costMult: 1.75, amount: 6 },
  { id: "mega", type: "click", name: "🦾 Мега-палец", baseCost: 800, costMult: 2.35, amount: 4 },
  { id: "critchance", type: "critChance", name: "🎯 Точный глаз", baseCost: 1500, costMult: 1.9, amount: 0.01 },
  { id: "critmult", type: "critMult", name: "💥 Тяжёлый удар", baseCost: 3000, costMult: 2.25, amount: 0.5 },
  { id: "factory", type: "auto", name: "🏭 Фабрика", baseCost: 5000, costMult: 1.9, amount: 35 },
  { id: "goldfreq", type: "goldenFreq", name: "🧲 Магнит", baseCost: 6000, costMult: 1.9, amount: 0.06 },
  { id: "goldbonus", type: "goldenBonus", name: "🍀 Удача", baseCost: 12000, costMult: 2.0, amount: 0.1 },
  { id: "cyber", type: "click", name: "⚡ Кибер-рука", baseCost: 15000, costMult: 2.8, amount: 20 },
  { id: "bank", type: "auto", name: "🏦 Банк", baseCost: 40000, costMult: 1.9, amount: 300 },
  { id: "neural", type: "click", name: "🧠 Нейро-палец", baseCost: 200000, costMult: 2.5, amount: 120 },
  { id: "space", type: "auto", name: "🚀 Космопорт", baseCost: 1000000, costMult: 1.9, amount: 2200 },
  { id: "quantum", type: "auto", name: "⚛️ Квантовый завод", baseCost: 10000000, costMult: 1.85, amount: 15000 },
];

// ---------- Магазин звёзд ----------
// Цена растёт с каждым уровнем: base + step * уровень.
const STAR_SHOP = [
  { id: "startCoins", name: "💰 Стартовый капитал", desc: "+2 500 монет после перерождения", base: 1, step: 1, max: 10 },
  { id: "click", name: "👆 Сила клика", desc: "+10% к силе клика", base: 1, step: 1, max: 10 },
  { id: "auto", name: "⚙️ Автоматизация", desc: "+10% к авто-доходу", base: 1, step: 1, max: 10 },
  { id: "crit", name: "🎯 Меткость", desc: "+1% к шансу крита", base: 1, step: 1, max: 10 },
  { id: "offline", name: "🌙 Офлайн-доход", desc: "+8% к офлайн-доходу", base: 2, step: 2, max: 5 },
];

// ---------- Магазин реликвий ----------
const RELIC_SHOP = [
  { id: "auto", name: "♾️ Вечный двигатель", desc: "+20% к авто-доходу", max: 5 },
  { id: "golden", name: "🍀 Золотая жила", desc: "+20% к бонусу монет", max: 5 },
  { id: "offline", name: "🌌 Глубокий сон", desc: "+8% к офлайн-доходу", max: 3 },
];

// ---------- Достижения ----------
const ACHIEVEMENTS = [
  { id: "first-click", name: "Первый клик", desc: "Сделай первый клик", check: () => totalClicks >= 1 },
  { id: "hundred", name: "Сотня", desc: "Заработай 100 монет всего", check: () => lifetimeEarned >= 100 },
  { id: "thousand", name: "Тысячник", desc: "1 000 монет всего", check: () => lifetimeEarned >= 1000 },
  { id: "million", name: "Миллионер", desc: "1 000 000 монет всего", check: () => lifetimeEarned >= 1000000 },
  { id: "tenm", name: "Десятимиллионник", desc: "10 000 000 монет всего", check: () => lifetimeEarned >= 10000000 },
  { id: "click100", name: "Кликер-маньяк", desc: "Сделай 100 кликов", check: () => totalClicks >= 100 },
  { id: "click1000", name: "Тысяча кликов", desc: "Сделай 1 000 кликов", check: () => totalClicks >= 1000 },
  { id: "shopper10", name: "Шопоголик", desc: "Купи 10 улучшений", check: () => totalLevels() >= 10 },
  { id: "shopper25", name: "Оптовик", desc: "Купи 25 улучшений", check: () => totalLevels() >= 25 },
  { id: "crit1", name: "Критический удар", desc: "Получи первый крит", check: () => crits >= 1 },
  { id: "crit100", name: "Критомёт", desc: "Нанеси 100 критов", check: () => crits >= 100 },
  { id: "golden1", name: "Золотая лихорадка", desc: "Поймай золотую монету", check: () => goldenCaught >= 1 },
  { id: "golden5", name: "Кладоискатель", desc: "Поймай 5 монет", check: () => goldenCaught >= 5 },
  { id: "combo25", name: "В ударе", desc: "Дойди до комбо ×25", check: () => maxCombo >= 25 },
  { id: "combo50", name: "Не остановить", desc: "Дойди до комбо ×50", check: () => maxCombo >= 50 },
  { id: "flow100", name: "Поток", desc: "100 монет в секунду", check: () => perSecondValue() >= 100 },
  { id: "flow1000", name: "Конвейер", desc: "1 000 монет в секунду", check: () => perSecondValue() >= 1000 },
  { id: "rage", name: "В ярости", desc: "Активируй ярость", check: () => rages >= 1 },
  { id: "chest", name: "Сундук", desc: "Открой сундук", check: () => chests >= 1 },
  { id: "rain", name: "Монетный дождь", desc: "Поймай монету из дождя", check: () => rains >= 1 },
  { id: "daily1", name: "Ежедневка", desc: "Забери ежедневный бонус", check: () => dailyClaims >= 1 },
  { id: "daily7", name: "Неделя", desc: "Серия из 7 дней", check: () => daily.streak >= 7 },
  { id: "quest5", name: "Исполнитель", desc: "Выполни 5 заданий", check: () => questsClaimed >= 5 },
  { id: "quest10", name: "Герой заданий", desc: "Выполни 10 заданий", check: () => questsClaimed >= 10 },
  { id: "rebirth1", name: "Новая жизнь", desc: "Переродись впервые", check: () => rebirths >= 1 },
  { id: "rebirth10", name: "Круговорот", desc: "10 перерождений", check: () => rebirths >= 10 },
  { id: "rebirth25", name: "Вечный", desc: "25 перерождений", check: () => rebirths >= 25 },
  { id: "stars50", name: "Звёздный", desc: "Собери 50 звёзд", check: () => prestigeStars >= 50 },
  { id: "offline", name: "Сон с пользой", desc: "Получи офлайн-доход", check: () => offlineCollected >= 1 },
];

// ---------- Состояние игры ----------
let score = 0;
let levels = {};
let totalClicks = 0;
let lifetimeEarned = 0;
let runEarned = 0;
let crits = 0;
let goldenCaught = 0;
let prestigeStars = 0;
let starBank = 0;
let rebirths = 0;
let record = 0;
let recordDate = 0;
let playTime = 0;
let bestPerSecond = 0;
let questsClaimed = 0;
let dailyClaims = 0;
let maxCombo = 0;
let rages = 0;
let chests = 0;
let rains = 0;
let offlineCollected = 0;
let autoTaps = 0;
let relics = 0;
let runPeak = 0;
let lastSeen = 0;

const unlocked = new Set();
let daily = { lastClaim: 0, streak: 0 };
let quests = [];
let starShop = { startCoins: 0, click: 0, auto: 0, crit: 0, offline: 0 };
let relicLevels = { auto: 0, golden: 0, offline: 0 };
let bestRuns = [];
let settings = { sound: true, vibrate: true, reducedMotion: false };

// Временное состояние (не сохраняется)
let comboCount = 0;
let comboLast = 0;
let rageUntil = 0;
let discount = null;
let nextDiscountAt = 0;
let buyMode = "1";
let goldenTimer = null;
let rainSession = 0;
let modalOpen = false;

// ---------- Элементы ----------
const scoreEl = document.getElementById("score");
const tabScoreEl = document.getElementById("tab-score");
const perClickEl = document.getElementById("per-click");
const perSecondEl = document.getElementById("per-second");
const critChanceEl = document.getElementById("crit-chance");
const critMultEl = document.getElementById("crit-mult");
const recordEl = document.getElementById("record");
const lifetimeEl = document.getElementById("lifetime");
const clickBtn = document.getElementById("click-btn");
const comboEl = document.getElementById("combo");
const comboMultEl = document.getElementById("combo-mult");
const comboFillEl = document.getElementById("combo-fill");
const buffsEl = document.getElementById("buffs");
const shopEl = document.getElementById("shop");
const dailyInfoEl = document.getElementById("daily-info");
const dailyBtn = document.getElementById("daily-btn");
const questsEl = document.getElementById("quests");
const questCountEl = document.getElementById("quest-count");
const starsEl = document.getElementById("stars");
const starBankEl = document.getElementById("star-bank");
const relicsEl = document.getElementById("relics");
const rebirthsEl = document.getElementById("rebirths");
const prestigeMultEl = document.getElementById("prestige-mult");
const starFillEl = document.getElementById("star-fill");
const prestigeHintEl = document.getElementById("prestige-hint");
const prestigeBtn = document.getElementById("prestige-btn");
const starShopEl = document.getElementById("star-shop");
const tierListEl = document.getElementById("tier-list");
const relicShopEl = document.getElementById("relic-shop");
const relicInfoEl = document.getElementById("relic-info");
const bestRunsEl = document.getElementById("best-runs");
const achGridEl = document.getElementById("achievements");
const achCountEl = document.getElementById("ach-count");
const statsEl = document.getElementById("stats-grid");
const settingsEl = document.getElementById("settings");
const toastBox = document.getElementById("toasts");
const chartEl = document.getElementById("chart");
const resetBtn = document.getElementById("reset-btn");

// ---------- Вычисления ----------
function prestigeTier() {
  let tier = PRESTIGE_TIERS[0];
  for (const t of PRESTIGE_TIERS) {
    if (prestigeStars >= t.stars) tier = t;
  }
  return tier;
}

function nextPrestigeTier() {
  return PRESTIGE_TIERS.find((t) => t.stars > prestigeStars) || null;
}

function prestigeMultiplier() {
  return prestigeTier().mult;
}

function starClickFactor() {
  return 1 + 0.1 * (starShop.click || 0);
}

function starAutoFactor() {
  return 1 + 0.1 * (starShop.auto || 0);
}

function relicAutoFactor() {
  return 1 + 0.2 * (relicLevels.auto || 0);
}

function goldenFactor() {
  return (1 + 0.1 * (levels.goldbonus || 0)) * (1 + 0.2 * (relicLevels.golden || 0));
}

function rageActive() {
  return Date.now() < rageUntil;
}

function rageMultiplier() {
  return rageActive() ? 5 : 1;
}

function basePerClick() {
  let value = 1;
  for (const u of UPGRADES) {
    if (u.type === "click") value += u.amount * (levels[u.id] || 0);
  }
  return value;
}

function perClickValue() {
  return basePerClick() * prestigeMultiplier() * starClickFactor() * rageMultiplier();
}

function basePerSecond() {
  let passive = 0;
  let clickBased = 0;
  const clickPower = basePerClick();
  for (const u of UPGRADES) {
    if (u.type !== "auto") continue;
    const lv = levels[u.id] || 0;
    if (u.clickBased) clickBased += u.amount * lv * clickPower;
    else passive += u.amount * lv;
  }
  return passive + clickBased * starClickFactor();
}

function perSecondValue() {
  return basePerSecond() * prestigeMultiplier() * starAutoFactor() * relicAutoFactor() * rageMultiplier();
}

function critChanceValue() {
  const c = CRIT_CHANCE + 0.01 * (levels.critchance || 0) + 0.01 * (starShop.crit || 0);
  return Math.min(0.6, c);
}

function critMultValue() {
  return CRIT_MULT + 0.5 * (levels.critmult || 0);
}

function totalLevels() {
  return Object.values(levels).reduce((sum, n) => sum + n, 0);
}

function comboMultiplier() {
  if (Date.now() - comboLast > 1500) return 1;
  return 1 + Math.min(Math.max(comboCount - 1, 0), 50) * 0.04;
}

function prestigeGain() {
  return Math.floor(Math.sqrt(runEarned / FIRST_STAR_AT));
}

function offlineRate() {
  return Math.min(1, OFFLINE_BASE_RATE + 0.08 * (starShop.offline || 0) + 0.08 * (relicLevels.offline || 0));
}

function goldenBonus() {
  const base = Math.max(8, Math.ceil(perSecondValue() * 12), Math.ceil(perClickValue() * 10));
  return Math.ceil(base * goldenFactor());
}

function goldenInterval() {
  const base = 20000 + Math.random() * 20000;
  const reduce = Math.min(0.6, (levels.goldfreq || 0) * 0.06);
  return base * (1 - reduce);
}

// ---------- Форматирование ----------
const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

function formatFull(n) {
  return Math.floor(n).toLocaleString("ru-RU");
}

function formatNumber(n) {
  if (!Number.isFinite(n)) return "0";
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString("ru-RU");

  let tier = Math.floor(Math.log10(n) / 3);
  tier = Math.min(tier, SUFFIXES.length - 1);
  const scaled = n / Math.pow(1000, tier);
  let text = scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2);
  text = text.replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
  return text + SUFFIXES[tier];
}

function formatValue(n) {
  if (!Number.isFinite(n)) return "0";
  const rounded = Math.round(n * 10) / 10;
  if (Math.abs(rounded) < 10000) return rounded.toLocaleString("ru-RU");
  return formatNumber(rounded);
}

function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h} ч ${m} мин`;
  if (m > 0) return `${m} мин ${s} с`;
  return `${s} с`;
}

// ---------- Начисление ----------
function earn(amount) {
  score += amount;
  runEarned += amount;
  lifetimeEarned += amount;
  if (score > runPeak) runPeak = score;
}

// ---------- Звук ----------
let audioCtx = null;

function initAudio() {
  if (audioCtx) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    audioCtx = null;
  }
}

function beep(freq, duration = 0.06, type = "square", gain = 0.035, delay = 0) {
  if (!settings.sound) return;
  initAudio();
  if (!audioCtx) return;
  try {
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  } catch {
    // звук не критичен
  }
}

function vibrate(ms) {
  if (!settings.vibrate) return;
  try {
    // Браузер ругается, если вибрацию вызвать без действия пользователя.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {
    // вибрация не критична
  }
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

function spawnParticles() {
  if (settings.reducedMotion) return;
  const fx = document.getElementById("fx");
  if (!fx) return;
  const rect = clickBtn.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  for (let i = 0; i < 14; i++) {
    const p = document.createElement("span");
    p.className = "particle";
    const angle = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 70;
    p.style.left = cx + "px";
    p.style.top = cy + "px";
    p.style.setProperty("--dx", Math.cos(angle) * dist + "px");
    p.style.setProperty("--dy", Math.sin(angle) * dist + "px");
    p.style.background = i % 2 ? "#ffd166" : "#ff9f43";
    fx.appendChild(p);
    setTimeout(() => p.remove(), 700);
  }
}

function screenFlash() {
  if (settings.reducedMotion) return;
  const flash = document.createElement("div");
  flash.className = "flash";
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 300);
}

function autoTapVisual() {
  if (settings.reducedMotion) return;
  clickBtn.classList.remove("auto-tap");
  void clickBtn.offsetWidth;
  clickBtn.classList.add("auto-tap");
  setTimeout(() => clickBtn.classList.remove("auto-tap"), 180);
}

function showToast(text, kind = "") {
  const el = document.createElement("div");
  el.className = "toast " + kind;
  el.textContent = text;
  toastBox.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ---------- Модальные окна ----------
function openModal({ title, body, buttons = [{ label: "OK", value: true, primary: true }] }) {
  return new Promise((resolve) => {
    const root = document.getElementById("modal-root");
    modalOpen = true;
    root.innerHTML = `<div class="modal-overlay">
      <div class="modal" role="dialog" aria-modal="true">
        <h3 class="modal-title"></h3>
        <div class="modal-body"></div>
        <div class="modal-actions"></div>
      </div>
    </div>`;

    root.querySelector(".modal-title").textContent = title;
    root.querySelector(".modal-body").innerHTML = body;
    const actions = root.querySelector(".modal-actions");

    const onKey = (e) => {
      if (e.key === "Escape") close(false);
    };

    const close = (value) => {
      if (!modalOpen) return;
      modalOpen = false;
      document.removeEventListener("keydown", onKey);
      root.innerHTML = "";
      resolve(value);
    };

    for (const b of buttons) {
      const btn = document.createElement("button");
      btn.className = "modal-btn" + (b.primary ? " primary" : "");
      btn.textContent = b.label;
      btn.addEventListener("click", () => close(b.value));
      actions.appendChild(btn);
    }

    const overlay = root.querySelector(".modal-overlay");
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close(false);
    });
    document.addEventListener("keydown", onKey);
  });
}

// ---------- Клик ----------
function handleClick() {
  if (modalOpen) return;

  const now = Date.now();
  if (now - comboLast < 900) comboCount += 1;
  else comboCount = 1;
  comboLast = now;
  maxCombo = Math.max(maxCombo, comboCount);

  initAudio();
  vibrate(8);

  const isCrit = Math.random() < critChanceValue();
  const mult = comboMultiplier();
  const gain = perClickValue() * mult * (isCrit ? critMultValue() : 1);

  earn(gain);
  totalClicks += 1;
  if (isCrit) {
    crits += 1;
    spawnParticles();
    screenFlash();
    beep(880, 0.09, "square", 0.04);
    beep(1320, 0.12, "square", 0.03, 0.05);
    vibrate(25);
  } else {
    beep(520, 0.04, "square", 0.025);
  }

  floatText(isCrit ? `КРИТ +${formatNumber(gain)}` : `+${formatNumber(gain)}`, isCrit);
  updateCore();
}

// ---------- Покупки ----------
function discountFactor(u) {
  return discount && discount.id === u.id && Date.now() < discount.until ? 0.7 : 1;
}

function costAtLevel(u, level) {
  return Math.ceil(u.baseCost * Math.pow(u.costMult, level) * discountFactor(u));
}

function costOf(u) {
  return costAtLevel(u, levels[u.id] || 0);
}

function totalCost(u, count) {
  let total = 0;
  const level = levels[u.id] || 0;
  for (let i = 0; i < count; i++) total += costAtLevel(u, level + i);
  return total;
}

function maxAffordable(u) {
  let count = 0;
  let spent = 0;
  const level = levels[u.id] || 0;
  while (count < 10000) {
    const cost = costAtLevel(u, level + count);
    if (spent + cost > score) break;
    spent += cost;
    count += 1;
  }
  return count;
}

function buyUpgrade(id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade) return;

  let count;
  if (buyMode === "max") count = maxAffordable(upgrade);
  else count = Number(buyMode) || 1;
  if (count < 1) return;

  const total = totalCost(upgrade, count);
  if (score < total) return;

  score -= total;
  levels[id] = (levels[id] || 0) + count;
  beep(700, 0.05, "sine", 0.03);
  vibrate(6);
  updateUI();
}

function upgradeDesc(u) {
  switch (u.type) {
    case "click":
      return `+${formatValue(u.amount)} за клик`;
    case "auto":
      return u.clickBased
        ? `+${formatValue(u.amount)} к силе клика/сек`
        : `+${formatValue(u.amount)} в секунду`;
    case "critChance":
      return `+${Math.round(u.amount * 100)}% шанс крита`;
    case "critMult":
      return `+${formatValue(u.amount)}× урон крита`;
    case "goldenFreq":
      return `−${Math.round(u.amount * 100)}% интервал монет`;
    case "goldenBonus":
      return `+${Math.round(u.amount * 100)}% бонус монет`;
    default:
      return "";
  }
}

// ---------- Перерождение ----------
async function doPrestige() {
  const gain = prestigeGain();
  if (gain < 1) return;

  const ok = await openModal({
    title: "Переродиться?",
    body: `<p>Ты получишь <b>+${gain} ⭐</b>.</p>
      <p class="muted small">Звёзды повышают уровень множителя и тратятся в магазине звёзд. Монеты и улучшения сбросятся, а рекорд, достижения, магазины и множитель останутся.</p>`,
    buttons: [
      { label: "Отмена", value: false },
      { label: `Переродиться (+${gain} ⭐)`, value: true, primary: true },
    ],
  });
  if (!ok) return;

  bestRuns.push({ score: Math.max(runPeak, score), date: Date.now(), rebirths: rebirths + 1 });
  bestRuns.sort((a, b) => b.score - a.score);
  bestRuns = bestRuns.slice(0, 5);

  const multBefore = prestigeMultiplier();
  prestigeStars += gain;
  starBank += gain;
  rebirths += 1;

  let relicGain = 0;
  if (rebirths % 3 === 0) {
    relics += 1;
    relicGain = 1;
  }

  score = (starShop.startCoins || 0) * 2500;
  levels = {};
  runEarned = 0;
  runPeak = score;
  history.length = 0;
  comboCount = 0;
  comboLast = 0;
  rageUntil = 0;
  discount = null;
  nextDiscountAt = Date.now() + 60000 + Math.random() * 60000;

  removeGoldenCoin();
  scheduleGoldenCoin();

  showToast(
    `⭐ Перерождение! +${gain} звёзд` + (relicGain ? `, +${relicGain} реликвия` : ""),
    "ach"
  );
  const multAfter = prestigeMultiplier();
  if (multAfter !== multBefore) {
    showToast(`🌟 Уровень перерождения: множитель ×${formatValue(multAfter)}`, "gold");
  }
  beep(660, 0.1, "sine", 0.04);
  beep(990, 0.2, "sine", 0.03, 0.1);
  vibrate(30);

  pushHistory();
  updateUI();
  drawChart();
}

// ---------- Золотые монеты ----------
const GOLDEN_TYPES = [
  { id: "normal", icon: "🪙", weight: 55, cls: "" },
  { id: "rage", icon: "🔥", weight: 20, cls: "rage" },
  { id: "rain", icon: "🌧️", weight: 12, cls: "rain" },
  { id: "chest", icon: "🎁", weight: 8, cls: "chest" },
  { id: "mega", icon: "💎", weight: 5, cls: "mega" },
];

function pickGoldenType() {
  const total = GOLDEN_TYPES.reduce((sum, t) => sum + t.weight, 0);
  let roll = Math.random() * total;
  for (const t of GOLDEN_TYPES) {
    roll -= t.weight;
    if (roll <= 0) return t;
  }
  return GOLDEN_TYPES[0];
}

function removeGoldenCoin() {
  document.querySelectorAll(".golden-coin").forEach((coin) => coin.remove());
}

function scheduleGoldenCoin() {
  if (goldenTimer) clearTimeout(goldenTimer);
  goldenTimer = setTimeout(() => {
    spawnGoldenCoin();
    scheduleGoldenCoin();
  }, goldenInterval());
}

function spawnGoldenCoin() {
  if (document.querySelector(".golden-coin")) return;
  if (modalOpen) return;

  const type = pickGoldenType();
  const coin = document.createElement("button");
  coin.className = "golden-coin " + type.cls;
  coin.textContent = type.icon;
  coin.dataset.type = type.id;
  coin.title = "Поймай меня!";

  const margin = 70;
  coin.style.left = margin + Math.random() * Math.max(0, window.innerWidth - margin * 2) + "px";
  coin.style.top = margin + Math.random() * Math.max(0, window.innerHeight - margin * 2) + "px";

  coin.addEventListener("click", () => {
    catchGolden(type);
    coin.remove();
  });

  document.body.appendChild(coin);
  setTimeout(() => coin.remove(), 8000);
}

function catchGolden(type) {
  goldenCaught += 1;
  const bonus = goldenBonus();

  switch (type.id) {
    case "normal":
      earn(bonus);
      showToast(`🪙 Золотая монета: +${formatNumber(bonus)}`, "gold");
      break;
    case "mega":
      earn(bonus * 10);
      showToast(`💎 Мега-монета: +${formatNumber(bonus * 10)}`, "gold");
      break;
    case "chest":
      chests += 1;
      starBank += 1;
      prestigeStars += 1;
      showToast("🎁 Сундук: +1 ⭐", "ach");
      break;
    case "rage":
      rages += 1;
      rageUntil = Date.now() + 15000;
      showToast("🔥 Ярость: доход ×5 на 15 секунд", "ach");
      break;
    case "rain": {
      startCoinRain(bonus);
      showToast("🌧️ Монетный дождь!", "gold");
      break;
    }
  }

  beep(820, 0.08, "sine", 0.04);
  vibrate(15);
  updateUI();
}

function startCoinRain(base) {
  rainSession += 1;
  const session = rainSession;
  let spawned = 0;

  const timer = setInterval(() => {
    if (session !== rainSession || spawned >= 8) {
      clearInterval(timer);
      return;
    }
    spawned += 1;

    const coin = document.createElement("button");
    coin.className = "rain-coin";
    coin.textContent = "🪙";
    coin.style.left = 10 + Math.random() * 80 + "vw";
    coin.style.top = 10 + Math.random() * 60 + "vh";

    coin.addEventListener("click", () => {
      const gain = Math.max(1, Math.ceil(base / 3));
      earn(gain);
      rains += 1;
      showToast(`🪙 +${formatNumber(gain)}`, "gold");
      coin.remove();
      updateUI();
    });

    document.body.appendChild(coin);
    setTimeout(() => coin.remove(), 4000);
  }, 350);
}

// ---------- Скидки ----------
function startDiscount() {
  const upgrade = UPGRADES[Math.floor(Math.random() * UPGRADES.length)];
  discount = { id: upgrade.id, until: Date.now() + 30000 };
  nextDiscountAt = Date.now() + 60000 + Math.random() * 60000;
  showToast(`🏷️ Скидка 30% на «${upgrade.name}» — 30 секунд`, "ach");
}

// ---------- Достижения ----------
function checkAchievements() {
  let changed = false;
  for (const a of ACHIEVEMENTS) {
    if (unlocked.has(a.id)) continue;
    if (a.check()) {
      unlocked.add(a.id);
      changed = true;
      showToast(`🏆 Достижение: ${a.name}`, "ach");
      beep(740, 0.08, "sine", 0.03);
      beep(980, 0.12, "sine", 0.03, 0.08);
    }
  }
  return changed;
}

// ---------- Задания ----------
const QUEST_KINDS = ["clicks", "crits", "golden", "buys", "earn"];

function questCounter(kind) {
  switch (kind) {
    case "clicks": return totalClicks;
    case "crits": return crits;
    case "golden": return goldenCaught;
    case "buys": return totalLevels();
    case "earn": return lifetimeEarned;
    default: return 0;
  }
}

function makeQuest() {
  const kind = QUEST_KINDS[Math.floor(Math.random() * QUEST_KINDS.length)];
  let target;

  switch (kind) {
    case "clicks": target = 25 + Math.floor(Math.random() * 36); break;
    case "crits": target = 2 + Math.floor(Math.random() * 4); break;
    case "golden": target = 1 + Math.floor(Math.random() * 2); break;
    case "buys": target = 2 + Math.floor(Math.random() * 4); break;
    default: target = Math.max(80, Math.floor(perSecondValue() * 90 + perClickValue() * 25)); break;
  }

  // Награда — примерно 30 секунд дохода (или 25 кликов), но не меньше 35 монет.
  const reward = Math.max(
    35,
    Math.floor(Math.max(perSecondValue() * 30, perClickValue() * 25, 35) * (0.85 + Math.random() * 0.3))
  );

  return { kind, target, start: questCounter(kind), reward };
}

function isQuestValid(q) {
  return (
    q && typeof q === "object" &&
    QUEST_KINDS.includes(q.kind) &&
    Number.isFinite(q.target) && q.target > 0 &&
    Number.isFinite(q.start) &&
    Number.isFinite(q.reward) && q.reward > 0
  );
}

function questName(q) {
  switch (q.kind) {
    case "clicks": return `Сделай ${formatNumber(q.target)} кликов`;
    case "crits": return `Нанеси ${formatNumber(q.target)} крита`;
    case "golden": return `Поймай золотые монеты (${q.target})`;
    case "buys": return `Купи ${formatNumber(q.target)} улучшения`;
    default: return `Заработай ${formatNumber(q.target)} монет`;
  }
}

function questProgress(q) {
  return Math.max(0, questCounter(q.kind) - q.start);
}

function claimQuest(index) {
  const q = quests[index];
  if (!q) return;
  if (questProgress(q) < q.target) return;

  earn(q.reward);
  questsClaimed += 1;
  quests[index] = makeQuest();
  showToast(`📜 Задание выполнено: +${formatNumber(q.reward)}`, "gold");
  beep(760, 0.07, "sine", 0.03);
  updateUI();
}

// ---------- Ежедневный бонус ----------
function canClaimDaily() {
  return !daily.lastClaim || Date.now() - daily.lastClaim >= DAY;
}

function nextStreak() {
  if (!daily.lastClaim) return 1;
  return Date.now() - daily.lastClaim < 2 * DAY ? daily.streak + 1 : 1;
}

function dailyBase() {
  return Math.max(150, Math.ceil(perSecondValue() * 300), Math.ceil(perClickValue() * 40));
}

function dailyRewardPreview() {
  return Math.floor(dailyBase() * (1 + 0.2 * (nextStreak() - 1)));
}

function claimDaily() {
  if (!canClaimDaily()) return;

  const now = Date.now();
  daily.streak = nextStreak();
  daily.lastClaim = now;
  dailyClaims += 1;

  let bonus = dailyBase();
  bonus = Math.floor(bonus * (1 + 0.2 * (daily.streak - 1)));
  earn(bonus);

  let extra = "";
  if (daily.streak % 7 === 0) {
    starBank += 1;
    prestigeStars += 1;
    extra = " +1 ⭐";
  }

  showToast(`🎁 Ежедневный бонус: +${formatNumber(bonus)}${extra}`, "gold");
  beep(660, 0.08, "sine", 0.04);
  beep(880, 0.12, "sine", 0.03, 0.08);
  updateUI();
}

// ---------- Магазин звёзд ----------
function starShopCost(item) {
  return item.base + item.step * (starShop[item.id] || 0);
}

function buyStar(id) {
  const item = STAR_SHOP.find((x) => x.id === id);
  if (!item) return;
  const level = starShop[id] || 0;
  const cost = starShopCost(item);
  if (level >= item.max || starBank < cost) return;

  starBank -= cost;
  starShop[id] = level + 1;
  beep(760, 0.07, "sine", 0.03);
  showToast(`⭐ Куплено: ${item.name}`, "ach");
  updateUI();
}

// ---------- Магазин реликвий ----------
function buyRelic(id) {
  const item = RELIC_SHOP.find((x) => x.id === id);
  if (!item) return;
  const level = relicLevels[id] || 0;
  if (level >= item.max || relics < 1) return;

  relics -= 1;
  relicLevels[id] = level + 1;
  beep(780, 0.07, "sine", 0.03);
  showToast(`🔮 Куплено: ${item.name}`, "ach");
  updateUI();
}

// ---------- График ----------
const history = [];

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

  const last = point(history.length - 1);
  ctx.beginPath();
  ctx.arc(last.x, last.y, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd166";
  ctx.fill();
}

// ---------- Отрисовка ----------
function renderBuffs() {
  const now = Date.now();
  let html = "";

  if (rageUntil > now) {
    html += `<span class="buff rage">🔥 Ярость ×5 · ${Math.ceil((rageUntil - now) / 1000)} с</span>`;
  }
  if (discount && now < discount.until) {
    const u = UPGRADES.find((x) => x.id === discount.id);
    html += `<span class="buff discount">🏷️ −30% ${u ? u.name : ""} · ${Math.ceil((discount.until - now) / 1000)} с</span>`;
  }

  buffsEl.innerHTML = html;
}

function renderShop() {
  shopEl.innerHTML = UPGRADES.map((u) => {
    const level = levels[u.id] || 0;
    let count = 1;
    let total = 0;
    let maxN = 0;

    if (buyMode === "max") {
      maxN = maxAffordable(u);
      count = Math.max(1, maxN);
      total = maxN > 0 ? totalCost(u, maxN) : costOf(u);
    } else {
      count = Number(buyMode) || 1;
      total = totalCost(u, count);
    }

    const affordable = buyMode === "max" ? maxN > 0 : score >= total;
    const disc = discount && discount.id === u.id && Date.now() < discount.until;
    const priceLabel =
      buyMode === "1"
        ? formatNumber(total)
        : `×${buyMode === "max" ? (maxN > 0 ? maxN : "—") : count} · ${formatNumber(total)}`;

    return `<button class="upgrade ${disc ? "discounted" : ""}" data-id="${u.id}" ${affordable ? "" : "disabled"}>
      <span class="name">${u.name}${disc ? '<span class="badge">−30%</span>' : ""}</span>
      <span class="desc">${upgradeDesc(u)} · куплено: ${level}</span>
      <span class="cost">${priceLabel}</span>
    </button>`;
  }).join("");

  document.querySelectorAll("#buy-mode button").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === buyMode);
  });

  const eventEl = document.getElementById("shop-event");
  if (discount && Date.now() < discount.until) {
    const u = UPGRADES.find((x) => x.id === discount.id);
    eventEl.textContent = `🔥 −30% ${u ? u.name : ""} · ${Math.ceil((discount.until - Date.now()) / 1000)} с`;
  } else {
    eventEl.textContent = "";
  }
}

function renderQuests() {
  let doneCount = 0;
  questsEl.innerHTML = quests.map((q, i) => {
    const progress = questProgress(q);
    const done = progress >= q.target;
    if (done) doneCount += 1;
    const pct = Math.min(100, Math.floor((progress / q.target) * 100));

    return `<div class="quest ${done ? "done" : ""}">
      <div class="quest-top">
        <span>${questName(q)}</span>
        <span class="quest-reward">${formatNumber(q.reward)} 🪙</span>
      </div>
      <div class="quest-bar"><div style="width:${pct}%"></div></div>
      <div class="quest-bottom">
        <span>${formatNumber(Math.min(progress, q.target))} / ${formatNumber(q.target)}</span>
        ${done ? `<button class="mini-btn primary" data-claim="${i}">Забрать</button>` : "<span></span>"}
      </div>
    </div>`;
  }).join("");

  questCountEl.textContent = `${doneCount}/3`;
}

function renderDaily() {
  if (canClaimDaily()) {
    dailyInfoEl.textContent = `Серия: ${daily.streak} дн. · награда ≈ ${formatNumber(dailyRewardPreview())} монет`;
    dailyBtn.disabled = false;
    dailyBtn.textContent = "Забрать";
  } else {
    const left = daily.lastClaim + DAY - Date.now();
    dailyInfoEl.textContent = `Серия: ${daily.streak} дн. · следующий через ${formatDuration(left)}`;
    dailyBtn.disabled = true;
    dailyBtn.textContent = "Уже получено";
  }
}

function renderTiers() {
  if (!tierListEl) return;
  tierListEl.innerHTML = PRESTIGE_TIERS.map((t, i) => {
    const reached = prestigeStars >= t.stars;
    const next = !reached && (i === 0 || prestigeStars >= PRESTIGE_TIERS[i - 1].stars);
    return `<span class="tier ${reached ? "on" : ""} ${next ? "next" : ""}">${t.stars} ⭐ · ×${formatValue(t.mult)}</span>`;
  }).join("");
}

function renderPrestige() {
  const gain = prestigeGain();
  const tier = prestigeTier();
  const nextTier = nextPrestigeTier();

  starsEl.textContent = formatNumber(prestigeStars);
  starBankEl.textContent = formatNumber(starBank);
  relicsEl.textContent = formatNumber(relics);
  rebirthsEl.textContent = formatNumber(rebirths);
  prestigeMultEl.textContent = "×" + formatValue(tier.mult);

  const next = FIRST_STAR_AT * Math.pow(gain + 1, 2);
  const prev = FIRST_STAR_AT * Math.pow(gain, 2);
  const pct = Math.min(100, Math.max(0, ((runEarned - prev) / (next - prev)) * 100));
  starFillEl.style.width = pct + "%";

  prestigeBtn.disabled = gain < 1;
  prestigeBtn.textContent = gain > 0 ? `Переродиться (+${gain} ⭐)` : "Переродиться";

  if (gain < 1) {
    const need = Math.max(0, Math.ceil(FIRST_STAR_AT - runEarned));
    prestigeHintEl.textContent =
      `Заработай ещё ${formatNumber(need)} монет за этот забег, чтобы получить первую звезду. ` +
      `Уровни: 10⭐ → ×1,5, 25⭐ → ×2, 50⭐ → ×3. Звёзды тратятся в магазине, но общее число всегда даёт множитель.`;
  } else {
    const need = Math.max(0, next - runEarned);
    let extra = `До следующей звезды: ${formatNumber(need)}. `;
    if (nextTier) {
      extra += `До уровня ×${formatValue(nextTier.mult)}: ещё ${formatNumber(nextTier.stars - prestigeStars)} ⭐. `;
    } else {
      extra += "Достигнут максимальный уровень. ";
    }
    prestigeHintEl.textContent =
      `За этот забег дадут ${gain} ⭐. ${extra}` +
      `Монеты и улучшения сбросятся, а достижения и магазины останутся.`;
  }
}

function renderStarShop() {
  starShopEl.innerHTML = STAR_SHOP.map((item) => {
    const level = starShop[item.id] || 0;
    const maxed = level >= item.max;
    const cost = starShopCost(item);
    const affordable = !maxed && starBank >= cost;

    return `<button class="shop-item" data-star="${item.id}" ${affordable ? "" : "disabled"}>
      <span class="name">${item.name}</span>
      <span class="desc">${item.desc} · ур. ${level}/${item.max}</span>
      <span class="price">${maxed ? "MAX" : cost + " ⭐"}</span>
    </button>`;
  }).join("");
}

function renderRelicShop() {
  relicInfoEl.textContent = `Свободно реликвий: ${formatNumber(relics)} · +1 за каждые 3 перерождения.`;

  relicShopEl.innerHTML = RELIC_SHOP.map((item) => {
    const level = relicLevels[item.id] || 0;
    const maxed = level >= item.max;
    const affordable = !maxed && relics >= 1;

    return `<button class="shop-item" data-relic="${item.id}" ${affordable ? "" : "disabled"}>
      <span class="name">${item.name}</span>
      <span class="desc">${item.desc} · ур. ${level}/${item.max}</span>
      <span class="price">${maxed ? "MAX" : "1 🔮"}</span>
    </button>`;
  }).join("");
}

function renderBestRuns() {
  if (!bestRuns.length) {
    bestRunsEl.innerHTML = `<div class="muted small">Пока пусто — переродись, чтобы попасть в зал рекордов.</div>`;
    return;
  }

  bestRunsEl.innerHTML = bestRuns
    .map(
      (run, i) => `<div class="record-row">
        <span>${i + 1}.</span>
        <b>${formatNumber(run.score)}</b>
        <span class="muted small">${new Date(run.date).toLocaleDateString("ru-RU")}</span>
      </div>`
    )
    .join("");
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

function renderStats() {
  const rows = [
    ["Кликов всего", formatNumber(totalClicks)],
    ["Критов", formatNumber(crits)],
    ["Поймано монет", formatNumber(goldenCaught)],
    ["Лучший доход/сек", formatValue(bestPerSecond)],
    ["Время в игре", formatDuration(playTime * 1000)],
    ["Перерождений", formatNumber(rebirths)],
    ["Звёзд всего", formatNumber(prestigeStars)],
    ["Множитель", "×" + formatValue(prestigeMultiplier())],
    ["Заданий выполнено", formatNumber(questsClaimed)],
    ["Рекорд забега", formatNumber(runPeak)],
    ["Авто-кликов", formatNumber(autoTaps)],
  ];

  statsEl.innerHTML = rows
    .map(([name, value]) => `<div class="stat-row"><span>${name}</span><b>${value}</b></div>`)
    .join("");
}

function applySettingsToBody() {
  document.body.classList.toggle("reduce-motion", !!settings.reducedMotion);
}

function renderSettings() {
  settingsEl.innerHTML = `
    <button class="toggle ${settings.sound ? "on" : ""}" data-toggle="sound">
      <span>🔊 Звук</span><span class="sw"></span>
    </button>
    <button class="toggle ${settings.vibrate ? "on" : ""}" data-toggle="vibrate">
      <span>📳 Вибрация</span><span class="sw"></span>
    </button>
    <button class="toggle ${settings.reducedMotion ? "on" : ""}" data-toggle="reducedMotion">
      <span>🎞️ Меньше анимаций</span><span class="sw"></span>
    </button>
    <div class="settings-actions">
      <button class="mini-btn" data-action="export">💾 Экспорт</button>
      <button class="mini-btn" data-action="import">📂 Импорт</button>
    </div>
    <input type="file" id="import-file" accept="application/json,.json" hidden />
  `;
}

function updateCore() {
  if (score > record) {
    record = score;
    recordDate = Date.now();
  }
  if (score > runPeak) runPeak = score;
  if (perSecondValue() > bestPerSecond) bestPerSecond = perSecondValue();

  scoreEl.textContent = formatNumber(score);
  scoreEl.title = formatFull(score) + " монет";
  tabScoreEl.textContent = formatNumber(score);
  perClickEl.textContent = formatValue(perClickValue());
  perSecondEl.textContent = formatValue(perSecondValue());
  critChanceEl.textContent = Math.round(critChanceValue() * 100) + "%";
  critMultEl.textContent = formatValue(critMultValue());
  recordEl.textContent = formatNumber(record);
  recordEl.title = recordDate ? new Date(recordDate).toLocaleString("ru-RU") : "";
  lifetimeEl.textContent = formatNumber(lifetimeEarned);

  const mult = comboMultiplier();
  comboMultEl.textContent = "×" + mult.toFixed(2).replace(/\.?0+$/, "");
  comboFillEl.style.width = Math.min(100, (comboCount / 50) * 100) + "%";
  comboEl.classList.toggle("active", comboCount >= 2 && Date.now() - comboLast < 1500);

  renderBuffs();
  if (checkAchievements()) renderAchievements();
  saveGame();
}

function updateUI() {
  updateCore();
  renderShop();
  renderQuests();
  renderDaily();
  renderPrestige();
  renderTiers();
  renderStarShop();
  renderRelicShop();
  renderBestRuns();
  renderAchievements();
  renderStats();
}

// ---------- Сохранение ----------
function serialize() {
  return {
    v: 4,
    score,
    levels,
    totalClicks,
    lifetimeEarned,
    runEarned,
    crits,
    goldenCaught,
    prestigeStars,
    starBank,
    rebirths,
    record,
    recordDate,
    playTime,
    bestPerSecond,
    questsClaimed,
    dailyClaims,
    maxCombo,
    rages,
    chests,
    rains,
    offlineCollected,
    autoTaps,
    relics,
    runPeak,
    daily,
    quests,
    starShop,
    relicLevels,
    bestRuns,
    settings,
    unlocked: [...unlocked],
    lastSeen: Date.now(),
  };
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serialize()));
  } catch {
    // localStorage может быть недоступен — не страшно
  }
}

function applySave(data) {
  const num = (value, fallback) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;

  score = Math.max(0, num(data.score, 0));
  totalClicks = Math.max(0, num(data.totalClicks, 0));
  lifetimeEarned = Math.max(0, num(data.lifetimeEarned, 0));
  runEarned = Math.max(0, num(data.runEarned, 0));
  crits = Math.max(0, num(data.crits, 0));
  goldenCaught = Math.max(0, num(data.goldenCaught, 0));
  prestigeStars = Math.max(0, num(data.prestigeStars, 0));
  starBank = Math.max(0, num(data.starBank, prestigeStars));
  rebirths = Math.max(0, num(data.rebirths, 0));
  record = Math.max(0, num(data.record, 0));
  recordDate = Math.max(0, num(data.recordDate, 0));
  playTime = Math.max(0, num(data.playTime, 0));
  bestPerSecond = Math.max(0, num(data.bestPerSecond, 0));
  questsClaimed = Math.max(0, num(data.questsClaimed, 0));
  dailyClaims = Math.max(0, num(data.dailyClaims, 0));
  maxCombo = Math.max(0, num(data.maxCombo, 0));
  rages = Math.max(0, num(data.rages, 0));
  chests = Math.max(0, num(data.chests, 0));
  rains = Math.max(0, num(data.rains, 0));
  offlineCollected = Math.max(0, num(data.offlineCollected, 0));
  autoTaps = Math.max(0, num(data.autoTaps, 0));
  relics = Math.max(0, num(data.relics, 0));
  runPeak = Math.max(0, num(data.runPeak, score));
  lastSeen = Math.max(0, num(data.lastSeen, 0));

  daily = {
    lastClaim: Math.max(0, num(data.daily && data.daily.lastClaim, 0)),
    streak: Math.max(0, num(data.daily && data.daily.streak, 0)),
  };

  levels = {};
  if (data.levels && typeof data.levels === "object") {
    for (const u of UPGRADES) {
      const value = data.levels[u.id];
      if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
        levels[u.id] = Math.floor(value);
      }
    }
  }

  starShop = { startCoins: 0, click: 0, auto: 0, crit: 0, offline: 0 };
  if (data.starShop && typeof data.starShop === "object") {
    for (const key of Object.keys(starShop)) {
      starShop[key] = Math.max(0, Math.floor(num(data.starShop[key], 0)));
    }
  }

  relicLevels = { auto: 0, golden: 0, offline: 0 };
  if (data.relicLevels && typeof data.relicLevels === "object") {
    for (const key of Object.keys(relicLevels)) {
      relicLevels[key] = Math.max(0, Math.floor(num(data.relicLevels[key], 0)));
    }
  }

  settings = {
    sound: data.settings ? data.settings.sound !== false : true,
    vibrate: data.settings ? data.settings.vibrate !== false : true,
    reducedMotion: data.settings ? data.settings.reducedMotion === true : false,
  };

  unlocked.clear();
  if (Array.isArray(data.unlocked)) {
    const known = new Set(ACHIEVEMENTS.map((a) => a.id));
    for (const id of data.unlocked) {
      if (known.has(id)) unlocked.add(id);
    }
  }

  bestRuns = [];
  if (Array.isArray(data.bestRuns)) {
    bestRuns = data.bestRuns
      .filter((r) => r && Number.isFinite(r.score) && Number.isFinite(r.date))
      .map((r) => ({ score: Math.max(0, r.score), date: r.date, rebirths: num(r.rebirths, 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }

  quests = [];
  if (Array.isArray(data.quests)) {
    for (const q of data.quests) {
      if (isQuestValid(q)) quests.push({ kind: q.kind, target: q.target, start: q.start, reward: q.reward });
    }
  }
  if (quests.length !== 3) {
    quests = [makeQuest(), makeQuest(), makeQuest()];
  }
}

function loadGame() {
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
    if (!raw) raw = localStorage.getItem("clicker-save-v3");
  } catch {
    raw = null;
  }
  if (!raw) return;

  try {
    applySave(JSON.parse(raw));
  } catch {
    // повреждённое сохранение — начинаем заново
  }
}

function computeOffline() {
  if (!lastSeen || lastSeen <= 0) return null;
  const elapsed = Math.min(OFFLINE_CAP_SECONDS, Math.max(0, (Date.now() - lastSeen) / 1000));
  if (elapsed < 60) return null;

  const rate = offlineRate();
  const amount = Math.floor(perSecondValue() * elapsed * rate);
  if (amount < 1) return null;

  return { elapsed, amount, rate };
}

// ---------- Экспорт / импорт ----------
function exportSave() {
  try {
    const json = JSON.stringify(serialize(), null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clicker-save.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("💾 Сохранение скачано", "ach");
  } catch {
    showToast("❌ Не удалось экспортировать", "");
  }
}

function importSaveFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (!data || typeof data !== "object") throw new Error("bad save");
      applySave(data);
      lastSeen = Date.now();
      applySettingsToBody();
      renderSettings();
      updateUI();
      drawChart();
      showToast("✅ Сохранение загружено", "ach");
    } catch {
      showToast("❌ Неверный файл сохранения", "");
    }
  };
  reader.readAsText(file);
}

// ---------- Сброс ----------
async function resetGame() {
  const ok = await openModal({
    title: "Сбросить всё?",
    body: `<p>Прогресс, достижения, звёзды, реликвии и рекорды будут удалены.</p>
      <p class="muted small">Это действие нельзя отменить.</p>`,
    buttons: [
      { label: "Отмена", value: false },
      { label: "Сбросить", value: true, primary: true },
    ],
  });
  if (!ok) return;

  score = 0;
  levels = {};
  totalClicks = 0;
  lifetimeEarned = 0;
  runEarned = 0;
  crits = 0;
  goldenCaught = 0;
  prestigeStars = 0;
  starBank = 0;
  rebirths = 0;
  record = 0;
  recordDate = 0;
  playTime = 0;
  bestPerSecond = 0;
  questsClaimed = 0;
  dailyClaims = 0;
  maxCombo = 0;
  rages = 0;
  chests = 0;
  rains = 0;
  offlineCollected = 0;
  autoTaps = 0;
  relics = 0;
  runPeak = 0;
  lastSeen = 0;
  comboCount = 0;
  comboLast = 0;
  rageUntil = 0;
  discount = null;
  unlocked.clear();
  daily = { lastClaim: 0, streak: 0 };
  starShop = { startCoins: 0, click: 0, auto: 0, crit: 0, offline: 0 };
  relicLevels = { auto: 0, golden: 0, offline: 0 };
  bestRuns = [];
  quests = [makeQuest(), makeQuest(), makeQuest()];
  history.length = 0;
  rainSession += 1;
  nextDiscountAt = Date.now() + 60000 + Math.random() * 60000;

  removeGoldenCoin();
  document.querySelectorAll(".rain-coin").forEach((coin) => coin.remove());
  try {
    for (const key of [SAVE_KEY, ...OLD_KEYS]) localStorage.removeItem(key);
  } catch {
    // localStorage может быть недоступен — игнорируем
  }

  pushHistory();
  updateUI();
  drawChart();
  scheduleGoldenCoin();
  showToast("Прогресс сброшен", "");
}

// ---------- Настройки ----------
function toggleSetting(key) {
  settings[key] = !settings[key];
  if (key === "reducedMotion") applySettingsToBody();
  if (key === "sound" && settings.sound) beep(700, 0.06, "sine", 0.03);
  renderSettings();
  saveGame();
}

// ---------- События ----------
clickBtn.addEventListener("click", handleClick);

shopEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button.upgrade");
  if (btn && !btn.disabled) buyUpgrade(btn.dataset.id);
});

document.getElementById("buy-mode").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-mode]");
  if (!btn) return;
  buyMode = btn.dataset.mode;
  updateUI();
});

questsEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-claim]");
  if (btn) claimQuest(Number(btn.dataset.claim));
});

starShopEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-star]");
  if (btn && !btn.disabled) buyStar(btn.dataset.star);
});

relicShopEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-relic]");
  if (btn && !btn.disabled) buyRelic(btn.dataset.relic);
});

dailyBtn.addEventListener("click", claimDaily);
prestigeBtn.addEventListener("click", doPrestige);
resetBtn.addEventListener("click", resetGame);

settingsEl.addEventListener("click", (e) => {
  const toggle = e.target.closest("[data-toggle]");
  if (toggle) {
    toggleSetting(toggle.dataset.toggle);
    return;
  }
  const action = e.target.closest("[data-action]");
  if (!action) return;
  if (action.dataset.action === "export") exportSave();
  if (action.dataset.action === "import") {
    const input = document.getElementById("import-file");
    if (input) input.click();
  }
});

settingsEl.addEventListener("change", (e) => {
  if (e.target.id === "import-file" && e.target.files && e.target.files[0]) {
    importSaveFile(e.target.files[0]);
    e.target.value = "";
  }
});

window.addEventListener("resize", drawChart);

// ---------- Перелистывание страниц ----------
const pagerEl = document.getElementById("pager");
const tabsEl = document.getElementById("tabs");
const PAGE_COUNT = 2;
let currentPage = 0;

function updateTabs() {
  tabsEl.querySelectorAll("button[data-page]").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.page) === currentPage);
  });
}

function goToPage(index, smooth = true) {
  currentPage = Math.max(0, Math.min(PAGE_COUNT - 1, index));
  const left = currentPage * pagerEl.clientWidth;
  if (smooth) pagerEl.scrollTo({ left, behavior: "smooth" });
  else pagerEl.scrollLeft = left;
  updateTabs();
}

tabsEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-page]");
  if (btn) goToPage(Number(btn.dataset.page));
});

let pagerRaf = 0;
pagerEl.addEventListener(
  "scroll",
  () => {
    if (pagerRaf) return;
    pagerRaf = requestAnimationFrame(() => {
      pagerRaf = 0;
      const index = Math.round(pagerEl.scrollLeft / Math.max(1, pagerEl.clientWidth));
      if (index !== currentPage) {
        currentPage = index;
        updateTabs();
      }
    });
  },
  { passive: true }
);

document.addEventListener("keydown", (e) => {
  if (modalOpen) return;
  if (e.target instanceof Element && e.target.matches("input, textarea, select")) return;
  if (e.key === "ArrowRight") goToPage(currentPage + 1);
  if (e.key === "ArrowLeft") goToPage(currentPage - 1);
});

window.addEventListener("resize", () => {
  pagerEl.scrollLeft = currentPage * pagerEl.clientWidth;
});

// ---------- Главный цикл: раз в секунду ----------
setInterval(() => {
  const now = Date.now();
  playTime += 1;

  const income = perSecondValue();
  if (income > 0) earn(income);

  const autoLevel = levels.autoclick || 0;
  if (autoLevel > 0) {
    autoTaps += autoLevel;
    autoTapVisual();
  }

  if (comboCount > 0 && now - comboLast > 1500) comboCount = 0;
  if (rageUntil && now >= rageUntil) rageUntil = 0;
  if (discount && now >= discount.until) discount = null;
  if (now >= nextDiscountAt) startDiscount();

  pushHistory();
  updateUI();
  drawChart();
}, 1000);

// ---------- Старт ----------
function initialize() {
  loadGame();
  applySettingsToBody();

  if (!Array.isArray(quests) || quests.length !== 3 || quests.some((q) => !isQuestValid(q))) {
    quests = [makeQuest(), makeQuest(), makeQuest()];
  }

  renderSettings();

  const offline = computeOffline();

  updateUI();
  pushHistory();
  drawChart();
  scheduleGoldenCoin();
  nextDiscountAt = Date.now() + 60000 + Math.random() * 60000;

  if (offline) {
    earn(offline.amount);
    offlineCollected += 1;
    updateUI();
    openModal({
      title: "🌙 Пока тебя не было",
      body: `<p>Отсутствие: <b>${formatDuration(offline.elapsed * 1000)}</b></p>
        <p class="offline-gain">+${formatNumber(offline.amount)} монет</p>
        <p class="muted small">Офлайн-доход: ${Math.round(offline.rate * 100)}% от обычного, максимум 8 часов.</p>`,
      buttons: [{ label: "Забрать", value: true, primary: true }],
    });
  }
}

initialize();
