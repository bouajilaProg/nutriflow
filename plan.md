# Template

Migrate the entire NutriFlow project to Symfony and MySQL in the existing repository. Preserve the French NutriFlow, NutriLife and NutriAdmin interfaces. Use the current working copy as the reference, including local interface updates that have yet to reach GitHub Pages.

Use Symfony 7.4 LTS, PHP 8.4, Composer 2, Docker Compose v2 and the official MySQL 8.4 image. Default to port 8081. Use Twig for the server-rendered pages, existing CSS and assets for the interface, JavaScript for interactive controls, and Doctrine migrations for the database. Use prototype records as optional development fixtures. [Symfony 7.4](https://symfony.com/releases/7.4) · [Official MySQL image](https://hub.docker.com/_/mysql)

## Folder structure

```text
nutriflow/
├── compose.yaml
├── docker/
│   └── php/                 # Dockerfile and web server configuration
├── config/                  # Symfony, Security and Doctrine configuration
├── migrations/              # Versioned MySQL schema changes
├── public/
│   ├── index.php            # Symfony front controller
│   └── assets/              # CSS, browser JavaScript, images and fonts
├── src/
│   ├── Apps/
│   │   ├── PublicSite/      # Landing, registration and login controllers
│   │   ├── NutriLife/       # Member controllers, forms and print routes
│   │   └── NutriAdmin/      # Admin controllers, forms and dashboard queries
│   └── Modules/
│       ├── Accounts/        # Users, roles, profiles and preferences
│       ├── FoodCatalogue/   # Foods, units, nutrients and allergens
│       ├── Recipes/         # Recipes, ingredients, publication and ratings
│       ├── Nutrition/       # Goals, portion scaling and nutrition totals
│       ├── MealPlanning/    # Planned meals and day/week queries
│       ├── FoodJournal/     # Consumed meals and links to the plan
│       └── Shopping/        # Daily quantities and checklist state
├── templates/
│   ├── base.html.twig
│   ├── components/          # Shared navigation and partials
│   └── apps/
│       ├── public_site/
│       ├── nutrilife/
│       │   └── print/      # A4 planner, journal and shopping views
│       └── nutriadmin/
├── composer.json
├── README.md
└── plan.md
```

PublicSite, NutriLife and NutriAdmin are three entry points inside one Symfony application. They share one deployment, one MySQL database and one migration history. Each app owns its routes, controllers, forms and Twig views. Each module owns its business rules and, where needed, its Doctrine entities, repositories and fixtures. For example, NutriAdmin edits a recipe through the Recipes module and NutriLife reads the published recipe through that same module.

Apps call modules, and modules do not depend on app controllers or Twig templates. Symfony loads controllers from `src/Apps/`, and Doctrine discovers entity mappings within `src/Modules/`. JavaScript handles date navigation, live portion previews and stars. Only `public/` is served over HTTP. The existing static pages stay in their current locations during the migration.

## Route map

Symfony keeps the existing URLs during the migration. Twig templates are grouped by the controller app. This map includes the three compatibility aliases.

| App | Existing URL and Symfony destination | Owning module |
| --- | --- | --- |
| PublicSite | `/index.html`, `/connexion.html`, `/inscription.html`; `/` also serves the landing page | Accounts for login and registration |
| NutriLife | `/nutrilife/index.html` | Nutrition, MealPlanning, FoodJournal |
| NutriLife | `/nutrilife/recettes.html`, `/nutrilife/recette.html` | Recipes, FoodCatalogue |
| NutriLife | `/nutrilife/planning.html` | MealPlanning |
| NutriLife | `/nutrilife/journal.html` | FoodJournal |
| NutriLife | `/nutrilife/courses.html`, `/nutrilife/liste.html` | Shopping |
| NutriLife | `/nutrilife/objectifs.html`, `/nutrilife/profil.html` | Nutrition, Accounts |
| NutriLife | `/impression/planning.html`, `/impression/journal.html`, `/impression/courses.html` | MealPlanning, FoodJournal, Shopping |
| NutriAdmin | `/nutriadmin/index.html` | Accounts, FoodCatalogue, Recipes |
| NutriAdmin | `/nutriadmin/aliments.html`, `/nutriadmin/aliment-creer.html`, `/nutriadmin/aliment-modifier.html` | FoodCatalogue |
| NutriAdmin | `/nutriadmin/ingredients.html`, `/nutriadmin/ingredient-creer.html`, `/nutriadmin/ingredient-modifier.html` | Compatibility aliases for the corresponding food routes |
| NutriAdmin | `/nutriadmin/recettes.html`, `/nutriadmin/recette-creer.html`, `/nutriadmin/recette-modifier.html` | Recipes |
| NutriAdmin | `/nutriadmin/utilisateurs.html`, `/nutriadmin/utilisateur.html` | Accounts |

Prototype baseline: `af5f1bb`. The migration branch starts from that commit. The existing static entry points remain available throughout.

## Commit sequence

Each task is one commit. Follow the order below, verify each result locally before committing and record its commit hash in this plan. Keep Symfony alongside the static site during the migration. CI/CD is outside the migration scope.

### 1. `docs: map the NutriFlow migration`

Commit `15d279e`.

- [x] Inventory the current pages, data and workflows. Identify the pending prototype changes that belong in the baseline and review them separately before migration.
- Verify all 27 HTML entry points have a destination, including legacy ingredient URLs and print pages.

### 2. `feat: scaffold Symfony in the NutriFlow repository`

Commit `f346659`.

- [x] Add the minimal Symfony project and its lockfiles in the existing repository, alongside the static site. Configure route discovery for the three apps and establish the module namespaces for the later feature commits.
- Verify Composer validation, Symfony boot, app route discovery and the existing static link checks.

### 3. `build: run NutriFlow in Docker Compose`

Commit `f226b77`.

- [x] Add the Dockerfile and Compose app service with PHP, Composer and an HTTP server exposing Symfony’s public directory. Publish a configurable app port and include local environment setup.
- Verify that a clean container build starts and Symfony responds over HTTP.

### 4. `build: configure MySQL and Doctrine migrations`

Commit `9a4a047`.

- [x] Add the MySQL service, named volume, readiness check, application credentials and Doctrine configuration. Register module entity mappings as the modules are introduced. Keep MySQL reachable through the Compose network and local credentials in an ignored file.
- Verify Symfony connects with the app account and data survives a Compose stop and restart.

### 5. `feat: migrate the public pages and shared layout`

Commit `e47bdbd`.

- [x] Port the landing page, styles, images, fonts and shared layouts to Symfony routes and Twig. Preserve the desktop navigation, mobile bottom navigation and profile menu.
- Verify navigation and assets on desktop and mobile.

### 6. `feat: implement accounts and access controls`

Commit `479a4c3`.

- [x] Add registration, login, logout, password hashing, account fixtures and member/admin permissions. Add server-side validation and CSRF protection to state-changing forms.
- Verify registration and login, and confirm members cannot access admin routes.

### 7. `feat: persist profiles and nutrition goals`

Commit `2fe0a42`.

- [x] Migrate profile editing, dietary preferences, allergens and nutrition goals to per-user records.
- Verify changes survive reload and private data is isolated between accounts.

### 8. `feat: migrate the shared food catalogue`

Commit `5cac07d`.

- [x] Persist foods, nutrients, default units and allergens. Port the admin list, filters and edit actions. Route the old ingredient URLs to the merged catalogue.
- Verify food creation, editing and filtering, and check the legacy routes.

### 9. `feat: migrate recipe management`

Commit `a4273fd`.

- [x] Port admin recipes, quantities, units, preparation steps, image uploads and publication status. Protect foods referenced by recipes. Preserve the contextual mobile plus buttons, direct creation pages and view transitions.
- Verify recipe creation, editing, publication, photos and the two mobile create flows.

### 10. `feat: migrate recipe browsing and ratings`

Commit `f94d96e`.

- [x] Port the NutriLife recipe catalogue, filters, recipe details, live portion values, allergen information, comments and clickable stars.
- Verify filters, portion scaling and that only authors can modify their own ratings and comments.

### 11. `feat: persist the meal planner`

Commit `cd48b27`.

- [x] Store planned meals per user and day. Port the date picker, planned nutrition totals and portion editing. Keep recipe details as the entry point for adding meals.
- Verify adding a recipe, changing dates, editing portions and retaining the meal plan after reload.

### 12. `feat: migrate the food journal and member dashboard`

Commit `7c01dd0`.

- [x] Store consumed meals and their links to planned meals. Port journal actions, planned-versus-consumed totals, the calorie ring, macro bars and weekly chart.
- Verify checking a planned meal updates the journal and dashboard without duplicates. Check the desktop and mobile nutrition layouts.

### 13. `feat: generate daily shopping lists from planned meals`

Commit `298b575`.

- [x] Generate each day’s shopping quantities from recipes and portions. Persist manual items, exclusions and checked status. Keep checked items crossed out in place.
- Verify ingredient totals update after changes to the plan while manual entries and checked states persist.

### 14. `feat: migrate the admin dashboard and user management`

Commit `13fdc29`.

- [x] Port the aggregate dashboard, registration chart, user list, account details and account status actions.
- Verify dashboard counts, mobile cards, user filters and the effect of deactivating an account.

### 15. `feat: migrate printable views and verify legacy URLs`

Commit `b8242f0`.

- [x] Port A4 print views for the planner, journal and shopping lists. Preserve their period parameters and return links.
- Verify all legacy destinations, the print layouts and access to private print data.

### 16. `docs: document local setup and verification`

Commit `7111119`.

- [x] Document Compose startup, local credentials, fixtures, migrations, verification, logs and persistent storage.
- Follow the README from a clean checkout and verify the dashboard, admin and core member workflows.

### 17. `docs: publish the OpenAPI contract`

- [x] Write and validate an OpenAPI specification for the JSON endpoints implemented during the migration. Describe authentication, ownership rules, resource payloads and errors against the running application.
- Verify the specification against the Symfony router and representative responses.
