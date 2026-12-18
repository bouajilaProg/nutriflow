const adminFilters = {
  foods: { q: '', filter: '', unit: '', page: 1 },
  recipes: { q: '', filter: '', status: '', page: 1 },
  users: { q: '', filter: '', status: '', page: 1 },
};

const adminLists = {
  foods: { path: 'aliments', title: 'Aliments', subtitle: 'Gérez les aliments utilisés dans les recettes, leurs unités et leurs valeurs pour 100 g.',
    item: 'aliment', create: 'Ajouter un aliment', icon: 'food', filter: 'Allergène', filters: [['none', 'Sans allergène renseigné'], ...allergens],
    columns: ['Nom','Unité par défaut','Calories','Protéines','Glucides','Lipides','Allergènes','Actions'] },
  recipes: { path: 'recettes', title: 'Recettes', subtitle: 'Modifiez le catalogue et gérez les publications.',
    item: 'recette', create: 'Créer une recette', icon: 'book', filter: 'Catégorie', filters: categories,
    statuses: [['published','Publiées'],['draft','Brouillons']], cardMedia: true,
    columns: ['Image','Nom','Calories','Préparation','Publication','Actions'] },
  users: { path: 'utilisateurs', title: 'Utilisateurs', subtitle: 'Consultez les profils, rôles et états des comptes.',
    icon: 'users', filter: 'Rôle', filters: ['Membre','Administrateur'], statuses: [['active','Actifs'],['inactive','Inactifs']], cardMedia: true,
    columns: ['Avatar','Nom','E-mail','Rôle','Inscription','État du compte','Actions'] },
};

const publication = (recipe) => badge(recipe.published ? 'Publiée' : 'Brouillon', recipe.published ? 'green' : 'neutral');
const userStatus = (user) => badge(user.active ? 'Actif' : 'Inactif', user.active ? 'green' : 'warning');

function adminDashboard() {
  const registrations = Array.from({ length: 7 }, (_, index) => {
    const day = shiftDate(today, index - 6);
    return [dateLabel(day, { weekday: 'short' }), state.users.filter((user) => user.date === day).length];
  });
  return `${heading('Tableau de bord', 'Suivez le catalogue et l’activité des comptes NutriAdmin.')}
    <div class="stats-grid">${Object.entries(adminLists).map(([key, info]) => `<a class="panel stat-card" data-route href="${url(adminPath + info.path + '.html')}"><div class="between"><span class="tile-icon">${icon(info.icon)}</span>${icon('open')}</div><strong>${state[key].length}</strong><span>${info.title}</span></a>`).join('')}</div>
    <section class="panel spaced">${sectionHead('Inscriptions récentes', 'Comptes créés ces sept derniers jours')}${chart(registrations, 'green-chart', 'Inscriptions par jour', Math.max(3, ...registrations.map(([, count]) => count)))}</section>`;
}

function adminList(collection) {
  const info = adminLists[collection];
  const filters = adminFilters[collection];
  const create = info.create ? `<a class="button primary admin-create-link" data-route href="${url(adminPath + info.item + '-creer.html')}" aria-label="${html(info.create)}">${icon('plus')}<span>${html(info.create)}</span></a>` : '';
  return `${heading(info.title, info.subtitle, create)}
    <div class="panel filter-bar" data-filter="${collection}">
      ${field('Rechercher', input('q', filters.q, 'type="search" placeholder="Rechercher par nom"'))}
      ${field(info.filter, select('filter', info.filters, filters.filter, { placeholder: 'Tous' }))}
      ${collection === 'foods' ? field('Unité par défaut', select('unit', units, filters.unit, { placeholder: 'Toutes les unités' })) : ''}
      ${info.statuses ? field('Statut', select('status', info.statuses, filters.status, { placeholder: 'Tous les statuts' })) : ''}
    </div><section class="panel spaced" id="${collection}-results" aria-label="${info.title}">${adminResults(collection)}</section>`;
}

