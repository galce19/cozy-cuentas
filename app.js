/* =========================================================
   Cozy Cuentas · versión alfa 0.2 · núcleo
   App personal: perfil, movimientos, periódicos, cuentas compartidas, balance, tema.
   Datos guardados en localStorage (solo en este dispositivo).
   ========================================================= */

const STORAGE_KEY = "cozy-cuentas-v1";

/* ---------- Utilidades ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// "de-DE" usa el mismo formato que España pero agrupa también los miles de 4 cifras (1.730,11 €)
const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const fmt = (n) => eur.format(n);
const num = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const round2 = (n) => Math.round(n * 100) / 100;
const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => toISO(new Date());
const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const escapeHTML = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Categorías fijas + las que crea el usuario
const allCats = (type) => [...CATEGORIES[type], ...(state.categories || []).filter((c) => c.type === type)];
const findCat = (type, id) => allCats(type).find((c) => c.id === id) || { e: "🫧", n: "Otros" };
const findAccount = (id) => (id && state.accounts.find((a) => a.id === id)) || null;
const shortDate = (iso) => parseISO(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* Calculadora segura (sin eval): + − × ÷ y paréntesis. "24,50/2" → 12.25 */
function evalExpr(input) {
  let s = String(input).replace(/€|\s/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\.(?=\d{3}(\D|$))/g, "").replace(/,/g, ".");
  let i = 0;
  const factor = () => {
    if (s[i] === "-") { i++; return -factor(); }
    if (s[i] === "+") { i++; return factor(); }
    if (s[i] === "(") {
      i++;
      const v = expr();
      if (s[i] !== ")") throw new Error("paréntesis");
      i++;
      return v;
    }
    const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (!m) throw new Error("número");
    i += m[0].length;
    if (s[i] === "%") { i++; return parseFloat(m[0]) / 100; }
    return parseFloat(m[0]);
  };
  const term = () => {
    let v = factor();
    while (s[i] === "*" || s[i] === "/") {
      const op = s[i++];
      const r = factor();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const expr = () => {
    let v = term();
    while (s[i] === "+" || s[i] === "-") {
      const op = s[i++];
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  try {
    const v = expr();
    return i === s.length && isFinite(v) ? v : NaN;
  } catch { return NaN; }
}

/* Fechas periódicas: suma n días/semanas/meses/años respetando fin de mes */
function addPeriod(iso, n, unit) {
  const [y, m, d] = iso.split("-").map(Number);
  if (unit === "day" || unit === "week") return toISO(new Date(y, m - 1, d + (unit === "week" ? 7 * n : n)));
  const months = unit === "year" ? 12 * n : n;
  const tm = m - 1 + months;
  const ty = y + Math.floor(tm / 12);
  const mm = ((tm % 12) + 12) % 12;
  const dim = new Date(ty, mm + 1, 0).getDate();
  return toISO(new Date(ty, mm, Math.min(d, dim)));
}
const UNIT_TXT = { day: ["día", "días"], week: ["semana", "semanas"], month: ["mes", "meses"], year: ["año", "años"] };
const everyText = (r) => r.every === 1 ? `cada ${UNIT_TXT[r.unit][0]}` : `cada ${r.every} ${UNIT_TXT[r.unit][1]}`;
const nextDate = (r) => addPeriod(r.start, r.count * r.every, r.unit);

/* ---------- Estado ---------- */
let state = load();
let currentMonth = new Date();
currentMonth.setDate(1);
let balanceYear = new Date().getFullYear();
let listFilter = "all";
let searchTerm = "";
let periodFilter = "month"; // month | 3m | year | all
let catFilter = "";
let accFilter = ""; // "" todas · "none" sin cuenta · id
let txAcc = null;
let editingCatId = null;
let catType = "expense";
let catFromTx = false;
let editingAccId = null;
let editingGoalId = null;
let editingTxId = null;
let editingRuleId = null;
let sheetMode = "new"; // new | edit | rule
let txType = "expense";
let txCat = null;
let payer = "me";
let splitN = 2;
let profEmoji = PROFILE_EMOJIS[0];

function defaultProfile(name = "Yo", emoji = "🐻") {
  return {
    id: uid(), name, emoji, budget: 0, catBudgets: {}, dietId: null,
    info: { prefs: [], shopDay: 5, activity: "1.375", goal: "keep" },
    shop: { mode: "weekly", checked: {}, extras: [] },
  };
}

function migrate(data) {
  // App personal: un solo perfil. Si había varios (versiones anteriores), se queda el activo con sus datos.
  if (data.profiles.length > 1) {
    const me = data.profiles.find((p) => p.id === data.activeProfile) || data.profiles[0];
    data.profiles = [me];
    ["tx", "recurring", "debts", "diets", "tickets"].forEach((k) => {
      if (Array.isArray(data[k])) data[k] = data[k].filter((x) => x.profileId === me.id);
    });
  }
  data.activeProfile = data.profiles[0].id;
  data.theme ||= "auto";
  data.recurring ||= [];
  data.debts ||= [];
  data.diets ||= [];
  data.tickets ||= [];
  data.products ||= [];
  data.categories ||= [];
  data.accounts ||= [];
  data.goals ||= [];
  data.lastBackup ||= null;
  if (data.backupEvery === undefined) data.backupEvery = 14;
  // v0.2 guardaba precios sueltos: se agrupan en productos (uno por nombre, un precio por súper)
  if (Array.isArray(data.prices) && data.prices.length) {
    [...data.prices].sort((a, b) => a.date.localeCompare(b.date)).forEach((pr) => {
      let prod = data.products.find((p) => p.key === pr.key);
      if (!prod) {
        prod = { id: uid(), name: pr.name, key: pr.key, aisle: null, aliases: "", auto: !!pr.ticketId, offers: [] };
        data.products.push(prod);
      }
      const s = pr.store.trim().toLowerCase();
      prod.offers = prod.offers.filter((o) => o.store.trim().toLowerCase() !== s);
      prod.offers.push({ id: pr.id, store: pr.store, price: pr.price, qty: pr.qty, unit: pr.unit, date: pr.date, ticketId: pr.ticketId || null });
    });
  }
  delete data.prices;
  // Los productos creados desde tickets no llevan el tamaño en el nombre ("Tomate 1kg" → "Tomate")
  data.products.forEach((p) => {
    if (p.auto) p.name = p.name.replace(/\s*\d+([.,]\d+)?\s*(kg|g|gr|l|ml|cl|uds?|unidades)\b/gi, "").trim() || p.name;
  });
  data.profiles.forEach((p) => {
    const d = defaultProfile();
    p.info = { ...d.info, ...(p.info || {}) };
    p.shop = { ...d.shop, ...(p.shop || {}) };
    p.catBudgets ||= {};
    if (p.dietId === undefined) p.dietId = null;
    // v0.3: la compra es semanal o quincenal, y el perfil ya no guarda horarios
    if (p.shop.mode === "twice") p.shop.mode = "weekly";
    delete p.shop.trip;
    ["wake", "sleep", "workFrom", "workTo", "workDays", "mealTimes"].forEach((k) => delete p.info[k]);
  });
  return data;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.profiles) && data.profiles.length && Array.isArray(data.tx)) return migrate(data);
    }
  } catch (e) { console.warn("No se pudieron leer los datos", e); }
  const p = defaultProfile();
  return migrate({ profiles: [p], activeProfile: p.id, tx: [] });
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

const activeProfile = () => state.profiles.find((p) => p.id === state.activeProfile) || state.profiles[0];
const profileTx = () => state.tx.filter((t) => t.profileId === activeProfile().id);
const monthTx = (d = currentMonth) => {
  const key = monthKey(d);
  return profileTx().filter((t) => t.date.slice(0, 7) === key);
};
const totals = (list) => list.reduce((acc, t) => { acc[t.type] += t.amount; return acc; }, { income: 0, expense: 0 });

/* ---------- Periódicos: generar los que tocan ---------- */
function generateRecurring() {
  const today = todayISO();
  let created = 0;
  state.recurring.forEach((r) => {
    if (r.paused) return;
    let guard = 0;
    let next = nextDate(r);
    while (next <= today && (!r.end || next <= r.end) && guard++ < 500) {
      state.tx.push({
        id: uid(), profileId: r.profileId, createdAt: Date.now(), recurringId: r.id,
        type: r.type, amount: r.amount, category: r.category, note: r.note, date: next, account: r.account || null,
      });
      r.count++;
      created++;
      next = nextDate(r);
    }
  });
  if (created) save();
  return created;
}

function upcomingRecurring(days = 35) {
  const limit = toISO(new Date(Date.now() + days * 864e5));
  const out = [];
  state.recurring
    .filter((r) => r.profileId === activeProfile().id && !r.paused)
    .forEach((r) => {
      for (let k = 0; k < 4; k++) {
        const d = addPeriod(r.start, (r.count + k) * r.every, r.unit);
        if (d > limit || (r.end && d > r.end)) break;
        out.push({ rule: r, date: d });
      }
    });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/* ---------- Render ---------- */
function render() {
  const p = activeProfile();
  $("#profileEmoji").textContent = p.emoji;
  $("#profileName").textContent = p.name;
  const ml = currentMonth.toLocaleDateString("es-ES", { month: "long", year: "numeric" }).replace(" de ", " ");
  $("#monthLabel").textContent = capitalize(ml);

  renderHome();
  renderList();
  renderBalance();
  renderSettings();
  if (typeof renderFood === "function") renderFood();
}

function txRow(t) {
  const c = findCat(t.type, t.category);
  const sign = t.type === "income" ? "+" : "−";
  const acc = findAccount(t.account);
  const badges = (t.recurringId ? "🔁 " : "") + (t.shared ? `👥 de ${fmt(t.shared.total)} · ` : "");
  const yearTxt = t.date.slice(0, 4) !== String(new Date().getFullYear()) ? ` ${t.date.slice(0, 4)}` : "";
  return `
    <button class="tx" data-tx="${t.id}">
      <span class="tx-icon ${t.type}">${c.e}</span>
      <span class="tx-body">
        <span class="tx-title">${escapeHTML(t.note || c.n)}</span>
        <span class="tx-sub">${badges}${escapeHTML(c.n)} · ${shortDate(t.date)}${yearTxt}${acc ? ` · ${acc.e} ${escapeHTML(acc.n)}` : ""}</span>
      </span>
      <span class="tx-amt ${t.type}">${sign}${fmt(t.amount)}</span>
    </button>`;
}

const emptyBox = (msg, icon = "🍵") => `<div class="empty"><span class="big">${icon}</span>${msg}</div>`;
const sortTx = (a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0);

/* ---------- Presupuestos por categoría ---------- */
function budgetStatus(d = currentMonth) {
  const limits = activeProfile().catBudgets || {};
  const spent = {};
  monthTx(d).filter((t) => t.type === "expense").forEach((t) => (spent[t.category] = (spent[t.category] || 0) + t.amount));
  return Object.entries(limits)
    .filter(([, v]) => v > 0)
    .map(([id, limit]) => ({ id, limit, spent: round2(spent[id] || 0), cat: findCat("expense", id) }))
    .map((b) => ({ ...b, pct: b.spent / b.limit }));
}

// Aviso al apuntar un gasto si se acerca o pasa del límite de su categoría (o del total)
function budgetWarning(category, date) {
  const d = parseISO(date);
  const b = budgetStatus(d).find((x) => x.id === category);
  if (b && b.pct >= 1) return `🚨 Te has pasado ${fmt(round2(b.spent - b.limit))} en ${b.cat.n}`;
  if (b && b.pct >= 0.8) return `⚠️ Llevas el ${Math.round(b.pct * 100)} % del presupuesto de ${b.cat.n}`;
  const total = activeProfile().budget || 0;
  if (total > 0) {
    const exp = totals(monthTx(d)).expense;
    if (exp >= total) return `🚨 Te has pasado del presupuesto del mes`;
    if (exp >= total * 0.8) return `⚠️ Llevas el ${Math.round((exp / total) * 100)} % del presupuesto del mes`;
  }
  return null;
}

/* ---------- Copia de seguridad ---------- */
const daysSince = (iso) => Math.floor((parseISO(todayISO()) - parseISO(iso)) / 864e5);
function backupDue() {
  const every = +state.backupEvery;
  if (!every || profileTx().length < 5) return false;
  if (state.backupSnooze && daysSince(state.backupSnooze) < 3) return false;
  return !state.lastBackup || daysSince(state.lastBackup) >= every;
}
function backupText() {
  if (!state.lastBackup) return "Todavía no has guardado ninguna copia.";
  const n = daysSince(state.lastBackup);
  return `Última copia: ${n === 0 ? "hoy" : n === 1 ? "ayer" : `hace ${n} días`} (${shortDate(state.lastBackup)})`;
}

function renderHome() {
  const list = monthTx();
  const { income, expense } = totals(list);
  const bal = income - expense;
  const balEl = $("#balance");
  balEl.textContent = fmt(bal);
  balEl.classList.toggle("neg", bal < 0);
  $("#sumIncome").textContent = fmt(income);
  $("#sumExpense").textContent = fmt(expense);

  // Aviso de copia de seguridad
  const bb = $("#backupBanner");
  bb.hidden = !backupDue();
  if (!bb.hidden) {
    bb.innerHTML = `<div class="banner-row">
      <span class="banner-icon">🛟</span>
      <span class="grow"><b>${state.lastBackup ? `Hace ${daysSince(state.lastBackup)} días que no guardas copia` : "Aún no has guardado ninguna copia"}</b><br>
      <span class="small muted">Tus datos solo están en este móvil. Guárdalos en Drive, iCloud o tu correo.</span></span>
      <button class="x-btn soft-x" id="backupSnooze" aria-label="Más tarde">×</button>
    </div>
    <button class="btn full" data-backup>💾 Guardar copia</button>`;
  }

  // Progreso: presupuesto si existe, si no % gastado de los ingresos
  const budget = activeProfile().budget || 0;
  const ref = budget > 0 ? budget : income;
  const wrap = $("#progressWrap");
  if (ref > 0) {
    wrap.hidden = false;
    const pct = Math.min(100, (expense / ref) * 100);
    const bar = $("#progressBar");
    bar.style.width = pct + "%";
    bar.classList.toggle("warn", pct >= 75 && pct < 100);
    bar.classList.toggle("over", expense > ref);
    const label = budget > 0 ? "del presupuesto" : "de tus ingresos";
    $("#progressText").textContent = expense > ref
      ? `Te has pasado ${fmt(expense - ref)} ${label} 🫣`
      : `Has gastado el ${Math.round(pct)} % ${label} · quedan ${fmt(ref - expense)}`;
  } else wrap.hidden = true;

  // Ahorro del mes y del año (ahorro = ingresos − gastos)
  const y = currentMonth.getFullYear();
  const yearTot = totals(profileTx().filter((t) => t.date.slice(0, 4) === String(y)));
  const ySave = round2(yearTot.income - yearTot.expense);
  const pctOf = (save, inc) => (inc > 0 ? `${Math.round((save / inc) * 100)} % de tus ingresos` : "");
  const saveBox = (title, save, inc) => `
    <div class="save-box ${save < 0 ? "neg" : ""}">
      <p class="small">${title}</p>
      <p class="save-amt">${save < 0 ? "−" : ""}${fmt(Math.abs(save))}</p>
      <p class="small muted">${save < 0 ? "gastaste más de lo que ingresaste" : pctOf(save, inc) || "&nbsp;"}</p>
    </div>`;
  $("#savingsRow").innerHTML =
    saveBox(`💰 Ahorro de ${currentMonth.toLocaleDateString("es-ES", { month: "long" })}`, round2(bal), income) +
    saveBox(`🐷 Ahorro en ${y}`, ySave, yearTot.income);

  // Previsión fin de mes (solo si miras el mes actual)
  const up = upcomingRecurring(40);
  const fc = $("#forecastText");
  if (monthKey(currentMonth) === monthKey(new Date())) {
    const pending = up.filter((u) => u.date.slice(0, 7) === monthKey(currentMonth));
    if (pending.length) {
      const delta = pending.reduce((s, u) => s + (u.rule.type === "income" ? u.rule.amount : -u.rule.amount), 0);
      fc.hidden = false;
      fc.innerHTML = `🔮 Previsión a fin de mes: <b>${fmt(bal + delta)}</b> <span class="muted">(${pending.length} periódico${pending.length > 1 ? "s" : ""} pendiente${pending.length > 1 ? "s" : ""})</span>`;
    } else fc.hidden = true;
  } else fc.hidden = true;

  // Avisos: presupuestos al límite y cuentas pendientes con otras personas
  const alerts = budgetStatus().filter((b) => b.pct >= 0.8).sort((a, b) => b.pct - a.pct).map((b) =>
    `<button class="alert-line ${b.pct >= 1 ? "over" : ""}" data-goto="balance">${b.pct >= 1 ? "🚨" : "⚠️"} ${b.cat.e} ${escapeHTML(b.cat.n)}: <b>${fmt(b.spent)}</b> de ${fmt(b.limit)}${b.pct >= 1 ? ` · te has pasado ${fmt(round2(b.spent - b.limit))}` : ""}</button>`);
  const groups = debtGroups();
  if (groups.length) {
    const owed = round2(groups.reduce((s, [, g]) => s + Math.max(0, g.total), 0));
    const owe = round2(groups.reduce((s, [, g]) => s + Math.max(0, -g.total), 0));
    const parts = [owed ? `te deben <b class="income-ink">${fmt(owed)}</b>` : "", owe ? `debes <b class="expense-ink">${fmt(owe)}</b>` : ""].filter(Boolean);
    if (parts.length) alerts.push(`<button class="alert-line" data-goto="list">🤝 ${capitalize(parts.join(" · "))} →</button>`);
  }
  $("#homeAlerts").innerHTML = alerts.join("");

  // Accesos
  const n = list.length;
  $("#homeListSub").textContent = n ? `${n} este mes · buscar y filtrar` : "Buscar y filtrar";
  const g = state.goals.filter((x) => x.saved < x.target).length;
  $("#homeBalanceSub").textContent = g ? `${g} meta${g > 1 ? "s" : ""} en marcha` : "Gráficos y metas";
}

function debtGroups() {
  const groups = {};
  state.debts
    .filter((d) => d.profileId === activeProfile().id && !d.settled)
    .forEach((d) => {
      const k = d.person.trim().toLowerCase();
      groups[k] ||= { person: d.person.trim(), total: 0, items: [] };
      groups[k].total = round2(groups[k].total + d.amount);
      groups[k].items.push(d);
    });
  return Object.entries(groups).filter(([, g]) => Math.abs(g.total) >= 0.01 || g.items.length);
}

function renderDebts() {
  const groups = debtGroups();
  $("#debtsCard").hidden = !groups.length;
  $("#debtsList").innerHTML = groups.map(([k, g]) => {
    const owesMe = g.total >= 0;
    const txt = owesMe
      ? `<b>${escapeHTML(g.person)}</b> te debe <b class="income-ink">${fmt(g.total)}</b>`
      : `Debes <b class="expense-ink">${fmt(-g.total)}</b> a <b>${escapeHTML(g.person)}</b>`;
    const notes = g.items.map((d) => escapeHTML(d.note)).filter(Boolean).slice(0, 3).join(", ");
    return `<div class="mini-row static">
      <span class="mini-icon ${owesMe ? "income" : "expense"}">${owesMe ? "🫶" : "💸"}</span>
      <span class="grow">${txt}<br><span class="small muted">${g.items.length} cuenta${g.items.length > 1 ? "s" : ""}${notes ? " · " + notes : ""}</span></span>
      <button class="btn soft sm" data-settle="${escapeHTML(k)}">Saldado</button>
    </div>`;
  }).join("");
  const people = [...new Set(state.debts.map((d) => d.person.trim()))];
  $("#peopleList").innerHTML = people.map((p) => `<option value="${escapeHTML(p)}">`).join("");
}

function renderUpcoming() {
  const up = upcomingRecurring(40);
  $("#upcomingCount").textContent = up.length ? `(${up.length} en las próximas semanas)` : "";
  $("#upcomingList").innerHTML = up.length
    ? up.slice(0, 8).map((u) => {
        const c = findCat(u.rule.type, u.rule.category);
        const days = Math.round((parseISO(u.date) - parseISO(todayISO())) / 864e5);
        const when = days === 0 ? "hoy" : days === 1 ? "mañana" : `en ${days} días`;
        return `<button class="mini-row" data-rule="${u.rule.id}">
          <span class="mini-icon ${u.rule.type}">${c.e}</span>
          <span class="grow"><b>${escapeHTML(u.rule.note || c.n)}</b><br><span class="small muted">${shortDate(u.date)} · ${when}</span></span>
          <span class="tx-amt ${u.rule.type}">${u.rule.type === "income" ? "+" : "−"}${fmt(u.rule.amount)}</span>
        </button>`;
      }).join("")
    : `<p class="small muted">Añade tu nómina, alquiler o suscripciones y se apuntarán solos.</p>`;
}

/* ---------- Movimientos: buscador y filtros ---------- */
const accountBalance = (a) => round2((a.initial || 0) + profileTx().filter((t) => t.account === a.id)
  .reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0));

function filteredTx() {
  let list = profileTx();
  const y = currentMonth.getFullYear();
  if (periodFilter === "month") list = list.filter((t) => t.date.slice(0, 7) === monthKey(currentMonth));
  else if (periodFilter === "3m") {
    const from = toISO(new Date(y, currentMonth.getMonth() - 2, 1));
    list = list.filter((t) => t.date >= from && t.date.slice(0, 7) <= monthKey(currentMonth));
  } else if (periodFilter === "year") list = list.filter((t) => t.date.slice(0, 4) === String(y));
  if (listFilter !== "all") list = list.filter((t) => t.type === listFilter);
  if (catFilter) list = list.filter((t) => t.category === catFilter);
  if (accFilter === "none") list = list.filter((t) => !findAccount(t.account));
  else if (accFilter) list = list.filter((t) => t.account === accFilter);
  if (searchTerm) {
    const q = plainText(searchTerm);
    list = list.filter((t) => {
      const acc = findAccount(t.account);
      const hay = plainText(`${t.note || ""} ${findCat(t.type, t.category).n} ${acc ? acc.n : ""} ${String(t.amount).replace(".", ",")}`);
      return q.split(" ").every((w) => hay.includes(w));
    });
  }
  return list.sort(sortTx);
}
const plainText = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

function renderListFilters() {
  const short = (d) => capitalize(d.toLocaleDateString("es-ES", { month: "short" }).replace(".", ""));
  const y = currentMonth.getFullYear();
  const pf = $("#periodFilter");
  pf.options[0].text = `📅 ${short(currentMonth)} ${y}`;
  pf.options[1].text = `📅 ${short(new Date(y, currentMonth.getMonth() - 2, 1))}–${short(currentMonth)}`;
  pf.options[2].text = `📅 ${y}`;
  pf.options[3].text = "📅 Todo";
  pf.value = periodFilter;

  const opt = (c) => `<option value="${c.id}" ${c.id === catFilter ? "selected" : ""}>${c.e} ${escapeHTML(c.n)}</option>`;
  $("#catFilter").innerHTML = `<option value="">🏷️ Categoría</option>
    <optgroup label="Gastos">${allCats("expense").map(opt).join("")}</optgroup>
    <optgroup label="Ingresos">${allCats("income").map(opt).join("")}</optgroup>`;

  const af = $("#accFilter");
  af.hidden = !state.accounts.length;
  if (!state.accounts.some((a) => a.id === accFilter) && accFilter !== "none") accFilter = "";
  af.innerHTML = `<option value="">💳 Cuenta</option>` +
    state.accounts.map((a) => `<option value="${a.id}" ${a.id === accFilter ? "selected" : ""}>${a.e} ${escapeHTML(a.n)}</option>`).join("") +
    `<option value="none" ${accFilter === "none" ? "selected" : ""}>Sin cuenta</option>`;
}

function renderList() {
  renderListFilters();
  renderDebts();
  renderUpcoming();
  const list = filteredTx();
  const t = totals(list);
  const acc = findAccount(accFilter);
  const filtering = searchTerm || catFilter || accFilter || listFilter !== "all" || periodFilter !== "month";
  $("#listSummary").innerHTML = list.length || filtering ? `
    <span><b>${list.length}</b> movimiento${list.length !== 1 ? "s" : ""}</span>
    ${t.expense ? `<span class="expense-ink">−${fmt(round2(t.expense))}</span>` : ""}
    ${t.income ? `<span class="income-ink">+${fmt(round2(t.income))}</span>` : ""}
    ${acc ? `<span class="acc-bal">Saldo de ${acc.e} ${escapeHTML(acc.n)}: <b>${fmt(accountBalance(acc))}</b></span>` : ""}
    ${filtering ? `<button class="link-btn" id="clearFilters">Quitar filtros</button>` : ""}` : "";
  if (!list.length) {
    $("#fullList").innerHTML = emptyBox(filtering ? "No hay movimientos con estos filtros." : "Aún no hay movimientos este mes.<br>Pulsa <b>＋</b> para añadir el primero.");
    return;
  }

  const groups = {};
  list.forEach((t) => (groups[t.date] = groups[t.date] || []).push(t));
  const thisYear = String(new Date().getFullYear());
  $("#fullList").innerHTML = Object.entries(groups).map(([date, items]) => {
    const net = items.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
    const opts = { weekday: "long", day: "numeric", month: "long" };
    if (date.slice(0, 4) !== thisYear) opts.year = "numeric";
    const label = capitalize(parseISO(date).toLocaleDateString("es-ES", opts));
    return `<div class="day-group">
      <div class="day-head"><span>${label}</span><span>${net >= 0 ? "+" : "−"}${fmt(Math.abs(net))}</span></div>
      ${items.map(txRow).join("")}
    </div>`;
  }).join("");
}

function renderStats() {
  $("#catMonthLabel").textContent = capitalize(currentMonth.toLocaleDateString("es-ES", { month: "short", year: "numeric" }).replace(".", "").replace(" de ", " "));
  const expenses = monthTx().filter((t) => t.type === "expense");
  const byCat = {};
  expenses.forEach((t) => (byCat[t.category] = (byCat[t.category] || 0) + t.amount));
  const limits = activeProfile().catBudgets || {};
  // Las categorías con límite aparecen aunque aún no tengan gasto
  Object.keys(limits).forEach((id) => { if (limits[id] > 0 && !(id in byCat)) byCat[id] = 0; });
  const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);

  if (!total) {
    $("#donutWrap").innerHTML = "";
  } else {
    const r = 70, C = 2 * Math.PI * r;
    let offset = 0;
    const arcs = entries.filter(([, v]) => v > 0).map(([, v], i) => {
      const len = (v / total) * C;
      const seg = `<circle r="${r}" cx="90" cy="90" fill="none" stroke="${CHART_COLORS[i % CHART_COLORS.length]}"
        stroke-width="22" stroke-dasharray="${Math.max(len - 2, 0.1)} ${C}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 90 90)"/>`;
      offset += len;
      return seg;
    }).join("");
    $("#donutWrap").innerHTML = `<svg viewBox="0 0 180 180">${arcs}
      <text x="90" y="86" text-anchor="middle" font-size="11" style="fill:var(--muted)">Total</text>
      <text x="90" y="104" text-anchor="middle" class="donut-center" font-size="16">${fmt(total)}</text></svg>`;
  }
  $("#catBars").innerHTML = entries.length ? entries.map(([id, v], i) => {
    const c = findCat("expense", id);
    const limit = limits[id] > 0 ? limits[id] : 0;
    const color = CHART_COLORS[i % CHART_COLORS.length];
    if (limit) {
      const pct = Math.min(100, (v / limit) * 100);
      const cls = v > limit ? "over" : v >= limit * 0.8 ? "warn" : "";
      return `<div class="cat-bar">
        <div class="cat-bar-top"><span>${c.e} ${escapeHTML(c.n)}</span><span class="${v > limit ? "expense-ink" : ""}">${fmt(v)} de ${fmt(limit)}</span></div>
        <div class="cat-bar-track"><div class="cat-bar-fill budget ${cls}" style="width:${pct}%"></div></div>
        <p class="small muted">${v > limit ? `Te has pasado ${fmt(round2(v - limit))}` : `Quedan ${fmt(round2(limit - v))}`}</p>
      </div>`;
    }
    const pct = total ? (v / total) * 100 : 0;
    return `<div class="cat-bar">
      <div class="cat-bar-top"><span>${c.e} ${escapeHTML(c.n)}</span><span>${fmt(v)} · ${Math.round(pct)}%</span></div>
      <div class="cat-bar-track"><div class="cat-bar-fill" style="width:${pct}%;background:${color}"></div></div>
    </div>`;
  }).join("") : `<p class="muted small center">Sin gastos este mes 🌿</p>`;

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - i, 1);
    months.push({ d, ...totals(monthTx(d)) });
  }
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
  $("#monthsChart").innerHTML = months.map((m, i) => `
    <div class="m-col ${i === 5 ? "current" : ""}">
      <div class="m-bars">
        <div class="m-bar income-bg" style="height:${(m.income / max) * 100}%" title="Ingresos ${fmt(m.income)}"></div>
        <div class="m-bar expense-bg" style="height:${(m.expense / max) * 100}%" title="Gastos ${fmt(m.expense)}"></div>
      </div>
      <span class="m-label">${m.d.toLocaleDateString("es-ES", { month: "short" }).replace(".", "")}</span>
    </div>`).join("");
}

