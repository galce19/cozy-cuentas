/* =========================================================
   Cozy Cuentas · comida
   Dietas, lista de la compra, precios, tickets y optimización.
   Usa las utilidades y el estado definidos en app.js.
   ========================================================= */

let selectedDay = (new Date().getDay() + 6) % 7; // lunes = 0
let editingMealKey = null;
let editingPriceId = null;
let editingTicketId = null;
let shopPane = "list";
let priceSearch = "";

/* ---------- Texto → ingredientes ---------- */
const stripAccents = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const plainName = (s) => stripAccents(String(s).toLowerCase()).replace(/[^a-z0-9ñ ]/g, " ").replace(/\s+/g, " ").trim();
const singular = (w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
// Clave para comparar productos: sin acentos, sin tamaños ("1l", "500 g") y en singular
const normKey = (s) => plainName(s)
  .replace(/\b\d+([.,]\d+)?\s*(kg|g|gr|l|ml|cl|ud|uds|x)\b/g, " ")
  .replace(/\b\d+\b/g, " ")
  .split(" ").filter(Boolean).map(singular).join(" ");
const parseNum = (s) => parseFloat(String(s).replace(",", "."));

function parseIngredient(raw) {
  let s = String(raw).trim().replace(/\s+/g, " ").replace(/^[-•*·]\s*/, "");
  if (!s) return null;
  s = s.replace(/\bal gusto\b/i, "").trim();
  const unitOf = (w) => UNIT_ALIASES[stripAccents((w || "").toLowerCase().replace(/\.$/, ""))];
  // "pollo 200 g" · "pan 2 rebanadas" · "huevos 2"
  let m = /^(.+?)\s+(\d+(?:[.,]\d+)?)\s*([a-zA-ZñÑáéíóú.]+)?$/.exec(s);
  if (m && /[a-zA-Zñáéíóú]/.test(m[1])) {
    const u = unitOf(m[3]);
    if (!m[3] || u) return { name: m[1].trim(), qty: parseNum(m[2]), unit: u || "ud" };
  }
  // "200 g de pollo" · "2 huevos" · "1/2 cebolla"
  m = /^(\d+(?:[.,]\d+)?|\d+\/\d+)\s*(.+)$/.exec(s);
  if (m) {
    const qty = m[1].includes("/") ? m[1].split("/").reduce((a, b) => a / b) : parseNum(m[1]);
    const words = m[2].split(" ");
    const u = unitOf(words[0]);
    let name = u ? words.slice(1).join(" ") : m[2];
    name = name.replace(/^de\s+/i, "").trim();
    if (name) return { name, qty, unit: u || "ud" };
  }
  return { name: s, qty: 0, unit: "ud" };
}

function parseIngredientList(str) {
  return String(str).split(/,|;|\n/).map(parseIngredient).filter(Boolean);
}

// Si no hay ingredientes, los deduce del nombre: "Tortilla con ensalada" → tortilla, ensalada
function ingredientsFromDishName(name) {
  return name.split(/,| con | y | e | de | al | a la /i)
    .map((x) => x.trim()).filter((x) => x.length > 2)
    .map((x) => ({ name: x.toLowerCase(), qty: 0, unit: "ud" }));
}

function parseDish(text) {
  const t = text.trim();
  const m = /^(.*?)\s*\((.+)\)\s*$/.exec(t);
  if (m) return { name: m[1].trim(), ingredients: parseIngredientList(m[2]) };
  return { name: t, ingredients: ingredientsFromDishName(t) };
}

const SLOT_WORDS = {
  desayuno: "desayuno", "media manana": "media", "media mañana": "media", tentempie: "media", almuerzo: "comida",
  comida: "comida", merienda: "merienda", snack: "merienda", cena: "cena", recena: "cena",
};

function parseDietText(text) {
  const meals = {};
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const dayRe = /^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|todos los d[ií]as|diario|cada d[ií]a)\b[\s:.\-–]*(.*)$/i;
  const dayIdx = { lunes: 0, martes: 1, miercoles: 2, jueves: 3, viernes: 4, sabado: 5, domingo: 6 };
  let days = [0, 1, 2, 3, 4, 5, 6];
  let order = 0;
  let sawDay = false;

  const addMeal = (line) => {
    let slot = null, dish = line;
    const m = /^([a-zA-ZñÑáéíóú ]+?)\s*[:\-–]\s*(.+)$/.exec(line);
    if (m) {
      const k = stripAccents(m[1].toLowerCase().trim());
      if (SLOT_WORDS[k]) { slot = SLOT_WORDS[k]; dish = m[2]; }
    }
    if (!slot) slot = ["desayuno", "comida", "cena", "merienda", "media"][Math.min(order, 4)];
    order++;
    const parsed = parseDish(dish);
    days.forEach((d) => (meals[`${d}-${slot}`] = JSON.parse(JSON.stringify(parsed))));
  };

  lines.forEach((line) => {
    const dm = dayRe.exec(line);
    if (dm) {
      sawDay = true;
      const k = stripAccents(dm[1].toLowerCase());
      days = dayIdx[k] !== undefined ? [dayIdx[k]] : [0, 1, 2, 3, 4, 5, 6];
      order = 0;
      if (dm[2]) addMeal(dm[2]);
      return;
    }
    addMeal(line);
  });
  return { meals, sawDay, count: Object.keys(meals).length };
}

function dietFromTemplate(t) {
  const meals = {};
  t.week.forEach((day, i) => {
    Object.entries(day).forEach(([slot, dishId]) => {
      const [name, ings] = t.dishes[dishId];
      meals[`${i}-${slot}`] = { name, ingredients: parseIngredientList(ings) };
    });
  });
  return meals;
}

/* ---------- Dieta activa ---------- */
const myDiets = () => state.diets.filter((d) => d.profileId === activeProfile().id);
const activeDiet = () => myDiets().find((d) => d.id === activeProfile().dietId) || null;

function createDiet(name, meals) {
  const p = activeProfile();
  const d = { id: uid(), profileId: p.id, name: name || "Mi dieta", servings: 1, meals, createdAt: Date.now() };
  state.diets.push(d);
  p.dietId = d.id;
  save(); render();
  closeSheet("#dietBackdrop");
  goto("diet");
  toast(`🥗 ${d.name} lista`);
}

const mealTime = (slot) => (activeProfile().info.mealTimes || {})[slot] || SLOTS.find((s) => s.id === slot).time;
const fmtQtyUnit = (q, u) => (q ? `${num.format(q)} ${u}` : "al gusto");

