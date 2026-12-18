const adminFilters = {
  foods: { q: '', filter: '', page: 1 },
  ingredients: { q: '', filter: '', page: 1 },
  recipes: { q: '', filter: '', status: '', page: 1 },
  users: { q: '', filter: '', status: '', page: 1 },
};

const adminLists = {
  foods: { path: 'aliments', title: 'Aliments', subtitle: 'Gérez les aliments de référence et leurs valeurs pour 100 g.',
    item: 'aliment', create: 'Ajouter un aliment', filter: 'Allergène', filters: [['none', 'Sans allergène renseigné'], ...allergens],
    columns: ['Nom','Calories','Protéines','Glucides','Lipides','Allergènes','Actions'] },
  ingredients: { path: 'ingredients', title: 'Ingrédients', subtitle: 'Associez les ingrédients des recettes à un aliment et une unité.',
    item: 'ingredient', create: 'Ajouter un ingrédient', filter: 'Unité', filters: units,
    columns: ['Ingrédient','Aliment associé','Unité de mesure','Actions'] },
  recipes: { path: 'recettes', title: 'Recettes', subtitle: 'Modifiez le catalogue et gérez les publications.',
    item: 'recette', create: 'Créer une recette', filter: 'Catégorie', filters: categories,
    statuses: [['published','Publiées'],['draft','Brouillons']], cardMedia: true,
    columns: ['Image','Nom','Calories','Préparation','Publication','Actions'] },
  users: { path: 'utilisateurs', title: 'Utilisateurs', subtitle: 'Consultez les profils, rôles et états des comptes.',
    filter: 'Rôle', filters: ['Membre','Administrateur'], statuses: [['active','Actifs'],['inactive','Inactifs']], cardMedia: true,
    columns: ['Avatar','Nom','E-mail','Rôle','Inscription','État du compte','Actions'] },
};

const publication = (recipe) => badge(recipe.published ? 'Publiée' : 'Brouillon', recipe.published ? 'green' : 'neutral');
const userStatus = (user) => badge(user.active ? 'Actif' : 'Inactif', user.active ? 'green' : 'warning');

function adminDashboard() {
  const published = state.recipes.filter((recipe) => recipe.published).length;
  const drafts = state.recipes.length - published;
  const recentUsers = [...state.users].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const registrations = Array.from({ length: 7 }, (_, index) => {
    const day = shiftDate(today, index - 6);
    return [dateLabel(day, { weekday: 'short' }), state.users.filter((user) => user.date === day).length];
  });
  return `${heading('Tableau de bord', 'Suivez le catalogue et l’activité des comptes NutriAdmin.')}
    <div class="stats-grid">${Object.entries(adminLists).map(([key, info], index) => `<a class="panel stat-card" data-route href="${url(adminPath + info.path + '.html')}"><div class="between"><span class="tile-icon">${icon(['food','layers','book','users'][index])}</span>${icon('open')}</div><strong>${state[key].length}</strong><span>${info.title}</span></a>`).join('')}</div>
    <div class="detail-grid spaced">
      <section class="panel">${sectionHead('Inscriptions récentes', 'Comptes créés ces sept derniers jours')}${chart(registrations, 'green-chart', 'Inscriptions par jour', Math.max(3, ...registrations.map(([, count]) => count)))}</section>
      <section class="panel">${sectionHead('Publication des recettes', '', link('Gérer les recettes', adminPath + 'recettes.html', {}, 'plain', 'open'))}
        <div class="publication-summary"><div class="calorie-ring" style="--ratio:${100 * published / (state.recipes.length || 1)}%"><div><strong>${state.recipes.length}</strong><span>recettes</span></div></div>
        <div class="stack"><div><strong>${published}</strong> publiée(s)</div><div><strong>${drafts}</strong> en brouillon</div></div></div>
        <div class="actions">${link('Créer une recette', adminPath + 'recette-creer.html', {}, 'primary', 'plus')}${link('Ajouter un aliment', adminPath + 'aliment-creer.html', {}, 'secondary', 'plus')}${link('Ajouter un ingrédient', adminPath + 'ingredient-creer.html', {}, 'secondary', 'plus')}</div></section>
      <section class="panel">${sectionHead('Derniers comptes inscrits', '', link('Tous les comptes', adminPath + 'utilisateurs.html', {}, 'plain', 'open'))}
        ${recentUsers.map((user) => `<div class="admin-recent">${avatar(user.name)}<div><a data-route href="${url(adminPath + 'utilisateur.html', { id: user.id })}"><strong>${html(user.name)}</strong></a><small>${dateLabel(user.date)}</small></div>${userStatus(user)}</div>`).join('')}</section>
      <section class="panel">${sectionHead('Dernières recettes ajoutées', '', link('Toutes les recettes', adminPath + 'recettes.html', {}, 'plain', 'open'))}
        ${[...state.recipes].reverse().slice(0, 4).map((recipe) => `<div class="admin-recent">${photo(recipe, 'thumb')}<div><a data-route href="${url(lifePath + 'recette.html', { id: recipe.id, from: 'admin' })}"><strong>${html(recipe.name)}</strong></a><small>${html(recipe.category)}</small></div>${publication(recipe)}</div>`).join('') || '<p>Aucune recette.</p>'}</section></div>`;
}