/* ---------- Metas de ahorro ---------- */
function monthsUntil(iso) {
  const now = new Date(), d = parseISO(iso);
  if (iso < todayISO()) return 0;
  return Math.max(1, (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth());
}
const goalMonthly = (g) => {
  const left = round2(g.target - g.saved);
  if (left <= 0 || !g.deadline) return 0;
  const m = monthsUntil(g.deadline);
  return m ? Math.ceil((left / m) * 100) / 100 : 0;
};

// Ahorro medio de los últimos 3 meses completos con movimientos
function avgMonthlySaving() {
  const vals = [];
  for (let i = 1; i <= 3; i++) {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1);
    const t = totals(monthTx(d));
    if (t.income || t.expense) vals.push(t.income - t.expense);
  }
  return vals.length ? round2(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

function renderGoals() {
  const goals = state.goals;
  if (!goals.length) {
    $("#goalsList").innerHTML = `<p class="small muted">Ponte una meta (vacaciones, un colchón para imprevistos, un portátil…) y te digo cuánto apartar cada mes.</p>`;
    return;
  }
  let html = goals.map((g) => {
    const pct = Math.min(100, (g.saved / g.target) * 100);
    const left = round2(g.target - g.saved);
    const monthly = goalMonthly(g);
    let sub;
    if (left <= 0) sub = "🎉 ¡Meta conseguida!";
    else if (g.deadline && monthly) sub = `Faltan ${fmt(left)} · aparta <b>${fmt(monthly)}</b> al mes hasta ${parseISO(g.deadline).toLocaleDateString("es-ES", { month: "short", year: "numeric" }).replace(".", "")}`;
    else if (g.deadline) sub = `La fecha ya pasó · faltan ${fmt(left)}`;
    else sub = `Faltan ${fmt(left)}`;
    return `<div class="goal">
      <button class="goal-main" data-goal="${g.id}">
        <span class="goal-head"><span>${g.e} <b>${escapeHTML(g.name)}</b></span><span class="small"><b>${fmt(g.saved)}</b> / ${fmt(g.target)}</span></span>
        <span class="progress"><span class="progress-bar ${left <= 0 ? "done" : ""}" style="width:${pct}%"></span></span>
        <span class="small muted">${sub}</span>
      </button>
      ${left > 0 ? `<button class="btn soft sm" data-goal-add="${g.id}">＋ Aportar</button>` : ""}
    </div>`;
  }).join("");
  const need = round2(goals.reduce((s, g) => s + goalMonthly(g), 0));
  const avg = avgMonthlySaving();
  if (need > 0) {
    html += `<p class="small note-box">Entre todas tus metas necesitas apartar <b>${fmt(need)}</b> al mes.${avg !== null
      ? ` Tu ahorro medio de los últimos meses es <b class="${avg >= need ? "income-ink" : "expense-ink"}">${fmt(avg)}</b>${avg >= need ? " · ¡vas bien! 🌱" : " · tendrás que ajustar algo."}`
      : ""}</p>`;
  }
  $("#goalsList").innerHTML = html;
}

/* ---------- Balance por meses y años ---------- */
const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v));
const balClass = (v) => (v > 0 ? "income-ink" : v < 0 ? "expense-ink" : "muted");
const MONTHS = [...Array(12)].map((_, i) => capitalize(new Date(2026, i, 1).toLocaleDateString("es-ES", { month: "long" })));