/* ---------- Calorías y proteína estimadas ---------- */
function nutriOf(name) {
  const p = " " + plainName(name);
  const row = NUTRI.find((r) => p.includes(" " + r[0]));
  if (!row) return null;
  const cooked = /cocid|bote|hervid/.test(p) && row[4];
  return { kcal: cooked ? row[4] : row[1], prot: cooked ? row[5] : row[2], unitG: row[3] || 100 };
}

// Por ración. Solo cuenta ingredientes con cantidad y que reconoce; "partial" indica que faltan algunos.
function mealNutrition(meal) {
  let kcal = 0, prot = 0, known = 0;
  meal.ingredients.forEach((i) => {
    const n = nutriOf(i.name);
    if (!n || !i.qty) return;
    const grams = i.qty * (i.unit === "ud" ? n.unitG : UNIT_GRAMS[i.unit] || n.unitG);
    kcal += (n.kcal * grams) / 100;
    prot += (n.prot * grams) / 100;
    known++;
  });
  return { kcal: Math.round(kcal), prot: Math.round(prot), known, partial: known < meal.ingredients.length };
}

function dayNutrition(diet, day) {
  return SLOTS.reduce((acc, s) => {
    const m = diet.meals[`${day}-${s.id}`];
    if (!m) return acc;
    const n = mealNutrition(m);
    acc.kcal += n.kcal; acc.prot += n.prot; acc.partial ||= n.partial || !n.known;
    return acc;
  }, { kcal: 0, prot: 0, partial: false });
}

function nutBar(label, val, target, unit) {
  const pct = target ? Math.min(100, (val / target) * 100) : 0;
  const cls = !target ? "" : val > target * 1.1 ? "over" : val < target * 0.85 ? "warn" : "ok";
  return `<div class="nut-row">
    <span class="nut-label">${label}</span>
    <span class="nut-track"><i class="${cls}" style="width:${target ? pct : 0}%"></i></span>
    <span class="nut-val"><b>${num.format(val)}</b>${target ? ` / ${num.format(target)}` : ""} ${unit}</span>
  </div>`;
}

function allergyHits(meal) {
  const words = (activeProfile().info.allergies || "").split(/,|;| y /).map((w) => plainName(w)).filter((w) => w.length > 2);
  if (!words.length) return [];
  const text = plainName(meal.name + " " + meal.ingredients.map((i) => i.name).join(" "));
  return words.filter((w) => text.includes(w) || text.includes(singular(w)));
}

/* ---------- Render de comida ---------- */
function renderFood() {
  renderToday();
  renderDiet();
  renderShop();
  const stores = [...new Set(state.products.flatMap((p) => p.offers.map((o) => o.store.trim())).concat(state.tickets.map((t) => t.store)))];
  $("#storeList").innerHTML = stores.map((s) => `<option value="${escapeHTML(s)}">`).join("");
  $("#productList").innerHTML = state.products.map((p) => `<option value="${escapeHTML(p.name)}">`).join("");
}

function renderToday() {
  const d = activeDiet();
  const info = activeProfile().info;
  const card = $("#todayCard");
  const today = (new Date().getDay() + 6) % 7;
  const lines = [];

  if (info.workFrom && info.workTo && (info.workDays || []).includes(today)) {
    lines.push(`<p class="small muted">💼 Hoy trabajas de ${info.workFrom} a ${info.workTo}</p>`);
  }
  if (+info.shopDay === today) {
    const est = shoppingEstimate();
    lines.push(`<button class="note-box btn-like" data-goto="shop">🧺 Hoy toca hacer la compra${est.total ? ` · estimado <b>${fmt(est.total)}</b>` : ""} →</button>`);
  }
  if (d) {
    const now = new Date();
    const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const todays = SLOTS.map((s) => ({ s, meal: d.meals[`${today}-${s.id}`], time: mealTime(s.id) }))
      .filter((x) => x.meal).sort((a, b) => a.time.localeCompare(b.time));
    const next = todays.find((x) => x.time >= hhmm);
    lines.push(todays.map((x) => `
      <div class="meal-line ${x === next ? "next" : ""} ${next && x.time < next.time ? "past" : ""}">
        <span class="meal-time">${x.time}</span>
        <span>${x.s.e}</span>
        <span class="grow">${escapeHTML(x.meal.name)}</span>
        ${x === next ? `<span class="tag">Próxima</span>` : ""}
      </div>`).join("") || `<p class="small muted">Hoy no hay comidas en tu dieta.</p>`);
    const needs = calcNeeds(info);
    const dn = dayNutrition(d, today);
    if (dn.kcal) {
      lines.push(`<div class="nut-mini">
        ${nutBar("🔥", dn.kcal, needs && needs.target ? Math.round(needs.target / 10) * 10 : 0, "kcal")}
        ${nutBar("🥚", dn.prot, needs ? needs.prot : 0, "g prot.")}
      </div>`);
    }
  }
  card.hidden = !lines.length;
  $("#todayCard h2").textContent = d ? "🍽️ Hoy comes" : "🌞 Tu día";
  $("#todayCard .link-btn").hidden = !d;
  $("#todayMeals").innerHTML = lines.join("");
}

