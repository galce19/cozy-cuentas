/* =========================================================
   Cozy Cuentas · datos fijos (categorías, plantillas, etc.)
   ========================================================= */

const CATEGORIES = {
  expense: [
    { id: "super", e: "🛒", n: "Súper" },
    { id: "hogar", e: "🏠", n: "Hogar" },
    { id: "transporte", e: "🚌", n: "Transporte" },
    { id: "comida", e: "🍜", n: "Comer fuera" },
    { id: "ocio", e: "🎈", n: "Ocio" },
    { id: "salud", e: "🌷", n: "Salud" },
    { id: "ropa", e: "🧶", n: "Ropa" },
    { id: "subs", e: "📺", n: "Suscripciones" },
    { id: "regalos", e: "🎁", n: "Regalos" },
    { id: "facturas", e: "💡", n: "Facturas" },
    { id: "mascotas", e: "🐾", n: "Mascotas" },
    { id: "otros-g", e: "🫧", n: "Otros" },
  ],
  income: [
    { id: "nomina", e: "💼", n: "Nómina" },
    { id: "extra", e: "✨", n: "Extra" },
    { id: "freelance", e: "💻", n: "Freelance" },
    { id: "regalo-i", e: "💌", n: "Regalo" },
    { id: "inversion", e: "🌱", n: "Inversión" },
    { id: "reembolso", e: "🔄", n: "Reembolso" },
    { id: "venta", e: "🏷️", n: "Venta" },
    { id: "otros-i", e: "🫧", n: "Otros" },
  ],
};

const PROFILE_EMOJIS = ["🐻", "🐰", "🦊", "🐱", "🐶", "🐼", "🐨", "🦔", "🐸", "🐥", "🦉", "🌻", "🍄", "🌙", "☕", "🧸", "🍓", "🌈"];
const CHART_COLORS = ["#E6A3A0", "#E9B48A", "#F1D08B", "#A9CDA0", "#9CC5D6", "#B8A9DB", "#E3A6C8", "#C9B49A", "#8DBF9A", "#F0B9A4", "#B5C99A", "#D4C1EC"];

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const DAYS_SHORT = ["L", "M", "X", "J", "V", "S", "D"];

const SLOTS = [
  { id: "desayuno", n: "Desayuno", e: "☕", time: "08:00", share: 0.25 },
  { id: "media", n: "Media mañana", e: "🍎", time: "11:30", share: 0.05 },
  { id: "comida", n: "Comida", e: "🍲", time: "14:00", share: 0.35 },
  { id: "merienda", n: "Merienda", e: "🧁", time: "17:30", share: 0.1 },
  { id: "cena", n: "Cena", e: "🌙", time: "21:00", share: 0.25 },
];

const DIET_PREFS = [
  { id: "vegetariana", n: "🥕 Vegetariana" },
  { id: "vegana", n: "🌱 Vegana" },
  { id: "singluten", n: "🌾 Sin gluten" },
  { id: "sinlactosa", n: "🥛 Sin lactosa" },
  { id: "economica", n: "💰 Económica" },
  { id: "rapida", n: "⏱️ Rápida de cocinar" },
];

/* ---------- Unidades ---------- */
const UNIT_ALIASES = {
  g: "g", gr: "g", grs: "g", gramo: "g", gramos: "g",
  kg: "kg", kilo: "kg", kilos: "kg",
  ml: "ml", cl: "cl", l: "l", lt: "l", litro: "l", litros: "l",
  ud: "ud", uds: "ud", u: "ud", unidad: "ud", unidades: "ud",
  cda: "cda", cdas: "cda", cucharada: "cda", cucharadas: "cda",
  cdta: "cdta", cucharadita: "cdta", cucharaditas: "cdta",
  taza: "taza", tazas: "taza", vaso: "vaso", vasos: "vaso",
  lata: "lata", latas: "lata", bote: "bote", botes: "bote",
  rebanada: "rebanada", rebanadas: "rebanada", loncha: "loncha", lonchas: "loncha",
  diente: "diente", dientes: "diente", "puñado": "puñado", "puñados": "puñado",
  filete: "filete", filetes: "filete", paquete: "paquete", paquetes: "paquete",
  pizca: "pizca", manojo: "manojo", racion: "ración", "ración": "ración", raciones: "ración",
  pieza: "ud", piezas: "ud",
};
// Unidad -> [dimensión base, factor]
const UNIT_BASE = { g: ["g", 1], kg: ["g", 1000], ml: ["ml", 1], cl: ["ml", 10], l: ["ml", 1000] };

