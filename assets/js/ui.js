const root = new URL('../../', document.currentScript.src);
const app = document.querySelector('#app');
const lifePath = 'nutrilife/';
const adminPath = 'nutriadmin/';
const printPath = 'impression/';
const icons = {
  leaf: '<path d="M12 21V11m0 5C6 16 3 12 3 6c6 0 9 4 9 10Zm0-4c0-5 3-8 9-8 0 6-3 9-9 9"/>',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v18H6a2 2 0 1 1 0-4h14M8 7h8m-8 4h5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h2"/>',
  journal: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6m-6 4h6m-6 4h3"/>',
  basket: '<path d="M4 9h16l-1.2 10H5.2L4 9Zm4 0 4-6 4 6M9 12v4m6-4v4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  flame: '<path d="M12 22a7 7 0 0 0 7-7c0-3-1.5-5-4-7 0 3-1 4-2 4 0-5-2-8-4-10 0 4-4 8-4 13a7 7 0 0 0 7 7Z"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  drop: '<path d="M12 2c-3 5-7 8-7 13a7 7 0 0 0 14 0c0-5-4-8-7-13Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
  food: '<path d="M12 6c-3-4-8-1-8 4 0 6 4 11 7 9l1-.5 1 .5c3 2 7-3 7-9 0-5-5-8-8-4Zm0 0c0-3 1-4 3-5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  logout: '<path d="M10 4H5v16h5m4-12 4 4-4 4m-5-4h12"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  open: '<path d="M6 18 18 6M8 6h10v10"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  'double-left': '<path d="m13 18-6-6 6-6m6 12-6-6 6-6"/>',
  'double-right': '<path d="m5 18 6-6-6-6m6 12 6-6-6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  sunrise: '<path d="M3 17h18M6 13a6 6 0 0 1 12 0M12 2v3m7 2 2-2M5 7 3 5m1 15h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
  moon: '<path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5a8.5 8.5 0 1 0 12 12Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h1"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  edit: '<path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  search: '<circle cx="10" cy="10" r="5.5"/><path d="m14 14 5 5"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
};

const icon = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
const html = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const url = (path, params = {}) => {
  const result = new URL(path, root);
  for (const [key, value] of Object.entries(params)) result.searchParams.set(key, value);
  return result.href;
};
const asset = (path) => url('assets/' + path);
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
const avatar = (name, extra = '') => `<span class="avatar ${extra}" aria-hidden="true">${html(initials(name))}</span>`;
const brand = (name = 'NutriFlow', target = 'index.html') => `<a class="brand" data-route href="${url(target)}"><span class="brand-mark">${icon('leaf')}</span>${name.slice(0, 5)}<span>${name.slice(5)}</span></a>`;
const link = (label, path, params, style = 'secondary', symbol = '') => `<a class="button ${style}" data-route href="${url(path, params)}">${symbol ? icon(symbol) : ''}${html(label)}</a>`;
const button = (label, action, { style = 'secondary', symbol = '', id, attrs = '' } = {}) => `<button type="button" class="button ${style}" data-action="${action}" ${id ? `data-id="${html(id)}"` : ''} ${attrs}>${symbol ? icon(symbol) : ''}${html(label)}</button>`;
const iconButton = (label, action, symbol, attrs = '') => `<button type="button" class="icon-button" data-action="${action}" title="${html(label)}" aria-label="${html(label)}" ${attrs}>${icon(symbol)}</button>`;
const badge = (label, tone = 'green') => `<span class="badge ${tone}">${html(label)}</span>`;
const photo = (recipe, className = '') => recipe.image
  ? `<img class="${className}" src="${html(/^(blob:|data:image\/)/.test(recipe.image) ? recipe.image : asset('images/' + recipe.image))}" alt="">`
  : `<div class="photo-placeholder ${className}" aria-hidden="true">${icon('food')}</div>`;