function adminResults(collection) {
  const { q, filter, status, unit, page } = adminFilters[collection];
  const info = adminLists[collection];
  const query = q.trim().toLocaleLowerCase();
  const matches = state[collection].filter((item) => {
    if (!(item.name + ' ' + (item.email || '')).toLocaleLowerCase().includes(query)) return false;
    if (collection === 'foods') return (!unit || item.unit === unit) && (!filter || (filter === 'none' ? !item.allergens.length : item.allergens.includes(filter)));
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
    cells = [name, html(item.unit), ...macroKeys.map((key, index) => metric(item[key], index)), html(item.allergens.join(', ') || '—')];
  } else if (collection === 'recipes') {
    cells = [photo(item, 'thumb'), name, metric(item.kcal, 0), item.prep + ' min', publication(item)];
    actions = link('Voir', lifePath + 'recette.html', { id, from: 'admin' }, 'plain', 'open') + editable +
      button(item.published ? 'Dépublier' : 'Publier', 'recipe-status', { id, style: 'plain' }) + remove;
  } else {
    cells = [avatar(item.name), name, html(item.email), html(item.role), dateLabel(item.date), userStatus(item)];
    actions = link('Voir', adminPath + 'utilisateur.html', { id }, 'plain', 'open') +
      button(item.active ? 'Désactiver' : 'Activer', 'user-status', { id, style: item.active ? 'text-danger' : 'plain' });
  }
  const actionLabel = collection === 'users' ? `${item.name} (${item.email})` : item.name;
  return [...cells, `<details class="row-actions"><summary class="icon-button" title="Actions" aria-label="Actions pour ${html(actionLabel)}">${icon('dots')}</summary><div class="row-menu">${actions}</div></details>`];
}

routeActions['reset-admin'] = ({ dataset }) => {
  const filters = adminFilters[dataset.id];
  Object.assign(filters, { q: '', filter: '', status: '', unit: '', page: 1 });
  render();
  document.querySelector('[name="q"]').focus();
};

routeActions['admin-delete'] = ({ dataset }) => {
  const { id, collection } = dataset;
  const item = record(collection, id);
  if (!item) return;
  if (collection === 'foods' && state.recipes.some((recipe) => recipe.items.some(({ ingredient }) => ingredient === id))) {
    modal('Suppression indisponible', `<p>Cet aliment figure dans une recette. Retirez-le de la recette avant de le supprimer.</p><div class="actions dialog-actions">${button('Fermer', 'close-dialog', { attrs: 'data-initial-focus' })}</div>`);
    return;
  }
  confirmAction('Supprimer « ' + item.name + ' » ?', collection === 'recipes'
    ? 'La recette sera retirée du catalogue, du planning et du journal.' : 'Cet élément sera retiré du catalogue.', () => {
    removeById(state[collection], id);
    if (collection === 'recipes' && !workspaceSession) {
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
  if (!item) return missing('Aliment introuvable', 'On a fouillé le garde-manger. Cet aliment est introuvable.', 'Retour aux aliments', adminPath + 'aliments.html');
  return `${heading(edit ? 'Modifier un aliment' : 'Ajouter un aliment', edit ? item.name : 'Renseignez un nouvel aliment de référence.')}
    <form class="stack form-page" data-form="food" data-id="${item.id || ''}" novalidate>
    <section class="panel stack${edit ? '' : ' admin-create-panel'}">${sectionHead('Informations générales')}
    ${field('Nom de l’aliment', input('name', item.name, 'required maxlength="80"'))}
    ${field('Unité par défaut dans les recettes', select('unit', units, item.unit || 'g', { attrs: 'required data-change="recipe-nutrition"' }))}
    ${field('Description', textarea('description', item.description, 'rows="3" maxlength="500"'))}
    <div class="form-grid">
      ${field('Poids d’une pièce (g)', input('gramsPerPiece', item.gramsPerPiece, 'type="number" inputmode="decimal" min="0.001" max="10000" step="any"'))}
      ${field('Poids d’un millilitre (g)', input('gramsPerMl', item.gramsPerMl, 'type="number" inputmode="decimal" min="0.001" max="10000" step="any"'))}
    </div><p class="form-hint">Renseignez ces poids si l’aliment se mesure en pièces, en millilitres ou à la cuillère.</p></section>
    <section class="panel stack">${sectionHead('Valeurs nutritionnelles', 'Pour 100 g')}
      <div class="form-grid">${macroKeys.map((key, index) => field(macroNames[index] + (index ? ' (g)' : ' (kcal)'), numeric(key, item[key]))).join('')}</div>
      <fieldset><legend>Allergènes</legend>${checks('allergens', allergens, item.allergens)}</fieldset></section>
    <div class="actions">${submit('Enregistrer')}${link('Annuler', adminPath + info.path + '.html')}</div></form>`;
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
  if (collection === 'foods' || collection === 'recipes') recalculateRecipeNutrition();
  if (!item) Object.assign(adminFilters[collection], { q: '', filter: '', status: '', unit: '', page: 1 });
  go(adminPath + adminLists[collection].path + '.html');
  toast(message);
}

formActions.food = (form) => {
  const values = readForm(form);
  values.name = values.name.trim();
  for (const key of macroKeys) values[key] = +values[key];
  for (const key of ['gramsPerPiece', 'gramsPerMl']) values[key] = values[key] === '' ? null : +values[key];
  values.allergens = new FormData(form).getAll('allergens');
  saveRecord('foods', form.dataset.id, values, 'Aliment enregistré.');
};

function recipeItemRow(item = {}, options = []) {
  return `<div class="editable-row ingredient-row">${field('Ingrédient', adminChoice('ingredient', 'recipe-ingredient-options', options, item.ingredient,
    'Rechercher un ingrédient', 'data-input="recipe-ingredient"'))}
    ${field('Quantité', numeric('qty', item.qty, 0.1, 10000, 'any', 'data-input="recipe-nutrition"'))}${field('Unité', select('unit', units, item.unit || 'g', { attrs: 'required data-change="recipe-nutrition"' }))}
    ${iconButton('Retirer l’ingrédient', 'remove-recipe-row', 'trash')}</div>`;
}

function recipeStepRow(step = '') {
  return `<div class="editable-row step-row">${field('Instruction', textarea('step', step, 'required rows="2" maxlength="400" placeholder="Décrivez cette étape"'))}
    ${iconButton('Retirer cette instruction', 'remove-recipe-row', 'trash')}</div>`;
}

function recipeForm(params, edit) {
  const item = edit ? record('recipes', params.get('id') || 'couscous') : { items: [{}], steps: [''], servings: 2, published: false, kcal: 0, protein: 0, carbs: 0, fat: 0 };
  if (!item) return missing('Recette introuvable', 'Cette recette a disparu du menu.', 'Retour aux recettes', adminPath + 'recettes.html');
  const ingredientOptions = adminChoiceOptions(state.foods);
  return `${heading(edit ? 'Modifier une recette' : 'Créer une recette', edit ? item.name : 'Composez la fiche et choisissez son statut de publication.')}
    <form class="stack" data-form="recipe" data-id="${item.id || ''}" novalidate>
    <div class="detail-grid"><section class="panel stack${edit ? '' : ' admin-create-panel'}">${sectionHead('Informations générales')}
      ${field('Nom de la recette', input('name', item.name, 'required maxlength="100"'))}
      ${field('Description', textarea('description', item.description, 'required rows="3" maxlength="500"'))}
      ${field('Catégorie', select('category', categories, item.category, { placeholder: 'Choisir une catégorie', attrs: 'required' }))}
      <div class="form-grid three-fields">${field('Préparation (min)', numeric('prep', item.prep, 0, 600, 1))}
        ${field('Cuisson (min)', numeric('cook', item.cook, 0, 600, 1))}${field('Portions', numeric('servings', item.servings, 1, 100, 1, 'data-input="recipe-nutrition"'))}</div></section>
    <section class="panel stack">${sectionHead('Photo de la recette')}<div class="upload-preview" id="recipe-preview">${photo(item)}</div>
      ${field('Choisir une image', '<input type="file" name="image" accept="image/*" data-change="recipe-image">')}
      <p class="form-hint">L’image est visible pendant cette démonstration.</p></section></div>
    <section class="panel stack">${sectionHead('Ingrédients', 'Quantités pour le nombre de portions indiqué.', button('Ajouter un ingrédient', 'add-recipe-row', { symbol: 'plus', attrs: 'data-kind="ingredient"' }))}
      <div data-rows="ingredient" class="stack compact">${item.items.map((ingredient) => recipeItemRow(ingredient, ingredientOptions)).join('')}</div>
      ${adminChoices('recipe-ingredient-options', ingredientOptions)}
      <div class="alert"><strong>Allergènes des ingrédients</strong><p id="recipe-allergens" role="status">${html(recipeAllergens(item).join(', ') || 'Aucun allergène renseigné.')}</p></div></section>
    <section class="panel stack">${sectionHead('Préparation', 'Les instructions apparaissent dans l’ordre ci-dessous.', button('Ajouter une instruction', 'add-recipe-row', { symbol: 'plus', attrs: 'data-kind="step"' }))}
      <div data-rows="step" class="stack compact">${item.steps.map(recipeStepRow).join('')}</div></section>
    <section class="panel stack">${sectionHead('Nutrition par portion')}
      <div id="recipe-nutrition-preview" aria-live="polite">${recipeNutritionPreview(item)}</div></section>
    <div class="panel between form-footer"><div><strong>Statut de publication</strong> ${publication(item)}</div>
      <div class="actions">${link('Annuler', adminPath + 'recettes.html')}
        <button class="button secondary" type="submit" name="intent" value="draft">Enregistrer le brouillon</button>
        ${submit('Publier', 'name="intent" value="publish"')}</div></div></form>`;
}

function recipeIngredients(form) {
  return Array.from(form.querySelectorAll('.ingredient-row'), (row) => ({
    ingredient: selectedListOption(row.querySelector('[name="ingredient"]'))?.dataset.id,
    qty: Number(row.querySelector('[name="qty"]').value),
    unit: row.querySelector('[name="unit"]').value,
  }));
}

function recipeNutritionPreview(recipe) {
  const values = calculateRecipeNutrition(recipe);
  return values ? nutrition(values) : '<p class="form-hint">Renseignez les portions, les ingrédients et leurs quantités. Les mesures en pièces ou en volume nécessitent un poids de référence.</p>';
}

function refreshRecipeNutrition(form) {
  const items = recipeIngredients(form);
  form.querySelector('#recipe-allergens').textContent = recipeAllergens({ items }).join(', ') || 'Aucun allergène renseigné.';
  form.querySelector('#recipe-nutrition-preview').innerHTML = recipeNutritionPreview({ items, servings: Number(form.elements.servings.value) });
}

inputActions['recipe-nutrition'] = (control) => refreshRecipeNutrition(control.form);
changeActions['recipe-nutrition'] = inputActions['recipe-nutrition'];

inputActions['recipe-ingredient'] = (control) => {
  const item = record('foods', selectedListOption(control)?.dataset.id);
  if (item) control.closest('.ingredient-row').querySelector('[name="unit"]').value = item.unit;
  refreshRecipeNutrition(control.form);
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
  if (kind === 'ingredient') refreshRecipeNutrition(control.closest('form'));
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
  if (region.dataset.rows === 'ingredient') refreshRecipeNutrition(form);
};

formActions.recipe = async (form, submitter) => {
  if (form.dataset.saving) return;
  const data = new FormData(form);
  const values = {};
  for (const key of ['name','description','category']) values[key] = data.get(key).trim();
  for (const key of ['prep','cook','servings']) values[key] = +data.get(key);
  values.items = recipeIngredients(form);
  values.steps = data.getAll('step').map((step) => step.trim());
  const imageInput = form.elements.image;
  const image = imageInput.files[0];
  values.image = record('recipes', form.dataset.id)?.image || '';
  if (image) {
    form.dataset.saving = 'true';
    try {
      values.image = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reader.onabort = reject;
        reader.readAsDataURL(image);
      });
    } catch {
      if (form.isConnected) toast('Impossible de lire cette image.');
      return;
    } finally {
      delete form.dataset.saving;
    }
    if (!form.isConnected || imageInput.files[0] !== image) return;
    URL.revokeObjectURL(imageInput.dataset.preview);
  }
  values.published = submitter?.value === 'publish';
  saveRecord('recipes', form.dataset.id, values, values.published ? 'Recette publiée.' : 'Brouillon enregistré.');
};

function userPage(params) {
  const user = record('users', params.get('id') || (workspaceSession ? String(workspaceSession.id) : 'amira'));
  if (!user) return missing('Compte introuvable', 'Ce compte est introuvable.', 'Retour aux utilisateurs', adminPath + 'utilisateurs.html');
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
  confirmAction(label + ' ce compte ?', 'Compte de ' + user.name + ' · ' + user.email, async () => {
    if (workspaceSession) {
      const response = await fetch(root + 'api/admin/users/' + user.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': workspaceSession.token },
        body: JSON.stringify({ active: !user.active }),
      });
      if (!response.ok) {
        toast((await response.json()).error || 'Impossible de modifier le compte.');
        return;
      }
    }
    user.active = !user.active;
    render();
    toast(user.active ? 'Compte activé.' : 'Compte désactivé.');
  }, label, user.active);
};
