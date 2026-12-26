# Yu-Gi-Oh! Karten-Scanner

[🇩🇪 Deutsch](README.md) · [🇬🇧 English](README.en.md) · [🇪🇸 Español](README.es.md) · [🇫🇷 Français](README.fr.md) · [🇯🇵 日本語](README.ja.md)

**🌍 Multilingual:** App auf Deutsch, Englisch, Spanisch, Französisch und Japanisch.

Android-App: Yu-Gi-Oh!-Karte fotografieren, erkennen lassen, Wert ansehen und in der Sammlung speichern. Die Erkennung läuft auf dem Handy, ohne eigenen Server, ohne Konto und **ohne API-Key**.

<p>
  <img src="docs/bilder/start.webp" width="190" alt="Startbildschirm">
  <img src="docs/bilder/ergebnis.webp" width="190" alt="Erkannte Karte">
  <img src="docs/bilder/preise.webp" width="190" alt="Preise mit Quelle und Datum">
  <img src="docs/bilder/centering.webp" width="190" alt="Centering mit verschiebbaren Linien">
</p>

## Was die App kann
- **Karte erkennen:** Name, Set, Setnummer und Sprache aus einem Foto (Deutsch, Englisch, Französisch, Italienisch, Spanisch, Portugiesisch, Japanisch). Der Katalog kennt 14.752 Karten und 237.831 Drucke.
- **Nachfragen statt raten:** Seltenheit, Auflage oder Cardmarket-Fassung wählst du selbst, wenn sie nicht eindeutig sind.
- **Preise anzeigen:** Cardmarket (Europa) und TCGplayer (USA), jeweils mit Quelle und Datum. Fehlt ein Preis, steht dort „nicht verfügbar“.
- **Centering messen:** Randverhältnis der Vorderseite. Die Linien kannst du selbst verschieben.
- **Sammlung:** Karten mit eigenem Foto speichern und nach Wert, Edition oder Scandatum sortieren.
- **Sprache wählen:** Beim ersten Start fragt die App nach der Sprache, später änderst du sie in den Einstellungen. Kartennamen und Seltenheiten zeigt sie mit den offiziellen Bezeichnungen. Ist keine bekannt, bleibt der englische Name stehen.
- **Verkaufen:** Ein Knopf öffnet die Karte oder die Suche auf Cardmarket. Das Angebot stellst du dort selbst ein.

PSA-10-Preise zeigt die App nicht, weil es dafür keine freie Quelle gibt. Stattdessen verlinkt sie verkaufte Exemplare auf eBay.

## Installieren
Du brauchst ein Handy mit **Android 8 oder neuer**, rund 136 MB für den Download und Internet für die Preise. Für das iPhone gibt es die App nicht.