const sectionHead = (title, description = '', actions = '') => `<div class="section-head"><div><h2>${html(title)}</h2>${description ? `<p>${html(description)}</p>` : ''}</div>${actions}</div>`;
const heading = (title, description = '', actions = '') => `<header class="page-heading"><div><h1 tabindex="-1">${html(title)}</h1>${description ? `<p>${html(description)}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</header>`;
const empty = (title, description, action = '', symbol = 'search') => `<div class="empty"><span class="tile-icon">${icon(symbol)}</span><h3>${html(title)}</h3><p>${html(description)}</p>${action}</div>`;
const field = (label, markup, extra = '') => `<label class="field ${extra}"><span>${html(label)}</span>${markup}</label>`;
const input = (name, value = '', attrs = '') => `<input name="${name}" value="${html(value)}" ${attrs}>`;
const numeric = (name, value, min = 0, max = 10000, step = 'any', attrs = '') => input(name, value, `type="number" min="${min}" max="${max}" step="${step}" required ${attrs}`);
const textarea = (name, value = '', attrs = '') => `<textarea name="${name}" ${attrs}>${html(value)}</textarea>`;
const select = (name, options, selected, { placeholder = '', attrs = '' } = {}) => `<select name="${name}" ${attrs}>${placeholder ? `<option value="">${html(placeholder)}</option>` : ''}${options.map((option) => {
  const [value, label] = Array.isArray(option) ? option : [option, option];
  return `<option value="${html(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${html(label)}</option>`;
}).join('')}</select>`;
const checks = (name, options, values = []) => `<div class="check-grid">${options.map((option) => `<label class="check"><input type="checkbox" name="${name}" value="${html(option)}" ${values.includes(option) ? 'checked' : ''}>${html(option)}</label>`).join('')}</div>`;
const submit = (label, attrs = '') => `<button class="button primary" type="submit" ${attrs}>${html(label)}</button>`;
const metric = (value, index) => Number.isFinite(value) ? number(value) + (index === 0 ? ' kcal' : ' g') : '—';
const progress = (value, max, label, tone = '') => `<progress class="${tone}" ${Number.isFinite(value) ? `value="${Math.min(value, max || 1)}"` : 'value="0"'} max="${max || 1}" aria-label="${html(label)}"></progress>`;
const dateText = (date) => dateLabel(date, { weekday: 'long', day: 'numeric', month: 'long' });
const routeActions = {};
const formActions = {};
const changeActions = {};
const inputActions = {};

function nutrition(values, goals) {
  return `<div class="macro-grid">${macroKeys.map((key, index) => `<div class="macro"><span>${macroNames[index]}</span><strong>${metric(values[key], index)}</strong>${goals ? `<small>sur ${metric(goals[key], index)}</small>${progress(values[key], goals[key], macroNames[index], 'macro-' + index)}` : ''}</div>`).join('')}</div>`;
}

function chart(points, color, label, maximum = Math.max(1, ...points.map(([, value]) => value).filter(Number.isFinite))) {
  return `<div class="chart ${color}" role="group" aria-label="${html(label)}">${points.map(([text, value, selected]) => `<div class="chart-column"${selected ? ' aria-current="date"' : ''}><span>${number(value)}</span><div class="chart-track"><i style="--bar:${Number.isFinite(value) ? Math.min(100, 100 * value / maximum) : 0}%"></i></div><small>${html(text)}</small></div>`).join('')}</div>`;
}

function table(columns, rows, label) {
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${html(label)}"><table><thead><tr>${columns.map((column) => `<th scope="col">${html(column)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function pageSlice(items, page, size = 6) {
  const count = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(page, 1), count);
  return { count, current, items: items.slice((current - 1) * size, current * size) };
}

function pagination({ current, count }, target) {
  return count <= 1 ? '' : `<nav class="pagination" aria-label="Pagination">${Array.from({ length: count }, (_, index) => {
    const page = index + 1;
    return button(String(page), 'page', { id: String(page), style: current === page ? 'primary' : 'secondary',
      attrs: `data-target="${target}" aria-label="Page ${page}" ${current === page ? 'aria-current="page"' : ''}` });
  }).join('')}</nav>`;
}

