# Journal des versions — Linear

Le numéro de version se met à jour dans `src/lib/version.ts` (pied de page et fenêtre « À propos » le lisent).

Chaque version qui change quelque chose de visible pour l'équipe a une puce « Nouveauté : … », en langage courant : c'est la seule phrase affichée sur la page « Nouveautés » de l'Accueil.

## 3.64 — 24 décembre 2026

- Nouveauté : l'appli te tutoie partout, comme les autres.

## 3.63 — 24 décembre 2026

- Nouveauté : un champ rempli avec autre chose qu'un nombre est annoncé « vide ou illisible », et la date de la fiche de débit s'écrit comme dans les autres applis (24.12.2026).

## 3.62 — 21 décembre 2026

- Nouveauté : les paramètres du profilé sont rangés par thèmes (Barres, Optimisation, Coupe, Par profilé), un réglage par ligne avec son aide à côté du champ.

## 3.61 — 18 décembre 2026

- Nouveauté : l'aide « Pour zéro chute » compte maintenant le trait de la dernière coupe, donc la chute affichée est la même que sur le schéma de la barre.

## 3.60 — 18 décembre 2026

- Nouveauté : sous les résultats, un bloc « Pour zéro chute » indique la longueur de pièce qui remplirait exactement la barre (trait de scie compris), si tu peux faire varier un peu tes pièces.

## 3.59 — 18 décembre 2026

- Nouveauté : l'aide sous « Stratégie d'optimisation » tient sur une ligne.

## 3.58 — 18 décembre 2026

- Nouveauté : une case « Mélanger les longueurs dans la commande » permet d'autoriser ou non le mélange de plusieurs longueurs de barre (cochée par défaut).

## 3.57 — 18 décembre 2026

- Nouveauté : dans le choix « Je veux acheter… », le texte « moins de manutention » est retiré (il reste « le moins de barres ») et l'aide est raccourcie pour que les cases restent alignées.

## 3.56 — 18 décembre 2026

- Nouveauté : avec plusieurs longueurs de barre en vente, tu choisis maintenant « Je veux acheter… le moins de matière » ou « le moins de barres » (moins de manutention). Le tableau de comparaison suit le choix.

## 3.55 — 18 décembre 2026

- Nouveauté : avec plusieurs longueurs de barre en vente, Linear peut maintenant les mélanger (ex. 1 barre de 3000 + 1 de 2000) quand ça fait acheter moins de matière. Les lignes « à commander » détaillent chaque longueur.

## 3.54 — 18 décembre 2026

- Nouveauté : dans les paramètres, tu peux saisir plusieurs longueurs de barre en vente (ex. 1000, 2000, 3000). Linear essaie chacune et garde celle qui fait acheter le moins de matière ; le tableau de comparaison est affiché sous les résultats et rappelé dans le PDF. Un profilé dont tu fixes toi-même la longueur n'est pas concerné.

## 3.53 — 11 décembre 2026