function adminList(collection) {
  const info = adminLists[collection];
  const filters = adminFilters[collection];
  return `${heading(info.title, info.subtitle, info.create ? link(info.create, adminPath + info.item + '-creer.html', {}, 'primary', 'plus') : '')}
    <div class="panel filter-bar" data-filter="${collection}">
      ${field('Rechercher', input('q', filters.q, 'type="search" placeholder="Rechercher par nom"'))}
      ${field(info.filter, select('filter', info.filters, filters.filter, { placeholder: 'Tous' }))}
      ${info.statuses ? field('Statut', select('status', info.statuses, filters.status, { placeholder: 'Tous les statuts' })) : ''}
    </div><section class="panel spaced" id="${collection}-results" aria-label="${info.title}">${adminResults(collection)}</section>`;
}

function adminResults(collection) {
  const { q, filter, status, page } = adminFilters[collection];
  const info = adminLists[collection];
  const query = q.trim().toLocaleLowerCase();
  const matches = state[collection].filter((item) => {
    if (!(item.name + ' ' + (item.email || '') + ' ' + (record('foods', item.food)?.name || '')).toLocaleLowerCase().includes(query)) return false;
    if (collection === 'foods') return !filter || (filter === 'none' ? !item.allergens.length : item.allergens.includes(filter));
    if (collection === 'ingredients') return !filter || item.unit === filter;
    if (collection === 'recipes') return (!filter || item.category === filter) && (!status || item.published === (status === 'published'));
    return (!filter || item.role === filter) && (!status || item.active === (status === 'active'));
  });
  const slice = pageSlice(matches, page, 5);
  const rows = slice.items.map((item) => adminRow(collection, item));
  return `<p role="status" class="results-count">${matches.length} résultat(s)</p>${matches.length
    ? `<div class="admin-results-table">${table(info.columns, rows, info.title)}</div>` + adminCards(info, rows) + pagination(slice, collection)
    : empty('Aucun résultat', 'Modifiez votre recherche ou réinitialisez les filtres.', button('Réinitialiser les filtres', 'reset-admin', { id: collection }))}`;
}

function adminCards({ columns, cardMedia }, rows) {
  const titleIndex = cardMedia ? 1 : 0;
  return `<ul class="admin-results-cards" role="list">${rows.map((row) => `<li class="admin-result-card">
    <div class="admin-card-header">${cardMedia ? row[0] : ''}<div class="admin-card-title">${row[titleIndex]}</div>${row.at(-1)}</div>
    <dl class="admin-card-fields">${row.slice(titleIndex + 1, -1).map((cell, index) =>
      `<div><dt>${html(columns[titleIndex + 1 + index])}</dt><dd>${cell}</dd></div>`).join('')}</dl>
  </li>`).join('')}</ul>`;
}

