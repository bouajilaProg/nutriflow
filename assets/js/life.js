const catalogue = { q: '', category: '', calories: '', time: '', compatible: false, page: 1 };
const servingSelections = new Map();

function mealRow(meal, tail = '') {
  const recipe = record('recipes', meal.recipe);
  return `<div class="meal-row">${photo(recipe, 'thumb')}<div><small>${html(meal.slot)}</small>
    <a data-route href="${url(lifePath + 'recette.html', { id: recipe.id })}"><strong>${html(recipe.name)}</strong></a>
    <small>${number(meal.portions)} portion(s)</small></div><div class="meal-tail"><strong>${metric(recipe.kcal * meal.portions, 0)}</strong>${tail}</div></div>`;
}

function lifeDashboard(params) {
  return `<div class="dashboard-heading">${heading('Aslema, ' + state.profile.name.split(' ')[0] + ' !', 'Retrouvez vos repas et votre suivi nutritionnel.')}</div>
    <div id="dashboard-overview">${dashboardOverview(validDate(params.get('date')))}</div>`;
}

function dashboardOverview(date) {
  const week = monday(date);
  const consumed = state.journal.filter((meal) => meal.date === date);
  const planned = state.plan.filter((meal) => meal.date === date);
  const linked = new Map();
  for (const meal of planned) {
    const match = consumed.find((item) => item.planId === meal.id && item.recipe === meal.recipe && item.slot === meal.slot);
    if (match) linked.set(meal.id, match);
  }
  const linkedIds = new Set([...linked.values()].map((meal) => meal.id));
  const otherMeals = consumed.filter((meal) => !linkedIds.has(meal.id));
  const values = totals(consumed);
  const ratio = Math.min(100, 100 * values.kcal / state.goals.kcal);
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const day = shiftDate(week, index);
    const daily = state.journal.filter((meal) => meal.date === day);
    return [dateLabel(day, { weekday: 'short' }), totals(daily).kcal];
  });
  const dayLabel = date === today ? 'Aujourd’hui' : dateText(date);
  const planLink = link('Ouvrir le planning', lifePath + 'planning.html', { week, date }, 'plain', 'open');
  return `<div class="dashboard-grid">
    <section class="panel overview-panel">${sectionHead('Mon suivi nutrition', dayLabel)}
      <div class="calorie-overview"><div class="calorie-ring" style="--ratio:${ratio}%"><div><small>Consommées</small><strong>${number(values.kcal)}</strong><span>sur ${number(state.goals.kcal)} kcal</span></div></div>
      <div class="macro-lines">${macroKeys.slice(1).map((key, index) => `<div><div class="between"><strong>${macroNames[index + 1]}</strong><small>${number(values[key])} / ${number(state.goals[key])} g</small></div>${progress(values[key], state.goals[key], macroNames[index + 1], 'macro-' + (index + 1))}</div>`).join('')}</div></div></section>
    <section class="panel dashboard-meal-panel">${sectionHead('Mes repas du jour', dateText(date), planLink)}
      <div class="dashboard-week-controls">
        ${iconButton('Semaine précédente', 'dashboard-week', 'left', 'data-offset="-7"')}
        <strong>${weekLabel(week)}</strong>
        ${iconButton('Semaine suivante', 'dashboard-week', 'right', 'data-offset="7"')}
        ${date !== today ? button('Aujourd’hui', 'dashboard-today', { style: 'plain' }) : ''}
      </div>
      <div class="planner-day-strip dashboard-day-strip" role="group" aria-label="Jours de la semaine">${plannerDayButtons({ week, date }, 'dashboard-day')}</div>
      <div class="dashboard-meals">
        <div>${planned.length ? planned.map((meal) => {
          const recipe = record('recipes', meal.recipe);
          const checked = linked.has(meal.id);
          return mealRow(meal, `<label class="check dashboard-consumed"><input type="checkbox" data-change="dashboard-consumed" data-id="${meal.id}"
            ${checked ? 'checked' : ''} aria-label="Consommé : ${html(recipe.name)}, ${html(meal.slot)}"><span>${checked ? 'Consommé' : 'À consommer'}</span></label>`);
        }).join('') : '<p>Aucun repas prévu pour ce jour.</p>'}</div>
        ${otherMeals.length ? `<div><h3>Autres repas consommés</h3>${otherMeals.map((meal) => mealRow(meal)).join('')}</div>` : ''}
      </div></section>
    <section class="panel dashboard-chart">${sectionHead('Calories de la semaine', 'Apport quotidien en kcal')}${chart(weekly, 'green-chart', 'Apports caloriques sur sept jours', Math.max(2200, ...weekly.map(([, value]) => value)))}</section>
  </div>`;
}

function refreshDashboard(focus) {
  document.querySelector('#dashboard-overview').innerHTML = dashboardOverview(validDate(active.params.get('date')));
  revealPlannerDay();
  if (focus) document.querySelector(focus)?.focus({ preventScroll: true });
}

function selectDashboardDay(date, focus) {
  const target = new URL(url(active.path, { date }));
  history.replaceState(null, '', browserAddress(target));
  active = readLocation();
  refreshDashboard(focus);
}

routeActions['dashboard-day'] = ({ dataset }) => selectDashboardDay(dataset.date, '[data-action="dashboard-day"][aria-pressed="true"]');
routeActions['dashboard-week'] = ({ dataset }) => {
  const week = shiftDate(monday(validDate(active.params.get('date'))), +dataset.offset);
  selectDashboardDay(week === monday(today) ? today : week, `[data-action="dashboard-week"][data-offset="${dataset.offset}"]`);
};
routeActions['dashboard-today'] = () => selectDashboardDay(today, '[data-action="dashboard-day"][aria-pressed="true"]');

changeActions['dashboard-consumed'] = (control) => {
  const meal = record('plan', control.dataset.id);
  if (!meal) return;
  const logged = state.journal.find((item) =>
    item.planId === meal.id && item.date === meal.date && item.recipe === meal.recipe && item.slot === meal.slot);
  if (control.checked && !logged) {
    state.journal.push({ ...entry(meal.date, meal.slot, meal.recipe, meal.portions), planId: meal.id });
  } else if (!control.checked && logged) {
    removeById(state.journal, logged.id);
  }
  refreshDashboard('[data-change="dashboard-consumed"][data-id="' + meal.id + '"]');
  toast(control.checked ? 'Repas marqué comme consommé.' : 'Repas marqué comme à consommer.');
};

