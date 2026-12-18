'use strict';

const meals = ['Petit-déjeuner', 'Déjeuner', 'Dîner', 'Collation'];
const categories = ['Plat principal', 'Entrée', 'Accompagnement', 'Petit-déjeuner'];
const allergens = ['Gluten', 'Œuf', 'Poisson', 'Lait', 'Soja', 'Arachides', 'Fruits à coque', 'Sésame'];
const units = ['g', 'ml', 'pièce', 'c. à café', 'c. à soupe'];
const macroKeys = ['kcal', 'protein', 'carbs', 'fat'];
const macroNames = ['Calories', 'Protéines', 'Glucides', 'Lipides'];
const activityLevels = ['Sédentaire', 'Peu actif', 'Modérément actif', 'Très actif'];
const objectives = ['Perdre du poids', 'Maintenir mon poids', 'Prendre du poids'];
const mockTargets = [
  { kcal: 1750, protein: 105, carbs: 195, fat: 63 },
  { kcal: 2000, protein: 110, carbs: 235, fat: 69 },
  { kcal: 2300, protein: 125, carbs: 250, fat: 75 },
];
const round = (value) => Math.round(value * 10) / 10;
const number = (value) => Number.isFinite(value) ? new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 1 }).format(round(value)) : '—';

function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

const today = dateKey(new Date());