function adminRow(collection, item) {
  const { id } = item;
  const edit = adminLists[collection].item;
  const editable = edit ? link('Modifier', adminPath + edit + '-modifier.html', { id }, 'plain', 'edit') : '';
  const remove = button('Supprimer', 'admin-delete', { id, style: 'text-danger', symbol: 'trash', attrs: `data-collection="${collection}"` });
  let actions = editable + remove;
  let cells;
  const name = '<strong>' + html(item.name) + '</strong>';
  if (collection === 'foods') {
    cells = [name, ...macroKeys.map((key, index) => metric(item[key], index)), html(item.allergens.join(', ') || '—')];
  } else if (collection === 'ingredients') {
    cells = [name, html(record('foods', item.food)?.name || '—'), html(item.unit)];
  } else if (collection === 'recipes') {
    cells = [photo(item, 'thumb'), name, metric(item.kcal, 0), item.prep + ' min', publication(item)];
    actions = link('Voir', lifePath + 'recette.html', { id, from: 'admin' }, 'plain', 'open') + editable +
      button(item.published ? 'Dépublier' : 'Publier', 'recipe-status', { id, style: 'plain' }) + remove;
  } else {
    cells = [avatar(item.name), name, html(item.email), html(item.role), dateLabel(item.date), userStatus(item)];
    actions = link('Voir', adminPath + 'utilisateur.html', { id }, 'plain', 'open') +
      button(item.active ? 'Désactiver' : 'Activer', 'user-status', { id, style: item.active ? 'text-danger' : 'plain' });
  }
  return [...cells, `<details class="row-actions"><summary class="icon-button" title="Actions" aria-label="Actions pour ${html(item.name)}">${icon('dots')}</summary><div class="row-menu">${actions}</div></details>`];
}

routeActions['reset-admin'] = ({ dataset }) => {
  const filters = adminFilters[dataset.id];
  Object.assign(filters, { q: '', filter: '', status: '', page: 1 });
  render();
  document.querySelector('[name="q"]').focus();
};

routeActions['admin-delete'] = ({ dataset }) => {
  const { id, collection } = dataset;
  const item = record(collection, id);
  if (!item) return;
  const linked = collection === 'foods' && state.ingredients.some((ingredient) => ingredient.food === id)
    ? 'Cet aliment est associé à un ingrédient. Modifiez cette association avant de le supprimer.'
    : collection === 'ingredients' && state.recipes.some((recipe) => recipe.items.some((ingredient) => ingredient.ingredient === id))
      ? 'Cet ingrédient figure dans une recette. Retirez-le de la recette avant de le supprimer.' : '';
  if (linked) {
    modal('Suppression indisponible', `<p>${html(linked)}</p><div class="actions dialog-actions">${button('Fermer', 'close-dialog', { attrs: 'data-initial-focus' })}</div>`);
    return;
  }
  confirmAction('Supprimer « ' + item.name + ' » ?', collection === 'recipes'
    ? 'La recette sera retirée du catalogue, du planning et du journal.' : 'Cet élément sera retiré du catalogue.', () => {
    removeById(state[collection], id);
    if (collection === 'recipes') {
      state.plan = state.plan.filter((meal) => meal.recipe !== id);
      state.journal = state.journal.filter((meal) => meal.recipe !== id);
      delete state.comments[id];
    }
    render();
    toast('Élément supprimé.');
  }, 'Supprimer');
};

routeActions['recipe-status'] = ({ dataset }) => {
  const recipe = record('recipes', dataset.id);
  const label = recipe.published ? 'Dépublier' : 'Publier';
  confirmAction(label + ' cette recette ?', recipe.published ? 'La recette sera retirée du catalogue public.' : 'La recette sera visible dans le catalogue.', () => {
    recipe.published = !recipe.published;
    render();
    toast(recipe.published ? 'Recette publiée.' : 'Recette dépubliée.');
  }, label, false);
};

function foodForm(params, edit) {
  const info = adminLists.foods;
  const item = edit ? record('foods', params.get('id') || 'chicken') : { allergens: [] };
  if (!item) return missing('Retour aux aliments', adminPath + 'aliments.html');
  return `${heading(edit ? 'Modifier un aliment' : 'Ajouter un aliment', edit ? item.name : 'Renseignez un nouvel aliment de référence.')}
    <form class="stack form-page" data-form="food" data-id="${item.id || ''}" novalidate>
    <section class="panel stack">${sectionHead('Informations générales')}
    ${field('Nom de l’aliment', input('name', item.name, 'required maxlength="80"'))}
    ${field('Description', textarea('description', item.description, 'rows="3" maxlength="500"'))}</section>
    <section class="panel stack">${sectionHead('Valeurs nutritionnelles', 'Pour 100 g')}
      <div class="form-grid">${macroKeys.map((key, index) => field(macroNames[index] + (index ? ' (g)' : ' (kcal)'), numeric(key, item[key]))).join('')}</div>
      <fieldset><legend>Allergènes</legend>${checks('allergens', allergens, item.allergens)}</fieldset></section>
    <div class="actions">${submit('Enregistrer')}${link('Annuler', adminPath + info.path + '.html')}</div></form>`;
}