function renderBalance() {
  const y = balanceYear;
  $("#yearLabel").textContent = y;
  const months = MONTHS.map((n, i) => {
    const t = totals(monthTx(new Date(y, i, 1)));
    return { i, n, ...t, bal: round2(t.income - t.expense), has: t.income > 0 || t.expense > 0 };
  });
  const used = months.filter((m) => m.has);
  const inc = round2(used.reduce((s, m) => s + m.income, 0));
  const exp = round2(used.reduce((s, m) => s + m.expense, 0));
  const bal = round2(inc - exp);

  // Resumen del año
  if (!used.length) {
    $("#yearSummary").innerHTML = `<p class="muted small">Balance de ${y}</p><p class="balance">—</p><p class="small muted">No hay movimientos en este año.</p>`;
  } else {
    const pos = used.filter((m) => m.bal > 0).length;
    const neg = used.filter((m) => m.bal < 0).length;
    const best = [...used].sort((a, b) => b.bal - a.bal)[0];
    const worst = [...used].sort((a, b) => a.bal - b.bal)[0];
    const rate = inc > 0 ? Math.round((bal / inc) * 100) : null;
    $("#yearSummary").innerHTML = `
      <p class="muted small">Balance de ${y}</p>
      <p class="balance ${bal < 0 ? "neg" : "pos"}">${signed(bal)}</p>
      <div class="split">
        <div class="pill income"><span class="pill-icon">↓</span><div><p class="small">Ingresos</p><p class="strong">${fmt(inc)}</p></div></div>
        <div class="pill expense"><span class="pill-icon">↑</span><div><p class="small">Gastos</p><p class="strong">${fmt(exp)}</p></div></div>
      </div>
      <div class="savings">
        <div class="save-box ${bal < 0 ? "neg" : ""}">
          <p class="small">🐷 Ahorro en ${y}</p>
          <p class="save-amt">${bal < 0 ? "−" : ""}${fmt(Math.abs(bal))}</p>
          <p class="small muted">${rate !== null ? (rate >= 0 ? `${rate} % de tus ingresos` : `${-rate} % más gasto que ingreso`) : "&nbsp;"}</p>
        </div>
        <div class="save-box ${bal < 0 ? "neg" : ""}">
          <p class="small">💰 Ahorro medio al mes</p>
          <p class="save-amt">${bal < 0 ? "−" : ""}${fmt(Math.abs(round2(bal / used.length)))}</p>
          <p class="small muted">en ${used.length} mes${used.length !== 1 ? "es" : ""} con movimientos</p>
        </div>
      </div>
      <div class="facts">
        <p>✅ <b>${pos}</b> mes${pos !== 1 ? "es" : ""} ahorrando · ⚠️ <b>${neg}</b> en negativo</p>
        ${used.length > 1 ? `<p>🌟 Mejor mes: <b>${best.n}</b> (${signed(best.bal)})</p><p>🌧️ Peor mes: <b>${worst.n}</b> (${signed(worst.bal)})</p>` : ""}
      </div>`;
  }

  // Gráfico divergente: barras hacia arriba (positivo) o hacia abajo (negativo)
  const max = Math.max(1, ...months.map((m) => Math.abs(m.bal)));
  const nowKey = monthKey(new Date());
  $("#yearChart").innerHTML = months.map((m) => {
    const h = (Math.abs(m.bal) / max) * 100;
    const cur = `${y}-${pad(m.i + 1)}` === nowKey;
    return `<button class="dc-col ${cur ? "current" : ""}" data-month-row="${m.i}" title="${m.n}: ${signed(m.bal)}">
      <span class="dc-half up">${m.bal > 0 ? `<i class="income-bg" style="height:${h}%"></i>` : ""}</span>
      <span class="dc-half down">${m.bal < 0 ? `<i class="expense-bg" style="height:${h}%"></i>` : ""}</span>
      <span class="m-label">${m.n.slice(0, 3)}</span>
    </button>`;
  }).join("");

  // Tabla mes a mes con acumulado
  let acc = 0;
  $("#monthTable").innerHTML = used.length ? used.map((m) => {
    acc = round2(acc + m.bal);
    return `<button class="mini-row" data-month-row="${m.i}">
      <span class="mini-icon ${m.bal >= 0 ? "income" : "expense"}">${m.bal > 0 ? "☀️" : m.bal < 0 ? "🌧️" : "☁️"}</span>
      <span class="grow"><b>${m.n}</b><br><span class="small muted">+${fmt(m.income)} · −${fmt(m.expense)}</span></span>
      <span class="right"><span class="small muted">${m.bal >= 0 ? "ahorro" : "déficit"}</span> <b class="${balClass(m.bal)}">${signed(m.bal)}</b><br><span class="small muted">acumulado ${signed(acc)}</span></span>
    </button>`;
  }).join("") : `<p class="small muted">Sin movimientos.</p>`;

  // Por años
  const byYear = {};
  profileTx().forEach((t) => {
    const k = t.date.slice(0, 4);
    byYear[k] ||= { income: 0, expense: 0 };
    byYear[k][t.type] += t.amount;
  });
  const years = Object.keys(byYear).sort().reverse();
  const ymax = Math.max(1, ...years.map((k) => Math.abs(byYear[k].income - byYear[k].expense)));
  $("#yearsTable").innerHTML = years.length ? years.map((k) => {
    const v = byYear[k], b = round2(v.income - v.expense);
    return `<button class="mini-row ${+k === y ? "sel" : ""}" data-year-row="${k}">
      <span class="year-badge">${k}</span>
      <span class="grow"><span class="small muted">+${fmt(v.income)} · −${fmt(v.expense)}</span>
        <span class="ybar"><i class="${b >= 0 ? "income-bg" : "expense-bg"}" style="width:${(Math.abs(b) / ymax) * 100}%"></i></span></span>
      <span class="right"><span class="small muted">${b >= 0 ? "ahorro" : "déficit"}</span><br><b class="${balClass(b)}">${signed(b)}</b></span>
    </button>`;
  }).join("") : `<p class="small muted">Sin movimientos todavía.</p>`;

  renderGoals();
  renderStats();
}

