# 遊戯王カードスキャナー

[🇩🇪 Deutsch](README.md) · [🇬🇧 English](README.en.md) · [🇪🇸 Español](README.es.md) · [🇫🇷 Français](README.fr.md) · [🇯🇵 日本語](README.ja.md)

**🌍 Multilingual（多言語対応）：** アプリはドイツ語、英語、スペイン語、フランス語、日本語に対応しています。

遊戯王カードを撮影するだけで、カードを認識して価格を表示し、コレクションに保存できるAndroidアプリです。認識はスマホ上で行われ、専用サーバーもアカウント登録も**APIキーも不要**です。

<p>
  <img src="docs/bilder/ja/start.webp" width="190" alt="スタート画面">
  <img src="docs/bilder/ja/ergebnis.webp" width="190" alt="認識したカード">
  <img src="docs/bilder/ja/preise.webp" width="190" alt="出典と日付つきの価格">
  <img src="docs/bilder/ja/centering.webp" width="190" alt="線を動かせるセンタリング測定">
</p>

## できること
- **カードの認識：** 1枚の写真からカード名、セット、カードナンバー、言語を読み取ります（ドイツ語、英語、フランス語、イタリア語、スペイン語、ポルトガル語、日本語）。カタログにはカード14,752種類、収録版237,831件が入っています。
- **推測せずに確認：** レアリティ、版、Cardmarketのバージョンがはっきりしない場合は、自分で選べます。
- **価格の表示：** Cardmarket（欧州）とTCGplayer（米国）の価格を、出典と日付つきで表示します。価格がない場合は「データなし」と表示します。円での価格や日本国内の相場には対応していません。
- **センタリングの測定：** 表面の余白の比率を測ります。線は自分で動かせます。
- **コレクション：** 自分で撮った写真と一緒に保存し、価値、セット、スキャン日で並べ替えられます。
- **言語の選択：** 初回起動時に言語を選びます。後から設定で変更できます。カード名とレアリティは公式の名称で表示します。公式名が分からない場合は英語名を表示します。
- **販売：** ボタンでCardmarketのカードページまたは検索を開きます。出品はご自身で行います。

PSA 10の価格は、無料のデータ元がないため表示しません。代わりにeBayの販売済み商品へのリンクを表示します。

## インストール
**Android 8以降**のスマホ、ダウンロード用に約136 MBの空き、価格の取得にインターネット接続が必要です。iPhone版はありません。

1. スマホでこのページを開き、[**Yu-Gi-Oh-Scanner.apk**をダウンロード](https://github.com/gintomic2208/yugioh-karten-scanner/releases/latest/download/Yu-Gi-Oh-Scanner.apk)します。
2. ダウンロードしたファイルをタップします。
3. ブラウザからのアプリのインストールを許可するか聞かれたら、「設定」をタップして許可し、前の画面に戻ります。
4. 「インストール」をタップし、「Yu-Gi-Oh! Scanner」を開きます。

バージョン1.0をお使いの場合は、そのまま上書きインストールできます。コレクションは残ります。

Google Playプロテクトの警告が出るのは、Playストアのアプリではないためです。ソースコードはすべてここで確認できます。

## 使い方
1. カードをスリーブから出し、**無地の平らな場所**に置きます。
2. **カードを撮影**をタップします。四隅がすべて写るようにしてください。**写真を選択**で既存の写真も使えます。
3. カード名とカードナンバーを確認します。アプリに聞かれたら、レアリティ、版、バージョンを選びます。
4. 価格とセンタリングを確認し、**コレクションに保存**をタップします。

写真とコレクションはスマホだけに保存されます。アプリをアンインストールすると消えます。

## 制限事項
- スマホ写真に似せて加工したカード画像122枚でテストしました。2回の測定で、カードは121～122枚、収録版は115～116枚を確認なしで正しく認識しました。不確かな結果はその旨を表示します。実際のスマホ写真での大規模なテストはまだ行っていません。
- 模様のある背景では、センタリングが正しく測れないことがよくあります（40件中、端を正しく検出できたのは17件）。
- Cardmarketの価格は、すべての言語と版をまとめたものです。1st Editionはこれよりかなり高いことがあります。
- センタリングからPSAのグレードは予測できません。カードの状態も評価しません。
- 今のところ、次のバージョンの予定はありません。カタログは2026年12月24日時点のもので、それより後に発売されたセットは認識できません。価格は、データ元に接続できる限り最新のものを取得します。

## 自分でビルドする（開発者向け）
この手順はWindows用で、Windowsで動作を確認しています。

**最初に一度だけインストール**
1. [Node.js](https://nodejs.org/) 24以降と[Git](https://git-scm.com/downloads)
2. APKを作る場合のみ：[JDK 21](https://learn.microsoft.com/java/openjdk/download#openjdk-21)と[Android Studio](https://developer.android.com/studio)。Android Studioの「SDK Manager」でAndroid SDK Platform 37をインストールします。
3. APKを作る場合のみ：環境変数`JAVA_HOME`（JDKのフォルダー）と`ANDROID_HOME`（通常は`%LOCALAPPDATA%\Android\Sdk`）を設定し、ターミナルを開き直します。

**ダウンロードと起動**

`C:\apps`のような短いパスのフォルダーを使ってください。パスが長すぎるとAndroidのツールが失敗します。

```
git clone https://github.com/gintomic2208/yugioh-karten-scanner.git
cd yugioh-karten-scanner
npm ci
npm run setup
npm run dev
```

`npm run setup`は、認識モデルと作成済みのカタログ（合計約220 MB）を一度だけダウンロードし、チェックサムを確認します。`npm run dev`の後、表示されたアドレス（通常は`http://localhost:5173`）をブラウザで開きます。CardmarketとTCGCSVはブラウザからのアクセスを許可していないため、価格はAndroidアプリでのみ表示されます。

**テストとAPKの作成**

```
npm test
npm run apk
```

プロジェクトのフォルダーに`Yu-Gi-Oh-Scanner.apk`ができます。お使いのPCのデバッグキーで署名されるため、GitHub版への上書きインストールはできません。先にGitHub版をアンインストールしてください。**その際、アプリ内のコレクションは消えます。**

新しいセットに対応するには、`npm run download`、`npm run catalog`、`npm run names`、`npm run index`を順に実行します。すべてのカード画像をダウンロードするため、時間がかかります。

データ元、測定結果、技術情報（ドイツ語）：[DOKU.md](DOKU.md)

## ライセンス
ソースコードは[MITライセンス](LICENSE)です。ライセンス文を添付すれば、使用、変更、配布ができます。ロゴ、背景、カード画像は対象外です。第三者の素材には、それぞれのライセンスが適用されます。
- セットリスト、カードナンバー、カード名の一部：[Yugipedia](https://yugipedia.com)、CC BY-SA 4.0。これを元に作成したカタログも同じライセンスです。
- [YGOJSON](https://github.com/iconmaster5326/YGOJSON)：MIT
- カード情報と画像：[YGOPRODeck](https://ygoprodeck.com)。カード画像 © Konami
- 価格：Cardmarket（公開価格ファイル）、[TCGCSV](https://tcgcsv.com)経由のTCGplayer。為替レート：[Frankfurter](https://frankfurter.dev)
- [DINOv2](https://huggingface.co/onnx-community/dinov2-small)、[PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR)：Apache-2.0
- Capacitor、Preact、ONNX Runtime：MIT

非公式のファンプロジェクトです。Konami、Cardmarket、PSAとは関係ありません。遊戯王およびカード画像の権利は、それぞれの権利者に帰属します。