function ingredientForm(params, edit) {
  const item = edit ? record('ingredients', params.get('id') || 'chicken') : {};
  if (!item) return missing('Retour aux ingrédients', adminPath + 'ingredients.html');
  const foodOptions = adminChoiceOptions(state.foods);
  return `${heading(edit ? 'Modifier un ingrédient' : 'Ajouter un ingrédient', edit ? item.name : 'Choisissez l’aliment de référence et son unité de mesure.')}
    <form class="stack form-page" data-form="ingredient" data-id="${item.id || ''}" novalidate>
    <section class="panel stack">${sectionHead('Informations de l’ingrédient')}
      ${field('Nom de l’ingrédient', input('name', item.name, 'required maxlength="80"'))}
      ${field('Aliment associé', adminChoice('food', 'food-options', foodOptions, item.food, 'Rechercher un aliment'))}
      ${field('Unité de mesure', select('unit', units, item.unit, { placeholder: 'Choisir une unité', attrs: 'required' }))}</section>
    ${adminChoices('food-options', foodOptions)}
    <div class="actions">${submit('Enregistrer')}${link('Annuler', adminPath + 'ingredients.html')}</div></form>`;
}

function adminChoiceOptions(items) {
  const labels = new Set(items.map(({ name }) => name.toLocaleLowerCase()));
  const used = new Set();
  return items.map(({ id, name }) => {
    let label = name;
    if (used.has(label.toLocaleLowerCase())) {
      label = `${name} (${id})`;
      while (labels.has(label.toLocaleLowerCase()) || used.has(label.toLocaleLowerCase())) label += ` (${id})`;
    }
    used.add(label.toLocaleLowerCase());
    return { id, label };
  });
}

function adminChoice(name, list, options, selected, placeholder, attrs = '') {
  const value = options.find(({ id }) => id === selected)?.label;
  return input(name, value, `required list="${list}" autocomplete="off" placeholder="${placeholder}" ${attrs}`);
}

function adminChoices(list, options) {
  return `<datalist id="${list}" data-required-option>${options.map(({ id, label }) =>
    `<option value="${html(label)}" data-id="${html(id)}"></option>`).join('')}</datalist>`;
}

function saveRecord(collection, id, values, message) {
  const item = record(collection, id);
  if (item) Object.assign(item, values);
  else state[collection].unshift({ ...values, id: makeId() });
  if (!item) Object.assign(adminFilters[collection], { q: '', filter: '', status: '', page: 1 });
  go(adminPath + adminLists[collection].path + '.html');
  toast(message);
}

formActions.food = (form) => {
  const values = readForm(form);
  values.name = values.name.trim();
  for (const key of macroKeys) values[key] = +values[key];
  values.allergens = new FormData(form).getAll('allergens');
  saveRecord('foods', form.dataset.id, values, 'Aliment enregistré.');
};

formActions.ingredient = (form) => {
  const values = readForm(form);
  values.name = values.name.trim();
  values.food = selectedListOption(form.elements.food).dataset.id;
  saveRecord('ingredients', form.dataset.id, values, 'Ingrédient enregistré.');
};

function recipeItemRow(item = {}, options = []) {
  return `<div class="editable-row ingredient-row">${field('Ingrédient', adminChoice('ingredient', 'recipe-ingredient-options', options, item.ingredient,
    'Rechercher un ingrédient', 'data-input="recipe-ingredient"'))}
    ${field('Quantité', numeric('qty', item.qty, 0.1, 10000))}${field('Unité', select('unit', units, item.unit || 'g', { attrs: 'required' }))}
    ${iconButton('Retirer l’ingrédient', 'remove-recipe-row', 'trash')}</div>`;
}