function catalogueResults() {
  const query = catalogue.q.trim().toLocaleLowerCase();
  const matches = state.recipes.filter((recipe) => recipe.published &&
    recipe.name.toLocaleLowerCase().includes(query) && (!catalogue.category || recipe.category === catalogue.category) &&
    (!catalogue.calories || recipe.kcal <= +catalogue.calories) &&
    (!catalogue.time || recipe.prep + recipe.cook <= +catalogue.time) &&
    (!catalogue.compatible || !recipeAllergens(recipe).some((item) => state.profile.allergens.includes(item))));
  const page = pageSlice(matches, catalogue.page, 12);
  return `<p class="results-count" role="status">${matches.length} recette(s)</p>${matches.length
    ? `<div class="recipe-grid">${page.items.map((recipe) => recipeCard(recipe)).join('')}</div>${pagination(page, 'catalogue')}`
    : empty('Aucune recette trouvée', 'Essayez un autre terme ou modifiez les filtres.', button('Réinitialiser les filtres', 'reset-catalogue'))}`;
}

function cataloguePage() {
  return `${heading('Recettes', 'Trouvez un plat selon vos goûts, votre temps et vos préférences.')}
    <div class="panel filter-bar" data-filter="catalogue">
      ${field('Rechercher', input('q', catalogue.q, 'type="search" placeholder="Ex. couscous"'))}
      ${field('Catégorie', select('category', categories, catalogue.category, { placeholder: 'Toutes les catégories' }))}
      ${field('Calories par portion', select('calories', [['300','300 kcal ou moins'],['500','500 kcal ou moins'],['700','700 kcal ou moins']], catalogue.calories, { placeholder: 'Toutes' }))}
      ${field('Temps total', select('time', [['30','30 min ou moins'],['45','45 min ou moins'],['75','75 min ou moins']], catalogue.time, { placeholder: 'Toutes les durées' }))}
      <label class="check filter-check"><input name="compatible" type="checkbox" ${catalogue.compatible ? 'checked' : ''}>Masquer mes allergènes</label>
    </div><div id="catalogue-results">${catalogueResults()}</div>`;
}

routeActions['reset-catalogue'] = () => {
  Object.assign(catalogue, { q: '', category: '', calories: '', time: '', compatible: false, page: 1 });
  render();
  document.querySelector('[name="q"]').focus();
};

function recipePage(params) {
  const fromAdmin = params.get('from') === 'admin';
  const recipe = record('recipes', params.get('id') || 'couscous');
  if (!recipe) return missing('Retour aux recettes', fromAdmin ? adminPath + 'recettes.html' : lifePath + 'recettes.html');
  const allergy = recipeAllergens(recipe);
  const comments = state.comments[recipe.id] || [];
  const servings = servingSelections.get(recipe.id) || recipe.servings;
  const actions = fromAdmin ? link('Modifier', adminPath + 'recette-modifier.html', { id: recipe.id }, 'primary', 'edit')
    : button('Ajouter au planning', 'recipe-meal', { id: recipe.id, style: 'primary', symbol: 'calendar' });
  return `<div class="back-link">${link('Retour aux recettes', fromAdmin ? adminPath + 'recettes.html' : lifePath + 'recettes.html', {}, 'plain', 'left')}</div>
    <section class="recipe-banner">${photo(recipe)}<div>${badge(recipe.category)}${heading(recipe.name, recipe.description)}
    <div class="recipe-times"><span>${icon('clock')} Préparation <strong>${recipe.prep} min</strong></span><span>${icon('clock')} Cuisson <strong>${recipe.cook} min</strong></span></div>
    <div class="actions">${actions}</div></div></section>
    <section class="panel spaced">${sectionHead('Nutrition par portion')}${nutrition(recipe)}</section>
    <div class="detail-grid spaced"><section class="panel">${sectionHead('Ingrédients')}${field('Nombre de portions', input('servings', servings, 'type="number" min="0.5" max="100" step="0.5" data-change="servings" aria-controls="recipe-items"'))}
    <ul class="ingredient-lines" id="recipe-items">${recipeQuantities(recipe, servings)}</ul>
    <div class="alert ${allergy.some((item) => state.profile.allergens.includes(item)) && !fromAdmin ? 'warning' : ''}"><strong>Allergènes</strong><p>${html(allergy.join(', ') || 'Aucun allergène renseigné.')}</p></div></section>
    <section class="panel">${sectionHead('Préparation')}<ol class="steps">${recipe.steps.map((step) => `<li>${html(step)}</li>`).join('')}</ol></section></div>
    ${fromAdmin ? '' : `<section class="panel spaced">${sectionHead('Commentaires', '', button('Ajouter un commentaire', 'comment', { symbol: 'plus', attrs: `data-recipe="${recipe.id}"` }))}
      ${comments.map((comment) => `<article class="comment">${avatar(comment.own ? state.profile.name : comment.name)}<div><strong>${html(comment.own ? state.profile.name : comment.name)}</strong>${ratingStars(comment.rating)}<p>${html(comment.text)}</p></div>
      ${comment.own ? `<div class="actions">${iconButton('Modifier le commentaire', 'comment', 'edit', `data-id="${comment.id}" data-recipe="${recipe.id}"`)}${iconButton('Supprimer le commentaire', 'delete-comment', 'trash', `data-id="${comment.id}" data-recipe="${recipe.id}"`)}</div>` : ''}</article>`).join('') ||
      empty('Aucun commentaire', 'Partagez vos conseils ou votre variante.', '', 'journal')}</section>`}`;
}

function recipeQuantities(recipe, servings) {
  return recipe.items.map(({ ingredient, qty, unit }) => `<li><span>${html(record('ingredients', ingredient)?.name || 'Ingrédient retiré')}</span><strong>${number(qty * servings / recipe.servings)} ${html(unit)}</strong></li>`).join('');
}

changeActions.servings = (control) => {
  const recipe = record('recipes', active.params.get('id') || 'couscous');
  if (!control.checkValidity() || +control.value <= 0) return;
  servingSelections.set(recipe.id, +control.value);
  document.querySelector('#recipe-items').innerHTML = recipeQuantities(recipe, +control.value);
};

function ratingStars(rating) {
  const value = rating ? number(rating) + ' sur 5 étoiles' : 'Aucune note sélectionnée';
  return `<span class="rating">
    <span class="rating-stars" aria-hidden="true" style="--rating:${(rating || 0) * 20}%">★★★★★</span>
    <span class="rating-value" aria-hidden="true">${rating ? number(rating) + ' / 5' : '— / 5'}</span><span class="sr-only">${value}</span></span>`;
}