- Nouveauté : les flèches de tri sont aussi sur « Repère » et « Quantité » (Repère : A → Z d'abord). L'ordre choisi dans « Pièces à couper » est repris dans le récapitulatif du PDF, et le sens choisi pour les chutes aussi. Sans tri choisi, le récapitulatif reste classé par longueur décroissante.

## 3.52 — 11 décembre 2026

- Nouveauté : une petite flèche dans l'en-tête « Longueur » des tableaux « Pièces à couper » et « Chutes » trie par longueur décroissante ou croissante (un clic change le sens). Trier la liste des pièces ne demande pas de relancer le calcul.

## 3.51 — 11 décembre 2026

- Nouveauté : dans la fiche de débit PDF, « Chutes conservables » et « Récapitulatif des pièces demandées » sont maintenant côte à côte et tiennent sur une seule page (tableaux plus compacts). Si la liste est trop longue, ils restent l'un sous l'autre comme avant.
- Nouveauté : le récapitulatif des pièces demandées est classé par longueur décroissante.

## 3.50 — 10 décembre 2026

- Nouveauté : Repère, la nouvelle appli qui colorie les pièces d'un plan PDF par tâche, apparaît dans la liste des applis.

## 3.49 — 16 novembre 2026

- Nouveauté : dans le PDF aussi, le fond blanc des étiquettes de pièces a le même espace à gauche et à droite qu'en haut et en bas.

## 3.48 — 16 novembre 2026

- Nouveauté : le fond blanc des étiquettes de pièces a le même espace à gauche et à droite qu'en haut et en bas.

## 3.47 — 16 novembre 2026

- Nouveauté : à l'écran aussi, les étiquettes des pièces (« Tube-001 · 133 x 85 ») ont un fond blanc pour rester lisibles sur les barres très découpées.

## 3.46 — 16 novembre 2026

- Nouveauté : le bilan matière indique le nombre de coupes de scie, entre parenthèses après « traits de scie ».
- Nouveauté : dans le PDF, les étiquettes des pièces (« Tube-001 · 133 x 85 ») ont un fond blanc, comme « Chute … mm », pour rester lisibles sur les hachures.

## 3.45 — 16 novembre 2026

- Nouveauté : petites retouches d'affichage : plus de mot isolé en fin de phrase (liste des projets, À propos), et l'espace manquante avant « · » dans le titre de chaque barre du plan de découpe.

## 3.44 — 15 novembre 2026

- Nouveauté : dans le menu des applis, Maquette passe en dernier.

## 3.43 — 15 novembre 2026

- Nouveauté : les menus de choix (stratégie d'optimisation, rôle des colonnes à l'import Excel) ont maintenant un nom, pour les lecteurs d'écran et la navigation au clavier.

## 3.42 — 15 novembre 2026

- Nouveauté : les « 3 exports gratuits » sans compte disparaissent : l'appli étant réservée aux comptes de l'équipe, ils ne servaient plus. Si la session se perd en cours d'utilisation, la connexion est demandée avant d'exporter.

## 3.41 — 15 novembre 2026

- Nouveauté : le menu des applis propose maintenant Maquette (visionneuse de maquettes IFC).

## 3.40 — 14 novembre 2026

- Nouveauté : en bas de page, le lien « Conçu par… » devient « À propos » ; les noms sont dans la fenêtre qui s'ouvre. Les liens du pied de page ont partout la même présentation (soulignés au survol seulement).
- Nouveauté : l'indication « Lecture seule » en haut de page disparaît.

## 3.39 — 14 novembre 2026

- Nouveauté : « Raccourcis » quitte le sélecteur d'applis et passe en pied de page, comme dans Check. La touche ? ouvre toujours la liste.

## 3.38 — 11 novembre 2026

- Nouveauté : « Coller depuis Excel » revient comme avant (le remplissage des pièces existantes est retiré). La fenêtre explique maintenant qu'il faut au minimum une longueur et un nombre de pièces par ligne, et prévient quand aucune colonne n'est réglée sur « Longueur ».

## 3.37 — 11 novembre 2026

- Nouveauté : « Coller depuis Excel » peut remplir les pièces déjà saisies : collez juste une colonne (quantités, repères, longueurs ou profilés), les valeurs vont dans les pièces de la liste, dans l'ordre, sans en créer de nouvelles.

## 3.36 — 11 novembre 2026

- Nouveauté : « Coller depuis Excel » reconnaît les quantités écrites avec leur unité (« 103 Pces ») et ne prend plus un code comme « E04 » pour un nombre : les colonnes longueur et quantité sont trouvées toutes seules.

## 3.35 — 11 novembre 2026

- Nouveauté : l'appli est réservée aux comptes de l'équipe. Sans compte, on passe par l'Accueil pour se connecter, puis on revient directement ici.

## 3.34 — 10 novembre 2026

- Nouveauté : le logo en haut à gauche de l'appli est maintenant le même que sur l'Accueil (pastille de couleur et pictogramme).
- Nouveauté : en haut à droite, le nom s'affiche (Prénom NOM) à la place de l'adresse mail.
- Nouveauté : un fondu doux quand on passe d'une appli à l'autre ou qu'on revient à l'Accueil (sur les navigateurs récents).

## 3.33 — 10 novembre 2026

- Nouveauté : chaque appli a maintenant son logo comme icône d'onglet et d'écran d'accueil, le même que sur l'Accueil.

## 3.32 — 10 novembre 2026

- Nouveauté : un bouton « Rechercher » (Ctrl K) en haut à droite, comme sur l'Accueil, dans toutes les applis. Il remplace la ligne « Rechercher » du menu des applis.

## 3.31 — 10 novembre 2026

- Nouveauté : la fiche de débit PDF prend l'en-tête et le pied de page communs aux PDF de la famille (nom de l'appli en petites capitales, date à droite, « Page 1 / 2 »).

