# Yu-Gi-Oh! Card Scanner

[🇩🇪 Deutsch](README.md) · [🇬🇧 English](README.en.md) · [🇪🇸 Español](README.es.md) · [🇫🇷 Français](README.fr.md) · [🇯🇵 日本語](README.ja.md)

**🌍 Multilingual:** app in German, English, Spanish, French and Japanese.

Android app: photograph a Yu-Gi-Oh! card, have it recognised, see its value and save it to your collection. Recognition runs on the phone, with no server of its own, no account and **no API key**.

<p>
  <img src="docs/bilder/en/start.webp" width="190" alt="Start screen">
  <img src="docs/bilder/en/ergebnis.webp" width="190" alt="Recognised card">
  <img src="docs/bilder/en/preise.webp" width="190" alt="Prices with source and date">
  <img src="docs/bilder/en/centering.webp" width="190" alt="Centering with movable lines">
</p>

## What the app can do
- **Recognise cards:** name, set, set number and language from one photo (German, English, French, Italian, Spanish, Portuguese, Japanese). The catalogue knows 14,752 cards and 237,831 prints.
- **Ask instead of guessing:** you choose the rarity, edition or Cardmarket version yourself when they are not clear.
- **Show prices:** Cardmarket (Europe) and TCGplayer (USA), each with source and date. If a price is missing, the app says “not available”.
- **Measure centering:** border ratio of the front. You can move the lines yourself.
- **Collection:** save cards with your own photo and sort them by value, set or scan date.
- **Choose a language:** the app asks for the language on first start; you can change it later in the settings. Card names and rarities use the official terms. If none is known, the English name is shown.
- **Sell:** one button opens the card or a search on Cardmarket. You create the offer there yourself.

The app does not show PSA 10 prices because there is no free source for them. Instead it links to sold copies on eBay.

## Install
You need a phone with **Android 8 or newer**, about 136 MB for the download and internet for the prices. There is no iPhone version.

1. Open this page on your phone and [download **Yu-Gi-Oh-Scanner.apk**](https://github.com/gintomic2208/yugioh-karten-scanner/releases/latest/download/Yu-Gi-Oh-Scanner.apk).
2. Tap the file once it has downloaded.
3. Android asks whether your browser may install apps. Tap “Settings”, allow it for this source and go back.
4. Tap “Install” and then open “Yu-Gi-Oh! Scanner”.

Already have version 1.0? Just install the new one over it; your collection is kept.

If Google Play Protect shows a warning, that is because the app does not come from the Play Store. The complete source code is here for you to check.

## Use
1. Place the card flat and without a sleeve on a **plain surface**.
2. Tap **Take a photo**. All four corners must be in the picture. **Choose a photo** uses an existing picture.
3. Check the name and set number. Choose the rarity, edition and version if the app asks.
4. Look at the prices and centering and tap **Save to collection**.

Photos and collection are stored only on the phone. If you uninstall the app, they are gone.

## Limits
- Tested with 122 card scans that were altered by software to look like phone photos: over two runs, 121 to 122 cards were right and 115 to 116 exact prints were found without asking. Uncertain results are marked as such. There is no large test with real phone photos yet.
- On a busy background the centering is often wrong (edge correct in only 17 of 40 tests).
- Cardmarket gives one price for all languages and editions. A 1st Edition can be worth considerably more.
- Centering does not predict a PSA grade, and the app does not judge the condition of your card.
- No further versions are planned at the moment. The card catalogue is from 24 December 2026; the app does not recognise sets released later. Prices stay current as long as the sources can be reached.

## Build it yourself (for developers)
These instructions were written for and tested on Windows.

**Install once**
1. [Node.js](https://nodejs.org/) 24 or newer and [Git](https://git-scm.com/downloads).
2. Only for the APK: [JDK 21](https://learn.microsoft.com/java/openjdk/download#openjdk-21) and [Android Studio](https://developer.android.com/studio). In Android Studio, install Android SDK Platform 37 under “SDK Manager”.
3. Only for the APK: set the environment variables `JAVA_HOME` (JDK folder) and `ANDROID_HOME` (usually `%LOCALAPPDATA%\Android\Sdk`) and reopen the terminal.

**Download and start**

Use a short folder such as `C:\apps`. The Android tools fail on very long paths.

```
git clone https://github.com/gintomic2208/yugioh-karten-scanner.git
cd yugioh-karten-scanner
npm ci
npm run setup
npm run dev
```

`npm run setup` downloads the recognition models and the finished card catalogue once (about 220 MB in total) and verifies their checksums. After `npm run dev`, open the address shown (usually `http://localhost:5173`) in your browser. Prices only work in the Android app because Cardmarket and TCGCSV block requests from browsers.

**Test and build the APK**

```
npm test
npm run apk
```

`Yu-Gi-Oh-Scanner.apk` is then in the project folder. It is signed with your computer’s debug key and therefore cannot be installed over the version from GitHub. Uninstall that one first. **This deletes the collection in the app.**

New sets: run `npm run download`, `npm run catalog`, `npm run names` and `npm run index` one after another. This downloads all card images and takes a long time.

Sources, measurements and technology (in German): [DOKU.md](DOKU.md)

## Licence
The source code is under the [MIT licence](LICENSE): you may use, change and share it as long as the licence text is included. Logos, backgrounds and card images are excluded. Parts by others are under their own licences:
- Set lists, set numbers and some of the card names: [Yugipedia](https://yugipedia.com), CC BY-SA 4.0. The catalogue built from them is under the same licence.
- [YGOJSON](https://github.com/iconmaster5326/YGOJSON): MIT
- Card data and images: [YGOPRODeck](https://ygoprodeck.com). Card images © Konami.
- Prices: Cardmarket (public price file) and TCGplayer via [TCGCSV](https://tcgcsv.com), exchange rate from [Frankfurter](https://frankfurter.dev)
- [DINOv2](https://huggingface.co/onnx-community/dinov2-small) and [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR): Apache-2.0
- Capacitor, Preact, ONNX Runtime: MIT

Unofficial fan project, not affiliated with Konami, Cardmarket or PSA. Yu-Gi-Oh! and the card images belong to their respective owners.