routeActions.comment = ({ dataset }) => {
  const comment = findById(state.comments[dataset.recipe] || [], dataset.id);
  modal(comment ? 'Modifier le commentaire' : 'Ajouter un commentaire', `<form class="stack" data-form="comment" data-recipe="${dataset.recipe}" data-id="${comment?.id || ''}" novalidate>
    <div class="rating-field">${field('Note sur 5', select('rating',
      Array.from({ length: 9 }, (_, index) => { const value = 1 + index / 2; return [value, number(value) + ' / 5']; }),
      comment?.rating, { placeholder: 'Choisir une note', attrs: 'required data-change="comment-rating" data-initial-focus' }))}
      <div class="rating-preview" role="status">${ratingStars(comment?.rating)}</div></div>
    ${field('Votre commentaire', textarea('text', comment?.text, 'required maxlength="500" rows="4"'))}
    <div class="actions dialog-actions">${button('Annuler', 'close-dialog')}${submit('Enregistrer')}</div></form>`);
};

changeActions['comment-rating'] = (control) => {
  control.form.querySelector('.rating-preview').innerHTML = ratingStars(+control.value);
};

formActions.comment = (form) => {
  const comments = state.comments[form.dataset.recipe] ||= [];
  const comment = findById(comments, form.dataset.id);
  const text = form.elements.text.value.trim();
  const rating = +form.elements.rating.value;
  if (comment) Object.assign(comment, { text, rating });
  else comments.push({ id: makeId(), name: state.profile.name, own: true, text, rating });
  closeModal();
  render();
  toast('Commentaire enregistré.');
};

routeActions['delete-comment'] = ({ dataset }) => confirmAction('Supprimer ce commentaire ?', 'Le commentaire sera retiré de la recette.', () => {
  removeById(state.comments[dataset.recipe], dataset.id);
  render();
  toast('Commentaire supprimé.');
}, 'Supprimer');

function journalPage(params) {
  const date = validDate(params.get('date'));
  const consumed = state.journal.filter((meal) => meal.date === date);
  const planned = state.plan.filter((meal) => meal.date === date);
  const values = totals(consumed);
  const plannedValues = totals(planned);
  return `${heading('Journal alimentaire', 'Consultez vos apports et ajoutez les repas consommés.',
    link('Imprimer', printPath + 'journal.html', { date }, 'secondary', 'print') +
    button('Ajouter un repas', 'edit-meal', { style: 'primary', symbol: 'plus', attrs: `data-kind="journal" data-date="${date}"` }))}
    <section class="panel">${sectionHead(dateText(date), '', `<div class="date-controls">
      ${link('Jour précédent', lifePath + 'journal.html', { date: shiftDate(date,-1) }, 'secondary', 'left')}
      <label class="date-input"><span class="sr-only">Date du journal</span>${input('date', date, 'type="date" data-change="journal-date"')}</label>
      ${link('Jour suivant', lifePath + 'journal.html', { date: shiftDate(date,1) }, 'secondary', 'right')}</div>`)}
      ${nutrition(values, state.goals)}</section>
    <div class="detail-grid spaced"><section class="panel">${sectionHead('Repas consommés')}
    ${meals.map((slot) => `<section class="journal-group"><div class="between"><h3>${slot}</h3>${iconButton('Ajouter : ' + slot, 'edit-meal', 'plus', `data-kind="journal" data-date="${date}" data-slot="${slot}"`)}</div>
      ${consumed.filter((meal) => meal.slot === slot).map((meal) => {
        const recipe = record('recipes', meal.recipe);
        return mealRow(meal, `<small>${macroKeys.slice(1).map((key, index) => macroNames[index + 1][0] + ' ' + metric(recipe[key] * meal.portions, index + 1)).join(' · ')}</small>
          <div class="actions">${iconButton('Modifier le repas', 'edit-meal', 'edit', `data-kind="journal" data-id="${meal.id}"`)}${iconButton('Supprimer le repas', 'remove-meal', 'trash', `data-kind="journal" data-id="${meal.id}"`)}</div>`);
      }).join('') || '<p class="muted">Aucun repas enregistré.</p>'}</section>`).join('')}</section>
    <section class="panel compare-panel">${sectionHead('Prévu et consommé', 'Comparaison avec le planning du jour')}
      ${table(['Nutriment','Prévu','Consommé'], macroKeys.map((key, index) => [macroNames[index], metric(plannedValues[key], index), metric(values[key], index)]), 'Apports prévus et consommés')}
      ${link('Voir le planning', lifePath + 'planning.html', { week: monday(date) }, 'plain', 'arrow')}</section></div>`;
}

changeActions['journal-date'] = (control) => { if (control.value) go(lifePath + 'journal.html', { date: validDate(control.value) }); };

function openMeal({ kind, id, date, slot, recipe }) {
  const old = findById(state[kind], id);
  const defaultDate = old?.date || date || today;
  const defaultSlot = old?.slot || slot || meals[1];
  const options = state.recipes.filter((item) => item.published || item.id === old?.recipe).map((item) => [item.id, item.name]);
  const label = old ? 'Modifier le repas' : kind === 'plan' ? 'Planifier un repas' : 'Ajouter un repas consommé';
  const fixed = active.path === lifePath + 'planning.html' && kind === 'plan' && Boolean(slot);
  const detailPortions = document.querySelector('[data-change="servings"]');
  const portions = old?.portions || (detailPortions?.checkValidity() ? +detailPortions.value : 1);
  modal(label, `<form class="stack" data-form="meal" data-kind="${kind}" data-id="${id || ''}" novalidate>
    <div class="form-grid">${field('Date', input('date', defaultDate, `type="date" required ${fixed ? 'readonly' : ''}`))}
    ${fixed ? field('Repas', input('slot', defaultSlot, 'readonly')) : field('Repas', select('slot', meals, defaultSlot))}</div>
    ${field('Recette', select('recipe', options, old?.recipe || recipe, { placeholder: 'Sélectionner une recette', attrs: 'required data-initial-focus' }))}
    ${field('Portions', numeric('portions', portions, 0.5, 100, 0.5))}
    <div class="actions dialog-actions">${button('Annuler', 'close-dialog')}${submit(old ? 'Enregistrer' : 'Ajouter')}</div></form>`);
}

routeActions['edit-meal'] = ({ dataset }) => openMeal(dataset);
routeActions['recipe-meal'] = ({ dataset }) => openMeal({ kind: 'plan', recipe: dataset.id });

formActions.meal = (form) => {
  const values = readForm(form);
  const { kind, id } = form.dataset;
  const items = state[kind];
  const old = findById(items, id);
  const meal = entry(validDate(values.date), values.slot, values.recipe, +values.portions);
  if (old) Object.assign(old, meal, { id });
  else items.push(meal);
  closeModal();
  if (active.path === lifePath + 'planning.html') {
    updatePlannerDay({ refreshShopping: true, focus: { action: 'edit-meal', id: old?.id || meal.id } });
  } else if (active.path === lifePath + 'journal.html') {
    go(active.path, { date: meal.date });
  }
  toast(kind === 'plan' ? 'Repas enregistré dans le planning.' : 'Repas enregistré dans le journal.');
};

