# NutriFlow

Maquette frontend responsive en français. Ouvrez [index.html](index.html) pour accéder à l’accueil, à NutriLife et à NutriAdmin. Les 27 pages HTML s’ouvrent aussi directement. Les liens conservent les données de démonstration tant que l’onglet reste ouvert. Une actualisation recharge les exemples.

## Accès directs

- [NutriLife](nutrilife/index.html) pour les recettes, le planning, le journal, les courses et les préférences.
- [NutriAdmin](nutriadmin/index.html) pour le catalogue des aliments utilisés dans les recettes, les recettes et les utilisateurs.
- [Planning](impression/planning.html), [journal](impression/journal.html) et [courses](impression/courses.html) pour l’impression A4. Les boutons d’impression des pages NutriLife ouvrent la période ou la liste sélectionnée.

Le [planificateur](nutrilife/planning.html) affiche les repas du jour sélectionné. Ajoutez un repas depuis la fiche de sa recette. La [liste de courses](nutrilife/courses.html) se remplit automatiquement à partir des ingrédients et des portions des repas prévus ce jour-là. Sur mobile, le bouton « Liste de courses » ouvre la liste en bas de l’écran.

## Structure

- Les fichiers HTML définissent les points d’entrée et chargent les ressources communes.
- [assets/style.css](assets/style.css) contient les styles partagés et les règles d’impression.
- [assets/js/data.js](assets/js/data.js) contient les données fictives et l’état en mémoire.
- [assets/js/ui.js](assets/js/ui.js) contient les composants d’interface.
- [assets/js/public.js](assets/js/public.js), [assets/js/life.js](assets/js/life.js) et [assets/js/admin.js](assets/js/admin.js) définissent les écrans et leurs interactions.
- [assets/js/app.js](assets/js/app.js) relie les écrans aux URL et aux événements.

L’interface utilise HTML, CSS et JavaScript natif, avec des images et polices locales. Aucun outil de compilation, serveur, compte ou service externe n’est requis. Les formulaires, la connexion et les objectifs nutritionnels utilisent des scénarios de démonstration. Les licences des polices se trouvent dans [assets/fonts](assets/fonts).

Les calories et macronutriments des recettes sont calculés par portion à partir des ingrédients. Pour un aliment mesuré en pièces ou en volume, renseignez le poids d’une pièce ou d’un millilitre dans sa fiche.