/* ---------- Tema claro / oscuro ---------- */
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const t = state.theme || "auto";
  const dark = t === "dark" || (t === "auto" && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#1E1916" : "#FBF5EC";
  $$("#themeSeg .seg").forEach((s) => s.classList.toggle("active", s.dataset.themeOpt === t));
}
darkQuery.addEventListener("change", applyTheme);

function renderSettings() {
  const me = activeProfile();
  $("#myProfileEmoji").textContent = me.emoji;
  $("#myProfileName").textContent = me.name;
  const n = calcNeeds(me.info);
  $("#myProfileSub").textContent = n && n.target
    ? `~${Math.round(n.target / 10) * 10} kcal · ${n.prot} g proteína al día`
    : "Añade tus datos y alimentación";
  applyTheme();

  // Copia de seguridad
  $("#backupStatus").textContent = backupText();
  $("#backupStatus").classList.toggle("expense-ink", backupDue());
  $("#backupEvery").value = String(state.backupEvery);

  // Cuentas
  $("#accountsManage").innerHTML = state.accounts.length
    ? state.accounts.map((a) => {
        const b = accountBalance(a);
        return `<button class="mini-row" data-acc-edit="${a.id}">
          <span class="mini-icon soft-icon">${a.e}</span>
          <span class="grow"><b>${escapeHTML(a.n)}</b><br><span class="small muted">${profileTx().filter((t) => t.account === a.id).length} movimientos</span></span>
          <b class="${b < 0 ? "expense-ink" : ""}">${fmt(b)}</b>
        </button>`;
      }).join("")
    : `<button class="btn soft full" id="accPresetsBtn">✨ Crear Banco, Efectivo y Tarjeta</button>`;

  // Categorías propias
  const mine = state.categories;
  $("#catsManage").innerHTML = mine.length
    ? mine.map((c) => `<button class="mini-row" data-cat-edit="${c.id}">
        <span class="mini-icon ${c.type}">${c.e}</span>
        <span class="grow"><b>${escapeHTML(c.n)}</b><br><span class="small muted">${c.type === "income" ? "Ingreso" : "Gasto"}</span></span>
        <span class="small muted">Editar</span>
      </button>`).join("")
    : `<p class="small muted">Aún no has creado ninguna.</p>`;

  // Presupuestos
  $("#budgetInput").value = activeProfile().budget || "";
  const limits = activeProfile().catBudgets || {};
  const nLimits = Object.values(limits).filter((v) => v > 0).length;
  $("#catBudgetCount").textContent = nLimits ? `(${nLimits} con límite)` : "";
  $("#catBudgets").innerHTML = allCats("expense").map((c) => `
    <label class="budget-row"><span>${c.e} ${escapeHTML(c.n)}</span>
      <input class="input" type="number" inputmode="decimal" min="0" step="1" data-cat-budget="${c.id}" value="${limits[c.id] || ""}" placeholder="—" />
    </label>`).join("");
  const rules = state.recurring.filter((r) => r.profileId === activeProfile().id);
  $("#recurringManage").innerHTML = rules.length
    ? rules.map((r) => {
        const c = findCat(r.type, r.category);
        const ended = r.end && nextDate(r) > r.end;
        const status = r.paused ? "⏸ en pausa" : ended ? "terminado" : `próximo ${shortDate(nextDate(r))}`;
        return `<div class="mini-row static ${r.paused ? "paused" : ""}">
          <span class="mini-icon ${r.type}">${c.e}</span>
          <button class="grow left" data-rule="${r.id}"><b>${escapeHTML(r.note || c.n)}</b><br>
            <span class="small muted">${r.type === "income" ? "+" : "−"}${fmt(r.amount)} · ${everyText(r)} · ${status}</span></button>
          <button class="btn soft sm" data-rule-toggle="${r.id}">${r.paused ? "▶" : "⏸"}</button>
        </div>`;
      }).join("")
    : `<p class="small muted">No hay ninguno todavía.</p>`;
}