## 3.30 — 10 novembre 2026

- Nouveauté : le menu des applis suit l'ordre d'usage : Check, Index, Access, puis Trame, Linear, Format, puis les autres.

## 3.29 — 10 novembre 2026

- Retrait de la ligne « Noter » du menu des applis (menu plus léger). Les boutons « Noter dans Check » des fiches, fournisseurs et éléments restent.

## 3.28 — 10 novembre 2026

- Nouveauté : la touche ? (ou « Raccourcis » en bas du menu des applis) affiche les raccourcis clavier de l'appli. Les icônes Rechercher et Noter du menu de Joint, Membrane et Strate sont maintenant comme dans les autres applis.

## 3.27 — 10 novembre 2026

- Nouveauté : le menu des applis propose « Noter » : ouvre Check dans un nouvel onglet avec une note déjà commencée par le numéro du chantier choisi dans l'Accueil.

## 3.26 — 10 novembre 2026

- Nouveauté : « Base commune » a une Corbeille : vous retrouvez vos calculs retirés depuis moins de 30 jours et vous pouvez les restaurer.

## 3.25 — 10 novembre 2026

- Nouveauté : un calcul partagé se range dans le chantier choisi dans l'Accueil quand son nom ne contient pas de numéro, au lieu de tomber dans « Tous ».

## 3.24 — 10 novembre 2026

- Nouveauté : dans le menu des applis, la ligne « Rechercher » est alignée avec les autres.

## 3.23 — 10 novembre 2026

- Nouveauté : « Mes projets » propose « Partager » (icône) : le calcul est enregistré sur la base commune, visible par l'équipe dans le dossier du chantier et ouvrable depuis n'importe quel ordinateur.

## 3.22 — 10 novembre 2026

- Nouveauté : Ctrl+K ouvre la recherche de l'Accueil (applis, chantiers, fiches Index, notes Check) dans un nouvel onglet ; le menu de l'appli propose aussi « Rechercher ».

## 3.21 — 10 novembre 2026

- Nouveauté : le chantier choisi dans l'onglet « Chantiers » de l'Accueil est proposé automatiquement dans le champ « Chantier » d'un nouveau projet.

## 3.20 — 9 novembre 2026

- Nouveauté : les messages de confirmation s'affichent en bas de l'écran et ne cachent plus les boutons de l'en-tête.

## 3.19 — 9 novembre 2026

- Nouveauté : Linear s'installe sur le téléphone (menu du navigateur, « Ajouter à l'écran d'accueil ») et s'ouvre aussi sans réseau. Les projets restent sur le poste.

## 3.18 — 9 novembre 2026

- Nouveauté : au téléphone, les liens du pied de page (« Conçu par », « Sauvegarde », « Suggestion / bug ») se touchent plus facilement.

## 3.17 — 9 novembre 2026

- Nouveauté : un résultat qui s'arrondit à zéro s'affiche « 0 » et plus jamais « -0 ».

## 3.16 — 9 novembre 2026

- Nouveauté : les nombres collés d'Excel sont lus correctement (« 1.250,5 » donne 1250,5 mm) ; un nombre illisible (« 12..5 », « 1,2,3 ») est refusé au lieu d'être deviné.

## 3.15 — 9 novembre 2026

- Nouveauté : un plan avec beaucoup de longueurs différentes (plus de 60 dans un même profilé) ne fait plus planter l'onglet : le calcul rapide est gardé au lieu du mode Ultra, qui manquait de mémoire.

## 3.14 — 8 novembre 2026

- Technique : nettoyage de la configuration, qui pointait encore vers d'anciens projets Supabase ; aucun changement visible.