function renderDiet() {
  const d = activeDiet();
  $("#dietEmpty").hidden = !!d;
  $("#dietMain").hidden = !d;
  if (!d) return;
  $("#dietName").textContent = d.name;
  $("#servings").textContent = d.servings;

  const today = (new Date().getDay() + 6) % 7;
  $("#dayTabs").innerHTML = DAYS.map((n, i) => `
    <button class="day-tab ${i === selectedDay ? "active" : ""} ${i === today ? "today" : ""}" data-day-tab="${i}">
      ${DAYS_SHORT[i]}<span>${i === today ? "hoy" : ""}</span>
    </button>`).join("");

  const needs = calcNeeds(activeProfile().info);
  const filled = SLOTS.filter((s) => d.meals[`${selectedDay}-${s.id}`]);
  const shareSum = filled.reduce((a, s) => a + s.share, 0) || 1;
  const target = needs && needs.target ? Math.round(needs.target / 10) * 10 : 0;
  const protTarget = needs ? needs.prot : 0;
  const dn = dayNutrition(d, selectedDay);
  let html = `<p class="day-title">${DAYS[selectedDay]}</p>`;
  if (dn.kcal || target) {
    html += `<div class="card nut-card">
      <p class="small strong">Ingesta estimada del día <span class="muted">(por persona)</span></p>
      ${nutBar("🔥 Calorías", dn.kcal, target, "kcal")}
      ${nutBar("🥚 Proteína", dn.prot, protTarget, "g")}
      ${!needs ? `<p class="small muted">Rellena tus datos en el perfil (peso, altura…) para ver tus objetivos.</p>` : ""}
      ${dn.partial ? `<p class="small muted">Aproximado: hay ingredientes sin cantidad o que no reconozco.</p>` : ""}
    </div>`;
  }
  html += SLOTS.map((s) => {
    const key = `${selectedDay}-${s.id}`;
    const m = d.meals[key];
    if (!m) {
      return ["desayuno", "comida", "cena"].includes(s.id)
        ? `<button class="meal-card empty-meal" data-meal="${key}">＋ Añadir ${s.n.toLowerCase()}</button>` : "";
    }
    const suggested = target ? ` · ideal ~${Math.round((target * s.share) / shareSum / 10) * 10} kcal` : "";
    const mn = mealNutrition(m);
    const hits = allergyHits(m);
    const ings = m.ingredients.map((i) => `${escapeHTML(i.name)}${i.qty ? ` <span class="muted">${fmtQtyUnit(i.qty, i.unit)}</span>` : ""}`).join(" · ");
    return `<button class="meal-card" data-meal="${key}">
      <span class="meal-slot">${s.e} ${s.n} <span class="muted">${mealTime(s.id)}${suggested}</span></span>
      <span class="meal-name">${escapeHTML(m.name)}</span>
      ${ings ? `<span class="meal-ings">${ings}</span>` : ""}
      ${mn.known ? `<span class="nut-chips"><span>🔥 ${mn.partial ? "≥" : "≈"}${mn.kcal} kcal</span><span>🥚 ${mn.partial ? "≥" : "≈"}${mn.prot} g proteína</span></span>` : ""}
      ${hits.length ? `<span class="warn-tag">⚠️ Contiene: ${hits.map(escapeHTML).join(", ")}</span>` : ""}
    </button>`;
  }).join("");
  const extraSlots = SLOTS.filter((s) => !["desayuno", "comida", "cena"].includes(s.id) && !d.meals[`${selectedDay}-${s.id}`]);
  if (extraSlots.length) {
    html += `<div class="chips">${extraSlots.map((s) => `<button class="chip" data-meal="${selectedDay}-${s.id}">＋ ${s.e} ${s.n}</button>`).join("")}</div>`;
  }
  $("#dayMeals").innerHTML = html;
}

function renderDietSheet() {
  const p = activeProfile();
  const mine = myDiets();
  $("#dietMine").hidden = !mine.length;
  $("#dietList").innerHTML = mine.map((d) => `
    <div class="profile-row ${d.id === p.dietId ? "active" : ""}" data-diet-pick="${d.id}" role="button">
      <span class="profile-emoji">🥗</span>
      <span class="grow">${escapeHTML(d.name)}<br><span class="small muted">${Object.keys(d.meals).length} comidas · ${d.servings} ración${d.servings > 1 ? "es" : ""}</span></span>
      <button class="edit" data-diet-del="${d.id}">Borrar</button>
    </div>`).join("");
  const prefs = p.info.prefs || [];
  const veg = prefs.includes("vegetariana") || prefs.includes("vegana");
  $("#templateList").innerHTML = DIET_TEMPLATES
    .filter((t) => !veg || t.tags.includes("vegetariana"))
    .map((t) => {
      const rec = t.tags.some((tag) => prefs.includes(tag));
      return `<button class="template-card" data-template="${t.id}">
        <b>${escapeHTML(t.name)}</b> ${rec ? `<span class="tag">Recomendada para ti</span>` : ""}
        <span class="small muted">${escapeHTML(t.desc)}</span>
      </button>`;
    }).join("") + (veg ? `<p class="small muted">Solo muestro plantillas vegetarianas por tus preferencias.</p>` : "");
}

/* ---------- Hoja de comida ---------- */
const UNIT_OPTIONS = ["g", "kg", "ml", "l", "ud", "cda", "cdta", "lata", "rebanada", "diente", "taza", "filete", "loncha", "puñado"];
function ingRow(i = { name: "", qty: "", unit: "g" }) {
  const opts = [...new Set([...UNIT_OPTIONS, i.unit])].map((u) => `<option ${u === i.unit ? "selected" : ""}>${u}</option>`).join("");
  return `<div class="ing-row">
    <input class="input" data-f="name" placeholder="Ingrediente" value="${escapeHTML(i.name)}" />
    <input class="input qty" data-f="qty" type="number" step="any" min="0" inputmode="decimal" placeholder="Cant." value="${i.qty || ""}" />
    <select class="input unit" data-f="unit">${opts}</select>
    <button type="button" class="x-btn" data-del-ing aria-label="Quitar">×</button>
  </div>`;
}

function openMealSheet(key) {
  const d = activeDiet();
  editingMealKey = key;
  const [day, slot] = key.split("-");
  const s = SLOTS.find((x) => x.id === slot);
  const m = d.meals[key] || { name: "", ingredients: [] };
  $("#mealTitle").textContent = `${DAYS[day]} · ${s.e} ${s.n}`;
  $("#mealName").value = m.name;
  $("#ingRows").innerHTML = (m.ingredients.length ? m.ingredients : [undefined]).map((i) => ingRow(i)).join("");
  $("#copyDays").innerHTML = DAYS.map((n, i) => i == day ? "" : `<button type="button" class="chip" data-copy-day="${i}">${n.slice(0, 3)}</button>`).join("");
  $("#mealDelete").hidden = !d.meals[key];
  openSheet("#mealBackdrop");
}

/* ---------- Lista de la compra ---------- */
function tripDays(shop) {
  if (shop.mode === "twice") return shop.trip === 1 ? [4, 5, 6] : [0, 1, 2, 3];
  return [0, 1, 2, 3, 4, 5, 6];
}

function aisleOf(name) {
  const p = plainName(name);
  return (AISLES.find((a) => a.k.some((k) => p.includes(k))) || AISLES[AISLES.length - 1]).id;
}

function buildShoppingList() {
  const p = activeProfile();
  const d = activeDiet();
  const shop = p.shop;
  const mult = shop.mode === "biweekly" ? 2 : 1;
  // Sin cantidades: cada producto aparece una vez; solo contamos en cuántas comidas se usa
  const agg = {};
  const add = (name, extraId = null) => {
    const key = normKey(name);
    if (!key) return;
    const prod = findProduct(key);
    agg[key] ||= {
      k: key, key, name: prod ? prod.name : name.toLowerCase(), uses: 0, extraId,
      aisle: prod && prod.aisle ? prod.aisle : aisleOf(name),
    };
    if (!extraId) agg[key].uses++;
  };
  if (d) {
    tripDays(shop).forEach((day) => SLOTS.forEach((s) => {
      const m = d.meals[`${day}-${s.id}`];
      if (m) m.ingredients.forEach((i) => add(i.name));
    }));
  }
  shop.extras.forEach((x) => add(x.name, x.id));
  return Object.values(agg).map((it) => ({ ...it, checked: !!shop.checked[it.k] }));
}

