const lifeNavigation = [
  ['Espace de travail', [
    ['index','Tableau de bord','dashboard','Accueil'], ['recettes','Recettes','book'], ['planning','Planificateur','calendar','Planning'],
    ['journal','Journal alimentaire','journal','Journal'], ['courses','Listes de courses','basket','Courses'],
  ]],
  ['Personnel', [['objectifs','Objectifs nutritionnels','target'], ['profil','Mon profil','user']]],
];
const adminNavigation = [
  ['Espace de travail', [['index','Tableau de bord','dashboard','Accueil']]],
  ['Gestion', [['aliments','Aliments','food'], ['recettes','Recettes','book'], ['utilisateurs','Utilisateurs','users']]],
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
  [adminPath + 'ingredients.html']: ['Aliments', () => adminList('foods'), 'aliments'],
  [adminPath + 'ingredient-creer.html']: ['Ajouter un aliment', (params) => foodForm(params, false), 'aliments'],
  [adminPath + 'ingredient-modifier.html']: ['Modifier un aliment', (params) => foodForm(params, true), 'aliments'],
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

const workspaceSession = typeof workspaceData === 'undefined' ? null : backendSession;

let active = readLocation();
let renderedPath;
let keepDemoSession = false;
const demoSessionKey = 'nutriflow:demo:v1:' + root.pathname;
const mobileCreate = matchMedia('screen and (width < 768px)');
app.insertAdjacentHTML('afterend', '<dialog id="dialog" aria-labelledby="dialog-title"></dialog><div id="toast" class="toast" role="status" aria-live="polite"></div>');

function saveDemoSession() {
  const lists = state.lists.map((list) => list.excluded ? { ...list, excluded: [...list.excluded] } : list);
  try {
    sessionStorage.setItem(demoSessionKey, JSON.stringify({
      state: { ...state, lists }, sequence, catalogue, adminFilters, servings: [...servingSelections],
    }));
    keepDemoSession = true;
    return true;
  } catch {
    return false;
  }
}

function restoreDemoSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(demoSessionKey));
    if (!saved) return false;
    for (const list of saved.state.lists) {
      if (list.excluded) list.excluded = new Set(list.excluded);
    }
    Object.assign(state, saved.state);
    sequence = saved.sequence;
    Object.assign(catalogue, saved.catalogue);
    Object.assign(adminFilters, saved.adminFilters);
    servingSelections.clear();
    for (const [id, portions] of saved.servings) servingSelections.set(id, portions);
    keepDemoSession = true;
    return true;
  } catch {
    return false;
  }
}

function prepareCreateNavigation() {
  if (location.protocol === 'file:' || !workspaceSession && !saveDemoSession()) return false;
  if (!document.querySelector('#admin-create-transition')) {
    const style = document.createElement('style');
    style.id = 'admin-create-transition';
    style.media = 'screen and (width < 768px) and (prefers-reduced-motion: no-preference)';
    style.textContent = '@view-transition { navigation: auto; }';
    document.head.append(style);
  }
  return true;
}

function browserAddress(target) {
  return location.protocol === 'file:' ? '#/' + localPath(target) + target.search + target.hash : target.href;
}

function go(path, params = {}, destination) {
  const target = destination || new URL(url(path, params));
  const targetPath = localPath(target);
  const adminTarget = targetPath.startsWith(adminPath) ||
    (targetPath === lifePath + 'recette.html' && target.searchParams.get('from') === 'admin' && workspaceSession?.administrator);
  const sameWorkspace = (targetPath.startsWith(lifePath) || targetPath.startsWith(adminPath)) &&
    (adminTarget ? workspaceSession?.area === 'admin' : workspaceSession?.area === 'life');
  if (workspaceSession && !sameWorkspace) {
    workspacePending.then(() => location.assign(target));
    return;
  }
  const address = browserAddress(target);
  const changed = active.path !== localPath(target) || active.params.toString() !== target.searchParams.toString();
  if (changed) {
    history.pushState(null, '', address);
    active = readLocation();
  }
  render(changed);
}