/* ---------- Nutrición aproximada (por 100 g) ----------
   [palabra clave, kcal, proteína g, gramos por unidad, kcal cocido, proteína cocido]
   El orden importa: lo más específico primero. Valores orientativos. */
const NUTRI = [
  ["tomate frito", 80, 1.5], ["tomate triturado", 32, 1.6], ["salsa de soja", 53, 8], ["crema de cacahuete", 588, 25],
  ["bebida de avena", 45, 1], ["bebida de soja", 33, 3.3], ["caldo", 5, 0.5],
  ["pollo", 165, 31, 150], ["pavo", 135, 29, 120], ["ternera", 250, 26, 150], ["lomo", 242, 27, 120], ["cerdo", 242, 27, 150],
  ["hamburguesa", 250, 17, 120], ["jamon", 145, 21, 20], ["salmon", 208, 20, 150], ["merluza", 86, 18, 150],
  ["bacalao", 82, 18, 150], ["atun", 116, 26, 80], ["sardina", 208, 25, 50], ["gamba", 99, 24, 15],
  ["huevo", 143, 13, 60], ["leche", 64, 3.3], ["yogur", 61, 3.5, 125], ["queso", 350, 25, 30], ["kefir", 55, 3.5, 125],
  ["tofu", 144, 15, 100], ["hummus", 166, 8],
  ["lenteja", 352, 24, null, 116, 9], ["garbanzo", 364, 19, null, 139, 7.6], ["alubia", 333, 21, null, 120, 8],
  ["quinoa", 368, 14], ["arroz", 360, 7], ["pasta", 371, 13], ["macarron", 371, 13], ["espagueti", 371, 13], ["fideo", 371, 13],
  ["pan", 265, 9, 30], ["avena", 389, 17], ["cereal", 380, 8], ["patata", 77, 2, 150], ["boniato", 86, 1.6, 200],
  ["tomate", 18, 0.9, 120], ["lechuga", 15, 1.4, 400], ["zanahoria", 41, 0.9, 80], ["cebolla", 40, 1.1, 150],
  ["pimiento", 31, 1, 150], ["calabacin", 17, 1.2, 250], ["berenjena", 25, 1, 300], ["espinaca", 23, 2.9],
  ["brocoli", 34, 2.8, 300], ["champinon", 22, 3.1, 15], ["seta", 22, 3.1], ["calabaza", 26, 1], ["pepino", 15, 0.7, 200],
  ["ajo", 149, 6, 5], ["maiz", 86, 3.3], ["guisante", 81, 5.4],
  ["platano", 89, 1.1, 120], ["manzana", 52, 0.3, 180], ["pera", 57, 0.4, 180], ["naranja", 47, 0.9, 200],
  ["aguacate", 160, 2, 200], ["frutos rojos", 50, 1], ["fresa", 32, 0.7, 15],
  ["nuez", 654, 15], ["nueces", 654, 15], ["almendra", 579, 21], ["aceite", 884, 0], ["mantequilla", 717, 0.9],
  ["chocolate", 546, 5], ["miel", 304, 0.3], ["azucar", 387, 0],
];
// Gramos aproximados de cada unidad de medida
const UNIT_GRAMS = { g: 1, kg: 1000, ml: 1, l: 1000, cl: 10, cda: 15, cdta: 5, rebanada: 30, diente: 5, lata: 80, taza: 200, vaso: 200, filete: 120, loncha: 20, "puñado": 30, pizca: 1 };

