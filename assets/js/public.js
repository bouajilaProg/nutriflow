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
    ['Planifiez votre semaine', 'Composez vos menus en choisissant une recette et le nombre de portions pour chaque repas.'],
    ['Suivez vos repas', 'Consignez ce que vous mangez et comparez vos apports à vos objectifs nutritionnels.'],
    ['Préparez vos courses', 'Retrouvez les ingrédients de votre planning dans une liste à cocher.'],
  ];
  return `${publicHeader()}<main id="main">
    <section class="landing-hero public-width"><div class="landing-copy"><span class="eyebrow"><i></i> Recettes, menus et nutrition</span>
    <h1 tabindex="-1">Vos repas, <em>au fil de la semaine.</em></h1>
    <p>Découvrez des recettes tunisiennes, planifiez vos repas et retrouvez vos courses et votre suivi nutritionnel au même endroit.</p>
    <div class="actions">${link('Créer mon compte', 'inscription.html', {}, 'primary')}${link('Se connecter', 'connexion.html')}</div></div>
    <div class="landing-image"><img src="${asset('images/couscous.webp')}" alt="Couscous tunisien au poulet et aux légumes"></div></section>
    <section class="public-width landing-section"><h2>Organisez vos repas avec NutriLife</h2>
    <div class="feature-grid">${features.map(([title, copy]) => `<article class="panel"><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div></section>
  </main>${publicFooter()}`;
}

function authPage(register) {
  return `${publicHeader()}<main id="main" class="auth-main public-width">
    <section class="auth-card panel">${heading(register ? 'Créer un compte' : 'Connexion')}
    <form class="stack" data-form="auth" novalidate>
    ${register ? field('Nom complet', input('name', '', 'autocomplete="name" required maxlength="80"')) : ''}
    ${field('Adresse e-mail', input('email', '', 'type="email" autocomplete="email" required'))}
    ${field('Mot de passe', input('password', '', `type="password" autocomplete="${register ? 'new-password' : 'current-password'}" ${register ? 'minlength="8"' : ''} required`))}
    ${register ? field('Confirmer le mot de passe', input('confirmation', '', 'type="password" autocomplete="new-password" required')) : ''}
    ${submit(register ? 'Créer mon compte' : 'Se connecter')}
    <p class="auth-switch">
      <a data-route href="${url(register ? 'connexion.html' : 'inscription.html')}">${register ? 'Se connecter' : 'Créer un compte'}</a></p>
    </form></section>
    <aside class="auth-photo"><img src="${asset('images/mechouia.webp')}" alt="Salade mechouia aux légumes grillés"></aside>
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
