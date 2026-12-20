# NutriFlow

Application Symfony 7.4 avec Twig, PHP 8.4 et MySQL 8.4. PublicSite, NutriLife et NutriAdmin partagent le même projet et la même base. Les contrôleurs et vues propres à chaque espace sont regroupés dans `src/Apps/` et `templates/apps/`. Les modèles, dépôts et règles métier sont dans `src/Modules/`.

## Démarrer avec Docker Compose

1. Installer Docker et le plugin Docker Compose, puis copier `.env.local.example` vers `.env.local`.
2. Remplacer les trois valeurs exemples de `APP_SECRET`, `DATABASE_PASSWORD` et `MYSQL_ROOT_PASSWORD`. Pour créer chaque valeur locale, utiliser `openssl rand -hex 24`.
3. Démarrer les services et appliquer les migrations.

```sh
docker compose --env-file .env.local up --build -d --wait
docker compose --env-file .env.local exec app php bin/console doctrine:migrations:migrate --no-interaction
```

L’application est accessible sur [localhost:8081](http://localhost:8081). Modifier `APP_PORT` dans `.env.local` pour choisir un autre port. MySQL est accessible par Symfony sur le réseau interne de Compose.

Pour ouvrir l’application à un autre appareil sur le même réseau local, régler `APP_BIND_ADDRESS` dans `.env.local` sur l’adresse IP locale de l’ordinateur qui héberge Docker. Relancer le service `app` avec `docker compose --env-file .env.local up -d --no-deps app`, puis ouvrir `http://<adresse-ip>:8081` depuis l’autre appareil.

## Déployer sur Dokploy

1. Créer un service MySQL avec l’image `mysql:8.4` et relever son hôte interne, le nom de la base et les identifiants de l’utilisateur applicatif.
2. Créer une **Application** dans le même environnement et sur le même serveur. Sélectionner la branche Symfony, le mode de build **Dockerfile**, le fichier `docker/php/Dockerfile` et le contexte `.`.
3. Configurer les variables d’environnement de l’application. Laisser **Create Environment File** désactivé.

   ```dotenv
   APP_ENV=prod
   APP_DEBUG=0
   APP_SECRET=remplacer-par-une-valeur-generee-avec-openssl-rand-hex-32
   DATABASE_HOST=remplacer-par-l-hote-interne-mysql
   DATABASE_NAME=nutriflow
   DATABASE_USER=nutriflow
   DATABASE_PASSWORD=remplacer-par-le-mot-de-passe-applicatif
   ```

4. Déployer l’application, puis lancer les migrations dans le terminal du conteneur applicatif.

   ```sh
   cd /var/www/html
   su -s /bin/sh www-data -c 'php bin/console doctrine:migrations:migrate --no-interaction'
   ```

5. Faire pointer le DNS du domaine vers le serveur Dokploy. Ajouter le domaine à l’application avec le chemin `/`, le port interne `80` et un certificat Let's Encrypt.

## Comptes et données de démonstration

Inscrire un membre depuis la page d’inscription. Pour créer un compte administrateur et charger le catalogue tunisien de la maquette dans une base vide :

```sh
docker compose --env-file .env.local exec app php bin/console app:create-admin admin@example.test "Arij Mansouri"
docker compose --env-file .env.local exec app php bin/console app:load-demo-catalogue
```

La première commande demande le mot de passe de façon interactive. Les aliments et recettes de démonstration sont facultatifs. Les comptes, recettes, repas et courses sont conservés dans MySQL.

## Vérifications locales

```sh
docker compose --env-file .env.local exec app php bin/console lint:container
docker compose --env-file .env.local exec app php bin/console lint:twig templates
docker compose --env-file .env.local exec app php bin/console dbal:run-sql "SELECT 1"
```

Utiliser `docker compose --env-file .env.local logs -f` pour consulter les journaux. `docker compose --env-file .env.local down` arrête les services et conserve le volume MySQL. Supprimer ce volume efface les données de cette installation.

Les pages publiques, les menus des espaces et les pages d’impression utilisent Twig. Les écrans interactifs du planificateur, du journal et des catalogues réutilisent le JavaScript de la maquette et enregistrent leurs données auprès de Symfony.

## Maquette statique

Maquette frontend responsive en français. Ouvrez [index.html](index.html) pour accéder à l’accueil, à NutriLife et à NutriAdmin. Les 27 pages HTML s’ouvrent aussi directement. Les liens conservent les données de démonstration tant que l’onglet reste ouvert. Une actualisation recharge les exemples.

## Accès directs

- [NutriLife](nutrilife/index.html) pour les recettes, le planning et journal, les courses et les objectifs.
- [NutriAdmin](nutriadmin/index.html) pour le catalogue des aliments utilisés dans les recettes, les recettes et les utilisateurs.
- [Planning](impression/planning.html), [journal](impression/journal.html) et [courses](impression/courses.html) pour l’impression A4. Les boutons d’impression des pages NutriLife ouvrent la période ou la liste sélectionnée.

L’écran [Planning et journal](nutrilife/planning.html) rassemble les repas prévus et consommés du jour sélectionné et compare leurs apports nutritionnels. Ajoutez un repas depuis la fiche de sa recette. La [liste de courses](nutrilife/courses.html) se remplit automatiquement à partir des ingrédients et des portions des repas prévus ce jour-là. Sur mobile, le bouton « Liste de courses » ouvre la liste en bas de l’écran.

Les calories, protéines, glucides et lipides des recettes sont calculés par portion à partir des valeurs des aliments pour 100 g. Pour les pièces et les mesures en volume, renseigner le poids d’une pièce ou d’un millilitre dans la fiche de l’aliment. Les poids fournis pour le catalogue de démonstration sont des estimations.

## Structure de la maquette

- Les fichiers HTML définissent les points d’entrée et chargent les ressources communes.
- [assets/style.css](assets/style.css) contient les styles partagés et les règles d’impression.
- [assets/js/data.js](assets/js/data.js) contient les données fictives et l’état en mémoire.
- [assets/js/ui.js](assets/js/ui.js) contient les composants d’interface.
- [assets/js/public.js](assets/js/public.js), [assets/js/life.js](assets/js/life.js) et [assets/js/admin.js](assets/js/admin.js) définissent les écrans et leurs interactions.
- [assets/js/app.js](assets/js/app.js) relie les écrans aux URL et aux événements.

L’interface utilise HTML, CSS et JavaScript natif, avec des images et polices locales. Aucun outil de compilation, serveur, compte ou service externe n’est requis. Les formulaires, la connexion et les objectifs nutritionnels utilisent des scénarios de démonstration. Les licences des polices se trouvent dans [assets/fonts](assets/fonts).

## API Symfony

Le [contrat OpenAPI](docs/openapi.yaml) décrit les ressources JSON utilisées par l’interface. Après connexion, `GET /api/workspace` fournit les sections disponibles, leur révision et le jeton CSRF. Pour une modification, transmettre le jeton dans `X-CSRF-Token` et utiliser la révision lue avec la section.