/* ---------- Pasillos del súper (para ordenar la lista) ---------- */
const AISLES = [
  { id: "fruta", n: "🍎 Fruta y verdura", k: ["manzana", "platano", "naranja", "mandarina", "tomate", "lechuga", "cebolla", "ajo", "zanahoria", "patata", "pimiento", "calabacin", "berenjena", "espinaca", "brocoli", "fruta", "limon", "pera", "fresa", "aguacate", "pepino", "champinon", "seta", "verdura", "kiwi", "uva", "calabaza", "judia verde", "puerro", "canonigo", "rucula", "ensalada", "frutos rojos", "arandano", "melon", "sandia", "coliflor", "boniato", "jengibre", "perejil"] },
  { id: "carne", n: "🍗 Carne y pescado", k: ["pollo", "ternera", "cerdo", "pavo", "carne", "salmon", "merluza", "pescado", "gamba", "lomo", "bacalao", "sardina", "dorada", "lubina", "hamburguesa", "jamon", "conejo", "calamar", "mejillon"] },
  { id: "lacteos", n: "🧀 Lácteos y huevos", k: ["leche", "yogur", "queso", "huevo", "mantequilla", "nata", "kefir", "requeson", "bebida de avena", "bebida de soja"] },
  { id: "pan", n: "🍞 Pan y cereales", k: ["pan", "avena", "cereal", "tostada", "harina", "galleta", "biscote", "tortita", "wrap", "tortilla de trigo"] },
  { id: "despensa", n: "🥫 Despensa", k: ["arroz", "pasta", "macarron", "espagueti", "lenteja", "garbanzo", "alubia", "aceite", "sal", "atun", "tomate frito", "tomate triturado", "especia", "quinoa", "nuez", "nueces", "almendra", "fruto seco", "miel", "cafe", "azucar", "legumbre", "caldo", "maiz", "tofu", "hummus", "crema de cacahuete", "vinagre", "oregano", "pimienta", "cacao", "chocolate", "aceituna", "cuscus", "soja", "tempeh", "semilla", "chia"] },
  { id: "congelados", n: "❄️ Congelados", k: ["congelad", "helado", "guisante"] },
  { id: "bebidas", n: "🧃 Bebidas", k: ["agua", "zumo", "refresco", "cerveza", "vino", "infusion", "te "] },
  { id: "hogar", n: "🧽 Hogar e higiene", k: ["detergente", "papel", "jabon", "champu", "lavavajillas", "suavizante", "bolsa", "servilleta", "gel"] },
  { id: "otros", n: "🫧 Otros", k: [] },
];

/* ---------- Plantillas de dieta (cantidades por ración) ----------
   Pensadas para unas 2.000 kcal al día con desayuno, media mañana, comida, merienda y cena.
   Si necesitas más o menos, cambia las cantidades de cada plato. */