const usesText = (it) => (it.extraId ? "añadido a mano" : it.uses > 1 ? `en ${it.uses} comidas` : "en 1 comida");

/* ---------- Mis productos (con precio en cada súper) ---------- */
// producto: { id, name, key, aisle, aliases, auto, offers: [{ id, store, price, qty, unit, date, ticketId }] }
const productKeys = (p) => [p.key, ...String(p.aliases || "").split(",").map(normKey).filter(Boolean)];
function findProduct(key) {
  return state.products.find((p) => productKeys(p).includes(key)) || null;
}

// Precio por kg / l / unidad para comparar formatos distintos
function unitPriceOf(o) {
  const [dim, f] = UNIT_BASE[o.unit] || [o.unit, 1];
  const amount = (o.qty || 1) * f;
  if (dim === "g") return { v: (o.price / amount) * 1000, u: "kg", dim };
  if (dim === "ml") return { v: (o.price / amount) * 1000, u: "l", dim };
  return { v: o.price / amount, u: "ud", dim: "ud" };
}
const formatTxt = (o) => (o.qty && !(o.unit === "ud" && o.qty === 1) ? `${num.format(o.qty)} ${o.unit}` : "");

// Todas las ofertas como lista plana (para buscar coincidencias)
function latestPrices() {
  return state.products.flatMap((p) => p.offers.map((o) => ({ ...o, key: p.key, keys: productKeys(p), product: p })));
}

const STOP = new Set(["de", "del", "la", "el", "en", "con", "al", "y", "a", "los", "las"]);
const keyWords = (k) => k.split(" ").filter((w) => w && !STOP.has(w));
// Coincide si el producto del precio contiene todas las palabras del ingrediente
// ("huevo" ↔ "huevo l", "pechuga de pollo" ↔ "pollo pechuga", pero no "tomate triturado" ↔ "tomate")
function matchPrices(key, list) {
  const exact = list.filter((p) => p.keys.includes(key));
  if (exact.length) return exact;
  const words = keyWords(key);
  if (!words.length) return [];
  return list.filter((p) => p.keys.some((k) => { const pw = keyWords(k); return words.every((w) => pw.includes(w)); }));
}

// Mejor oferta de cada súper para un producto de la lista (se compra 1 envase).
// Si los formatos son distintos, se elige la que sale más barata por kg / l.
function itemOptions(item, prices) {
  const byStore = {};
  matchPrices(item.key, prices).forEach((e) => {
    const s = e.store.trim();
    const c = { cost: round2(e.price), unit: unitPriceOf(e), entry: e };
    const cur = byStore[s];
    const better = !cur || (cur.unit.dim === c.unit.dim ? c.unit.v < cur.unit.v : c.cost < cur.cost);
    if (better) byStore[s] = c;
  });
  return byStore;
}

function shoppingEstimate(items = buildShoppingList()) {
  const prices = latestPrices();
  const pending = items.filter((i) => !i.checked);
  const opts = pending.map((i) => ({ item: i, by: itemOptions(i, prices) }));
  const stores = [...new Set(opts.flatMap((o) => Object.keys(o.by)))];
  const evalSet = (set) => {
    let cost = 0, covered = 0;
    opts.forEach((o) => {
      const c = set.map((s) => o.by[s]).filter(Boolean).sort((a, b) => a.cost - b.cost)[0];
      if (c) { cost += c.cost; covered++; }
    });
    return { set, cost: round2(cost), covered };
  };
  const rank = (a, b) => b.covered - a.covered || a.cost - b.cost;
  const singles = stores.map((s) => evalSet([s])).sort(rank);
  const pairs = [];
  for (let i = 0; i < stores.length; i++) for (let j = i + 1; j < stores.length; j++) pairs.push(evalSet([stores[i], stores[j]]));
  pairs.sort(rank);
  const all = evalSet(stores);
  return { opts, pending, singles, bestPair: pairs[0], total: all.cost, covered: all.covered };
}

function weeklyTicketAverage() {
  const p = activeProfile();
  const since = toISO(new Date(Date.now() - 56 * 864e5));
  const recent = state.tickets.filter((t) => t.profileId === p.id && t.date >= since);
  if (!recent.length) return null;
  const first = recent.reduce((a, t) => (t.date < a ? t.date : a), todayISO());
  const weeks = Math.max(1, Math.min(8, Math.ceil((parseISO(todayISO()) - parseISO(first)) / (7 * 864e5)) || 1));
  return round2(recent.reduce((s, t) => s + t.total, 0) / weeks);
}