function shiftDate(key, days) {
  const date = new Date(key + 'T12:00:00');
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

function monday(key) {
  const day = new Date(key + 'T12:00:00').getDay();
  return shiftDate(key, -((day + 6) % 7));
}

function dateLabel(key, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return new Intl.DateTimeFormat('fr-TN', options).format(new Date(key + 'T12:00:00'));
}

function validDate(value, fallback = today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return fallback;
  const date = new Date(value + 'T12:00:00');
  return Number.isNaN(+date) || dateKey(date) !== value ? fallback : value;
}

function weekLabel(key) {
  return dateLabel(key, { day: 'numeric', month: 'short' }) + ' – ' + dateLabel(shiftDate(key, 6));
}

const demoPieceWeights = { egg: 50, pepper: 120, merguez: 50, pastry: 20, orange: 130 };
const demoDensities = { oil: 0.91, cumin: 0.42 };

const foods = [
  ['chicken', 'Poulet', 165, 31, 0, 3.6, []],
  ['couscous', 'Semoule de couscous', 364, 12, 73, 1.5, ['Gluten']],
  ['chickpeas', 'Pois chiches cuits', 164, 8.9, 27.4, 2.6, []],
  ['egg', 'Œuf', 143, 12.6, 0.7, 9.5, ['Œuf'], 'pièce'],
  ['tuna', 'Thon au naturel', 116, 26, 0, 0.8, ['Poisson']],
  ['bread', 'Pain de blé', 265, 9, 49, 3.2, ['Gluten']],
  ['pepper', 'Poivron vert', 20, 0.9, 4.6, 0.2, [], 'pièce'],
  ['tomato', 'Tomate', 18, 0.9, 3.9, 0.2, []],
  ['merguez', 'Merguez', 300, 16, 2, 25, [], 'pièce'],
  ['pastry', 'Feuille de malsouka', 300, 8, 55, 5, ['Gluten'], 'pièce'],
  ['flour', 'Farine de blé', 364, 10, 76, 1, ['Gluten']],
  ['oil', 'Huile d’olive', 884, 0, 0, 100, [], 'ml'],
  ['carrot', 'Carotte', 41, 0.9, 9.6, 0.2, []],
  ['zucchini', 'Courgette', 17, 1.2, 3.1, 0.3, []],
  ['yogurt', 'Yaourt nature', 62, 4, 5, 3, ['Lait']],
  ['orange', 'Orange', 47, 0.9, 12, 0.1, [], 'pièce'],
  ['date-fruit', 'Datte Deglet Nour', 282, 2, 75, 0.4, [], 'g', 'Datte séchée dénoyautée.'],
  ['cumin', 'Cumin moulu', 375, 18, 44, 22, [], 'c. à café', 'Épice moulue.'],
].map(([id, name, kcal, protein, carbs, fat, allergens, unit = 'g', description]) => ({
  id, name, kcal, protein, carbs, fat, allergens, unit,
  gramsPerPiece: demoPieceWeights[id] ?? null, gramsPerMl: demoDensities[id] ?? null,
  description: description || 'Valeurs nutritionnelles pour 100 g de ' + name.toLowerCase() + '.',
}));

const recipes = [
  ['couscous', 'Couscous tunisien au poulet', 'Semoule légère, poulet mijoté et légumes dans une sauce à la harissa.', 0, 25, 40, [['couscous',80],['chicken',150],['carrot',80],['zucchini',90],['chickpeas',50],['oil',10]], ['Faire revenir le poulet avec du concentré de tomates, de la harissa et du tabil.', 'Ajouter de l’eau, les pois chiches et les légumes. Laisser mijoter jusqu’à cuisson du poulet.', 'Cuire la semoule à la vapeur et servir avec le poulet, les légumes et la sauce.']],
  ['lablabi', 'Lablabi au cumin', 'Un bol de pois chiches, de pain et d’œuf, relevé au cumin et au citron.', 3, 10, 25, [['chickpeas',160],['bread',60],['egg',1],['oil',8]], ['Réchauffer les pois chiches dans leur bouillon avec de l’ail et du cumin.', 'Disposer le pain en morceaux dans un bol et verser le bouillon.', 'Ajouter l’œuf cuit, la harissa et un filet de citron.']],
  ['ojja', 'Ojja merguez', 'Des œufs cuits dans une sauce de tomates et de poivrons avec des merguez.', 0, 10, 20, [['merguez',2],['egg',2],['tomato',250],['pepper',1]], ['Faire dorer les merguez dans une poêle.', 'Ajouter les poivrons, les tomates, l’ail et la harissa, puis faire réduire.', 'Casser les œufs dans la sauce et couvrir jusqu’à cuisson.']],
  ['brik', 'Brik au thon et à l’œuf', 'Une feuille de malsouka croustillante garnie de thon, persil et œuf.', 1, 12, 8, [['pastry',1],['tuna',40],['egg',1],['oil',10]], ['Déposer le thon et le persil sur la feuille, puis ajouter l’œuf.', 'Replier la feuille en triangle et la faire frire jusqu’à ce qu’elle soit dorée.', 'Égoutter et servir avec du citron.']],
  ['mechouia', 'Slata mechouia', 'Une salade de légumes grillés, garnie de thon, d’œuf et d’olives.', 1, 15, 20, [['pepper',1],['tomato',100],['tuna',30],['egg',0.5],['oil',10]], ['Griller le poivron, la tomate et l’ail, puis les laisser tiédir.', 'Peler les légumes et les hacher grossièrement.', 'Assaisonner avec l’huile d’olive et garnir de thon, d’œuf et d’olives.']],
  ['tabouna', 'Pain tabouna', 'Un pain tunisien à la semoule fine, parfumé aux graines de nigelle.', 2, 65, 25, [['flour',45],['couscous',15]], ['Mélanger farine, semoule, levure et sel, puis ajouter progressivement l’eau.', 'Pétrir, couvrir et laisser lever. Former une galette et ajouter les graines de nigelle.', 'Cuire au four chaud jusqu’à ce que la croûte soit dorée.']],
  ['yogurt-orange', 'Yaourt et orange à la fleur d’oranger', 'Un petit-déjeuner frais avec des quartiers d’orange et du yaourt nature.', 3, 8, 0, [['yogurt',125],['orange',1]], ['Peler l’orange et la couper en quartiers.', 'Servir sur le yaourt avec quelques gouttes d’eau de fleur d’oranger.']],
].map(([id, name, description, category, prep, cook, items, steps]) => ({
  id, name, description, category: categories[category], prep, cook, servings: 1, published: id !== 'yogurt-orange',
  image: id === 'yogurt-orange' ? '' : id + '.webp',
  items: items.map(([ingredient, qty]) => ({ ingredient, qty, unit: foods.find((item) => item.id === ingredient).unit })),
  steps,
}));
for (const recipe of recipes) Object.assign(recipe, calculateRecipeNutrition(recipe, foods));

const users = [
  ['amira', 'Arij Ben Salem', 'amira.bensalem@example.com', 'Membre', -4, true],
  ['sarra', 'Arij Mansouri', 'sarra.mansouri@example.com', 'Administrateur', -38, true],
  ['yassine', 'Imed Trabelsi', 'yassine.trabelsi@example.com', 'Membre', -1, true],
  ['mariem', 'Arij Gharbi', 'mariem.gharbi@example.com', 'Membre', -3, true],
  ['ines', 'Arij Ben Amor', 'ines.benamor@example.com', 'Membre', -6, true],
  ['sofiene', 'Imed Jebali', 'sofiene.jebali@example.com', 'Membre', -8, false],
  ['lina', 'Arij Bouazizi', 'lina.bouazizi@example.com', 'Membre', -11, true],
].map(([id, name, email, role, offset, active]) => ({ id, name, email, role, date: shiftDate(today, offset), active }));

let sequence = 0;
const makeId = () => document.querySelector('#workspace-session')
  ? Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
  : 'demo-' + ++sequence;
const entry = (date, slot, recipe, portions = 1) => ({ id: makeId(), date, slot, recipe, portions });

const state = {
  foods, recipes, users,
  profile: { name: users[0].name, email: users[0].email, city: 'Sousse', diet: 'Omnivore', allergens: ['Poisson'] },
  goals: { weight: 68, height: 168, age: 27, activity: activityLevels[2], objective: objectives[1], ...mockTargets[1] },
  plan: [
    entry(today, meals[0], 'lablabi'), entry(today, meals[1], 'couscous'), entry(today, meals[2], 'ojja'),
    entry(shiftDate(today, today === shiftDate(monday(today), 6) ? -1 : 1), meals[1], 'brik'),
    entry(monday(today), meals[3], 'tabouna', 2),
  ],
  journal: [
    entry(today, meals[0], 'lablabi'), entry(today, meals[1], 'couscous'),
    entry(shiftDate(today, -1), meals[0], 'lablabi'), entry(shiftDate(today, -1), meals[1], 'mechouia', 2),
    entry(shiftDate(today, -1), meals[2], 'ojja'), entry(shiftDate(today, -1), meals[3], 'tabouna'),
    ...Array.from({ length: 5 }, (_, index) => {
      const date = shiftDate(today, -index - 2);
      return [entry(date, meals[0], 'lablabi', index % 2 ? 1 : 1.5),
        entry(date, meals[1], index % 3 ? 'couscous' : 'brik', 1.5),
        entry(date, meals[2], index % 2 ? 'mechouia' : 'ojja'),
        entry(date, meals[3], 'tabouna')];
    }).flat(),
  ],
  comments: { couscous: [{ id: makeId(), name: users.find(({ id }) => id === 'mariem').name, rating: 4.5, text: 'J’ajoute les courgettes en fin de cuisson pour garder leur texture.' },
    { id: makeId(), name: users[0].name, rating: 3.5, text: 'La semoule à la vapeur fait vraiment la différence.', own: true }] },
  lists: [],
};

for (const meal of state.journal.slice(0, 2)) {
  meal.planId = state.plan.find((planned) => planned.date === meal.date && planned.slot === meal.slot && planned.recipe === meal.recipe).id;
}

function record(collection, id) {
  return state[collection].find((item) => item.id === id);
}

function recipeAllergens(recipe) {
  return [...new Set(recipe.items.flatMap(({ ingredient }) => record('foods', ingredient)?.allergens || []))];
}

function calculateRecipeNutrition({ items, servings }, catalogue = state.foods) {
  if (!items.length || !(servings > 0)) return null;
  const result = Object.fromEntries(macroKeys.map((key) => [key, 0]));
  for (const { ingredient, qty, unit } of items) {
    const food = catalogue.find((item) => item.id === ingredient);
    if (!food || !(qty > 0)) return null;
    const density = food.gramsPerMl ?? NaN;
    const weights = { g: 1, 'pièce': food.gramsPerPiece, ml: density, 'c. à café': 5 * density, 'c. à soupe': 15 * density };
    const grams = weights[unit];
    if (!(grams > 0)) return null;
    for (const key of macroKeys) result[key] += food[key] * qty * grams / (100 * servings);
  }
  return result;
}

function recalculateRecipeNutrition() {
  for (const recipe of state.recipes) {
    Object.assign(recipe, calculateRecipeNutrition(recipe) || Object.fromEntries(macroKeys.map((key) => [key, NaN])));
  }
}

function totals(entries) {
  const result = Object.fromEntries(macroKeys.map((key) => [key, 0]));
  for (const item of entries) {
    const recipe = record('recipes', item.recipe);
    if (!recipe) continue;
    for (const key of macroKeys) result[key] += recipe[key] * item.portions;
  }
  return result;
}

function weekEntries(start) {
  return state.plan.filter(({ date }) => date >= start && date <= shiftDate(start, 6));
}

function shoppingItems(entries) {
  const items = new Map();
  for (const meal of entries) {
    const recipe = record('recipes', meal.recipe);
    if (!recipe) continue;
    for (const { ingredient, qty, unit } of recipe.items) {
      const name = record('foods', ingredient)?.name;
      if (!name) continue;
      const key = ingredient + ':' + unit;
      if (!items.has(key)) items.set(key, { name, qty: 0, unit });
      items.get(key).qty += qty * meal.portions / recipe.servings;
    }
  }
  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

const demoItems = shoppingItems(weekEntries(monday(today))).map((item) => ({ ...item, id: makeId(), done: false }));
demoItems.slice(0, 4).forEach((item) => { item.done = true; });
state.lists.push(
  { id: 'cette-semaine', name: 'Courses de la semaine', date: today, week: monday(today), weekly: true, items: demoItems },
  { id: 'marche', name: 'Marché du week-end', date: shiftDate(today, -7), week: shiftDate(monday(today), -7),
    items: shoppingItems([entry(today, meals[1], 'mechouia', 2), entry(today, meals[2], 'tabouna')])
      .map((item) => ({ ...item, id: makeId(), done: false })) },
);