/* ---------- Navegación ---------- */
function goto(view) {
  document.body.dataset.view = view;
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
  $$(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.goto === view));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Hojas ---------- */
function openSheet(id) { $(id).classList.add("open"); }
function closeSheet(id) { $(id).classList.remove("open"); }

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ---------- Hoja de movimiento ---------- */
function setTxType(type) {
  txType = type;
  $$(".type-seg .seg").forEach((s) => s.classList.toggle("active", s.dataset.type === type));
  const cats = allCats(type);
  if (!cats.some((c) => c.id === txCat)) txCat = cats[0].id;
  $("#catGrid").innerHTML = cats.map((c) => `
    <button type="button" class="cat ${c.id === txCat ? "active" : ""}" data-cat="${c.id}">
      <span class="e">${c.e}</span>${escapeHTML(c.n)}
    </button>`).join("") +
    `<button type="button" class="cat add-cat" data-new-cat><span class="e">＋</span>Nueva</button>`;
  $("#splitWrap").hidden = sheetMode !== "new" || type !== "expense";
  updateCalc();
}

function renderAccChips() {
  $("#accWrap").hidden = !state.accounts.length;
  $("#accChips").innerHTML = state.accounts.map((a) =>
    `<button type="button" class="chip ${a.id === txAcc ? "active" : ""}" data-acc="${a.id}">${a.e} ${escapeHTML(a.n)}</button>`).join("") +
    `<button type="button" class="chip ${!txAcc ? "active" : ""}" data-acc="">Sin cuenta</button>`;
}

function setRepeatUI(every, unit) {
  const preset = `${every}-${unit}`;
  const sel = $("#txRepeat");
  if ([...sel.options].some((o) => o.value === preset)) sel.value = preset;
  else { sel.value = "custom"; $("#txEvery").value = every; $("#txUnit").value = unit; }
  syncRepeatUI();
}
function syncRepeatUI() {
  const v = $("#txRepeat").value;
  $("#customRepeat").hidden = v !== "custom";
  $("#endWrap").hidden = v === "none";
  $("#txDateLabel").textContent = v === "none" ? "Fecha" : "Primera vez";
}
function readRepeat() {
  const v = $("#txRepeat").value;
  if (v === "none") return null;
  if (v === "custom") return { every: Math.max(1, parseInt($("#txEvery").value) || 1), unit: $("#txUnit").value };
  const [e, u] = v.split("-");
  return { every: +e, unit: u };
}

function openTxSheet({ tx = null, rule = null, newRule = false } = {}) {
  editingTxId = tx ? tx.id : null;
  editingRuleId = rule ? rule.id : null;
  sheetMode = tx ? "edit" : (rule || newRule) ? "rule" : "new";
  const src = tx || rule;

  $("#txTitle").textContent = tx ? "Editar movimiento" : rule ? "Editar periódico" : newRule ? "Nuevo periódico" : "Nuevo movimiento";
  $("#txDelete").hidden = !src;
  $("#txDelete").textContent = rule ? "Eliminar periódico" : "Eliminar";
  txCat = src ? src.category : null;
  txAcc = src ? (findAccount(src.account) ? src.account : null) : (findAccount(state.lastAccount) ? state.lastAccount : state.accounts[0]?.id || null);
  renderAccChips();
  $("#txAmount").value = src ? String(src.amount).replace(".", ",") : "";
  $("#txNote").value = src ? src.note || "" : "";
  const viewingNow = monthKey(currentMonth) === monthKey(new Date());
  $("#txDate").value = tx ? tx.date : rule ? rule.start : (viewingNow ? todayISO() : monthKey(currentMonth) + "-01");

  // Repetición
  $("#repeatBlock").hidden = sheetMode === "edit";
  $("#txRepeat").querySelector('option[value="none"]').hidden = sheetMode === "rule";
  if (rule) { setRepeatUI(rule.every, rule.unit); $("#txEnd").value = rule.end || ""; }
  else if (newRule) { setRepeatUI(1, "month"); $("#txEnd").value = ""; }
  else { $("#txRepeat").value = "none"; $("#txEnd").value = ""; syncRepeatUI(); }

  // Nota de periódico
  $("#txRecurringNote").hidden = !(tx && tx.recurringId && state.recurring.some((r) => r.id === tx.recurringId));

  // Compartido
  $("#splitToggle").checked = false;
  $("#splitBlock").hidden = true;
  $("#splitWith").value = "";
  payer = "me"; splitN = 2;
  $$("#payerSeg .seg").forEach((s) => s.classList.toggle("active", s.dataset.payer === "me"));
  $("#splitN").textContent = splitN;

  setTxType(src ? src.type : "expense");
  if (tx && tx.shared) $("#calcResult").textContent = `👥 Tu parte de una cuenta de ${fmt(tx.shared.total)} entre ${tx.shared.n}`;
  openSheet("#txBackdrop");
  if (!src) setTimeout(() => $("#txAmount").focus(), 300);
}

function parseNames(s) {
  return s.split(/,| y /).map((x) => x.trim()).filter(Boolean);
}