1. Öffne diese Seite auf dem Handy und lade [**Yu-Gi-Oh-Scanner.apk** herunter](https://github.com/gintomic2208/yugioh-karten-scanner/releases/latest/download/Yu-Gi-Oh-Scanner.apk).
2. Tippe die Datei nach dem Download an.
3. Android fragt, ob dein Browser Apps installieren darf. Tippe auf „Einstellungen“, erlaube es für diese Quelle und geh zurück.
4. Tippe auf „Installieren“ und öffne danach „Yu-Gi-Oh! Scanner“.

Hast du schon Version 1.0? Dann installiere die neue einfach darüber, deine Sammlung bleibt erhalten.

Warnt Google Play Protect, liegt das daran, dass die App nicht aus dem Play Store kommt. Der ganze Quellcode steht hier zum Nachsehen.

## Benutzen
1. Leg die Karte flach und ohne Hülle auf einen **einfarbigen Untergrund**.
2. Tippe auf **Karte fotografieren**. Alle vier Ecken müssen im Bild sein. Mit **Foto auswählen** nimmst du ein vorhandenes Bild.
3. Prüfe Name und Setnummer. Wähle Seltenheit, Auflage und Fassung, wenn die App danach fragt.
4. Sieh dir Preise und Centering an und tippe auf **In Sammlung speichern**.

Fotos und Sammlung liegen nur auf dem Handy. Wenn du die App deinstallierst, sind sie weg.

## Grenzen
- Getestet wurde mit 122 Kartenscans, die per Programm wie Handyfotos verfremdet wurden: In zwei Durchläufen stimmten 121 bis 122 Karten, der genaue Druck 115- bis 116-mal ohne Nachfrage. Unsichere Ergebnisse kennzeichnet die App. Eine große Messung mit echten Handyfotos gibt es noch nicht.
- Auf unruhigem Untergrund stimmt das Centering oft nicht (Kante nur in 17 von 40 Tests richtig).
- Cardmarket nennt einen Preis für alle Sprachen und Auflagen. Eine 1. Auflage kann deutlich mehr wert sein.
- Das Centering sagt keine PSA-Note voraus, und den Zustand deiner Karte bewertet die App nicht.
- Weitere Versionen sind derzeit nicht geplant. Der Kartenkatalog hat den Stand 24.12.2026, später erschienene Sets erkennt die App nicht. Preise werden weiter aktuell abgerufen, solange die Quellen erreichbar sind.

## Selbst bauen (für Entwickler)
Die Anleitung ist für Windows geschrieben und dort getestet.

**Einmal installieren**
1. [Node.js](https://nodejs.org/) 24 oder neuer und [Git](https://git-scm.com/downloads).
2. Nur für die APK: [JDK 21](https://learn.microsoft.com/java/openjdk/download#openjdk-21) und [Android Studio](https://developer.android.com/studio). In Android Studio unter „SDK Manager“ die Android-SDK-Plattform 37 installieren.
3. Nur für die APK: die Umgebungsvariablen `JAVA_HOME` (Ordner des JDK) und `ANDROID_HOME` (meist `%LOCALAPPDATA%\Android\Sdk`) setzen und das Terminal neu öffnen.

**Herunterladen und starten**

Nimm einen kurzen Ordner wie `C:\apps`. Die Android-Werkzeuge scheitern an sehr langen Pfaden.

```
git clone https://github.com/gintomic2208/yugioh-karten-scanner.git
cd yugioh-karten-scanner
npm ci
npm run setup
npm run dev
```

`npm run setup` lädt einmalig die Erkennungsmodelle und den fertigen Kartenkatalog (zusammen rund 220 MB) und prüft ihre Prüfsummen. Nach `npm run dev` öffnest du die angezeigte Adresse (meist `http://localhost:5173`) im Browser. Preise gehen nur in der Android-App, weil Cardmarket und TCGCSV Abfragen aus dem Browser sperren.

**Testen und APK bauen**

```
npm test
npm run apk
```

Danach liegt `Yu-Gi-Oh-Scanner.apk` im Projektordner. Sie ist mit dem Debug-Schlüssel deines Rechners signiert und lässt sich deshalb nicht über die Version von GitHub installieren. Deinstalliere diese vorher. **Dabei geht die Sammlung in der App verloren.**

Neue Sets: nacheinander `npm run download`, `npm run catalog`, `npm run names` und `npm run index`. Das lädt alle Kartenbilder und dauert lange.

Quellen, Messwerte und Technik: [DOKU.md](DOKU.md)

## Lizenz
Der Quellcode steht unter der [MIT-Lizenz](LICENSE): Du darfst ihn nutzen, ändern und weitergeben, solange der Lizenztext dabei bleibt. Logos, Hintergründe und Kartenbilder sind davon ausgenommen. Für Bestandteile anderer gelten deren Lizenzen:
- Set-Listen, Setnummern und ein Teil der Kartennamen: [Yugipedia](https://yugipedia.com): CC BY-SA 4.0. Der daraus gebaute Katalog steht unter derselben Lizenz.
- [YGOJSON](https://github.com/iconmaster5326/YGOJSON): MIT
- Kartendaten und Bilder: [YGOPRODeck](https://ygoprodeck.com). Kartenbilder © Konami.
- Preise: Cardmarket (öffentliche Preisdatei) und TCGplayer über [TCGCSV](https://tcgcsv.com), Wechselkurs von [Frankfurter](https://frankfurter.dev)
- [DINOv2](https://huggingface.co/onnx-community/dinov2-small) und [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR): Apache-2.0
- Capacitor, Preact, ONNX Runtime: MIT

Inoffizielles Fanprojekt, keine Verbindung zu Konami, Cardmarket oder PSA. Yu-Gi-Oh! und die Kartenbilder gehören ihren Rechteinhabern.