routeActions['remove-meal'] = ({ dataset }) => confirmAction('Supprimer ce repas ?', 'Le repas sera retiré et les totaux seront actualisés.', () => {
  removeById(state[dataset.kind], dataset.id);
  if (dataset.kind === 'plan' && active.path === lifePath + 'planning.html') {
    updatePlannerDay({ refreshShopping: true, focus: { action: 'edit-meal', slot: dataset.slot, id: '' } });
  } else {
    render();
  }
  toast('Repas supprimé.');
}, 'Supprimer');

function listProgress(list) {
  const count = list.items.filter((item) => item.done).length;
  return `<div class="list-progress"><div class="between"><strong>${count} sur ${list.items.length} acheté(s)</strong><span>${list.items.length ? Math.round(count * 100 / list.items.length) : 0} %</span></div>
    ${progress(count, list.items.length, 'Avancement des courses')}</div>`;
}

function shoppingPeriod(list) {
  return list.day ? dateLabel(list.day) : weekLabel(list.week);
}

function shoppingPlanParams(list) {
  return list.day ? { week: list.week, date: list.day } : { week: list.week, courses: 'semaine' };
}

function listsPage() {
  return `${heading('Listes de courses', 'Retrouvez les ingrédients de vos repas planifiés.',
    link('Ouvrir le planning', lifePath + 'planning.html', {}, 'primary', 'calendar'))}
    ${state.lists.length ? `<div class="list-grid">${state.lists.map((list) => `<article class="panel list-card"><span class="tile-icon">${icon('basket')}</span>
      <h2>${html(list.name)}</h2><p>Créée le ${dateLabel(list.date)} · ${list.items.length} ingrédients</p>
      <a class="text-link" data-route href="${url(lifePath + 'planning.html', shoppingPlanParams(list))}">Planning du ${shoppingPeriod(list)}</a>
      ${listProgress(list)}<div class="between">${link('Ouvrir', lifePath + 'liste.html', { id: list.id })}${iconButton('Supprimer la liste', 'delete-list', 'trash', `data-id="${list.id}"`)}</div></article>`).join('')}</div>`
      : empty('Aucune liste de courses', 'Générez votre première liste depuis le planificateur.', link('Ouvrir le planning', lifePath + 'planning.html', {}, 'primary'), 'basket')}`;
}

function listPage(params) {
  const list = record('lists', params.get('id') || 'cette-semaine');
  if (!list) return missing('Retour aux listes', lifePath + 'courses.html');
  return `<div class="back-link">${link('Toutes les listes', lifePath + 'courses.html', {}, 'plain', 'left')}</div>
    ${heading(list.name, (list.day ? 'Journée du ' : 'Semaine du ') + shoppingPeriod(list), link('Imprimer', printPath + 'courses.html', { id: list.id }, 'secondary', 'print'))}
    <section class="panel">${sectionHead('Avancement des courses', 'Liste créée le ' + dateLabel(list.date), link('Planning associé', lifePath + 'planning.html', shoppingPlanParams(list), 'plain', 'open'))}
    <div id="shopping-progress">${listProgress(list)}</div></section>
    <div id="shopping-items" class="detail-grid spaced">${shoppingGroups(list)}</div>`;
}

function shoppingGroups(list) {
  return [false, true].map((done) => {
    const items = list.items.filter((item) => item.done === done);
    return `<section class="panel">${sectionHead((done ? 'Achetés' : 'À acheter') + ' (' + items.length + ')')}
      <div class="shopping-lines">${items.map((item) => `<label class="check shopping-line"><input type="checkbox" ${done ? 'checked' : ''} data-change="shopping" data-id="${item.id}" data-list="${list.id}"><span>${html(item.name)}</span><strong>${number(item.qty)} ${html(item.unit)}</strong></label>`).join('')
      || `<p>${done ? 'Aucun ingrédient acheté.' : 'Tous les ingrédients sont achetés.'}</p>`}</div></section>`;
  }).join('');
}

changeActions.shopping = (control) => {
  const list = record('lists', control.dataset.list);
  findById(list.items, control.dataset.id).done = control.checked;
  document.querySelector('#shopping-progress').innerHTML = listProgress(list);
  document.querySelector('#shopping-items').innerHTML = shoppingGroups(list);
  document.querySelector('[data-change="shopping"][data-id="' + control.dataset.id + '"]').focus();
};

routeActions['delete-list'] = ({ dataset }) => confirmAction('Supprimer cette liste ?', 'La liste et ses cases cochées seront retirées.', () => {
  removeById(state.lists, dataset.id);
  render();
  toast('Liste supprimée.');
}, 'Supprimer');

function physicalFields(data) {
  return field('Poids (kg)', numeric('weight', data.weight, 25, 400, 0.1)) +
    field('Taille (cm)', numeric('height', data.height, 80, 260, 0.1)) +
    field('Âge', numeric('age', data.age, 18, 120, 1));
}

function goalsPage() {
  const goals = state.goals;
  return `${heading('Objectifs nutritionnels', 'Définissez les valeurs de référence de votre suivi quotidien.')}
    <form class="detail-grid" data-form="goals" novalidate><section class="panel stack">${sectionHead('Votre profil d’activité')}
      <div class="form-grid three-fields">${physicalFields(goals)}</div>
      ${field('Niveau d’activité', select('activity', activityLevels, goals.activity))}
      <fieldset><legend>Objectif</legend><div class="choices">${objectives.map((objective) => `<label class="check"><input type="radio" name="objective" value="${html(objective)}" ${goals.objective === objective ? 'checked' : ''}>${html(objective)}</label>`).join('')}</div></fieldset>
      <div class="actions">${button('Calculer les objectifs', 'mock-goals')}</div>
      <div id="goal-result" class="goal-result" role="status"></div></section>
    <section class="panel stack">${sectionHead('Cibles quotidiennes', 'Les résultats du calcul sont des valeurs de démonstration.')}
      <div class="form-grid">${macroKeys.map((key, index) => field(macroNames[index] + (index ? ' (g)' : ' (kcal)'), numeric(key, goals[key], 1))).join('')}</div>
      <div class="actions">${submit('Enregistrer les objectifs')}</div></section></form>`;
}

routeActions['mock-goals'] = (control) => {
  const form = control.form;
  const fields = ['weight', 'height', 'age'];
  const invalid = fields.map((name) => form.elements[name]).find((item) => !item.checkValidity());
  if (invalid) {
    validateForm(form);
    return;
  }
  const mock = mockTargets[objectives.indexOf(new FormData(form).get('objective'))];
  for (const key of macroKeys) form.elements[key].value = mock[key];
  validateForm(form);
  document.querySelector('#goal-result').innerHTML = `<h3>Vos objectifs quotidiens calculés</h3>${nutrition(mock)}`;
};