function recipeCard(recipe, returnTo = '', params = {}) {
  return `<a class="recipe-card" data-route href="${url(lifePath + 'recette.html', { ...params, id: recipe.id, ...(returnTo ? { from: returnTo } : {}) })}">
    ${photo(recipe)}<div class="recipe-card-body"><span class="eyebrow">${html(recipe.category)}</span><h3>${html(recipe.name)}</h3><div class="recipe-meta"><span>${icon('clock')}${recipe.prep + recipe.cook} min</span><strong>${metric(recipe.kcal, 0)}</strong></div>
    <div class="recipe-macros">P ${number(recipe.protein)} g · G ${number(recipe.carbs)} g · L ${number(recipe.fat)} g</div></div></a>`;
}

let dialogOrigin;
let dialogAfterClose;
function modal(title, body, afterClose) {
  const dialog = document.querySelector('#dialog');
  if (!dialog.open) dialogOrigin = document.activeElement;
  dialogAfterClose = afterClose;
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${html(title)}</h2>${iconButton('Fermer', 'close-dialog', 'close')}</div>${body}`;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('[data-initial-focus]')?.focus();
}

function closeModal() {
  document.querySelector('#dialog').close();
}

function confirmAction(title, message, action, label = 'Confirmer', destructive = true) {
  modal(title, `<p>${html(message)}</p><div class="actions dialog-actions">${button('Annuler', 'close-dialog', { attrs: 'data-initial-focus' })}${button(label, 'confirm', { style: destructive ? 'danger' : 'primary' })}</div>`);
  routeActions.confirm = () => {
    closeModal();
    return action();
  };
}

let toastTimeout;
function toast(message) {
  const region = document.querySelector('#toast');
  region.innerHTML = `<div class="toast-content">${icon('check')}${html(message)}</div>`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { region.innerHTML = ''; }, 4000);
}

function missing(title, message, label, target) {
  return `<section class="panel empty"><h1>${html(title)}</h1><p>${html(message)}</p>${link(label, target, {}, 'primary')}</section>`;
}

function readForm(form) { return Object.fromEntries(new FormData(form)); }
function findById(items, id) { return items.find((item) => item.id === id); }
function removeById(items, id) {
  const index = items.findIndex((item) => item.id === id);
  if (index !== -1) items.splice(index, 1);
}

function validateCredentials(form) {
  const confirmation = form.elements.confirmation;
  if (confirmation) confirmation.setCustomValidity(confirmation.value !== form.elements.password.value ? 'Les mots de passe doivent être identiques.' : '');
}

function selectedListOption(control) {
  const value = control.value.trim().toLocaleLowerCase();
  return Array.from(control.list?.options || []).find((option) => option.value.toLocaleLowerCase() === value);
}

function validateForm(form) {
  validateCredentials(form);
  for (const control of form.querySelectorAll('input[required], textarea[required]')) {
    if (['text', 'textarea', 'search'].includes(control.type)) {
      let message = '';
      if (control.value && !control.value.trim()) message = 'Saisissez une valeur.';
      else if (control.value && control.list?.hasAttribute('data-required-option') && !selectedListOption(control)) {
        message = 'Choisissez une option dans les suggestions.';
      }
      control.setCustomValidity(message);
    }
  }
  const firstInvalid = [...form.elements].find((control) => control.willValidate && !control.validity.valid);
  for (const control of form.elements) {
    if (!control.willValidate) continue;
    const wrapper = control.closest('label, .row-field');
    if (!wrapper) continue;
    const oldMessage = wrapper.querySelector('.field-error');
    if (oldMessage) oldMessage.remove();
    if (control.validity.valid) {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
      continue;
    }
    const error = document.createElement('small');
    error.id = 'error-' + makeId();
    error.className = 'field-error';
    error.textContent = control.validationMessage;
    wrapper.append(error);
    control.setAttribute('aria-invalid', 'true');
    control.setAttribute('aria-describedby', error.id);
  }
  firstInvalid?.focus();
  return form.checkValidity();
}