function updateCalc() {
  const raw = $("#txAmount").value.trim();
  const v = evalExpr(raw);
  const out = $("#calcResult");
  if (!raw) out.textContent = "Puedes escribir operaciones: 24,50/2 · 12+8,30";
  else if (isNaN(v)) out.textContent = "…";
  else if (/[+\-*/×÷−()]/.test(raw.replace(/^-/, ""))) out.innerHTML = `= <b>${fmt(round2(v))}</b>`;
  else out.textContent = "";
  out.classList.toggle("err", !!raw && isNaN(v));

  // Resumen del compartido
  if ($("#splitToggle").checked && !isNaN(v) && v > 0) {
    const share = round2(v / splitN);
    const names = parseNames($("#splitWith").value);
    let txt;
    if (payer === "me") {
      const owe = round2(v - share);
      txt = names.length === splitN - 1 && splitN > 2
        ? `${names.map((n) => `<b>${escapeHTML(n)}</b>`).join(", ")} te deben <b>${fmt(share)}</b> cada uno`
        : `${names.length ? `<b>${escapeHTML(names.join(", "))}</b> te ${names.length > 1 ? "deben" : "debe"}` : "Te deben"} <b>${fmt(owe)}</b>`;
    } else {
      txt = `Debes <b>${fmt(share)}</b> a <b>${escapeHTML(names[0] || "esa persona")}</b>`;
    }
    $("#splitSummary").innerHTML = `Tu parte: <b>${fmt(share)}</b> (lo que se apunta como gasto) · ${txt}`;
  } else $("#splitSummary").textContent = "";
}

/* ---------- Hoja de persona (con datos personales) ---------- */
function renderEmojiGrid() {
  $("#emojiGrid").innerHTML = PROFILE_EMOJIS.map((e) =>
    `<button type="button" class="emoji-opt ${e === profEmoji ? "active" : ""}" data-emoji="${e}">${e}</button>`).join("");
}

function calcNeeds(info) {
  const w = +info.weight, h = +info.height, a = +info.age;
  if (!w || !h) return null;
  // Proteína recomendada (g por kg de peso) según objetivo y actividad
  const act = +info.activity || 1.375;
  const protPerKg = info.goal === "lose" ? 1.6 : info.goal === "gain" ? 1.8 : act >= 1.55 ? 1.3 : 1.0;
  const res = { prot: Math.round(w * protPerKg), protPerKg };
  if (a && info.gender) {
    const bmr = 10 * w + 6.25 * h - 5 * a + (info.gender === "m" ? 5 : info.gender === "f" ? -161 : -78);
    const tdee = bmr * (+info.activity || 1.375);
    const target = info.goal === "lose" ? Math.max(bmr, tdee * 0.85) : info.goal === "gain" ? tdee + 300 : tdee;
    Object.assign(res, { bmr, tdee, target });
  }
  return res;
}

function needsText(n, info) {
  if (!n) return "";
  let s = "";
  if (n.target) {
    const goal = info.goal === "lose" ? "para perder peso" : info.goal === "gain" ? "para ganar" : "para mantenerte";
    s += `🔥 Objetivo ${goal}: <b>~${Math.round(n.target / 10) * 10} kcal</b>/día <span class="muted">(gastas unas ${Math.round(n.tdee / 10) * 10})</span><br>`;
  } else s += `<span class="muted">Añade género y edad para calcular tus calorías.</span><br>`;
  s += `🥚 Proteína: <b>~${n.prot} g</b>/día <span class="muted">(${num.format(n.protPerKg)} g por kg)</span>`;
  return s + `<br><span class="muted">Estimación orientativa; no sustituye a un profesional.</span>`;
}

function readProfileForm() {
  const prefs = [...$$("#pfDietPrefs .chip.active")].map((c) => c.dataset.pref);
  return {
    gender: $("#pfGender").value, age: $("#pfAge").value, height: $("#pfHeight").value, weight: $("#pfWeight").value,
    activity: $("#pfActivity").value, goal: $("#pfGoal").value,
    shopDay: +$("#pfShopDay").value, prefs, allergies: $("#pfAllergies").value.trim(),
  };
}

function updateProfileSummary() {
  const info = readProfileForm();
  const box = $("#pfSummary");
  const n = calcNeeds(info);
  box.hidden = !n;
  box.innerHTML = needsText(n, info);
}

function openProfileForm() {
  const p = activeProfile();
  $("#profNameInput").value = p.name === "Yo" ? "" : p.name;
  profEmoji = p.emoji;
  renderEmojiGrid();

  const info = p.info;
  $("#pfGender").value = info.gender || "";
  $("#pfAge").value = info.age || "";
  $("#pfHeight").value = info.height || "";
  $("#pfWeight").value = info.weight || "";
  $("#pfActivity").value = info.activity || "1.375";
  $("#pfGoal").value = info.goal || "keep";
  $("#pfShopDay").value = info.shopDay ?? 5;
  $("#pfAllergies").value = info.allergies || "";
  $("#pfDietPrefs").innerHTML = DIET_PREFS.map((d) =>
    `<button type="button" class="chip ${(info.prefs || []).includes(d.id) ? "active" : ""}" data-pref="${d.id}">${d.n}</button>`).join("");
  $("#profMore").open = !info.weight;
  updateProfileSummary();
  openSheet("#profEditBackdrop");
}

/* ---------- Eventos ---------- */
document.addEventListener("click", (e) => {
  const el = e.target;

  const go = el.closest("[data-goto]");
  if (go) { goto(go.dataset.goto); return; }

  if (el.closest("[data-backup]")) { doBackup(); return; }
  if (el.closest("#backupSnooze")) { state.backupSnooze = todayISO(); save(); renderHome(); toast("Te lo recuerdo en unos días"); return; }
  if (el.closest("#clearFilters")) { clearFilters(); return; }
  if (el.closest("#accPresetsBtn")) {
    ACCOUNT_PRESETS.forEach((p) => state.accounts.push({ id: uid(), e: p.e, n: p.n, initial: 0 }));
    save(); render();
    toast("Cuentas creadas: edita cada una para poner su saldo");
    return;
  }

  const newCat = el.closest("[data-new-cat]");
  if (newCat) { openCatSheet({ type: txType, fromTx: true }); return; }
  const catEdit = el.closest("[data-cat-edit]");
  if (catEdit) { openCatSheet({ cat: state.categories.find((c) => c.id === catEdit.dataset.catEdit) }); return; }
  const ctype = el.closest("[data-ctype]");
  if (ctype) { setCatType(ctype.dataset.ctype); return; }
  const pick = el.closest("[data-pick-emoji]");
  if (pick) { $(pick.dataset.target).value = pick.dataset.pickEmoji; return; }

  const accChip = el.closest("[data-acc]");
  if (accChip) { txAcc = accChip.dataset.acc || null; renderAccChips(); return; }
  const accEdit = el.closest("[data-acc-edit]");
  if (accEdit) { openAccSheet(state.accounts.find((a) => a.id === accEdit.dataset.accEdit)); return; }
  const accPreset = el.closest("[data-acc-preset]");
  if (accPreset) { const p = ACCOUNT_PRESETS[+accPreset.dataset.accPreset]; $("#accEmoji").value = p.e; $("#accName").value = p.n; return; }

  const goalAdd = el.closest("[data-goal-add]");
  if (goalAdd) { addToGoal(state.goals.find((g) => g.id === goalAdd.dataset.goalAdd)); return; }
  const goal = el.closest("[data-goal]");
  if (goal) { openGoalSheet(state.goals.find((g) => g.id === goal.dataset.goal)); return; }

  const mRow = el.closest("[data-month-row]");
  if (mRow) {
    currentMonth = new Date(balanceYear, +mRow.dataset.monthRow, 1);
    periodFilter = "month";
    render();
    goto("list");
    return;
  }

  const yRow = el.closest("[data-year-row]");
  if (yRow) { balanceYear = +yRow.dataset.yearRow; renderBalance(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }

  const txBtn = el.closest("[data-tx]");
  if (txBtn) { openTxSheet({ tx: state.tx.find((t) => t.id === txBtn.dataset.tx) }); return; }

  const ruleToggle = el.closest("[data-rule-toggle]");
  if (ruleToggle) {
    const r = state.recurring.find((x) => x.id === ruleToggle.dataset.ruleToggle);
    r.paused = !r.paused;
    if (!r.paused) {
      // Al reanudar, no apuntar de golpe lo que pasó durante la pausa
      while (nextDate(r) < todayISO()) r.count++;
      generateRecurring();
    }
    save(); render();
    toast(r.paused ? "Periódico en pausa ⏸" : "Periódico reanudado ▶");
    return;
  }

  const ruleBtn = el.closest("[data-rule]");
  if (ruleBtn) { openTxSheet({ rule: state.recurring.find((r) => r.id === ruleBtn.dataset.rule) }); return; }

  const settle = el.closest("[data-settle]");
  if (settle) {
    const k = settle.dataset.settle;
    const items = state.debts.filter((d) => d.profileId === activeProfile().id && !d.settled && d.person.trim().toLowerCase() === k);
    if (!items.length || !confirm(`¿Marcar como saldadas las cuentas con ${items[0].person}?`)) return;
    items.forEach((d) => { d.settled = true; d.settledAt = todayISO(); });
    save(); render();
    toast("Cuentas saldadas 🤝");
    return;
  }

  const cat = el.closest("[data-cat]");
  if (cat) {
    txCat = cat.dataset.cat;
    $$(".cat").forEach((c) => c.classList.toggle("active", c === cat));
    return;
  }

  const emo = el.closest("[data-emoji]");
  if (emo) { profEmoji = emo.dataset.emoji; renderEmojiGrid(); return; }

  const chip = el.closest("#pfDietPrefs .chip");
  if (chip) { chip.classList.toggle("active"); return; }

  // Cerrar hoja al pulsar fuera
  if (el.classList.contains("sheet-backdrop")) el.classList.remove("open");
});

$("#fab").addEventListener("click", () => openTxSheet());
$("#newRecurringBtn").addEventListener("click", () => openTxSheet({ newRule: true }));
$("#addRecurringBtn").addEventListener("click", () => openTxSheet({ newRule: true }));
$("#addCatBtn").addEventListener("click", () => openCatSheet());
$("#profileChip").addEventListener("click", () => openProfileForm());
$("#myProfileRow").addEventListener("click", () => openProfileForm());
$("#txCancel").addEventListener("click", () => closeSheet("#txBackdrop"));
$("#profCancel").addEventListener("click", () => closeSheet("#profEditBackdrop"));
$("#txEditRuleBtn").addEventListener("click", () => {
  const tx = state.tx.find((t) => t.id === editingTxId);
  const r = tx && state.recurring.find((x) => x.id === tx.recurringId);
  if (r) openTxSheet({ rule: r });
});

$("#prevMonth").addEventListener("click", () => { currentMonth.setMonth(currentMonth.getMonth() - 1); render(); });
$("#nextMonth").addEventListener("click", () => { currentMonth.setMonth(currentMonth.getMonth() + 1); render(); });
$("#prevYear").addEventListener("click", () => { balanceYear--; renderBalance(); });
$("#nextYear").addEventListener("click", () => { balanceYear++; renderBalance(); });

$$(".type-seg .seg").forEach((s) => s.addEventListener("click", () => setTxType(s.dataset.type)));
$("#txRepeat").addEventListener("change", syncRepeatUI);
$("#txAmount").addEventListener("input", updateCalc);
$("#splitWith").addEventListener("input", updateCalc);
$("#calcKeys").addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]");
  if (!b) return;
  const inp = $("#txAmount");
  const k = b.dataset.k;
  if (k === "back") inp.value = inp.value.slice(0, -1);
  else inp.value = inp.value.replace(/[+\-*/]$/, "") + k;
  updateCalc();
});
$("#splitToggle").addEventListener("change", (e) => { $("#splitBlock").hidden = !e.target.checked; updateCalc(); });
$$("#payerSeg .seg").forEach((s) => s.addEventListener("click", () => {
  payer = s.dataset.payer;
  $$("#payerSeg .seg").forEach((x) => x.classList.toggle("active", x === s));
  updateCalc();
}));
$("#splitMinus").addEventListener("click", () => { splitN = Math.max(2, splitN - 1); $("#splitN").textContent = splitN; updateCalc(); });
$("#splitPlus").addEventListener("click", () => { splitN = Math.min(30, splitN + 1); $("#splitN").textContent = splitN; updateCalc(); });