formActions.goals = (form) => {
  const values = readForm(form);
  for (const key of [...macroKeys, 'weight', 'height', 'age']) values[key] = +values[key];
  Object.assign(state.goals, values);
  toast('Objectifs enregistrés.');
};

function profilePage() {
  const profile = state.profile;
  return `${heading('Mon profil', 'Gérez vos informations et vos préférences alimentaires.')}
  <form data-form="profile" class="stack" novalidate>
    <div class="detail-grid"><section class="panel stack">
      <div class="profile-heading">${avatar(profile.name, 'avatar-large')}<div><h2>${html(profile.name)}</h2><p>Membre NutriLife</p></div></div>
      ${field('Nom complet', input('name', profile.name, 'autocomplete="name" required maxlength="80"'))}
      ${field('Adresse e-mail', input('email', profile.email, 'type="email" autocomplete="email" required'))}
      ${field('Ville', input('city', profile.city, 'autocomplete="address-level2" maxlength="80"'))}
    </section><section class="panel stack">${sectionHead('Informations physiques')}
      <div class="form-grid three-fields">${physicalFields(state.goals)}</div>
      ${field('Préférence alimentaire', select('diet', ['Omnivore','Végétarien','Végétalien','Pescétarien'], profile.diet))}
      <fieldset><legend>Mes allergènes</legend>${checks('allergens', allergens, profile.allergens)}</fieldset>
    </section></div>
    <section class="panel stack">${sectionHead('Changer le mot de passe', 'Laissez ces champs vides pour enregistrer uniquement votre profil.')}
      <div class="form-grid three-fields">
        ${field('Mot de passe actuel', input('current', '', 'type="password" autocomplete="current-password" data-input="profile-password"'))}
        ${field('Nouveau mot de passe', input('password', '', 'type="password" autocomplete="new-password" minlength="8" data-input="profile-password"'))}
        ${field('Confirmer le nouveau mot de passe', input('confirmation', '', 'type="password" autocomplete="new-password" data-input="profile-password"'))}
      </div></section>
    <div class="actions">${submit('Enregistrer les modifications')}</div></form>`;
}

inputActions['profile-password'] = (control) => {
  const fields = ['current','password','confirmation'].map((key) => control.form.elements[key]);
  const changed = fields.some((item) => item.value);
  for (const item of fields) item.required = changed;
  validateCredentials(control.form);
};

formActions.profile = (form) => {
  const values = readForm(form);
  Object.assign(state.profile, { name: values.name.trim(), email: values.email, city: values.city, diet: values.diet,
    allergens: new FormData(form).getAll('allergens') });
  for (const key of ['age', 'height', 'weight']) state.goals[key] = +values[key];
  render();
  toast(values.password ? 'Profil enregistré et changement de mot de passe simulé.' : 'Profil enregistré.');
};

function printLayout(title, subtitle, content, back) {
  return `<main id="main" class="print-sheet"><div class="print-actions actions">${back}${button('Imprimer', 'print', { style: 'primary', symbol: 'print' })}</div>
    <header class="print-heading"><span class="print-brand">NutriFlow</span>${heading(title, subtitle)}</header>${content}</main>`;
}

function printPlanning(params) {
  const start = monday(validDate(params.get('week')));
  const days = Array.from({ length: 7 }, (_, index) => shiftDate(start, index));
  const entries = weekEntries(start);
  function printSlot(date, slot) {
    const items = entries.filter((item) => item.date === date && item.slot === slot);
    return items.map((meal) => '<div class="print-meal">' + html(record('recipes', meal.recipe).name) +
      '<br><small>' + number(meal.portions) + ' portion(s)</small></div>').join('') || '—';
  }
  const rows = meals.map((slot) => [slot, ...days.map((date) => printSlot(date, slot))]);
  rows.push(['Totaux', ...days.map((date) => {
    const values = totals(entries.filter((item) => item.date === date));
    return macroKeys.map((key, index) => (index ? macroNames[index][0] + ' ' : '') + metric(values[key], index)).join('<br>');
  })]);
  return printLayout('Planning des repas', weekLabel(start),
    '<div class="print-calendar">' + table(['Repas', ...days.map((date) => dateLabel(date, { weekday: 'short', day: 'numeric' }))], rows, 'Planning de la semaine') + '</div>',
    link('Retour au planning', lifePath + 'planning.html', { week: start, ...(params.get('date') ? { date: validDate(params.get('date')) } : {}) }, 'secondary', 'left'));
}

function printJournal(params) {
  const date = validDate(params.get('date'));
  const entries = state.journal.filter((item) => item.date === date);
  const rows = meals.flatMap((slot) => entries.filter((item) => item.slot === slot).map((meal) => {
    const recipe = record('recipes', meal.recipe);
    return [html(slot), html(recipe.name), number(meal.portions), ...macroKeys.map((key, index) => metric(recipe[key] * meal.portions, index))];
  }));
  const result = totals(entries);
  rows.push(['<strong>Totaux</strong>', '', '', ...macroKeys.map((key, index) => '<strong>' + metric(result[key], index) + '</strong>')]);
  return printLayout('Journal alimentaire', dateLabel(date),
    (entries.length ? '' : '<p class="print-notice">Aucun repas enregistré pour cette date.</p>') + table(['Repas','Recette','Portions', ...macroNames], rows, 'Repas consommés'),
    link('Retour au journal', lifePath + 'journal.html', { date }, 'secondary', 'left'));
}

function printShopping(params) {
  const list = record('lists', params.get('id') || 'cette-semaine');
  if (!list) return printLayout('Liste introuvable', '', '<p>Cette liste est indisponible.</p>', link('Retour aux listes', lifePath + 'courses.html'));
  return printLayout(list.name, 'Planning du ' + shoppingPeriod(list),
    table(['Acheté','Ingrédient','Quantité','Unité'], list.items.map((item) => [
      `<span class="print-box" aria-label="${item.done ? 'Acheté' : 'À acheter'}">${item.done ? '✓' : ''}</span>`, html(item.name), number(item.qty), html(item.unit),
    ]), 'Ingrédients de la liste'), link('Retour à la liste', lifePath + 'liste.html', { id: list.id }, 'secondary', 'left'));
}

routeActions.print = () => window.print();

function plannerSelection(params = active.params) {
  const day = validDate(params.get('date'), null);
  const week = monday(validDate(params.get('week'), day || today));
  return { week, date: day && monday(day) === week ? day : monday(today) === week ? today : week };
}

