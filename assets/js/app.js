const lifeNavigation = [
  ['Espace de travail', [
    ['index','Tableau de bord','dashboard'], ['recettes','Recettes','book'], ['planning','Planificateur','calendar'],
    ['journal','Journal alimentaire','journal'], ['courses','Listes de courses','basket'],
  ]],
  ['Personnel', [['objectifs','Objectifs nutritionnels','target'], ['profil','Mon profil','user']]],
];
const adminNavigation = [
  ['Espace de travail', [['index','Tableau de bord','dashboard']]],
  ['Gestion', [['aliments','Aliments','food'], ['ingredients','Ingrédients','layers'], ['recettes','Recettes','book'], ['utilisateurs','Utilisateurs','users']]],
];

const pages = {
  'index.html': ['Accueil', landing],
  'connexion.html': ['Connexion', () => authPage(false)],
  'inscription.html': ['Inscription', () => authPage(true)],
  [lifePath + 'index.html']: ['Tableau de bord', lifeDashboard, 'index'],
  [lifePath + 'recettes.html']: ['Recettes', cataloguePage, 'recettes'],
  [lifePath + 'recette.html']: ['Fiche recette', recipePage, 'recettes'],
  [lifePath + 'planning.html']: ['Planificateur', plannerPage, 'planning'],
  [lifePath + 'journal.html']: ['Journal alimentaire', journalPage, 'journal'],
  [lifePath + 'courses.html']: ['Listes de courses', listsPage, 'courses'],
  [lifePath + 'liste.html']: ['Liste de courses', listPage, 'courses'],
  [lifePath + 'objectifs.html']: ['Objectifs nutritionnels', goalsPage, 'objectifs'],
  [lifePath + 'profil.html']: ['Mon profil', profilePage, 'profil'],
  [adminPath + 'index.html']: ['Tableau de bord', adminDashboard, 'index'],
  [adminPath + 'aliments.html']: ['Aliments', () => adminList('foods'), 'aliments'],
  [adminPath + 'aliment-creer.html']: ['Ajouter un aliment', (params) => foodForm(params, false), 'aliments'],
  [adminPath + 'aliment-modifier.html']: ['Modifier un aliment', (params) => foodForm(params, true), 'aliments'],
  [adminPath + 'ingredients.html']: ['Ingrédients', () => adminList('ingredients'), 'ingredients'],
  [adminPath + 'ingredient-creer.html']: ['Ajouter un ingrédient', (params) => ingredientForm(params, false), 'ingredients'],
  [adminPath + 'ingredient-modifier.html']: ['Modifier un ingrédient', (params) => ingredientForm(params, true), 'ingredients'],
  [adminPath + 'recettes.html']: ['Recettes', () => adminList('recipes'), 'recettes'],
  [adminPath + 'recette-creer.html']: ['Créer une recette', (params) => recipeForm(params, false), 'recettes'],
  [adminPath + 'recette-modifier.html']: ['Modifier une recette', (params) => recipeForm(params, true), 'recettes'],
  [adminPath + 'utilisateurs.html']: ['Utilisateurs', () => adminList('users'), 'utilisateurs'],
  [adminPath + 'utilisateur.html']: ['Fiche utilisateur', userPage, 'utilisateurs'],
  [printPath + 'planning.html']: ['Planning à imprimer', printPlanning],
  [printPath + 'journal.html']: ['Journal à imprimer', printJournal],
  [printPath + 'courses.html']: ['Courses à imprimer', printShopping],
};

function localPath(target) {
  const relative = target.pathname.slice(root.pathname.length);
  return relative.endsWith('/') || !relative ? relative + 'index.html' : relative;
}

function readLocation() {
  const target = location.hash.startsWith('#/') ? new URL(location.hash.slice(2), root) : new URL(location.href);
  const path = localPath(target);
  return { path: Object.hasOwn(pages, path) ? path : 'index.html', params: target.searchParams };
}

let active = readLocation();
let renderedPath;
app.insertAdjacentHTML('afterend', '<dialog id="dialog" aria-labelledby="dialog-title"></dialog><div id="toast" class="toast" role="status" aria-live="polite"></div>');

