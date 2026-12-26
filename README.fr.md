# Scanner de cartes Yu-Gi-Oh!

[🇩🇪 Deutsch](README.md) · [🇬🇧 English](README.en.md) · [🇪🇸 Español](README.es.md) · [🇫🇷 Français](README.fr.md) · [🇯🇵 日本語](README.ja.md)

**🌍 Multilingual :** application en allemand, anglais, espagnol, français et japonais.

Application Android : photographie une carte Yu-Gi-Oh!, laisse l’application la reconnaître, consulte sa valeur et ajoute-la à ta collection. La reconnaissance se fait sur le téléphone, sans serveur dédié, sans compte et **sans clé API**.

<p>
  <img src="docs/bilder/fr/start.webp" width="190" alt="Écran d’accueil">
  <img src="docs/bilder/fr/ergebnis.webp" width="190" alt="Carte reconnue">
  <img src="docs/bilder/fr/preise.webp" width="190" alt="Prix avec source et date">
  <img src="docs/bilder/fr/centering.webp" width="190" alt="Centrage avec lignes déplaçables">
</p>

## Ce que l’application sait faire
- **Reconnaître une carte :** nom, set, numéro de carte et langue à partir d’une photo (allemand, anglais, français, italien, espagnol, portugais, japonais). Le catalogue connaît 14 752 cartes et 237 831 impressions.
- **Demander au lieu de deviner :** tu choisis toi-même la rareté, l’édition ou la version Cardmarket quand elles ne sont pas certaines.
- **Afficher les prix :** Cardmarket (Europe) et TCGplayer (États-Unis), toujours avec la source et la date. S’il manque un prix, l’application affiche « non disponible ».
- **Mesurer le centrage :** proportion des bords du recto. Tu peux déplacer les lignes toi-même.
- **Collection :** enregistre tes cartes avec ta propre photo et trie-les par valeur, set ou date du scan.
- **Choisir la langue :** l’application la demande au premier démarrage ; tu peux ensuite la changer dans les réglages. Les noms des cartes et les raretés utilisent les termes officiels. Si aucun n’est connu, le nom anglais s’affiche.
- **Vendre :** un bouton ouvre la carte ou la recherche sur Cardmarket. Tu y crées l’annonce toi-même.

L’application n’affiche pas de prix PSA 10, car il n’existe aucune source gratuite. Elle renvoie à la place vers des exemplaires vendus sur eBay.

## Installer
Il te faut un téléphone avec **Android 8 ou plus récent**, environ 136 Mo pour le téléchargement et Internet pour les prix. Il n’y a pas de version iPhone.