function plannerShoppingList(selection = plannerSelection(), params = active.params) {
  const { week, date } = selection;
  const weekly = params.get('courses') === 'semaine';
  let list = state.lists.find((item) => weekly ? item.weekly && item.week === week : item.day === date);
  if (!list) {
    const start = weekly ? week : date;
    list = { id: (weekly ? 'planning-' : 'jour-') + start,
      name: (weekly ? 'Courses de la semaine du ' : 'Courses du ') + dateLabel(start, { day: 'numeric', month: 'long' }),
      date: today, week, ...(weekly ? { weekly: true } : { day: date }), items: [] };
    state.lists.unshift(list);
  }
  return list;
}

function plannerShoppingMeals(list) {
  return list.day ? state.plan.filter((meal) => meal.date === list.day) : weekEntries(list.week);
}

function plannerPage(params) {
  const selection = plannerSelection(params);
  const list = plannerShoppingList(selection, params);
  return `<div class="planner">
    <header class="page-heading planner-heading"><div><h1 tabindex="-1">Planificateur</h1><p>Organisez vos repas, un jour à la fois.</p></div>
      <div class="actions" id="planner-print">${plannerPrintLink(selection)}</div></header>
    <div class="planner-layout">
      <div class="planner-main">
        <section class="planner-week panel" aria-label="Choix de la semaine et du jour">
          <div class="planner-week-controls" id="planner-week-controls">${plannerWeekControls(selection)}</div>
          <div class="planner-day-navigation">
            ${iconButton('Jour précédent', 'planner-step-day', 'left', 'data-offset="-1"')}
            <div class="planner-day-strip" role="group" aria-label="Jours de la semaine">${plannerDayButtons(selection)}</div>
            ${iconButton('Jour suivant', 'planner-step-day', 'right', 'data-offset="1"')}
          </div>
        </section>
        <section class="planner-day-content" id="planner-day" aria-labelledby="planner-day-title">${plannerDayContent(selection)}</section>
      </div>
      <aside class="panel planner-shopping" aria-label="Liste de courses">${plannerShoppingHeader()}<div class="planner-shopping-body">${plannerShoppingBody(list)}</div></aside>
    </div>
    ${button('Liste de courses', 'planner-open-shopping', { style: 'primary planner-shopping-trigger', symbol: 'basket',
      attrs: 'aria-haspopup="dialog" aria-controls="planner-shopping-sheet"' })}
    <dialog class="planner-shopping-sheet" id="planner-shopping-sheet" aria-labelledby="planner-sheet-title">
      <div class="planner-sheet-grip" aria-hidden="true"></div>
      ${plannerShoppingHeader(true)}<div class="planner-shopping-body">${plannerShoppingBody(list)}</div>
    </dialog>
  </div>`;
}

function plannerPrintLink({ week, date }) {
  return link('Imprimer la semaine', printPath + 'planning.html', { week, date }, 'secondary', 'print');
}

function plannerWeekControls({ week }) {
  return `<div class="planner-week-picker">
    ${iconButton('Semaine précédente', 'planner-step-week', 'left', 'data-offset="-7"')}
    ${button(weekLabel(week), 'planner-calendar', { symbol: 'calendar', attrs: 'aria-haspopup="dialog" aria-label="Choisir une semaine : ' + html(weekLabel(week)) + '"' })}
    ${iconButton('Semaine suivante', 'planner-step-week', 'right', 'data-offset="7"')}
  </div>${button('Cette semaine', 'planner-current-week', { style: 'plain' })}`;
}

function plannerDayButtons({ week, date: selected }, action = 'planner-select-day') {
  const planned = new Set(weekEntries(week).map((item) => item.date));
  return Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(week, index);
    const label = dateText(date) + (date === today ? ', aujourd’hui' : '') + (planned.has(date) ? ', repas prévus' : '');
    return `<button type="button" class="planner-day-button" data-action="${action}" data-date="${date}"
      aria-pressed="${date === selected}" ${date === today ? 'aria-current="date"' : ''} aria-label="${html(label)}">
      <span class="planner-weekday">${dateLabel(date, { weekday: 'short' })}</span>
      <span class="planner-day-number">${dateLabel(date, { day: 'numeric' })}</span>
      <span class="planner-day-dot ${planned.has(date) ? 'has-meals' : ''}" aria-hidden="true"></span></button>`;
  }).join('');
}

function plannerDayContent({ date }) {
  const entries = state.plan.filter((meal) => meal.date === date);
  const values = totals(entries);
  return `<header class="planner-day-heading"><div>
    ${date === today ? '<span class="planner-today">Aujourd’hui</span>' : ''}
    <h2 id="planner-day-title">${dateText(date)}</h2></div>
    <span class="planner-meal-count">${entries.length} ${entries.length === 1 ? 'recette prévue' : 'recettes prévues'}</span></header>
    <dl class="planner-nutrition" aria-label="Apports prévus pour la journée">${macroKeys.map((key, index) =>
      `<div class="planner-nutrient"><dt>${macroNames[index]}</dt><dd>${metric(values[key], index)}</dd></div>`).join('')}</dl>
    <div class="panel planner-meals">${meals.map((slot, index) => {
      const items = entries.filter((item) => item.slot === slot);
      const attrs = `data-kind="plan" data-date="${date}" data-slot="${html(slot)}"`;
      const symbol = ['sunrise', 'sun', 'moon', 'food'][index];
      return `<section class="planner-meal" aria-labelledby="planner-meal-${index}">
        <header><span class="planner-meal-icon">${icon(symbol)}</span><h3 id="planner-meal-${index}">${slot}</h3>
        ${button('Ajouter', 'edit-meal', { style: 'plain planner-add-meal', symbol: 'plus', attrs: attrs + ' aria-label="Ajouter une recette : ' + html(slot) + '"' })}</header>
        ${items.length ? `<ul class="planner-recipes">${items.map(plannerRecipeRow).join('')}</ul>`
          : '<p class="planner-meal-empty">Aucune recette prévue.</p>'}</section>`;
    }).join('')}</div>`;
}

function plannerRecipeRow(meal) {
  const recipe = record('recipes', meal.recipe);
  const portions = number(meal.portions) + (meal.portions > 1 ? ' portions' : ' portion');
  const macros = macroKeys.slice(1).map((key, index) =>
    `<span aria-label="${macroNames[index + 1]} : ${metric(recipe[key] * meal.portions, index + 1)}">${macroNames[index + 1][0]} ${metric(recipe[key] * meal.portions, index + 1)}</span>`).join('');
  const attrs = `data-kind="plan" data-id="${meal.id}" data-date="${meal.date}" data-slot="${html(meal.slot)}"`;
  return `<li class="planner-recipe">${photo(recipe, 'thumb')}<div class="planner-recipe-info">
    <a data-route href="${url(lifePath + 'recette.html', { id: recipe.id })}">${html(recipe.name)}</a>
    <div class="planner-recipe-nutrition"><span>${portions}</span><strong>${metric(recipe.kcal * meal.portions, 0)}</strong>${macros}</div></div>
    <div class="planner-row-actions">${iconButton('Modifier : ' + recipe.name, 'edit-meal', 'edit', attrs)}
    ${iconButton('Retirer : ' + recipe.name, 'remove-meal', 'trash', attrs)}</div></li>`;
}

