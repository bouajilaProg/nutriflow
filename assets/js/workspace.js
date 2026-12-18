const workspaceData = document.querySelector('#workspace-session');
const backendSession = workspaceData ? JSON.parse(workspaceData.textContent) : null;
const storedSections = new Map();
let workspacePending = Promise.resolve();

function serializeWorkspace(value, name) {
  const payload = name === 'recipes' ? value.map(({ kcal, protein, carbs, fat, ...recipe }) => recipe) : value;
  return JSON.stringify(payload, (_, item) => item instanceof Set ? [...item] : item);
}

function hydrateWorkspace() {
  if (!backendSession) return;
  Object.assign(state, { plan: [], journal: [], lists: [], comments: {}, users: [], foods: [], recipes: [] });
  state.profile = { ...state.profile, name: backendSession.name, email: backendSession.email };
  for (const [name, section] of Object.entries(backendSession.sections)) {
    state[name] = section.value;
    if (section.writable) storedSections.set(name, { revision: section.revision, saved: serializeWorkspace(section.value, name) });
  }
  recalculateRecipeNutrition();
}

function persistWorkspace() {
  if (!backendSession) return;
  const snapshot = [...storedSections.keys()].map((name) => [name, serializeWorkspace(state[name], name)]);
  workspacePending = workspacePending.then(async () => {
    for (const [name, value] of snapshot) {
      const section = storedSections.get(name);
      if (section.saved === value) continue;
      const response = await fetch(backendSession.api + '/' + name, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': backendSession.token },
        body: JSON.stringify({ value: JSON.parse(value), revision: section.revision }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Les modifications n’ont pas été enregistrées.');
      Object.assign(section, { saved: value, revision: result.revision });
    }
  }).catch((error) => toast(error.message || 'Impossible d’enregistrer les modifications.'));
}

async function workspaceAction(action, ...args) {
  try {
    await action(...args);
    persistWorkspace();
  } catch (error) {
    toast(error.message || 'Une erreur est survenue.');
  }
}