$$("#filterSeg .seg").forEach((s) => s.addEventListener("click", () => {
  listFilter = s.dataset.filter;
  $$("#filterSeg .seg").forEach((x) => x.classList.toggle("active", x === s));
  renderList();
}));
$("#searchInput").addEventListener("input", (e) => { searchTerm = e.target.value.trim(); renderList(); });

$("#txForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const value = round2(evalExpr($("#txAmount").value));
  if (!value || value <= 0) { toast("Pon una cantidad válida"); return; }
  const base = { type: txType, category: txCat, note: $("#txNote").value.trim(), account: txAcc || null };
  if (txAcc) state.lastAccount = txAcc;
  const date = $("#txDate").value || todayISO();
  const repeat = sheetMode !== "edit" ? readRepeat() : null;

  if (sheetMode === "rule" || (sheetMode === "new" && repeat)) {
    const rp = repeat || { every: 1, unit: "month" };
    const end = $("#txEnd").value || null;
    if (editingRuleId) {
      const r = state.recurring.find((x) => x.id === editingRuleId);
      const scheduleChanged = r.start !== date || r.every !== rp.every || r.unit !== rp.unit;
      Object.assign(r, base, { amount: value, start: date, every: rp.every, unit: rp.unit, end });
      if (scheduleChanged) {
        // No volver a apuntar el pasado: el siguiente será a partir de hoy
        r.count = 0;
        while (nextDate(r) < todayISO()) r.count++;
      }
      toast("Periódico actualizado 🔁");
    } else {
      state.recurring.push({ id: uid(), profileId: activeProfile().id, ...base, amount: value, start: date, every: rp.every, unit: rp.unit, end, count: 0 });
      toast(`Periódico creado: ${everyText(rp)} 🔁`);
    }
    generateRecurring();
  } else if (sheetMode === "edit") {
    Object.assign(state.tx.find((t) => t.id === editingTxId), base, { amount: value, date });
    toast("Movimiento actualizado ✨");
  } else {
    const tx = { id: uid(), profileId: activeProfile().id, createdAt: Date.now(), ...base, amount: value, date };
    if (txType === "expense" && $("#splitToggle").checked) {
      const share = round2(value / splitN);
      const names = parseNames($("#splitWith").value);
      tx.amount = share;
      tx.shared = { total: value, n: splitN, payer };
      if (!tx.note) tx.note = names.length ? `Con ${names.join(", ")}` : "Gasto compartido";
      const mk = (person, amount) => state.debts.push({ id: uid(), profileId: tx.profileId, person, amount, note: tx.note, date, txId: tx.id, settled: false });
      if (payer === "me") {
        if (names.length === splitN - 1 && splitN > 2) names.forEach((n) => mk(n, share));
        else mk(names.join(", ") || "Alguien", round2(value - share));
      } else mk(names[0] || "Alguien", -share);
      toast(payer === "me" ? "Apuntado · te deben dinero 🫶" : "Apuntado · tienes una deuda 💸");
    } else {
      toast(txType === "income" ? "¡Ingreso añadido! 🌱" : "Gasto apuntado 📝");
    }
    state.tx.push(tx);
  }
  if (sheetMode !== "rule") {
    const d = parseISO(date);
    currentMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  }
  save(); render();
  closeSheet("#txBackdrop");
  if (txType === "expense" && sheetMode !== "rule") {
    const warn = budgetWarning(txCat, date);
    if (warn) setTimeout(() => toast(warn), 1600);
  }
});

$("#txDelete").addEventListener("click", () => {
  if (sheetMode === "rule") {
    if (!confirm("¿Eliminar este periódico? Los movimientos ya apuntados se mantienen.")) return;
    state.recurring = state.recurring.filter((r) => r.id !== editingRuleId);
    toast("Periódico eliminado");
  } else {
    if (!confirm("¿Eliminar este movimiento?")) return;
    state.tx = state.tx.filter((t) => t.id !== editingTxId);
    state.debts = state.debts.filter((d) => d.txId !== editingTxId);
    toast("Movimiento eliminado");
  }
  save(); render();
  closeSheet("#txBackdrop");
});

$("#profForm").addEventListener("input", (e) => { if (e.target.closest("#profMore")) updateProfileSummary(); });
$("#profForm").addEventListener("change", (e) => { if (e.target.closest("#profMore")) updateProfileSummary(); });

$("#profForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#profNameInput").value.trim();
  if (!name) return;
  const p = activeProfile();
  Object.assign(p, { name, emoji: profEmoji, info: { ...p.info, ...readProfileForm() } });
  save(); render();
  closeSheet("#profEditBackdrop");
  toast(`${profEmoji} Perfil guardado`);
});

$("#themeSeg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-theme-opt]");
  if (!b) return;
  state.theme = b.dataset.themeOpt;
  save(); applyTheme();
});

$("#saveBudget").addEventListener("click", () => {
  const p = activeProfile();
  p.budget = Math.max(0, parseFloat($("#budgetInput").value) || 0);
  p.catBudgets = {};
  $$("[data-cat-budget]").forEach((i) => {
    const v = Math.max(0, parseFloat(i.value) || 0);
    if (v) p.catBudgets[i.dataset.catBudget] = v;
  });
  save(); render();
  toast("Presupuestos guardados 🧺");
});

/* ---------- Copia de seguridad: compartir (Drive, iCloud, correo…) o descargar ---------- */
async function doBackup() {
  const json = JSON.stringify(state, null, 2);
  const name = `cozy-cuentas-${todayISO()}.json`;
  if (navigator.canShare && navigator.share) {
    // Algunos móviles solo dejan compartir ciertos tipos: se prueba como JSON y como texto
    for (const type of ["application/json", "text/plain"]) {
      const file = new File([json], name, { type });
      if (!navigator.canShare({ files: [file] })) continue;
      try {
        await navigator.share({ files: [file], title: "Copia de Cozy Cuentas" });
        markBackup();
        return;
      } catch (e) {
        if (e.name === "AbortError") return; // el usuario cerró el menú de compartir
        break; // si falla por otra cosa, se descarga
      }
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  markBackup();
}
function markBackup() {
  state.lastBackup = todayISO();
  delete state.backupSnooze;
  save(); render();
  toast("Copia guardada 🛟");
}
$("#exportBtn").addEventListener("click", doBackup);
$("#backupEvery").addEventListener("change", (e) => { state.backupEvery = +e.target.value; save(); render(); });

$("#importInput").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.profiles) || !Array.isArray(data.tx) || !data.profiles.length) throw new Error("formato");
    if (!confirm("Se sustituirán los datos de este móvil por los de la copia. ¿Continuar?")) return;
    state = migrate(data);
    if (!state.profiles.some((p) => p.id === state.activeProfile)) state.activeProfile = state.profiles[0].id;
    generateRecurring();
    save(); render();
    toast("Copia restaurada ✨");
  } catch {
    toast("Archivo no válido");
  } finally {
    e.target.value = "";
  }
});

$("#resetBtn").addEventListener("click", () => {
  if (!confirm("Se borrarán tu perfil, movimientos, dietas, productos y tickets de este dispositivo. ¿Seguro?")) return;
  const theme = state.theme;
  localStorage.removeItem(STORAGE_KEY);
  state = load();
  state.theme = theme;
  save();
  render();
  toast("Todo limpio 🧹");
});