function updatePlannerDay({ selection = plannerSelection(), weekChanged = false, refreshShopping = false, focus } = {}) {
  const strip = document.querySelector('.planner-day-strip');
  const focused = focus || (strip.contains(document.activeElement) ? document.activeElement.dataset : null);
  const scroll = strip.scrollLeft;
  strip.innerHTML = plannerDayButtons(selection);
  strip.scrollLeft = scroll;
  document.querySelector('#planner-day').innerHTML = plannerDayContent(selection);
  if (weekChanged) {
    document.querySelector('#planner-week-controls').innerHTML = plannerWeekControls(selection);
  }
  if (weekChanged || refreshShopping || active.params.get('courses') !== 'semaine') updatePlannerShopping();
  document.querySelector('#planner-print').innerHTML = plannerPrintLink(selection);

  if (focused === 'day' || focused?.action === 'planner-select-day') {
    strip.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  } else if (focused) {
    const action = typeof focused === 'string' ? focused : focused.action;
    const controls = [...document.querySelectorAll('.planner [data-action="' + action + '"]')];
    const replacement = controls.find((control) => ['offset', 'slot', 'id'].every((key) =>
      focused[key] === undefined || (control.dataset[key] || '') === focused[key]));
    replacement?.focus({ preventScroll: true });
  }
  revealPlannerDay();
}

function revealPlannerDay() {
  const strip = document.querySelector('.planner-day-strip');
  if (!strip) return;
  const item = strip.querySelector('[aria-pressed="true"]');
  const bounds = strip.getBoundingClientRect();
  const day = item.getBoundingClientRect();
  if (day.right > bounds.right) strip.scrollLeft += day.right - bounds.right + 4;
  if (day.left < bounds.left) strip.scrollLeft -= bounds.left - day.left + 4;
}

function selectPlannerDay(date, focus) {
  const week = monday(date);
  const weekChanged = week !== plannerSelection().week;
  history.replaceState(null, '', browserAddress(new URL(url(active.path, { week, date, ...(active.params.get('courses') === 'semaine' ? { courses: 'semaine' } : {}) }))));
  active = readLocation();
  updatePlannerDay({ selection: { week, date }, weekChanged, focus });
}

routeActions['planner-select-day'] = ({ dataset }) => selectPlannerDay(dataset.date, 'day');
routeActions['planner-step-day'] = ({ dataset }) => selectPlannerDay(shiftDate(plannerSelection().date, +dataset.offset), dataset);
routeActions['planner-step-week'] = ({ dataset }) => {
  const week = shiftDate(plannerSelection().week, +dataset.offset);
  selectPlannerDay(monday(today) === week ? today : week, dataset);
};
routeActions['planner-current-week'] = () => selectPlannerDay(today, 'planner-current-week');

function plannerCalendar(month) {
  const firstDay = month + '-01';
  const start = monday(firstDay);
  const { week } = plannerSelection();
  const names = Array.from({ length: 7 }, (_, index) => dateLabel(shiftDate(start, index), { weekday: 'short' }));
  return `<div class="planner-calendar" data-month="${month}">
    <div class="between planner-calendar-month">${iconButton('Mois précédent', 'planner-calendar-month', 'left', 'data-offset="-1"')}
      <h3 aria-live="polite">${dateLabel(firstDay, { month: 'long', year: 'numeric' })}</h3>
      ${iconButton('Mois suivant', 'planner-calendar-month', 'right', 'data-offset="1"')}</div>
    <p class="form-hint">Choisissez un jour pour ouvrir sa semaine.</p>
    <div class="planner-calendar-grid">${names.map((name) => `<span class="planner-calendar-weekday">${name}</span>`).join('')}
      ${Array.from({ length: 42 }, (_, index) => {
        const date = shiftDate(start, index);
        return `<button type="button" class="planner-calendar-day ${date.startsWith(month) ? '' : 'outside-month'} ${monday(date) === week ? 'in-week' : ''}"
          data-action="planner-calendar-choose" data-date="${date}" aria-label="${html(dateText(date))}"
          ${date === today ? 'aria-current="date"' : ''} ${date === plannerSelection().date ? 'data-initial-focus' : ''}>${Number(date.slice(-2))}</button>`;
      }).join('')}</div></div>`;
}

routeActions['planner-calendar'] = () => modal('Choisir une semaine', plannerCalendar(plannerSelection().date.slice(0, 7)));
routeActions['planner-calendar-month'] = ({ dataset }) => {
  const region = document.querySelector('.planner-calendar');
  const date = new Date(region.dataset.month + '-01T12:00:00');
  date.setMonth(date.getMonth() + +dataset.offset);
  region.outerHTML = plannerCalendar(dateKey(date).slice(0, 7));
  document.querySelector('[data-action="planner-calendar-month"][data-offset="' + dataset.offset + '"]').focus();
};
routeActions['planner-calendar-choose'] = ({ dataset }) => {
  closeModal();
  selectPlannerDay(dataset.date, 'planner-calendar');
};

function plannerShoppingHeader(sheet = false) {
  return `<header class="planner-shopping-heading"><span class="planner-shopping-icon">${icon('basket')}</span>
    <h2 ${sheet ? 'id="planner-sheet-title"' : ''}>Liste de courses</h2>
    ${sheet ? iconButton('Fermer la liste de courses', 'planner-close-shopping', 'close', 'autofocus') : ''}</header>`;
}

