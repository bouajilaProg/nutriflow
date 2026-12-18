function publicHeader() {
  return `<header class="public-header"><div class="public-nav">${brand()}<nav aria-label="Navigation principale">
    ${link('Se connecter', 'connexion.html', {}, 'plain')}${link('Créer un compte', 'inscription.html', {}, 'primary')}
  </nav></div></header>`;
}

function publicFooter() {
  return `<footer class="public-footer"><div class="public-width">${brand()}<p>Planification des repas et suivi nutritionnel.</p>
    <nav aria-label="Accès aux démonstrations">${link('NutriLife', lifePath + 'index.html', {}, 'plain', 'open')}${link('NutriAdmin', adminPath + 'index.html', {}, 'plain', 'open')}</nav></div></footer>`;
}

function landing() {
  const features = [
    ['calendar', 'Planifiez votre semaine', 'Composez vos menus en choisissant une recette et le nombre de portions pour chaque repas.'],
    ['journal', 'Suivez vos repas', 'Consignez ce que vous mangez et comparez vos apports à vos objectifs nutritionnels.'],
    ['basket', 'Préparez vos courses', 'Retrouvez les ingrédients de votre planning dans une liste à cocher, à la maison ou au marché.'],
  ];
  return `${publicHeader()}<main id="main">
    <section class="landing-hero public-width"><div class="landing-copy"><span class="eyebrow"><i></i> Recettes, menus et nutrition</span>
    <h1 tabindex="-1">Vos repas, <em>au fil de la semaine.</em></h1>
    <p>Découvrez des recettes tunisiennes, planifiez vos repas et retrouvez vos courses et votre suivi nutritionnel au même endroit.</p>
    <div class="actions">${link('Créer mon compte', 'inscription.html', {}, 'primary', 'arrow')}${link('Explorer la démo', lifePath + 'index.html')}</div></div>
    <div class="landing-image"><img src="${asset('images/couscous.webp')}" alt="Couscous tunisien au poulet et aux légumes">
    <a class="hero-caption" data-route href="${url(lifePath + 'recette.html', { id: 'couscous' })}"><span><small>À cuisiner cette semaine</small><strong>Couscous tunisien au poulet</strong></span>${icon('open')}</a></div></section>
    <section class="public-width landing-section"><h2>Organisez vos repas avec NutriLife</h2>
    <div class="feature-grid">${features.map(([symbol, title, copy]) => `<article class="panel"><span class="tile-icon">${icon(symbol)}</span><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div></section>
    <section class="public-width landing-section">${sectionHead('À table', 'Quelques recettes pour composer votre prochain menu.', link('Toutes les recettes', lifePath + 'recettes.html', {}, 'secondary', 'arrow'))}
    <div class="recipe-grid">${state.recipes.filter((recipe) => recipe.published).slice(0, 3).map((recipe) => recipeCard(recipe)).join('')}</div></section>
    <section class="public-width landing-cta"><div><h2>Préparez votre premier menu</h2><p>Retrouvez votre planning, votre journal et vos listes de courses dans NutriLife.</p></div>${link('Créer un compte', 'inscription.html', {}, 'primary', 'arrow')}</section>
  </main>${publicFooter()}`;
}

function authPage(register) {
  return `${publicHeader()}<main id="main" class="auth-main public-width">
    <section class="auth-card panel">${heading(register ? 'Créer un compte' : 'Connexion', register ? 'Ouvrez votre espace NutriLife.' : 'Retrouvez votre espace NutriLife.')}
    <form class="stack" data-form="auth" novalidate>
    ${register ? field('Nom complet', input('name', '', 'autocomplete="name" placeholder="Amira Ben Salem" required maxlength="80"')) : ''}
    ${field('Adresse e-mail', input('email', '', 'type="email" autocomplete="email" placeholder="vous@example.com" required'))}
    ${field('Mot de passe', input('password', '', `type="password" autocomplete="${register ? 'new-password' : 'current-password'}" ${register ? 'minlength="8" placeholder="Au moins 8 caractères"' : ''} required`))}
    ${register ? field('Confirmer le mot de passe', input('confirmation', '', 'type="password" autocomplete="new-password" required'))
      : '<label class="check"><input name="remember" type="checkbox">Se souvenir de moi</label>'}
    ${submit(register ? 'Créer mon compte' : 'Se connecter')}
    <p class="auth-switch">${register ? 'Déjà un compte ?' : 'Vous découvrez NutriFlow ?'}
      <a data-route href="${url(register ? 'connexion.html' : 'inscription.html')}">${register ? 'Se connecter' : 'Créer un compte'}</a></p>
    </form></section>
    <aside class="auth-photo"><img src="${asset('images/mechouia.webp')}" alt="Salade mechouia aux légumes grillés"><div><h2>Retrouvez vos recettes préférées</h2><p>Composez un menu pour chaque jour de la semaine.</p></div></aside>
  </main>${publicFooter()}`;
}

formActions.auth = (form) => {
  const values = readForm(form);
  if (values.name) {
    state.profile.name = values.name.trim();
    state.profile.email = values.email;
  }
  go(lifePath + 'index.html');
  toast('Bienvenue dans la démonstration NutriLife.');
};