/* ---------- Filtros de movimientos ---------- */
function clearFilters() {
  searchTerm = ""; catFilter = ""; accFilter = ""; listFilter = "all"; periodFilter = "month";
  $("#searchInput").value = "";
  $$("#filterSeg .seg").forEach((x) => x.classList.toggle("active", x.dataset.filter === "all"));
  renderList();
}
$("#periodFilter").addEventListener("change", (e) => { periodFilter = e.target.value; renderList(); });
$("#catFilter").addEventListener("change", (e) => { catFilter = e.target.value; renderList(); });
$("#accFilter").addEventListener("change", (e) => { accFilter = e.target.value; renderList(); });
$("#catPrev").addEventListener("click", () => { currentMonth.setMonth(currentMonth.getMonth() - 1); render(); });
$("#catNext").addEventListener("click", () => { currentMonth.setMonth(currentMonth.getMonth() + 1); render(); });

/* ---------- Categorías propias ---------- */
const emojiPicker = (list, target) => list.map((e) => `<button type="button" class="emoji-opt" data-pick-emoji="${e}" data-target="${target}">${e}</button>`).join("");
function setCatType(t) {
  catType = t;
  $$("#catTypeSeg .seg").forEach((s) => s.classList.toggle("active", s.dataset.ctype === t));
}
function openCatSheet({ cat = null, type = "expense", fromTx = false } = {}) {
  editingCatId = cat ? cat.id : null;
  catFromTx = fromTx;
  $("#catFormTitle").textContent = cat ? "Editar categoría" : "Nueva categoría";
  $("#catEmoji").value = cat ? cat.e : "";
  $("#catName").value = cat ? cat.n : "";
  setCatType(cat ? cat.type : type);
  $("#catTypeSeg").hidden = !!cat || fromTx; // el tipo no cambia una vez creada
  $("#catEmojiGrid").innerHTML = emojiPicker(CAT_EMOJIS, "#catEmoji");
  $("#catDelete").hidden = !cat;
  openSheet("#catBackdrop");
  setTimeout(() => $("#catName").focus(), 300);
}
$("#catCancel").addEventListener("click", () => closeSheet("#catBackdrop"));
$("#catForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const n = $("#catName").value.trim();
  if (!n) return;
  const emoji = $("#catEmoji").value.trim() || "🏷️";
  let cat = state.categories.find((c) => c.id === editingCatId);
  if (cat) Object.assign(cat, { n, e: emoji });
  else { cat = { id: "c-" + uid(), type: catType, n, e: emoji }; state.categories.push(cat); }
  save(); render();
  closeSheet("#catBackdrop");
  if (catFromTx) { txCat = cat.id; setTxType(cat.type); }
  toast(`${emoji} Categoría guardada`);
});
$("#catDelete").addEventListener("click", () => {
  const cat = state.categories.find((c) => c.id === editingCatId);
  if (!cat) return;
  const used = state.tx.filter((t) => t.category === cat.id).length + state.recurring.filter((r) => r.category === cat.id).length;
  if (!confirm(used ? `¿Eliminar "${cat.n}"? Sus ${used} movimientos pasarán a "Otros".` : `¿Eliminar "${cat.n}"?`)) return;
  const other = cat.type === "income" ? "otros-i" : "otros-g";
  state.tx.concat(state.recurring).forEach((t) => { if (t.category === cat.id) t.category = other; });
  state.categories = state.categories.filter((c) => c.id !== cat.id);
  delete activeProfile().catBudgets[cat.id];
  if (catFilter === cat.id) catFilter = "";
  save(); render();
  closeSheet("#catBackdrop");
  toast("Categoría eliminada");
});

/* ---------- Cuentas ---------- */
function openAccSheet(a = null) {
  editingAccId = a ? a.id : null;
  $("#accFormTitle").textContent = a ? "Editar cuenta" : "Nueva cuenta";
  $("#accPresets").hidden = !!a;
  $("#accPresets").innerHTML = ACCOUNT_PRESETS.map((p, i) => `<button type="button" class="chip" data-acc-preset="${i}">${p.e} ${p.n}</button>`).join("");
  $("#accEmoji").value = a ? a.e : "";
  $("#accName").value = a ? a.n : "";
  $("#accInitial").value = a && a.initial ? String(a.initial).replace(".", ",") : "";
  $("#accDelete").hidden = !a;
  openSheet("#accBackdrop");
}
$("#addAccountBtn").addEventListener("click", () => openAccSheet());
$("#accCancel").addEventListener("click", () => closeSheet("#accBackdrop"));
$("#accForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const n = $("#accName").value.trim();
  if (!n) return;
  const raw = $("#accInitial").value.trim();
  const initial = raw ? round2(evalExpr(raw)) : 0;
  if (isNaN(initial)) { toast("Saldo inicial no válido"); return; }
  const data = { n, e: $("#accEmoji").value.trim() || "💳", initial };
  const a = state.accounts.find((x) => x.id === editingAccId);
  if (a) Object.assign(a, data); else state.accounts.push({ id: uid(), ...data });
  save(); render();
  closeSheet("#accBackdrop");
  toast(`${data.e} Cuenta guardada`);
});
$("#accDelete").addEventListener("click", () => {
  const a = state.accounts.find((x) => x.id === editingAccId);
  if (!a || !confirm(`¿Eliminar la cuenta "${a.n}"? Sus movimientos se mantienen, pero quedarán sin cuenta.`)) return;
  state.tx.concat(state.recurring).forEach((t) => { if (t.account === a.id) t.account = null; });
  state.accounts = state.accounts.filter((x) => x.id !== a.id);
  if (state.lastAccount === a.id) state.lastAccount = null;
  save(); render();
  closeSheet("#accBackdrop");
  toast("Cuenta eliminada");
});

/* ---------- Metas de ahorro ---------- */
function updateGoalHint() {
  const target = evalExpr($("#goalTarget").value), saved = evalExpr($("#goalSaved").value || "0");
  const dl = $("#goalDeadline").value;
  const g = { target, saved: isNaN(saved) ? 0 : saved, deadline: dl };
  const m = goalMonthly(g);
  $("#goalHint").innerHTML = !isNaN(target) && target > 0 && m ? `Tendrás que apartar unos <b>${fmt(m)}</b> al mes.` : "";
}
function openGoalSheet(g = null) {
  editingGoalId = g ? g.id : null;
  $("#goalFormTitle").textContent = g ? "Editar meta" : "Nueva meta";
  $("#goalEmoji").value = g ? g.e : "";
  $("#goalName").value = g ? g.name : "";
  $("#goalTarget").value = g ? String(g.target).replace(".", ",") : "";
  $("#goalSaved").value = g && g.saved ? String(g.saved).replace(".", ",") : "";
  $("#goalDeadline").value = g ? g.deadline || "" : "";
  $("#goalEmojiGrid").innerHTML = emojiPicker(GOAL_EMOJIS, "#goalEmoji");
  $("#goalDelete").hidden = !g;
  updateGoalHint();
  openSheet("#goalBackdrop");
}
function addToGoal(g) {
  const raw = prompt(`¿Cuánto añades a "${g.name}"? (pon un número negativo para sacar dinero)`, "");
  if (raw === null || !raw.trim()) return;
  const v = round2(evalExpr(raw));
  if (isNaN(v) || !v) { toast("Cantidad no válida"); return; }
  g.saved = Math.max(0, round2(g.saved + v));
  (g.history ||= []).push({ date: todayISO(), amount: v });
  save(); render();
  toast(g.saved >= g.target ? `🎉 ¡Has conseguido "${g.name}"!` : `${g.e} ${v > 0 ? "+" : "−"}${fmt(Math.abs(v))} · llevas ${fmt(g.saved)}`);
}
$("#addGoalBtn").addEventListener("click", () => openGoalSheet());
$("#goalCancel").addEventListener("click", () => closeSheet("#goalBackdrop"));
["#goalTarget", "#goalSaved", "#goalDeadline"].forEach((s) => $(s).addEventListener("input", updateGoalHint));
$("#goalForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#goalName").value.trim();
  const target = round2(evalExpr($("#goalTarget").value));
  const saved = round2(evalExpr($("#goalSaved").value || "0"));
  if (!name) return;
  if (isNaN(target) || target <= 0) { toast("Pon cuánto quieres ahorrar"); return; }
  const data = { name, target, saved: isNaN(saved) ? 0 : Math.max(0, saved), deadline: $("#goalDeadline").value || null, e: $("#goalEmoji").value.trim() || "🎯" };
  const g = state.goals.find((x) => x.id === editingGoalId);
  if (g) Object.assign(g, data); else state.goals.push({ id: uid(), createdAt: todayISO(), history: [], ...data });
  save(); render();
  closeSheet("#goalBackdrop");
  toast(`${data.e} Meta guardada`);
});
$("#goalDelete").addEventListener("click", () => {
  const g = state.goals.find((x) => x.id === editingGoalId);
  if (!g || !confirm(`¿Eliminar la meta "${g.name}"?`)) return;
  state.goals = state.goals.filter((x) => x.id !== g.id);
  save(); render();
  closeSheet("#goalBackdrop");
  toast("Meta eliminada");
});

/* ---------- Arranque (tras cargar también food.js) ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const n = generateRecurring();
  render();
  // Pide al navegador que no borre los datos por falta de espacio
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (n) toast(`🔁 ${n} movimiento${n > 1 ? "s" : ""} periódico${n > 1 ? "s" : ""} apuntado${n > 1 ? "s" : ""}`);
});
// Instalable en el móvil y usable sin conexión (solo en https o localhost)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

// Si la app se queda abierta (móvil), al volver a ella revisa los periódicos
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && generateRecurring()) render();
});