function renderShop() {
  const p = activeProfile();
  const shop = p.shop;
  $("#shopMode").value = shop.mode;
  $("#tripSeg").hidden = shop.mode !== "twice";
  $$("#tripSeg .seg").forEach((s) => s.classList.toggle("active", +s.dataset.trip === shop.trip));
  $$("#shopSeg .seg").forEach((s) => s.classList.toggle("active", s.dataset.shop === shopPane));
  ["list", "prices", "tickets"].forEach((k) => ($(`#pane-${k}`).hidden = k !== shopPane));

  const items = buildShoppingList();
  const est = shoppingEstimate(items);
  const byKey = Object.fromEntries(est.opts.map((o) => [o.item.k, o.by]));

  // Tarjeta de optimización
  const avg = weeklyTicketAverage();
  let oc = "";
  if (!items.length) {
    oc = activeDiet()
      ? `<p class="small muted">Tu dieta no tiene ingredientes para estos días. Añade platos con ingredientes o productos sueltos abajo.</p>`
      : `<p class="small">🥗 Crea o elige una dieta y la lista se hará sola.</p><button class="btn soft full" data-goto="diet">Ir a Dieta</button>`;
  } else {
    const pendingN = est.pending.length;
    oc += `<div class="est-row"><div><p class="small muted">Estimado de esta compra</p><p class="est">${est.covered ? fmt(est.total) : "—"}</p></div>
      <div class="right small muted">${est.covered}/${pendingN} con precio<br>${items.length - pendingN} marcados</div></div>`;
    if (est.singles.length) {
      const best = est.singles[0];
      oc += `<p class="small">🏆 Si vas a una sola tienda: <b>${escapeHTML(best.set[0])}</b> · ${fmt(best.cost)}${best.covered < est.covered ? ` <span class="muted">(le faltan ${est.covered - best.covered})</span>` : ""}</p>`;
      const bp = est.bestPair;
      if (bp && (bp.covered > best.covered || bp.cost < best.cost - 0.5)) {
        const save = round2(best.cost - bp.cost);
        oc += `<p class="small">💡 Combinando <b>${bp.set.map(escapeHTML).join(" + ")}</b>: ${fmt(bp.cost)}${bp.covered === best.covered && save > 0 ? ` · <b class="income-ink">ahorras ${fmt(save)}</b>` : ""}</p>`;
      }
      if (est.singles.length > 1) {
        oc += `<div class="store-pills">${est.singles.map((s) => `<span class="store-pill">${escapeHTML(s.set[0])} <b>${fmt(s.cost)}</b> <span class="muted">${s.covered}/${pendingN}</span></span>`).join("")}</div>`;
      }
    } else {
      oc += `<p class="small muted">Crea tus productos con su precio en cada súper (o guarda un ticket) y te diré cuánto costará la compra y dónde sale más barata.</p>`;
    }
  }
  if (avg) oc += `<p class="small muted mt-s">📊 Gastas de media <b>${fmt(avg)}</b> a la semana en el súper (últimas 8 semanas).</p>`;
  $("#optimizeCard").innerHTML = oc;

  // Lista agrupada por pasillo
  const groups = {};
  items.forEach((i) => (groups[i.aisle] ||= []).push(i));
  $("#shopItems").innerHTML = AISLES.filter((a) => groups[a.id]).map((a) => `
    <div class="day-group">
      <div class="day-head"><span>${a.n}</span><span>${groups[a.id].filter((i) => !i.checked).length}</span></div>
      ${groups[a.id].sort((x, y) => x.checked - y.checked || x.name.localeCompare(y.name)).map((i) => {
        const by = byKey[i.k] || {};
        // La mejor oferta: por precio/kg o /l si se puede comparar; si no, por precio del envase
        const best = Object.values(by).sort((x, y) => (x.unit.dim === y.unit.dim ? x.unit.v - y.unit.v : x.cost - y.cost))[0];
        const priceTxt = best
          ? `<button class="price-tag" data-product="${best.entry.product.id}">${fmt(best.cost)} · ${escapeHTML(best.entry.store)}${formatTxt(best.entry) ? ` · ${formatTxt(best.entry)}` : ""}</button>`
          : (i.checked ? "" : `<button class="price-tag add" data-price-for="${escapeHTML(i.name)}">＋ precio</button>`);
        return `<div class="shop-item ${i.checked ? "checked" : ""}">
          <button class="check" data-check="${escapeHTML(i.k)}" aria-label="Marcar">${i.checked ? "✓" : ""}</button>
          <span class="grow" data-check="${escapeHTML(i.k)}"><b>${escapeHTML(i.name)}</b><br><span class="muted small">${usesText(i)}</span></span>
          ${priceTxt}
          ${i.extraId ? `<button class="x-btn" data-del-extra="${i.extraId}" aria-label="Quitar">×</button>` : ""}
        </div>`;
      }).join("")}
    </div>`).join("");

  renderPrices();
  renderTickets();
}

function renderPrices() {
  const q = plainName(priceSearch);
  const list = state.products
    .filter((p) => !q || plainName(p.name + " " + (p.aliases || "")).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
  $("#pricesList").innerHTML = list.length ? list.map((p) => {
    const offers = [...p.offers].sort((a, b) => {
      const ua = unitPriceOf(a), ub = unitPriceOf(b);
      return ua.dim === ub.dim ? ua.v - ub.v : a.price - b.price;
    });
    const aisle = AISLES.find((a) => a.id === (p.aisle || aisleOf(p.name)));
    return `<button class="product-card" data-product="${p.id}">
      <span class="product-head"><b>${escapeHTML(p.name)}</b><span class="small muted">${aisle ? aisle.n : ""}</span></span>
      ${offers.length ? offers.map((o, i) => {
        const up = unitPriceOf(o);
        return `<span class="offer-line">
          <span class="grow">${i === 0 && offers.length > 1 ? "🏆 " : ""}${escapeHTML(o.store)} <span class="muted small">${formatTxt(o)}${o.ticketId ? " · 🧾" : ""}</span></span>
          <span class="small muted">${formatTxt(o) ? `${fmt(up.v)}/${up.u}` : ""}</span>
          <b>${fmt(o.price)}</b>
        </span>`;
      }).join("") : `<span class="small muted">Sin precios todavía · toca para añadir</span>`}
    </button>`;
  }).join("") : emptyBox(q ? "No hay productos con ese nombre." : "Crea tus productos con el precio que tienen en cada súper.", "🏷️");
}

function renderTickets() {
  const p = activeProfile();
  const mine = state.tickets.filter((t) => t.profileId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const mk = monthKey(new Date());
  const month = mine.filter((t) => t.date.slice(0, 7) === mk);
  const byStore = {};
  month.forEach((t) => (byStore[t.store] = (byStore[t.store] || 0) + t.total));
  const avg = weeklyTicketAverage();
  $("#ticketStats").innerHTML = mine.length ? `
    <div class="split">
      <div class="pill expense"><div><p class="small">Este mes</p><p class="strong">${fmt(month.reduce((s, t) => s + t.total, 0))}</p></div></div>
      <div class="pill income"><div><p class="small">Media semanal</p><p class="strong">${avg ? fmt(avg) : "—"}</p></div></div>
    </div>
    ${Object.keys(byStore).length ? `<div class="store-pills mt-s">${Object.entries(byStore).sort((a, b) => b[1] - a[1]).map(([s, v]) => `<span class="store-pill">${escapeHTML(s)} <b>${fmt(v)}</b></span>`).join("")}</div>` : ""}`
    : `<p class="small muted">Guarda tus tickets (escribiéndolos, pegándolos o con una foto) y aprenderé los precios de cada tienda para optimizar tus compras.</p>`;
  $("#ticketsList").innerHTML = mine.length ? `<div class="tx-list">${mine.map((t) => `
    <button class="tx" data-ticket="${t.id}">
      <span class="tx-icon expense">🧾</span>
      <span class="tx-body"><span class="tx-title">${escapeHTML(t.store)}</span>
      <span class="tx-sub">${shortDate(t.date)} · ${t.lines.length} producto${t.lines.length !== 1 ? "s" : ""}</span></span>
      <span class="tx-amt expense">${fmt(t.total)}</span>
    </button>`).join("")}</div>` : "";
}

/* ---------- Tickets ---------- */
const SKIP_LINE = /(iva|subtotal|base imp|tarjeta|efectivo|cambio|entregado|visa|mastercard|\bcif\b|\bnif\b|factura|gracias|tel[eé]fono|\btel\b|n[º°] ?ticket|caja|operaci|cuota|importe|devoluci|www\.|horario|c\/)/i;

function parseTicket(text) {
  const lines = [];
  let total = null;
  text.split(/\r?\n/).forEach((raw) => {
    let line = raw.trim().replace(/\s+/g, " ");
    if (!line) return;
    if (/\btotal\b/i.test(line) && !/sub/i.test(line)) {
      const nums = line.match(/\d+[.,]\d{2}/g);
      if (nums) total = parseNum(nums[nums.length - 1]);
      return;
    }
    if (SKIP_LINE.test(line)) return;
    const m = /^(.*?)\s*(-?\d+[.,]\d{2})\s*(?:€|eur|[ABC])?\s*$/i.exec(line);
    if (!m) return;
    let name = m[1];
    const price = parseNum(m[2]);
    let qty = 1;
    // "2 x 0,89" al final del nombre (precio unitario) → cantidad
    const unitM = /(\d+)\s*[xX*]\s*\d+[.,]\d{2}\s*$/.exec(name);
    if (unitM) { qty = +unitM[1]; name = name.slice(0, unitM.index); }
    // "2 x LECHE" o "2 LECHE" al principio
    const pre = /^(\d+)\s*(?:[xX*]|uds?\.?)?\s+(?=\D)/.exec(name);
    if (pre && +pre[1] < 50) { qty = +pre[1]; name = name.slice(pre[0].length); }
    name = name.replace(/\d+[.,]\d{2}\s*$/, "").replace(/[*#]+/g, " ").trim();
    if (!/[a-zA-ZñÑ]{2,}/.test(name) || price <= 0) return;
    lines.push({ name: capitalize(name.toLowerCase()), price, qty });
  });
  const sum = round2(lines.reduce((s, l) => s + l.price, 0));
  return { lines, total: total ?? sum, sum };
}

function packFromName(name) {
  const m = /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|ml|cl)\b/i.exec(name);
  if (!m) {
    const u = /(\d+)\s*(?:ud|uds|unidades|u)\b/i.exec(name);
    return { qty: u ? +u[1] : 1, unit: "ud" };
  }
  const u = UNIT_ALIASES[m[2].toLowerCase()] || "ud";
  return u === "cl" ? { qty: parseNum(m[1]) * 10, unit: "ml" } : { qty: parseNum(m[1]), unit: u };
}

function updateTicketPreview() {
  const r = parseTicket($("#ticketText").value);
  $("#ticketPreview").innerHTML = r.lines.length
    ? `✅ ${r.lines.length} producto${r.lines.length > 1 ? "s" : ""} detectado${r.lines.length > 1 ? "s" : ""} · suma ${fmt(r.sum)}`
    : `<span class="muted">Escribe una línea por producto terminando en su precio.</span>`;
  if (!$("#ticketTotal").dataset.touched) $("#ticketTotal").placeholder = r.lines.length ? `${num.format(r.total)} (calculado)` : "Se calcula solo si lo dejas vacío";
}

function openTicketSheet(t = null) {
  editingTicketId = t ? t.id : null;
  $("#ticketTitle").textContent = t ? "Editar ticket" : "Nuevo ticket";
  $("#ticketStore").value = t ? t.store : "";
  $("#ticketDate").value = t ? t.date : todayISO();
  $("#ticketText").value = t ? t.lines.map((l) => `${l.qty > 1 ? l.qty + " x " : ""}${l.name} ${l.price.toFixed(2).replace(".", ",")}`).join("\n") : "";
  $("#ticketTotal").value = t ? t.total : "";
  delete $("#ticketTotal").dataset.touched;
  $("#ticketAsExpense").checked = t ? !!t.txId : true;
  $("#ticketDelete").hidden = !t;
  $("#scanStatus").hidden = true;
  updateTicketPreview();
  openSheet("#ticketBackdrop");
}

let tesseractLoading = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  if (!tesseractLoading) {
    tesseractLoading = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      s.onload = res;
      s.onerror = () => { tesseractLoading = null; rej(new Error("sin conexión")); };
      document.head.appendChild(s);
    });
  }
  return tesseractLoading;
}