function browserAddress(target) {
  return location.protocol === 'file:' ? '#/' + localPath(target) + target.search + target.hash : target.href;
}

function go(path, params = {}, destination) {
  const target = destination || new URL(url(path, params));
  const address = browserAddress(target);
  const changed = active.path !== localPath(target) || active.params.toString() !== target.searchParams.toString();
  if (changed) {
    history.pushState(null, '', address);
    active = readLocation();
  }
  render(changed);
}

function layout(body, title, section) {
  const admin = active.path.startsWith(adminPath) || (active.path === lifePath + 'recette.html' && active.params.get('from') === 'admin');
  const prefix = admin ? adminPath : lifePath;
  const name = admin ? 'NutriAdmin' : 'NutriLife';
  const nav = admin ? adminNavigation : lifeNavigation;
  const navSection = nav.flatMap(([, items]) => items).find(([slug]) => slug === section);
  const profileName = admin ? 'Sarra Mansouri' : state.profile.name;
  const crumbs = navSection && title !== navSection[1]
    ? `<a data-route href="${url(prefix + section + '.html')}">${navSection[1]}</a><span aria-hidden="true">/</span>` : '';
  return `<div class="app-frame ${admin ? 'admin-frame' : 'life-frame'}"><aside class="sidebar">
    <div class="sidebar-head">${brand(name, prefix + 'index.html')}${iconButton('Ouvrir le menu', 'mobile-menu', 'menu', 'aria-expanded="false" aria-controls="side-navigation"')}</div>
    <div class="sidebar-menu" id="side-navigation"><nav class="navigation" aria-label="Navigation ${name}">
    ${nav.map(([label, items]) => `<div class="nav-group"><p>${label}</p>${items.map(([slug, text, symbol]) => `<a data-route href="${url(prefix + slug + '.html')}"
      ${slug === section ? 'class="active" aria-current="' + (active.path === prefix + slug + '.html' ? 'page' : 'location') + '"' : ''}>${icon(symbol)}${text}</a>`).join('')}</div>`).join('')}
      <div class="nav-group logout"><a data-route href="${url('index.html')}">${icon('logout')}Déconnexion</a></div>
    </nav><div class="sidebar-bottom">
      <div class="workspace-switch"><a data-route href="${url(admin ? lifePath + 'index.html' : adminPath + 'index.html')}">${admin ? 'Ouvrir NutriLife' : 'Ouvrir NutriAdmin'}${icon('open')}</a></div>
      <a class="account-link" data-route href="${url(admin ? adminPath + 'utilisateur.html' : lifePath + 'profil.html', admin ? { id: 'sarra' } : {})}">${avatar(profileName)}<span><strong>${html(profileName)}</strong><small>${admin ? 'Administration' : 'Mon profil'}</small></span>${icon('right')}</a>
    </div></div></aside>
    <div class="workspace"><header class="topbar"><nav class="breadcrumb" aria-label="Fil d’Ariane"><a data-route href="${url(prefix + 'index.html')}">${name}</a><span aria-hidden="true">/</span>${crumbs}<strong aria-current="page">${title}</strong></nav>
    <div class="topbar-account"><span class="demo-label"><i></i>Données de démo</span><a data-route href="${url(admin ? adminPath + 'utilisateur.html' : lifePath + 'profil.html', admin ? { id: 'sarra' } : {})}" aria-label="Profil de ${html(profileName)}">${avatar(profileName)}</a></div></header>
    <main class="content" id="main">${body}</main></div></div>`;
}