const DIET_TEMPLATES = [
  {
    id: "mediterranea",
    name: "Mediterránea equilibrada",
    desc: "Legumbres, pescado, verdura y aceite de oliva. Unas 2.000 kcal al día.",
    tags: [],
    dishes: {
      tostada: ["Tostadas con tomate, aceite y jamón + café con leche", "pan integral 80 g, tomate 1 ud, aceite de oliva 10 ml, jamón 40 g, leche 200 ml"],
      yogur: ["Yogur con avena, plátano y nueces", "yogur natural 1 ud, copos de avena 50 g, plátano 1 ud, nueces 15 g"],
      huevotost: ["Tostada con huevo y aguacate + café con leche", "pan integral 80 g, huevo 1 ud, aguacate 0.25 ud, leche 200 ml"],
      fruta: ["Fruta y un puñado de almendras", "manzana 1 ud, almendras 20 g"],
      nueces: ["Yogur con nueces", "yogur natural 1 ud, nueces 20 g"],
      queso: ["Tostada con queso", "pan integral 40 g, queso 30 g"],
      lentejas: ["Lentejas con verduras y naranja de postre", "lentejas 90 g, zanahoria 1 ud, cebolla 0.5 ud, pimiento 0.5 ud, aceite de oliva 10 ml, pan 40 g, naranja 1 ud"],
      pollo: ["Pollo al horno con patatas", "pechuga de pollo 150 g, patata 250 g, cebolla 0.5 ud, aceite de oliva 15 ml, pan 40 g"],
      merluza: ["Merluza con patata y ensalada", "merluza 180 g, patata 150 g, lechuga 0.25 ud, tomate 1 ud, aceite de oliva 10 ml, pan 30 g"],
      pasta: ["Pasta con verduras y atún, y fruta de postre", "pasta 100 g, calabacín 0.5 ud, tomate triturado 100 g, atún en lata 1 lata, aceite de oliva 10 ml, pera 1 ud"],
      garbanzos: ["Garbanzos con espinacas y huevo", "garbanzos cocidos 250 g, espinacas 150 g, huevo 1 ud, ajo 1 diente, aceite de oliva 10 ml, pan 40 g"],
      salmon: ["Arroz con salmón y brócoli", "arroz 80 g, salmón 150 g, brócoli 150 g, aceite de oliva 5 ml"],
      tortilla: ["Tortilla francesa con ensalada y pan", "huevo 2 ud, lechuga 0.25 ud, tomate 1 ud, aceite de oliva 10 ml, pan 60 g"],
      crema: ["Crema de calabacín y pavo a la plancha", "calabacín 1 ud, patata 150 g, cebolla 0.5 ud, aceite de oliva 10 ml, pechuga de pavo 120 g, pan 30 g"],
      atun: ["Ensalada de atún, huevo y maíz", "lechuga 0.25 ud, atún en lata 1 lata, maíz 60 g, tomate 1 ud, huevo 1 ud, aceite de oliva 10 ml, pan 40 g"],
      pavo: ["Pavo con verduras y arroz", "pechuga de pavo 150 g, berenjena 0.5 ud, pimiento 0.5 ud, arroz 50 g, aceite de oliva 10 ml"],
    },
    week: [
      { desayuno: "tostada", media: "fruta", comida: "lentejas", merienda: "nueces", cena: "tortilla" },
      { desayuno: "yogur", media: "fruta", comida: "pollo", merienda: "queso", cena: "crema" },
      { desayuno: "huevotost", media: "fruta", comida: "pasta", merienda: "nueces", cena: "merluza" },
      { desayuno: "tostada", media: "fruta", comida: "garbanzos", merienda: "queso", cena: "pavo" },
      { desayuno: "yogur", media: "fruta", comida: "salmon", merienda: "nueces", cena: "atun" },
      { desayuno: "huevotost", media: "fruta", comida: "pollo", merienda: "queso", cena: "crema" },
      { desayuno: "tostada", media: "fruta", comida: "lentejas", merienda: "nueces", cena: "tortilla" },
    ],
  },
  {
    id: "vegetariana",
    name: "Vegetariana sencilla",
    desc: "Sin carne ni pescado: legumbres, huevo, tofu, lácteos y verdura. Unas 2.000 kcal al día.",
    tags: ["vegetariana"],
    dishes: {
      porridge: ["Porridge de avena con plátano y nueces", "copos de avena 50 g, leche 250 ml, plátano 1 ud, nueces 10 g"],
      tostada: ["Tostadas con aguacate y huevo", "pan integral 80 g, aguacate 0.5 ud, huevo 1 ud"],
      yogur: ["Yogures con frutos rojos, avena y almendras", "yogur natural 2 ud, frutos rojos 100 g, copos de avena 40 g, almendras 15 g"],
      fruta: ["Fruta y un puñado de almendras", "pera 1 ud, almendras 20 g"],
      hummus: ["Hummus con zanahoria y pan", "hummus 60 g, zanahoria 1 ud, pan 40 g"],
      nueces: ["Yogur con nueces", "yogur natural 1 ud, nueces 20 g"],
      curry: ["Curry de garbanzos con arroz", "garbanzos cocidos 250 g, tomate triturado 100 g, cebolla 0.5 ud, arroz 70 g, aceite de oliva 10 ml"],
      tofu: ["Salteado de tofu, verduras y arroz", "tofu 200 g, brócoli 150 g, pimiento 0.5 ud, salsa de soja 10 ml, arroz 70 g, aceite de oliva 10 ml"],
      lentejas: ["Ensalada de lentejas con queso", "lentejas cocidas 250 g, tomate 1 ud, pepino 0.5 ud, queso 40 g, aceite de oliva 10 ml, pan 40 g"],
      pasta: ["Pasta integral con setas y queso, y fruta", "pasta integral 100 g, champiñones 150 g, ajo 1 diente, aceite de oliva 10 ml, queso 20 g, manzana 1 ud"],
      tortilla: ["Tortilla de patata con pan", "huevo 2 ud, patata 150 g, cebolla 0.25 ud, aceite de oliva 15 ml, pan 30 g"],
      crema: ["Crema de calabaza con queso", "calabaza 300 g, cebolla 0.5 ud, patata 100 g, aceite de oliva 10 ml, queso 30 g, pan 40 g"],
      revuelto: ["Revuelto de espinacas y champiñones", "huevo 2 ud, espinacas 150 g, champiñones 100 g, aceite de oliva 10 ml, pan 60 g"],
      quinoa: ["Bowl de quinoa y garbanzos", "quinoa 80 g, aguacate 0.5 ud, maíz 60 g, tomate 1 ud, garbanzos cocidos 100 g, aceite de oliva 5 ml"],
    },
    week: [
      { desayuno: "porridge", media: "fruta", comida: "curry", merienda: "nueces", cena: "revuelto" },
      { desayuno: "tostada", media: "fruta", comida: "pasta", merienda: "hummus", cena: "crema" },
      { desayuno: "yogur", media: "fruta", comida: "lentejas", merienda: "hummus", cena: "tortilla" },
      { desayuno: "porridge", media: "fruta", comida: "tofu", merienda: "nueces", cena: "crema" },
      { desayuno: "tostada", media: "fruta", comida: "quinoa", merienda: "hummus", cena: "revuelto" },
      { desayuno: "yogur", media: "fruta", comida: "curry", merienda: "nueces", cena: "tortilla" },
      { desayuno: "porridge", media: "fruta", comida: "pasta", merienda: "hummus", cena: "revuelto" },
    ],
  },
  {
    id: "economica",
    name: "Económica y rápida",
    desc: "Platos baratos de menos de 20 minutos que se repiten para comprar menos variedad. Unas 2.000 kcal al día.",
    tags: ["economica", "rapida"],
    dishes: {
      tostada: ["Tostadas con aceite + café con leche", "pan 100 g, aceite de oliva 10 ml, leche 200 ml"],
      leche: ["Leche con avena y plátano", "leche 300 ml, copos de avena 60 g, plátano 1 ud"],
      fruta: ["Plátano y yogur", "plátano 1 ud, yogur natural 1 ud"],
      bocata: ["Bocadillo de atún", "pan 60 g, atún en lata 0.5 lata"],
      arroz: ["Arroz a la cubana", "arroz 100 g, huevo 2 ud, tomate frito 80 g, aceite de oliva 10 ml"],
      lentejas: ["Lentejas rápidas de bote", "lentejas cocidas 300 g, zanahoria 1 ud, cebolla 0.5 ud, aceite de oliva 10 ml, pan 60 g"],
      pasta: ["Macarrones con atún", "pasta 110 g, atún en lata 1 lata, tomate frito 80 g, aceite de oliva 5 ml"],
      tortilla: ["Tortilla de patata con pan", "huevo 2 ud, patata 200 g, cebolla 0.25 ud, aceite de oliva 15 ml, pan 40 g"],
      pollo: ["Pollo a la plancha con arroz", "contramuslo de pollo 200 g, arroz 80 g, aceite de oliva 10 ml"],
      ensalada: ["Ensalada completa con pan", "lechuga 0.25 ud, tomate 1 ud, huevo 1 ud, atún en lata 1 lata, maíz 50 g, aceite de oliva 10 ml, pan 60 g"],
      sopa: ["Sopa de fideos con huevo y jamón", "fideos 60 g, caldo de pollo 300 ml, huevo 1 ud, jamón 40 g, pan 40 g"],
    },
    week: [
      { desayuno: "tostada", media: "fruta", comida: "lentejas", merienda: "bocata", cena: "tortilla" },
      { desayuno: "leche", media: "fruta", comida: "pasta", merienda: "bocata", cena: "ensalada" },
      { desayuno: "tostada", media: "fruta", comida: "pollo", merienda: "bocata", cena: "sopa" },
      { desayuno: "leche", media: "fruta", comida: "arroz", merienda: "bocata", cena: "tortilla" },
      { desayuno: "tostada", media: "fruta", comida: "lentejas", merienda: "bocata", cena: "ensalada" },
      { desayuno: "leche", media: "fruta", comida: "pasta", merienda: "bocata", cena: "sopa" },
      { desayuno: "tostada", media: "fruta", comida: "pollo", merienda: "bocata", cena: "tortilla" },
    ],
  },
];

/* ---------- Sugerencias rápidas ---------- */
const CAT_EMOJIS = ["🏋️", "👶", "🎓", "🚗", "⛽", "✈️", "🏖️", "💍", "🎮", "📚", "💇", "🍷", "☕", "🚬", "🏥", "💊", "🧾", "🏦", "📱", "🪴", "🎨", "🧸", "🍕", "🎟️"];
const GOAL_EMOJIS = ["🏖️", "✈️", "🚗", "🏠", "💍", "🎓", "💻", "📱", "🛟", "🎁", "🐶", "🌱"];
const ACCOUNT_PRESETS = [
  { e: "🏦", n: "Banco" },
  { e: "💶", n: "Efectivo" },
  { e: "💳", n: "Tarjeta" },
];