/* ---------- Mis productos: crear / editar ---------- */
const lastStore = () => {
  const all = state.products.flatMap((p) => p.offers).sort((a, b) => a.date.localeCompare(b.date));
  return all.length ? all[all.length - 1].store : "";
};

function offerRow(o = { store: "", price: "", qty: "", unit: "ud" }) {
  const units = ["ud", "g", "kg", "ml", "l"];
  return `<div class="offer-row" data-oid="${o.id || ""}">
    <input class="input" data-f="store" list="storeList" placeholder="Súper" value="${escapeHTML(o.store)}" />
    <input class="input" data-f="price" type="number" step="0.01" min="0" inputmode="decimal" placeholder="€" value="${o.price || ""}" />
    <input class="input" data-f="qty" type="number" step="any" min="0" inputmode="decimal" placeholder="Formato" value="${o.qty && !(o.unit === "ud" && o.qty === 1) ? o.qty : ""}" />
    <select class="input" data-f="unit">${units.map((u) => `<option ${u === o.unit ? "selected" : ""}>${u}</option>`).join("")}</select>
    <button type="button" class="x-btn" data-del-offer aria-label="Quitar">×</button>
  </div>`;
}

function openProductSheet(p = null, name = "") {
  editingPriceId = p ? p.id : null;
  $("#priceTitle").textContent = p ? "Editar producto" : "Nuevo producto";
  $("#priceProduct").value = p ? p.name : name;
  $("#productAisle").innerHTML = AISLES.map((a) => `<option value="${a.id}">${a.n}</option>`).join("");
  $("#productAisle").value = p ? p.aisle || aisleOf(p.name) : aisleOf(name || "");
  delete $("#productAisle").dataset.touched;
  $("#productAliases").value = p ? p.aliases || "" : "";
  $("#offerRows").innerHTML = p && p.offers.length
    ? p.offers.map(offerRow).join("")
    : offerRow({ store: lastStore(), price: "", qty: "", unit: "ud" });
  $("#priceDelete").hidden = !p;
  openSheet("#priceBackdrop");
  setTimeout(() => (name ? $('#offerRows [data-f="price"]') : $("#priceProduct")).focus(), 300);
}

// Sustituye la oferta de un súper por otra más nueva (de un ticket o a mano)
function upsertOffer(prod, offer) {
  const s = offer.store.trim().toLowerCase();
  prod.offers = prod.offers.filter((o) => o.store.trim().toLowerCase() !== s);
  prod.offers.push(offer);
}

// Quita los precios que vinieron de un ticket (y los productos automáticos que se queden vacíos)
function removeTicketOffers(ticketId) {
  state.products.forEach((p) => (p.offers = p.offers.filter((o) => o.ticketId !== ticketId)));
  state.products = state.products.filter((p) => !(p.auto && !p.offers.length));
}