function plannerShoppingBody(list) {
  const sorted = [...list.items].sort((a, b) => Number(a.done) - Number(b.done));
  const hasMeals = plannerShoppingMeals(list).length > 0;
  return `<div class="planner-shopping-scope" role="group" aria-label="Période des courses">
      ${button('Jour', 'planner-shopping-scope', { style: 'plain', attrs: `data-scope="jour" aria-pressed="${Boolean(list.day)}"` })}
      ${button('Semaine', 'planner-shopping-scope', { style: 'plain', attrs: `data-scope="semaine" aria-pressed="${!list.day}"` })}
    </div><p class="planner-shopping-week">${list.day ? dateText(list.day) : weekLabel(list.week)}</p>
    ${list.items.length ? listProgress(list) : ''}
    <div class="planner-shopping-actions">
      ${button('Ajouter un article', 'planner-edit-item', { style: 'primary', symbol: 'plus' })}
      ${button('Importer les ingrédients', 'planner-import', { symbol: 'arrow', attrs: hasMeals ? '' : 'disabled' })}
    </div>
    ${sorted.length ? `<ul class="planner-shopping-items">${sorted.map((item) => `<li class="planner-shopping-item ${item.done ? 'is-done' : ''}">
      <label class="check"><input type="checkbox" data-change="planner-shopping-check" data-id="${item.id}" ${item.done ? 'checked' : ''}>
        <span><strong>${html(item.name)}</strong><small>${number(item.qty)} ${html(item.unit)}</small></span></label>
      <div class="planner-row-actions">${iconButton('Modifier : ' + item.name, 'planner-edit-item', 'edit', `data-id="${item.id}"`)}
        ${iconButton('Retirer : ' + item.name, 'planner-remove-item', 'trash', `data-id="${item.id}"`)}</div></li>`).join('')}</ul>`
      : '<p class="planner-shopping-empty">Aucun article pour le moment.</p>'}
    ${link('Ouvrir la liste complète', lifePath + 'liste.html', { id: list.id }, 'plain planner-list-link', 'open')}`;
}

const shoppingSheetMedia = matchMedia('(max-width: 940px)');
shoppingSheetMedia.addEventListener('change', ({ matches }) => {
  const sheet = document.querySelector('#planner-shopping-sheet');
  if (!matches && sheet?.open) sheet.close();
});

routeActions['planner-open-shopping'] = () => document.querySelector('#planner-shopping-sheet').showModal();
routeActions['planner-close-shopping'] = () => document.querySelector('#planner-shopping-sheet').close();

routeActions['planner-shopping-scope'] = ({ dataset }) => {
  const selection = plannerSelection();
  const params = dataset.scope === 'semaine' ? { ...selection, courses: 'semaine' } : selection;
  history.replaceState(null, '', browserAddress(new URL(url(active.path, params))));
  active = readLocation();
  updatePlannerShopping();
};

function updatePlannerShopping() {
  const list = plannerShoppingList();
  const focused = document.activeElement;
  for (const region of document.querySelectorAll('.planner-shopping-body')) {
    const restore = region.contains(focused);
    region.innerHTML = plannerShoppingBody(list);
    if (!restore) continue;
    const replacement = [...region.querySelectorAll('[data-action], [data-change]')].find((control) =>
      control.dataset.action === focused.dataset.action && control.dataset.change === focused.dataset.change &&
      control.dataset.id === focused.dataset.id && control.dataset.scope === focused.dataset.scope);
    replacement?.focus({ preventScroll: true });
  }
}

function plannerItemKey({ name, unit }) {
  return name.trim().replace(/\s+/g, ' ').normalize('NFC').toLocaleLowerCase('fr') + '/' + unit;
}

function updateItemQuantity(item) {
  item.qty = item.override ? item.manualQty : (item.manualQty || 0) + (item.importedQty || 0);
}

routeActions['planner-import'] = () => {
  const list = plannerShoppingList();
  const planned = shoppingItems(plannerShoppingMeals(list));
  if (!planned.length) return;
  for (const item of list.items) item.importedQty = 0;
  const byKey = new Map(list.items.map((item) => [plannerItemKey(item), item]));
  for (const ingredient of planned) {
    const key = plannerItemKey(ingredient);
    let item = byKey.get(key);
    if (!item) {
      item = ingredient;
      item.importedQty = 0;
      byKey.set(key, item);
      list.items.push(item);
    }
    item.importedQty += ingredient.qty;
  }
  list.items = list.items.filter((item) => item.manualQty || item.importedQty);
  list.items.forEach(updateItemQuantity);
  updatePlannerShopping();
  toast(list.day ? 'Ingrédients du jour importés.' : 'Ingrédients de la semaine importés.');
};

changeActions['planner-shopping-check'] = (control) => {
  const item = findById(plannerShoppingList().items, control.dataset.id);
  if (!item) return;
  item.done = control.checked;
  updatePlannerShopping();
};

routeActions['planner-edit-item'] = ({ dataset }) => {
  const list = plannerShoppingList();
  const item = findById(list.items, dataset.id);
  modal(item ? 'Modifier l’article' : 'Ajouter un article', `<form class="stack" data-form="planner-item" data-id="${item?.id || ''}" novalidate>
    ${field('Nom de l’article', input('name', item?.name, 'required maxlength="80" placeholder="Ex. tomates" data-initial-focus'))}
    <div class="form-grid">${field('Quantité', numeric('qty', item ? round(item.qty) : 1, 0.1, 100000))}
      ${field('Unité', select('unit', units, item?.unit || 'pièce'))}</div>
    <div class="actions dialog-actions">${button('Annuler', 'close-dialog')}${submit(item ? 'Enregistrer' : 'Ajouter')}</div></form>`);
};

formActions['planner-item'] = (form) => {
  const list = plannerShoppingList();
  const { name, qty, unit } = readForm(form);
  const draft = { name: name.trim(), unit };
  const key = plannerItemKey(draft);
  const old = findById(list.items, form.dataset.id);
  if (old && plannerItemKey(old) === key) {
    Object.assign(old, draft, { manualQty: +qty, override: true });
    updateItemQuantity(old);
  } else {
    if (old) removeById(list.items, old.id);
    const match = list.items.find((item) => plannerItemKey(item) === key);
    if (match) {
      match.manualQty = (match.manualQty || 0) + +qty;
      updateItemQuantity(match);
    } else {
      list.items.push({ ...draft, id: old?.id || makeId(), qty: +qty, manualQty: +qty, done: old?.done || false });
    }
  }
  closeModal();
  updatePlannerShopping();
  focusShoppingAdd();
  toast(old ? 'Article modifié.' : 'Article ajouté aux courses.');
};

function focusShoppingAdd() {
  const sheet = document.querySelector('#planner-shopping-sheet');
  const panel = sheet.open ? sheet : document.querySelector('.planner-shopping');
  panel.querySelector('[data-action="planner-edit-item"]').focus({ preventScroll: true });
}

routeActions['planner-remove-item'] = ({ dataset }) => {
  const list = plannerShoppingList();
  const item = findById(list.items, dataset.id);
  if (!item) return;
  confirmAction('Retirer « ' + item.name + ' » ?', 'L’article sera retiré de cette liste de courses.', () => {
    removeById(list.items, item.id);
    updatePlannerShopping();
    focusShoppingAdd();
    toast('Article retiré.');
  }, 'Retirer');
};
