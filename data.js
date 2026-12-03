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
  ["bebida de avena", 45, 1], ["bebida de soja", 33, 3.3],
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
  ["caldo", 5, 0.5], ["chocolate", 546, 5], ["miel", 304, 0.3], ["azucar", 387, 0],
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

/* ---------- Plantillas de dieta (cantidades por ración) ---------- */
const DIET_TEMPLATES = [
  {
    id: "mediterranea",
    name: "Mediterránea equilibrada",
    desc: "Legumbres, pescado, verdura y aceite de oliva. Variada y fácil.",
    tags: [],
    dishes: {
      tostada: ["Tostada con tomate y aceite", "pan integral 60 g, tomate 1 ud, aceite de oliva 10 ml"],
      yogur: ["Yogur con avena y plátano", "yogur natural 1 ud, copos de avena 40 g, plátano 1 ud"],
      huevotost: ["Tostada con huevo", "pan integral 60 g, huevo 1 ud, aceite de oliva 5 ml"],
      fruta: ["Pieza de fruta", "manzana 1 ud"],
      nueces: ["Yogur con nueces", "yogur natural 1 ud, nueces 20 g"],
      lentejas: ["Lentejas con verduras", "lentejas 80 g, zanahoria 1 ud, cebolla 0.5 ud, pimiento 0.5 ud"],
      pollo: ["Pollo al horno con patatas", "pechuga de pollo 150 g, patata 200 g, cebolla 0.5 ud"],
      merluza: ["Merluza con ensalada", "merluza 180 g, lechuga 0.25 ud, tomate 1 ud"],
      pasta: ["Pasta con verduras", "pasta 80 g, calabacín 0.5 ud, tomate triturado 100 g"],
      garbanzos: ["Garbanzos con espinacas", "garbanzos cocidos 200 g, espinacas 100 g, ajo 1 diente"],
      salmon: ["Arroz con salmón", "arroz 70 g, salmón 150 g"],
      tortilla: ["Tortilla francesa con ensalada", "huevo 2 ud, lechuga 0.25 ud, tomate 1 ud"],
      crema: ["Crema de calabacín", "calabacín 1 ud, patata 100 g, cebolla 0.5 ud"],
      atun: ["Ensalada de atún", "lechuga 0.25 ud, atún en lata 1 lata, maíz 50 g, tomate 1 ud"],
      pavo: ["Pavo a la plancha con verduras", "pechuga de pavo 150 g, berenjena 0.5 ud, pimiento 0.5 ud"],
    },
    week: [
      { desayuno: "tostada", comida: "lentejas", merienda: "fruta", cena: "tortilla" },
      { desayuno: "yogur", comida: "pollo", merienda: "nueces", cena: "crema" },
      { desayuno: "huevotost", comida: "pasta", merienda: "fruta", cena: "merluza" },
      { desayuno: "tostada", comida: "garbanzos", merienda: "nueces", cena: "pavo" },
      { desayuno: "yogur", comida: "salmon", merienda: "fruta", cena: "atun" },
      { desayuno: "huevotost", comida: "pollo", merienda: "fruta", cena: "crema" },
      { desayuno: "tostada", comida: "lentejas", merienda: "nueces", cena: "tortilla" },
    ],
  },
  {
    id: "vegetariana",
    name: "Vegetariana sencilla",
    desc: "Sin carne ni pescado. Legumbres, huevo, tofu y mucha verdura.",
    tags: ["vegetariana"],
    dishes: {
      porridge: ["Porridge de avena con fruta", "copos de avena 50 g, leche 200 ml, plátano 1 ud"],
      tostada: ["Tostada con aguacate", "pan integral 60 g, aguacate 0.5 ud"],
      yogur: ["Yogur con frutos rojos", "yogur natural 1 ud, frutos rojos 80 g"],
      fruta: ["Pieza de fruta", "pera 1 ud"],
      hummus: ["Hummus con zanahoria", "hummus 60 g, zanahoria 1 ud"],
      curry: ["Curry de garbanzos", "garbanzos cocidos 200 g, tomate triturado 100 g, cebolla 0.5 ud, arroz 60 g"],
      tofu: ["Salteado de tofu y verduras", "tofu 150 g, brócoli 150 g, pimiento 0.5 ud, salsa de soja 10 ml"],
      lentejas: ["Ensalada de lentejas", "lentejas cocidas 200 g, tomate 1 ud, pepino 0.5 ud"],
      pasta: ["Pasta integral con setas", "pasta integral 80 g, champiñones 150 g, ajo 1 diente"],
      tortilla: ["Tortilla de patata", "huevo 2 ud, patata 150 g, cebolla 0.25 ud"],
      crema: ["Crema de calabaza", "calabaza 300 g, cebolla 0.5 ud, patata 100 g"],
      revuelto: ["Revuelto de espinacas", "huevo 2 ud, espinacas 100 g"],
      quinoa: ["Bowl de quinoa", "quinoa 70 g, aguacate 0.5 ud, maíz 50 g, tomate 1 ud"],
    },
    week: [
      { desayuno: "porridge", comida: "curry", merienda: "fruta", cena: "revuelto" },
      { desayuno: "tostada", comida: "pasta", merienda: "hummus", cena: "crema" },
      { desayuno: "yogur", comida: "lentejas", merienda: "fruta", cena: "tortilla" },
      { desayuno: "porridge", comida: "tofu", merienda: "hummus", cena: "crema" },
      { desayuno: "tostada", comida: "quinoa", merienda: "fruta", cena: "revuelto" },
      { desayuno: "yogur", comida: "curry", merienda: "fruta", cena: "tortilla" },
      { desayuno: "porridge", comida: "pasta", merienda: "hummus", cena: "quinoa" },
    ],
  },
  {
    id: "economica",
    name: "Económica y rápida",
    desc: "Platos baratos, de menos de 20 minutos, que se repiten para comprar menos variedad.",
    tags: ["economica", "rapida"],
    dishes: {
      tostada: ["Tostada con aceite", "pan 60 g, aceite de oliva 10 ml"],
      leche: ["Leche con cereales", "leche 250 ml, avena 40 g"],
      fruta: ["Plátano", "plátano 1 ud"],
      arroz: ["Arroz a la cubana", "arroz 80 g, huevo 1 ud, tomate frito 60 g"],
      lentejas: ["Lentejas rápidas de bote", "lentejas cocidas 200 g, zanahoria 1 ud, cebolla 0.5 ud"],
      pasta: ["Macarrones con atún", "pasta 90 g, atún en lata 1 lata, tomate frito 60 g"],
      tortilla: ["Tortilla de patata", "huevo 2 ud, patata 150 g, cebolla 0.25 ud"],
      pollo: ["Pollo a la plancha con arroz", "contramuslo de pollo 150 g, arroz 60 g"],
      ensalada: ["Ensalada completa", "lechuga 0.25 ud, tomate 1 ud, huevo 1 ud, atún en lata 1 lata"],
      sopa: ["Sopa de fideos con huevo", "fideos 40 g, caldo de pollo 300 ml, huevo 1 ud"],
    },
    week: [
      { desayuno: "tostada", comida: "lentejas", merienda: "fruta", cena: "tortilla" },
      { desayuno: "leche", comida: "pasta", merienda: "fruta", cena: "ensalada" },
      { desayuno: "tostada", comida: "pollo", merienda: "fruta", cena: "sopa" },
      { desayuno: "leche", comida: "arroz", merienda: "fruta", cena: "tortilla" },
      { desayuno: "tostada", comida: "lentejas", merienda: "fruta", cena: "ensalada" },
      { desayuno: "leche", comida: "pasta", merienda: "fruta", cena: "sopa" },
      { desayuno: "tostada", comida: "pollo", merienda: "fruta", cena: "tortilla" },
    ],
  },
];