function render(navigate = false) {
  const [title, view, section] = pages[active.path];
  const isPrint = active.path.startsWith(printPath);
  const isWorkspace = active.path.startsWith(lifePath) || active.path.startsWith(adminPath);
  const previousPath = renderedPath;
  renderedPath = active.path;
  document.title = title + ' · NutriFlow';
  document.body.classList.toggle('print-page', isPrint);
  const body = view(active.params);
  const skip = isPrint ? '' : '<a class="skip-link" href="#main" data-action="skip">Aller au contenu</a>';
  if (navigate && document.querySelector('#dialog').open) closeModal();
  const focused = document.activeElement;
  const action = focused?.dataset?.action;
  const id = focused?.dataset?.id;
  app.innerHTML = skip + (isWorkspace ? layout(body, title, section) : body);

  if ([lifePath + 'planning.html', lifePath + 'index.html'].includes(active.path)) revealPlannerDay();

  if (navigate) {
    if (previousPath !== active.path) window.scrollTo(0, 0);
    app.querySelector('h1')?.focus({ preventScroll: true });
  } else if (action) {
    const replacement = [...app.querySelectorAll('[data-action]')].find((element) => element.dataset.action === action && element.dataset.id === id);
    replacement?.focus({ preventScroll: true });
  }

  if (active.path === lifePath + 'journal.html' && active.params.has('add')) {
    active.params.delete('add');
    history.replaceState(null, '', browserAddress(new URL(url(active.path, Object.fromEntries(active.params)))));
    openMeal({ kind: 'journal', date: validDate(active.params.get('date')) });
  }
}

routeActions.skip = () => {
  const main = document.querySelector('#main');
  main.tabIndex = -1;
  main.focus();
};

routeActions['mobile-menu'] = (control) => {
  const menu = document.querySelector('#side-navigation');
  const open = menu.classList.toggle('open');
  control.setAttribute('aria-expanded', String(open));
  control.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
};

function updateResults(target) {
  document.querySelector('#' + target + '-results').innerHTML = target === 'catalogue' ? catalogueResults() : adminResults(target);
}

routeActions.page = ({ dataset }) => {
  const filters = dataset.target === 'catalogue' ? catalogue : adminFilters[dataset.target];
  filters.page = +dataset.id;
  updateResults(dataset.target);
  document.querySelector('[data-action="page"][aria-current="page"]')?.focus({ preventScroll: true });
};

routeActions['close-dialog'] = closeModal;

function updateFilter(control) {
  const target = control.closest('[data-filter]')?.dataset.filter;
  if (!target || !control.name) return;
  const filters = target === 'catalogue' ? catalogue : adminFilters[target];
  filters[control.name] = control.type === 'checkbox' ? control.checked : control.value;
  filters.page = 1;
  updateResults(target);
}

document.addEventListener('click', (event) => {
  const control = event.target.closest('[data-action]');
  if (control && routeActions[control.dataset.action]) {
    event.preventDefault();
    routeActions[control.dataset.action](control);
    return;
  }
  const linkElement = event.target.closest('a[data-route]');
  if (linkElement && event.button === 0 && !event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    go(null, null, new URL(linkElement.href));
    return;
  }
  if (!event.target.closest('.row-actions')) {
    document.querySelectorAll('.row-actions[open]').forEach((menu) => { menu.open = false; });
  }
});

document.addEventListener('input', ({ target }) => {
  if (target.matches('input[type="search"]')) updateFilter(target);
  if (target.validity?.customError && ['text','textarea','search'].includes(target.type)) target.setCustomValidity('');
  if (target.form?.elements.confirmation && ['password','confirmation'].includes(target.name)) validateCredentials(target.form);
  if (target.dataset.input) inputActions[target.dataset.input]?.(target);
});

document.addEventListener('change', ({ target }) => {
  if (!target.matches('input[type="search"]')) updateFilter(target);
  if (target.dataset.change) changeActions[target.dataset.change]?.(target);
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  const action = formActions[form.dataset.form];
  if (!action) return;
  event.preventDefault();
  if (validateForm(form)) action(form, event.submitter);
});

document.querySelector('#dialog').addEventListener('close', () => {
  if (dialogOrigin?.isConnected) dialogOrigin.focus({ preventScroll: true });
  else if (document.activeElement === document.body) app.querySelector('h1')?.focus({ preventScroll: true });
  dialogAfterClose?.();
  dialogAfterClose = undefined;
});

window.addEventListener('popstate', () => {
  active = readLocation();
  render(true);
});

render();