function layout(body, title, section) {
  const admin = active.path.startsWith(adminPath) || (active.path === lifePath + 'recette.html' && active.params.get('from') === 'admin' && (!workspaceSession || workspaceSession.administrator));
  const prefix = admin ? adminPath : lifePath;
  const name = admin ? 'NutriAdmin' : 'NutriLife';
  const nav = admin ? adminNavigation : lifeNavigation;
  const navSection = nav.flatMap(([, items]) => items).find(([slug]) => slug === section);
  const profileName = workspaceSession ? state.profile.name : admin ? record('users', 'sarra').name : state.profile.name;
  const logout = workspaceSession
    ? `<form action="${html(workspaceSession.logout)}" method="post"><input type="hidden" name="_csrf_token" value="${html(workspaceSession.logoutToken)}"><button class="button plain" type="submit">${icon('logout')}Déconnexion</button></form>`
    : `<a data-route href="${url('index.html')}">${icon('logout')}Déconnexion</a>`;
  const profileUrl = url(admin ? adminPath + 'utilisateur.html' : lifePath + 'profil.html', admin ? { id: workspaceSession?.id || 'sarra' } : {});
  const switchUrl = url(admin ? lifePath + 'index.html' : adminPath + 'index.html');
  const switchLabel = admin ? 'Ouvrir NutriLife' : 'Ouvrir NutriAdmin';
  const crumbs = navSection && title !== navSection[1]
    ? `<a data-route href="${url(prefix + section + '.html')}">${navSection[1]}</a><span aria-hidden="true">/</span>` : '';
  return `<div class="app-frame ${admin ? 'admin-frame' : 'life-frame'}"><aside class="sidebar">
    <div class="sidebar-head">${brand(name, prefix + 'index.html')}
      <details class="mobile-profile"><summary class="icon-button" aria-label="Menu du profil de ${html(profileName)}">${avatar(profileName)}</summary>
        <div class="mobile-profile-links"><strong>${html(profileName)}</strong>
          <a data-route href="${profileUrl}">${icon('user')}Mon profil</a>
          ${admin ? '' : `<a data-route href="${url(lifePath + 'objectifs.html')}">${icon('target')}Objectifs nutritionnels</a>`}
          <a data-route href="${switchUrl}">${icon('open')}${switchLabel}</a>
          ${logout}
        </div>
      </details></div>
    <div class="sidebar-menu" id="side-navigation"><nav class="navigation" aria-label="Navigation ${name}">
    ${nav.map(([label, items]) => `<div class="nav-group${label === 'Personnel' ? ' nav-personal' : ''}"><p>${label}</p>${items.map(([slug, text, symbol, short]) => `<a data-route href="${url(prefix + slug + '.html')}"
      ${slug === section ? 'class="active" aria-current="' + (active.path === prefix + slug + '.html' ? 'page' : 'location') + '"' : ''}>${icon(symbol)}${short ? `<span class="nav-full-label">${text}</span><span class="nav-short-label">${short}</span>` : text}</a>`).join('')}</div>`).join('')}
      <div class="nav-group logout">${logout}</div>
    </nav><div class="sidebar-bottom">
      <div class="workspace-switch"><a data-route href="${switchUrl}">${switchLabel}${icon('open')}</a></div>
      <a class="account-link" data-route href="${profileUrl}">${avatar(profileName)}<span><strong>${html(profileName)}</strong><small>${admin ? 'Administration' : 'Mon profil'}</small></span>${icon('right')}</a>
    </div></div></aside>
    <div class="workspace"><header class="topbar"><nav class="breadcrumb" aria-label="Fil d’Ariane"><a data-route href="${url(prefix + 'index.html')}">${name}</a><span aria-hidden="true">/</span>${crumbs}<strong aria-current="page">${title}</strong></nav>
    <div class="topbar-account"><span class="demo-label"><i></i>Données de démo</span><a data-route href="${profileUrl}" aria-label="Profil de ${html(profileName)}">${avatar(profileName)}</a></div></header>
    <main class="content" id="main">${body}</main></div></div>`;
}

function renderWorkspaceFrame(body, title, section) {
  document.querySelector('#main').innerHTML = body;
  document.querySelector('#workspace-title').textContent = title;
  for (const item of document.querySelectorAll('.navigation [data-section]')) {
    const current = item.dataset.section === section;
    item.classList.toggle('active', current);
    if (current) item.setAttribute('aria-current', localPath(new URL(item.href)) === active.path ? 'page' : 'location');
    else item.removeAttribute('aria-current');
  }
  const name = state.profile.name;
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('fr');
  document.querySelectorAll('.workspace-avatar').forEach((item) => { item.textContent = initials; });
  document.querySelectorAll('.workspace-name').forEach((item) => { item.textContent = name; });
  document.querySelectorAll('[data-icon]').forEach((item) => { item.outerHTML = icon(item.dataset.icon); });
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
  if (workspaceSession && isWorkspace && document.querySelector('#workspace-title')) {
    renderWorkspaceFrame(body, title, section);
  } else {
    app.innerHTML = skip + (isWorkspace ? layout(body, title, section) : body);
  }

  revealPlannerDay();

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
  const profile = document.querySelector('.mobile-profile[open]');
  if (profile && !profile.contains(event.target)) profile.open = false;
  const control = event.target.closest('[data-action]');
  if (control && routeActions[control.dataset.action]) {
    event.preventDefault();
    const action = routeActions[control.dataset.action];
    if (workspaceSession) workspaceAction(action, control);
    else action(control);
    return;
  }
  const linkElement = event.target.closest('a[data-route]');
  if (linkElement && event.button === 0 && !event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
    if (linkElement.matches('.admin-create-link') && mobileCreate.matches && prepareCreateNavigation()) {
      if (!workspaceSession) return;
      event.preventDefault();
      workspacePending.then(() => location.assign(linkElement.href));
      return;
    }
    event.preventDefault();
    go(null, null, new URL(linkElement.href));
    return;
  }
  if (!event.target.closest('.row-actions')) {
    document.querySelectorAll('.row-actions[open]').forEach((menu) => { menu.open = false; });
  }
});

document.addEventListener('keydown', (event) => {
  const profile = event.target.closest('.mobile-profile[open]');
  if (profile && event.key === 'Escape') {
    profile.open = false;
    profile.querySelector('summary').focus();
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
  const action = changeActions[target.dataset.change];
  if (action) {
    if (workspaceSession) workspaceAction(action, target);
    else action(target);
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  const action = formActions[form.dataset.form];
  if (!action) return;
  event.preventDefault();
  if (!validateForm(form)) return;
  if (workspaceSession) workspaceAction(action, form, event.submitter);
  else action(form, event.submitter);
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

window.addEventListener('pagehide', () => {
  if (keepDemoSession) saveDemoSession();
});

window.addEventListener('pageshow', ({ persisted }) => {
  if (persisted && restoreDemoSession()) {
    active = readLocation();
    render();
  }
});

if (workspaceSession) {
  hydrateWorkspace();
} else if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  try { sessionStorage.removeItem(demoSessionKey); } catch { /* Storage may be unavailable. */ }
} else {
  restoreDemoSession();
}
render();