function recipeStepRow(step = '') {
  return `<div class="editable-row step-row">${field('Instruction', textarea('step', step, 'required rows="2" maxlength="400" placeholder="Décrivez cette étape"'))}
    ${iconButton('Retirer cette instruction', 'remove-recipe-row', 'trash')}</div>`;
}

function recipeForm(params, edit) {
  const item = edit ? record('recipes', params.get('id') || 'couscous') : { items: [{}], steps: [''], servings: 2, published: false, kcal: 0, protein: 0, carbs: 0, fat: 0 };
  if (!item) return missing('Retour aux recettes', adminPath + 'recettes.html');
  const ingredientOptions = adminChoiceOptions(state.ingredients);
  return `${heading(edit ? 'Modifier une recette' : 'Créer une recette', edit ? item.name : 'Composez la fiche et choisissez son statut de publication.')}
    <form class="stack" data-form="recipe" data-id="${item.id || ''}" novalidate>
    <div class="detail-grid"><section class="panel stack">${sectionHead('Informations générales')}
      ${field('Nom de la recette', input('name', item.name, 'required maxlength="100"'))}
      ${field('Description', textarea('description', item.description, 'required rows="3" maxlength="500"'))}
      ${field('Catégorie', select('category', categories, item.category, { placeholder: 'Choisir une catégorie', attrs: 'required' }))}
      <div class="form-grid three-fields">${field('Préparation (min)', numeric('prep', item.prep, 0, 600, 1))}
        ${field('Cuisson (min)', numeric('cook', item.cook, 0, 600, 1))}${field('Portions', numeric('servings', item.servings, 1, 100, 1))}</div></section>
    <section class="panel stack">${sectionHead('Photo de la recette')}<div class="upload-preview" id="recipe-preview">${photo(item)}</div>
      ${field('Choisir une image', '<input type="file" name="image" accept="image/*" data-change="recipe-image">')}
      <p class="form-hint">L’image est visible pendant cette démonstration.</p></section></div>
    <section class="panel stack">${sectionHead('Ingrédients', 'Quantités pour le nombre de portions indiqué.', button('Ajouter un ingrédient', 'add-recipe-row', { symbol: 'plus', attrs: 'data-kind="ingredient"' }))}
      <div data-rows="ingredient" class="stack compact">${item.items.map((ingredient) => recipeItemRow(ingredient, ingredientOptions)).join('')}</div>
      ${adminChoices('recipe-ingredient-options', ingredientOptions)}
      <div class="alert"><strong>Allergènes des ingrédients</strong><p id="recipe-allergens" role="status">${html(recipeAllergens(item).join(', ') || 'Aucun allergène renseigné.')}</p></div></section>
    <section class="panel stack">${sectionHead('Préparation', 'Les instructions apparaissent dans l’ordre ci-dessous.', button('Ajouter une instruction', 'add-recipe-row', { symbol: 'plus', attrs: 'data-kind="step"' }))}
      <div data-rows="step" class="stack compact">${item.steps.map(recipeStepRow).join('')}</div></section>
    <section class="panel stack">${sectionHead('Résumé nutritionnel', 'Valeurs de démonstration par portion.')}
      <div class="form-grid four-fields">${macroKeys.map((key, index) => field(macroNames[index] + (index ? ' (g)' : ' (kcal)'), numeric(key, item[key]))).join('')}</div></section>
    <div class="panel between form-footer"><div><strong>Statut de publication</strong> ${publication(item)}</div>
      <div class="actions">${link('Annuler', adminPath + 'recettes.html')}
        <button class="button secondary" type="submit" name="intent" value="draft">Enregistrer le brouillon</button>
        ${submit('Publier', 'name="intent" value="publish"')}</div></div></form>`;
}

function updateRecipeAllergens(form) {
  const items = Array.from(form.querySelectorAll('[name="ingredient"]'), (control) => ({ ingredient: selectedListOption(control)?.dataset.id }));
  document.querySelector('#recipe-allergens').textContent = recipeAllergens({ items }).join(', ') || 'Aucun allergène renseigné.';
}

inputActions['recipe-ingredient'] = (control) => {
  const item = record('ingredients', selectedListOption(control)?.dataset.id);
  if (item) control.closest('.ingredient-row').querySelector('[name="unit"]').value = item.unit;
  updateRecipeAllergens(control.form);
};