## 3.13 — 8 novembre 2026

- Technique : les données sont passées sur le nouveau serveur Supabase en Suisse (adresse, clé et mémoire de connexion mises à jour). Il faut se reconnecter une fois.

## 3.12 — 7 novembre 2026

- Correction : le texte de l'écran de connexion est raccourci pour tenir sur une ligne.

## 3.11 — 7 novembre 2026

- Nouveauté : le menu des applis propose maintenant Joint (dilatation et joints) et Membrane (étanchéité).

## 3.10 — 6 novembre 2026

- Le menu des applis propose Joint (en préparation), pour le concepteur seulement : aucune Nouveauté à annoncer à l'équipe.

## 3.9 — 4 novembre 2026

- Nouveauté : sans compte, on ne peut plus exporter ni importer de fichier JSON (sauvegarde complète, projets) : un message invite à se connecter avec son compte Index. Les exports PDF et Excel gardent leurs 3 essais gratuits.

## 3.8 — 4 novembre 2026

- Nouveauté : en mode sombre, les champs de date (calendrier et chiffres) ne restent plus noirs sur fond sombre : ils suivent le thème et se lisent bien.

## 3.7 — 4 novembre 2026

- Nouveauté : le bandeau affiche seulement l'adresse email quand on est connecté (sans « Connecté · »), comme dans toutes les autres applis.

## 3.6 — 4 novembre 2026

- Nouveauté : « Se connecter » est maintenant en haut de la page, comme dans Index ; se connecter dans une appli connecte toutes les autres.
- Nouveauté : sans compte, Linear reste utilisable (saisie, calcul, enregistrement local) et offre 3 exports de découverte (PDF atelier, Excel, projets .json, sauvegarde). Ensuite, les exports demandent de se connecter avec son compte Index.

## 3.5 — 1er novembre 2026

- Nouveauté : sur téléphone, Linear s'affiche sans déborder, chaque pièce est une carte facile à remplir, et une pastille « Voir le résultat » apparaît après un calcul.
- Les actions du bandeau (Mes projets, Nouveau, Sauvegarder, PDF atelier) sont regroupées dans un menu « ⋯ » sur téléphone ; boutons de 40 px minimum.
- Message plus précis quand aucune pièce n'a pu être placée.
- Lien « Aller à Lancer l'optimisation » au clavier ; colonne d'actions nommée pour les lecteurs d'écran.

## 3.4 — 1er novembre 2026

- Nouveauté : le mode clair ou sombre que tu choisis dans une appli est repris dans toutes les autres.
- Le réglage clair / sombre est aussi enregistré dans une clé commune à toutes les applis (`outils-theme`, même site) ; la clé propre à l'appli est conservée.

## 3.3 — 31 octobre 2026

- Toutes les applis sont maintenant sur GitHub Pages : le sélecteur d'applis pointe vers `https://outils-hn.github.io/<Appli>/` à la place des adresses Lovable. Les liens vers les fiches d'Index (`?fiche=`, `?q=`, création de compte) ouvrent `https://outils-hn.github.io/Index/`.

## 3.2 — 31 octobre 2026

- Publication sur GitHub Pages (`https://outils-hn.github.io/Linear/`) : l'appli est construite en mode SPA statique, sans serveur.
- Nouveau workflow « Pages » : construction avec le sous-dossier `/Linear/`, page de repli `404.html`, déploiement automatique à chaque fusion sur `main`.
- Pages « Page introuvable » et « Cette page ne s'est pas chargée » en français.
- Les données gardées dans le navigateur à l'ancienne adresse (`lovable.app`) ne suivent pas automatiquement : faire une « Sauvegarde » avant de changer d'adresse, puis la restaurer à la nouvelle.

## 3.1 — 31 octobre 2026

- Adresses mises à jour après le renommage du compte GitHub en `outils-hn` : « Suggestion / bug » ouvre l'Accueil sur `https://outils-hn.github.io/`, et le sélecteur d'applis pointe vers Strate (`https://outils-hn.github.io/Strate/`) et Trame (`https://outils-hn.github.io/Trame/`), publiées sur GitHub Pages.