/* ---------- Eventos ---------- */
document.addEventListener("click", (e) => {
  const el = e.target;

  const dt = el.closest("[data-day-tab]");
  if (dt) { selectedDay = +dt.dataset.dayTab; renderDiet(); return; }

  const meal = el.closest("[data-meal]");
  if (meal) { openMealSheet(meal.dataset.meal); return; }

  const delIng = el.closest("[data-del-ing]");
  if (delIng) { delIng.parentElement.remove(); return; }

  const copy = el.closest("[data-copy-day]");
  if (copy) { copy.classList.toggle("active"); return; }

  const dDel = el.closest("[data-diet-del]");
  if (dDel) {
    const d = state.diets.find((x) => x.id === dDel.dataset.dietDel);
    if (!d || !confirm(`¿Borrar la dieta "${d.name}"?`)) return;
    state.diets = state.diets.filter((x) => x.id !== d.id);
    if (activeProfile().dietId === d.id) activeProfile().dietId = myDiets()[0]?.id || null;
    save(); render(); renderDietSheet();
    return;
  }

  const dPick = el.closest("[data-diet-pick]");
  if (dPick) {
    activeProfile().dietId = dPick.dataset.dietPick;
    save(); render();
    closeSheet("#dietBackdrop");
    return;
  }

  const tpl = el.closest("[data-template]");
  if (tpl) {
    const t = DIET_TEMPLATES.find((x) => x.id === tpl.dataset.template);
    createDiet(t.name, dietFromTemplate(t));
    return;
  }

  const dnew = el.closest("[data-dnew]");
  if (dnew) {
    $$("#dietNewSeg .seg").forEach((s) => s.classList.toggle("active", s === dnew));
    ["template", "paste", "blank"].forEach((k) => ($(`#dnew-${k}`).hidden = k !== dnew.dataset.dnew));
    return;
  }

  const sp = el.closest("[data-shop]");
  if (sp) { shopPane = sp.dataset.shop; renderShop(); return; }

  const trip = el.closest("[data-trip]");
  if (trip) { activeProfile().shop.trip = +trip.dataset.trip; save(); renderShop(); return; }

  const pf = el.closest("[data-price-for]");
  if (pf) { openProductSheet(null, pf.dataset.priceFor); return; }

  const delOffer = el.closest("[data-del-offer]");
  if (delOffer) { delOffer.parentElement.remove(); return; }

  const chk = el.closest("[data-check]");
  if (chk) {
    const c = activeProfile().shop.checked;
    const k = chk.dataset.check;
    if (c[k]) delete c[k]; else c[k] = true;
    save(); renderShop();
    return;
  }

  const dx = el.closest("[data-del-extra]");
  if (dx) {
    const shop = activeProfile().shop;
    shop.extras = shop.extras.filter((x) => x.id !== dx.dataset.delExtra);
    save(); renderShop();
    return;
  }

  const pr = el.closest("[data-product]");
  if (pr) { openProductSheet(state.products.find((p) => p.id === pr.dataset.product)); return; }

  const tk = el.closest("[data-ticket]");
  if (tk) { openTicketSheet(state.tickets.find((t) => t.id === tk.dataset.ticket)); return; }
});

const openDietSheet = () => { renderDietSheet(); openSheet("#dietBackdrop"); };
$("#dietStartBtn").addEventListener("click", openDietSheet);
$("#dietSwitchBtn").addEventListener("click", openDietSheet);
$("#dietRenameBtn").addEventListener("click", () => {
  const d = activeDiet();
  const n = prompt("Nuevo nombre de la dieta", d.name);
  if (n && n.trim()) { d.name = n.trim(); save(); render(); }
});
$("#servMinus").addEventListener("click", () => { const d = activeDiet(); d.servings = Math.max(1, d.servings - 1); save(); render(); });
$("#servPlus").addEventListener("click", () => { const d = activeDiet(); d.servings = Math.min(12, d.servings + 1); save(); render(); });

$("#pasteImportBtn").addEventListener("click", () => {
  const txt = $("#pasteText").value;
  if (!txt.trim()) { toast("Pega primero tu dieta"); return; }
  const r = parseDietText(txt);
  if (!r.count) { toast("No he encontrado comidas 🤔"); return; }
  createDiet($("#pasteName").value.trim() || "Mi dieta", r.meals);
  $("#pasteText").value = "";
  toast(`🥗 Importadas ${r.count} comidas${r.sawDay ? "" : " (igual toda la semana)"}`);
});
$("#blankCreateBtn").addEventListener("click", () => {
  createDiet($("#blankName").value.trim() || "Mi dieta", {});
  $("#blankName").value = "";
});

$("#addIngBtn").addEventListener("click", () => $("#ingRows").insertAdjacentHTML("beforeend", ingRow()));
$("#mealCancel").addEventListener("click", () => closeSheet("#mealBackdrop"));
$("#mealDelete").addEventListener("click", () => {
  delete activeDiet().meals[editingMealKey];
  save(); render();
  closeSheet("#mealBackdrop");
});
$("#mealForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#mealName").value.trim();
  if (!name) { toast("Ponle nombre al plato"); return; }
  let ingredients = [...$$("#ingRows .ing-row")].map((r) => ({
    name: r.querySelector('[data-f="name"]').value.trim(),
    qty: parseNum(r.querySelector('[data-f="qty"]').value) || 0,
    unit: r.querySelector('[data-f="unit"]').value,
  })).filter((i) => i.name);
  if (!ingredients.length) ingredients = ingredientsFromDishName(name);
  const meal = { name, ingredients };
  const d = activeDiet();
  const slot = editingMealKey.split("-")[1];
  d.meals[editingMealKey] = meal;
  $$("#copyDays .chip.active").forEach((c) => (d.meals[`${c.dataset.copyDay}-${slot}`] = JSON.parse(JSON.stringify(meal))));
  save(); render();
  closeSheet("#mealBackdrop");
  toast("Plato guardado 🍲");
});

$("#shopMode").addEventListener("change", (e) => { activeProfile().shop.mode = e.target.value; save(); renderShop(); });
const addExtra = () => {
  const v = $("#extraInput").value.trim();
  if (!v) return;
  const ing = parseIngredient(v);
  activeProfile().shop.extras.push({ id: uid(), name: ing.name });
  $("#extraInput").value = "";
  save(); renderShop();
};
$("#extraAddBtn").addEventListener("click", addExtra);
$("#extraInput").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addExtra(); } });
$("#clearChecksBtn").addEventListener("click", () => { activeProfile().shop.checked = {}; save(); renderShop(); });