1. Ouvre cette page sur ton téléphone et [télécharge **Yu-Gi-Oh-Scanner.apk**](https://github.com/gintomic2208/yugioh-karten-scanner/releases/latest/download/Yu-Gi-Oh-Scanner.apk).
2. Touche le fichier une fois téléchargé.
3. Android demande si ton navigateur peut installer des applications. Touche « Paramètres », autorise cette source et reviens en arrière.
4. Touche « Installer », puis ouvre « Yu-Gi-Oh! Scanner ».

Tu as déjà la version 1.0 ? Installe simplement la nouvelle par-dessus, ta collection est conservée.

Si Google Play Protect affiche un avertissement, c’est parce que l’application ne vient pas du Play Store. Tout le code source est ici pour vérification.

## Utiliser
1. Pose la carte à plat et sans pochette sur un **fond uni**.
2. Touche **Photographier la carte**. Les quatre coins doivent être visibles. **Choisir une photo** utilise une image existante.
3. Vérifie le nom et le numéro de carte. Choisis la rareté, l’édition et la version si l’application le demande.
4. Regarde les prix et le centrage, puis touche **Ajouter à la collection**.

Les photos et la collection sont stockées uniquement sur le téléphone. Si tu désinstalles l’application, elles sont perdues.

## Limites
- Testée avec 122 scans de cartes modifiés par logiciel pour ressembler à des photos de téléphone : sur deux passages, 121 à 122 cartes étaient correctes et 115 à 116 impressions exactes ont été trouvées sans question. Les résultats incertains sont signalés. Il n’y a pas encore de grand test avec de vraies photos de téléphone.
- Sur un fond chargé, le centrage est souvent faux (bord correct dans seulement 17 tests sur 40).
- Cardmarket donne un seul prix pour toutes les langues et éditions. Une 1ère Édition peut valoir nettement plus.
- Le centrage ne prédit pas une note PSA et l’application n’évalue pas l’état de ta carte.
- Aucune autre version n’est prévue pour le moment. Le catalogue date du 24/12/2026 ; l’application ne reconnaît pas les sets parus ensuite. Les prix restent à jour tant que les sources sont joignables.

## Compiler soi-même (pour les développeurs)
Ces instructions sont écrites pour Windows et y ont été testées.

**À installer une fois**
1. [Node.js](https://nodejs.org/) 24 ou plus récent et [Git](https://git-scm.com/downloads).
2. Uniquement pour l’APK : [JDK 21](https://learn.microsoft.com/java/openjdk/download#openjdk-21) et [Android Studio](https://developer.android.com/studio). Dans Android Studio, installe la plateforme Android SDK 37 sous « SDK Manager ».
3. Uniquement pour l’APK : définis les variables d’environnement `JAVA_HOME` (dossier du JDK) et `ANDROID_HOME` (en général `%LOCALAPPDATA%\Android\Sdk`), puis rouvre le terminal.

**Télécharger et démarrer**

Utilise un dossier court comme `C:\apps`. Les outils Android échouent avec des chemins très longs.

```
git clone https://github.com/gintomic2208/yugioh-karten-scanner.git
cd yugioh-karten-scanner
npm ci
npm run setup
npm run dev
```

`npm run setup` télécharge une seule fois les modèles de reconnaissance et le catalogue prêt à l’emploi (environ 220 Mo au total) et vérifie leurs sommes de contrôle. Après `npm run dev`, ouvre l’adresse affichée (en général `http://localhost:5173`) dans le navigateur. Les prix ne fonctionnent que dans l’application Android, car Cardmarket et TCGCSV bloquent les requêtes des navigateurs.

**Tester et créer l’APK**

```
npm test
npm run apk
```

`Yu-Gi-Oh-Scanner.apk` se trouve ensuite dans le dossier du projet. Il est signé avec la clé de débogage de ton ordinateur et ne peut donc pas être installé par-dessus la version de GitHub. Désinstalle celle-ci d’abord. **La collection de l’application est alors perdue.**

Nouveaux sets : lance l’un après l’autre `npm run download`, `npm run catalog`, `npm run names` et `npm run index`. Cela télécharge toutes les images de cartes et prend beaucoup de temps.

Sources, mesures et technique (en allemand) : [DOKU.md](DOKU.md)

## Licence
Le code source est sous [licence MIT](LICENSE) : tu peux l’utiliser, le modifier et le partager tant que le texte de la licence est joint. Les logos, les arrière-plans et les images de cartes en sont exclus. Les éléments de tiers ont leurs propres licences :
- Listes de sets, numéros et une partie des noms de cartes : [Yugipedia](https://yugipedia.com), CC BY-SA 4.0. Le catalogue qui en est tiré est sous la même licence.
- [YGOJSON](https://github.com/iconmaster5326/YGOJSON) : MIT
- Données et images des cartes : [YGOPRODeck](https://ygoprodeck.com). Images des cartes © Konami.
- Prix : Cardmarket (fichier de prix public) et TCGplayer via [TCGCSV](https://tcgcsv.com), taux de change de [Frankfurter](https://frankfurter.dev)
- [DINOv2](https://huggingface.co/onnx-community/dinov2-small) et [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) : Apache-2.0
- Capacitor, Preact, ONNX Runtime : MIT

Projet de fan non officiel, sans lien avec Konami, Cardmarket ou PSA. Yu-Gi-Oh! et les images des cartes appartiennent à leurs ayants droit.