changeActions['recipe-image'] = (control) => {
  const file = control.files[0];
  if (control.dataset.preview) URL.revokeObjectURL(control.dataset.preview);
  const old = record('recipes', control.form.dataset.id);
  const valid = !file || file.type.startsWith('image/');
  control.setCustomValidity(valid ? '' : 'Choisissez un fichier image.');
  control.dataset.preview = valid && file ? URL.createObjectURL(file) : '';
  document.querySelector('#recipe-preview').innerHTML = photo({ image: control.dataset.preview || old?.image });
  if (!valid) validateForm(control.form);
};

routeActions['add-recipe-row'] = (control) => {
  const kind = control.dataset.kind;
  const region = control.closest('form').querySelector('[data-rows="' + kind + '"]');
  region.insertAdjacentHTML('beforeend', kind === 'ingredient' ? recipeItemRow() : recipeStepRow());
  region.lastElementChild.querySelector('input, textarea').focus();
};

routeActions['remove-recipe-row'] = (control) => {
  const row = control.closest('.editable-row');
  const region = row.parentElement;
  const form = row.closest('form');
  if (region.children.length === 1) {
    toast('Gardez au moins une ligne dans cette section.');
    return;
  }
  const neighbor = row.nextElementSibling || row.previousElementSibling;
  row.remove();
  neighbor.querySelector('input, textarea').focus();
  if (region.dataset.rows === 'ingredient') updateRecipeAllergens(form);
};

formActions.recipe = (form, submitter) => {
  const data = new FormData(form);
  const values = {};
  for (const key of ['name','description','category']) values[key] = data.get(key).trim();
  for (const key of ['prep','cook','servings', ...macroKeys]) values[key] = +data.get(key);
  const quantities = data.getAll('qty');
  const selectedUnits = data.getAll('unit');
  values.items = Array.from(form.querySelectorAll('[name="ingredient"]'), (control, index) => ({
    ingredient: selectedListOption(control).dataset.id, qty: +quantities[index], unit: selectedUnits[index],
  }));
  values.steps = data.getAll('step').map((step) => step.trim());
  const oldImage = record('recipes', form.dataset.id)?.image;
  values.image = form.elements.image.dataset.preview || oldImage || '';
  if (oldImage?.startsWith('blob:') && oldImage !== values.image) URL.revokeObjectURL(oldImage);
  values.published = submitter?.value === 'publish';
  saveRecord('recipes', form.dataset.id, values, values.published ? 'Recette publiée.' : 'Brouillon enregistré.');
};

function userPage(params) {
  const user = record('users', params.get('id') || 'amira');
  if (!user) return missing('Retour aux utilisateurs', adminPath + 'utilisateurs.html');
  return `<div class="back-link">${link('Tous les utilisateurs', adminPath + 'utilisateurs.html', {}, 'plain', 'left')}</div>
    ${heading('Fiche utilisateur', 'Informations personnelles et accès au compte.')}
    <div class="detail-grid"><section class="panel stack"><div class="profile-heading">${avatar(user.name, 'avatar-large')}<div><h2>${html(user.name)}</h2><p>${html(user.email)}</p></div></div>
    <dl class="data-list"><div><dt>Adresse e-mail</dt><dd>${html(user.email)}</dd></div><div><dt>Date d’inscription</dt><dd>${dateLabel(user.date)}</dd></div><div><dt>Rôle attribué</dt><dd>${html(user.role)}</dd></div></dl></section>
    <section class="panel stack">${sectionHead('Accès au compte')}${userStatus(user)}<div class="actions">
    ${button(user.active ? 'Désactiver le compte' : 'Activer le compte', 'user-status', { id: user.id, style: user.active ? 'danger' : 'primary' })}</div></section></div>`;
}

routeActions['user-status'] = ({ dataset }) => {
  const user = record('users', dataset.id);
  const label = user.active ? 'Désactiver' : 'Activer';
  confirmAction(label + ' ce compte ?', 'Compte de ' + user.name + ' · ' + user.email, () => {
    user.active = !user.active;
    render();
    toast(user.active ? 'Compte activé.' : 'Compte désactivé.');
  }, label, user.active);
};