$("#addPriceBtn").addEventListener("click", () => openProductSheet());
$("#priceSearch").addEventListener("input", (e) => { priceSearch = e.target.value; renderPrices(); });
$("#priceCancel").addEventListener("click", () => closeSheet("#priceBackdrop"));
// Al escribir el nombre de un producto nuevo, propone la sección del súper (si no la has cambiado tú)
$("#priceProduct").addEventListener("input", (e) => {
  if (!editingPriceId && !$("#productAisle").dataset.touched) $("#productAisle").value = aisleOf(e.target.value);
});
$("#productAisle").addEventListener("change", (e) => (e.target.dataset.touched = "1"));
$("#addOfferBtn").addEventListener("click", () => $("#offerRows").insertAdjacentHTML("beforeend", offerRow()));
$("#priceDelete").addEventListener("click", () => {
  const p = state.products.find((x) => x.id === editingPriceId);
  if (!p || !confirm(`¿Eliminar "${p.name}" y sus precios?`)) return;
  state.products = state.products.filter((x) => x.id !== p.id);
  save(); render();
  closeSheet("#priceBackdrop");
  toast("Producto eliminado");
});
$("#priceForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#priceProduct").value.trim();
  const key = normKey(name);
  if (!key) { toast("Ponle nombre al producto"); return; }

  let prod = state.products.find((x) => x.id === editingPriceId);
  if (!prod) {
    prod = state.products.find((x) => x.key === key);
    if (prod) toast(`Ya tenías "${prod.name}": lo he actualizado`);
    else { prod = { id: uid(), offers: [] }; state.products.push(prod); }
  }
  const old = Object.fromEntries(prod.offers.map((o) => [o.id, o]));
  const offers = [];
  $$("#offerRows .offer-row").forEach((r) => {
    const store = r.querySelector('[data-f="store"]').value.trim();
    const price = round2(parseNum(r.querySelector('[data-f="price"]').value) || 0);
    if (!store || !price) return;
    const qty = parseNum(r.querySelector('[data-f="qty"]').value) || 1;
    const unit = r.querySelector('[data-f="unit"]').value;
    const prev = old[r.dataset.oid];
    const same = prev && prev.price === price && prev.qty === qty && prev.unit === unit && prev.store === store;
    offers.push(same ? prev : { id: prev ? prev.id : uid(), store, price, qty, unit, date: todayISO() });
  });
  // Si el producto ya existía (sin editarlo), se mezclan los súper nuevos con los que tenía
  if (!editingPriceId) { const merged = prod; offers.forEach((o) => upsertOffer(merged, o)); }
  else prod.offers = offers;
  Object.assign(prod, {
    name, key, aisle: $("#productAisle").value, aliases: $("#productAliases").value.trim(), auto: false,
  });
  save(); render();
  closeSheet("#priceBackdrop");
  toast(`🏷️ ${name} guardado`);
});

$("#addTicketBtn").addEventListener("click", () => openTicketSheet());
$("#ticketText").addEventListener("input", updateTicketPreview);
$("#ticketTotal").addEventListener("input", (e) => (e.target.dataset.touched = "1"));
$("#ticketCancel").addEventListener("click", () => closeSheet("#ticketBackdrop"));

$("#ticketPhoto").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const st = $("#scanStatus");
  st.hidden = false;
  st.textContent = "Cargando el lector de tickets…";
  try {
    await loadTesseract();
    const { data } = await Tesseract.recognize(file, "spa", {
      logger: (m) => { if (m.status === "recognizing text") st.textContent = `Leyendo ticket… ${Math.round(m.progress * 100)} %`; },
    });
    const ta = $("#ticketText");
    ta.value = (ta.value ? ta.value + "\n" : "") + data.text;
    updateTicketPreview();
    const n = parseTicket(data.text).lines.length;
    st.textContent = n ? `✅ He leído ${n} productos. Revisa y corrige lo que haga falta.` : "No he podido leer bien el ticket; prueba con más luz o escríbelo.";
  } catch {
    st.textContent = "No se pudo usar el escáner (¿sin conexión?). Puedes escribir o pegar el ticket.";
  }
});

$("#ticketDelete").addEventListener("click", () => {
  const t = state.tickets.find((x) => x.id === editingTicketId);
  if (!t || !confirm("¿Eliminar este ticket y sus precios?")) return;
  state.tickets = state.tickets.filter((x) => x.id !== t.id);
  removeTicketOffers(t.id);
  if (t.txId && confirm("¿Eliminar también el gasto apuntado de este ticket?")) state.tx = state.tx.filter((x) => x.id !== t.txId);
  save(); render();
  closeSheet("#ticketBackdrop");
  toast("Ticket eliminado");
});

$("#ticketForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const store = $("#ticketStore").value.trim();
  const date = $("#ticketDate").value || todayISO();
  const r = parseTicket($("#ticketText").value);
  const total = round2(parseNum($("#ticketTotal").value) || r.total || 0);
  if (!store) { toast("¿En qué tienda?"); return; }
  if (!total) { toast("Añade productos o el total"); return; }

  const p = activeProfile();
  let t = state.tickets.find((x) => x.id === editingTicketId);
  if (!t) { t = { id: uid(), profileId: p.id }; state.tickets.push(t); }
  Object.assign(t, { store, date, lines: r.lines, total });

  // Precios aprendidos del ticket
  // Cada línea actualiza el precio de ese súper en tus productos (o crea el producto)
  removeTicketOffers(t.id);
  r.lines.forEach((l) => {
    const key = normKey(l.name);
    if (!key) return;
    const pack = packFromName(l.name);
    let prod = findProduct(key);
    if (!prod) {
      prod = { id: uid(), name: l.name.replace(/\s*\d+([.,]\d+)?\s*(kg|g|gr|l|ml|cl|uds?|unidades)\b/gi, "").trim() || l.name, key, aisle: aisleOf(l.name), aliases: "", auto: true, offers: [] };
      state.products.push(prod);
    }
    upsertOffer(prod, { id: uid(), store, price: round2(l.price / (l.qty || 1)), qty: pack.qty, unit: pack.unit, date, ticketId: t.id });
  });

  // Gasto asociado
  if ($("#ticketAsExpense").checked) {
    const tx = t.txId && state.tx.find((x) => x.id === t.txId);
    const data = { type: "expense", category: "super", note: `Compra ${store}`, amount: total, date };
    if (tx) Object.assign(tx, data);
    else { const nt = { id: uid(), profileId: p.id, createdAt: Date.now(), ticketId: t.id, ...data }; state.tx.push(nt); t.txId = nt.id; }
  } else if (t.txId) {
    state.tx = state.tx.filter((x) => x.id !== t.txId);
    t.txId = null;
  }
  save(); render();
  closeSheet("#ticketBackdrop");
  toast(`🧾 Ticket guardado · ${r.lines.length} precios aprendidos`);
});
