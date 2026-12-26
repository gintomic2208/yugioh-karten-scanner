// Vorlage für alle Sprachen. Kern und Worker liefern immer diese deutschen Texte, auch gespeichert; übersetzt wird erst beim Anzeigen (siehe index.ts).
export const de = {
  // Reiter und Start
  tab_scan: 'Scannen', tab_collection: 'Sammlung', tab_donate: 'Spenden', tab_settings: 'Einstellungen',
  app_starting: 'App wird gestartet …', storage_blocked: 'Der Speicher der App lässt sich nicht öffnen. Ist auf dem Handy noch Platz frei?',
  worker_failed: 'Die Erkennung konnte nicht starten. Bitte die App neu öffnen und Android System WebView aktualisieren.',
  failed: 'Das hat nicht geklappt.', failed_detail: 'Das hat nicht geklappt. Bitte noch einmal versuchen. ({detail}, Speicher {gb} GB)',
  language: 'Sprache', language_choose: 'Sprache wählen', language_hint: 'Du kannst sie später in den Einstellungen ändern.', next: 'Weiter',

  // Scannen
  home_title: 'Was ist deine Karte wert?', take_photo: 'Karte fotografieren', pick_photo: 'Foto auswählen',
  home_tip: 'Leg die Karte flach und ohne Hülle auf einen einfarbigen Untergrund. Alle vier Ecken müssen im Bild sein.',
  recognizing: 'Karte wird erkannt …', again: 'Neu', result: 'Ergebnis', retake: 'Neu fotografieren',
  camera_denied: 'Die App darf nicht auf die Kamera zugreifen. Erlaube es in den Android-Einstellungen unter Apps > Yu-Gi-Oh! Scanner > Berechtigungen, oder wähle ein Foto aus der Galerie.',
  camera_empty: 'Die Kamera hat kein Foto geliefert. Du kannst stattdessen ein Foto aus der Galerie wählen.',
  your_photo: 'Dein Foto', evaluate_card: 'Karte {n} auswerten',
  recognized: 'Erkannt: {name}', which_card: 'Welche Karte ist es?', not_recognized: 'Karte nicht erkannt',
  print_hint: 'Nur der genaue Druck ist offen. Vergleiche die Setnummer auf deiner Karte (rechts unter dem Bild, zum Beispiel LOB-DE001) und wähle sie aus.',
  compare_hint: 'Die Erkennung ist nicht eindeutig. Vergleiche Bild und Setnummer mit deiner Karte.', search_hint: 'Suche die Karte über Namen oder Setnummer.',
  no_number: 'ohne Nummer', no_picture: 'Kein Bild',
  search_self: 'Selbst suchen', search_label: 'Name, Set oder Setnummer', search_example: 'z. B. LOB-DE001', all: 'Alle',
  nothing_found: 'Nichts gefunden. Versuche nur den Namen oder nur die Setnummer, zum Beispiel „LOB-DE001“.',
  number: 'Nr. {n}', number_unknown: 'Nr. unbekannt', other_card: 'Andere Karte wählen', details_loading: 'Kartendaten werden geladen …',
  rarity: 'Seltenheit', which_rarity: 'Welche Seltenheit hat deine Karte?', rarity_unknown: 'Seltenheit unbekannt',
  rarity_why: 'Davon hängt der Preis stark ab. Auf einem Foto ist der Glanz nicht sicher zu erkennen, deshalb entscheidest du.',
  edition: 'Auflage', which_edition: 'Welche Auflage hast du?',
  cm_version: 'Cardmarket-Fassung', cm_version_why: 'Cardmarket führt diese Karte in {n} Fassungen, etwa für andere Regionen oder Seltenheiten. Sieh sie dir an und wähle deine, sonst gibt es keinen Cardmarket-Preis.',
  version_view: 'Fassung {n} ansehen', version: 'Fassung {n}',
  retry: 'Erneut versuchen', prices_loading: 'Preise werden geladen …',
  save_copy: 'Weiteres Exemplar speichern', cancel: 'Abbrechen', saved_once: 'Diese Karte ist schon einmal in deiner Sammlung.', saved_often: 'Diese Karte ist schon {n}-mal in deiner Sammlung.',
  save: 'In Sammlung speichern', save_without: 'Ohne Preise speichern', save_failed: 'Die Karte konnte nicht gespeichert werden. Ist auf dem Handy noch Speicher frei?',

  // Hinweise zum Foto
  photo_no_card: 'Auf dem Foto ist keine Kartenvorderseite zu erkennen. Lege die Karte mit dem Bild nach oben auf einen einfarbigen Untergrund und fotografiere sie von oben.',
  photo_cut: 'Die Karte ist am Bildrand angeschnitten. Für das Centering müssen alle vier Ecken zu sehen sein.',
  photo_small: 'Die Karte ist klein im Bild. Geh näher heran, dann werden Nummer und Centering genauer.',
  photo_blurred: 'Das Foto ist unscharf. Halte das Handy ruhig und tippe zum Scharfstellen auf die Karte.',
  photo_glare: 'Auf der Karte spiegelt sich Licht. Dreh sie etwas oder fotografiere ohne Blitz.',
  photo_tilted: 'Das Foto ist schräg aufgenommen. Halte das Handy möglichst genau über die Karte.',
  photo_many: 'Mehrere Karten gefunden. Tippe auf dem Foto auf eine andere Karte, um sie auszuwerten.',
  photo_unreadable: 'Diese Datei lässt sich nicht als Bild öffnen. Bitte ein Foto als JPG oder PNG verwenden.',
  photo_tiny: 'Das Bild ist zu klein. Bitte ein größeres Foto verwenden.', photo_gone: 'Diese Aufnahme ist nicht mehr vorhanden. Bitte neu fotografieren.',
  card_unknown: 'Diese Karte gibt es im Katalog nicht.',

  // Auflagen
  edition_1st: '1. Auflage', edition_unlimited: 'Unlimitiert', edition_limited: 'Limitiert',
  hint_1st: 'Auf der Karte steht „1. Auflage“ oder „1st Edition“, links unter dem Bild oder ganz unten.', hint_unlimited: 'Auf der Karte steht kein Auflagenhinweis.', hint_limited: 'Auf der Karte steht „Limitierte Auflage“ oder „Limited Edition“.',

  // Woran man die Seltenheit erkennt
  hint_common: 'Nichts glänzt.', hint_short_print: 'Nichts glänzt, sieht aus wie eine Common.', hint_rare: 'Nur der Kartenname ist silbern.', hint_super: 'Nur das Bild glänzt, der Name nicht.', hint_ultra: 'Bild glänzt, Name ist gold.',
  hint_secret: 'Bild glänzt mit diagonalem Glitzermuster, Name in Regenbogenfarben.', hint_prismatic: 'Bild glänzt mit feinem Glitzermuster, Name in Regenbogenfarben.', hint_ultimate: 'Bild und Rahmen sind fühlbar geprägt, Name ist gold.',
  hint_ghost: 'Das Bild wirkt fast farblos und dreidimensional, Name ist silbern.', hint_starlight: 'Die ganze Karte glitzert mit feinem Kreuzmuster.', hint_collectors: 'Bild und Rahmen haben eine feine, fühlbare Struktur.',
  hint_quarter: 'Im Textfeld schimmert ein Wasserzeichen mit der „25“.', hint_platinum: 'Bild glänzt silbrig mit Glitzermuster.', hint_gold: 'Bildrahmen und Name sind gold.', hint_gold_secret: 'Goldener Rahmen, Bild mit Glitzermuster.',
  hint_starfoil: 'Die ganze Karte zeigt ein Sternmuster.', hint_shatterfoil: 'Die ganze Karte zeigt ein Splittermuster.', hint_mosaic: 'Die ganze Karte zeigt ein Mosaikmuster.',

  // Herkunft
  origin: 'Herkunft', booster: 'Booster', display: 'Display', released: 'Erschienen', scanned: 'Gescannt', unclear: 'nicht eindeutig', booster_unclear: 'Booster nicht eindeutig',
  booster_of: 'Booster „{set}“', display_of: 'Display „{set}“',
  origin_boxed: 'Manche Karten dieses Sets lagen auch in Special Editions oder Tins mit denselben Boostern.', origin_unboxed: 'Ob es zu diesem Booster ein eigenes Display gab, ist in den Daten nicht hinterlegt.',
  origin_deck: 'Karte aus dem Deck „{set}“, nicht aus einem Booster.', origin_tin: 'Karte aus einer Tin-Box („{set}“), nicht aus einem Display.', origin_tournament: 'Karte aus einem Turnier-Booster („{set}“), der nicht im Display verkauft wurde.',
  origin_promo: 'Promokarte („{set}“), nicht aus einem Booster.', origin_none: 'Keinem Booster oder Display eindeutig zuzuordnen.',

  // Preise
  prices: 'Preise', not_available: 'nicht verfügbar', no_date: 'ohne Datum', original: 'im Original {amount}',
  price_offer: 'Angebot', price_average: 'Marktdurchschnitt', price_sale: 'Echter Verkauf',
  raw_value: 'Wert raw (unbewertet)', raw_sale: 'Letzter Verkaufspreis, raw', psa: 'Wert und letzter Verkauf in PSA 10',
  psa_none: 'Für Yu-Gi-Oh! gibt es keine freie Datenquelle mit PSA-10-Preisen.', psa_ebay: 'Verkaufte PSA-10-Exemplare auf eBay ansehen',
  prices_stale: 'Diese Preise sind älter: Die Quelle war zuletzt nicht erreichbar. Stand der Abfrage: {day}.', more_prices: 'Weitere Preise', dollars: 'Dollarpreise sind mit dem Tageskurs umgerechnet.', ebay: 'Verkaufte Karten auf eBay ansehen',
  label_trend: 'Trendpreis', label_trend_version: 'Trendpreis Fassung {n} von {all}', label_market: 'Marktpreis aus Verkäufen', label_7: 'Verkaufsschnitt 7 Tage', label_30: 'Verkaufsschnitt 30 Tage', label_low: 'Günstigstes Angebot', label_day: 'Verkäufe des letzten Tages',
  note_languages: 'Cardmarket fasst alle Sprachen und Auflagen zu einem Preis zusammen.', note_editions: 'Cardmarket fasst Auflagen zu einem Preis zusammen.',
  how_order: 'Cardmarket nennt in den Preisdaten keine Seltenheit; sie ist aus der Reihenfolge der Produkte abgeleitet.', how_price: 'Cardmarket nennt in den Preisdaten keine Seltenheit; sie ist aus dem Preisabstand abgeleitet.', how_chosen: 'Fassung von dir gewählt.',
  note_english: 'Preis der englischen Ausgabe.', note_edition: 'Auflage: {edition}.', note_low: 'Beliebiger Zustand, oft stark bespielt.', note_day: 'Tagesschnitt echter Verkäufe. Einzelne Verkäufe veröffentlicht Cardmarket nicht.',
  missing_versions: 'Cardmarket führt {n} Fassungen dieser Karte, ohne sie in den Preisdaten zu unterscheiden. Wähle oben deine Fassung.', missing_product: 'Für diese Karte ist kein Cardmarket-Produkt eindeutig zuzuordnen.',
  missing_trend: 'Cardmarket meldet für diese Karte keinen Trendpreis.', missing_sale: 'Cardmarket meldet für den letzten Tag keinen Verkauf.',

  // Datenquellen
  source_rates: 'Die Kursquelle', offline: '{source} ist nicht erreichbar. Bitte die Internetverbindung prüfen.', limit: 'Das Abfragelimit von {source} ist erreicht. Bitte später erneut versuchen.',
  limit_hours: 'Das Abfragelimit von {source} ist erreicht. Wieder möglich in etwa {n} Stunden.', limit_minutes: 'Das Abfragelimit von {source} ist erreicht. Wieder möglich in etwa {n} Minuten.',
  source_refused: '{source} hat die Abfrage abgelehnt.', source_error: '{source} antwortet gerade nicht richtig (Fehler {n}).', source_garbled: '{source} hat eine unlesbare Antwort geschickt.', source_format: 'Die Preisdatei von Cardmarket hat ein neues Format.',

  // Cardmarket
  sell: 'Auf Cardmarket verkaufen', sell_exact: 'Öffnet die Seite genau dieser Karte. Beim Einstellen wählst du dort:',
  sell_search: 'Für diese Karte ist keine Produktseite bekannt. Der Knopf öffnet die Suche nach dem Namen, achte dort auf Set, Seltenheit und Fassung:',
  card: 'Karte', rarity_edition: 'Seltenheit, Auflage', condition: 'Zustand', condition_self: 'musst du selbst einschätzen', as_of: 'Stand {day}', sell_button: 'Auf Cardmarket inserieren', sell_button_search: 'Auf Cardmarket suchen',

  // Sammlung
  sort_by: 'Sortieren nach', sort_value: 'Wert', sort_edition: 'Edition', sort_date: 'Scandatum', sorted_down: 'Absteigend sortiert, umkehren', sorted_up: 'Aufsteigend sortiert, umkehren',
  collection_blocked: 'Die Sammlung lässt sich nicht öffnen. Bitte die App neu starten.', collection_loading: 'Sammlung wird geladen …', collection_empty: 'Hier landen deine gescannten Karten, mit deinem eigenen Foto.', scan_first: 'Erste Karte scannen',
  one_card: '1 Karte', many_cards: '{n} Karten', value_raw: 'Wert raw', without_price: '{n} ohne Preis', copies: '{n}× vorhanden',
  entry_gone: 'Diese Karte gibt es nicht mehr.', entry_blocked: 'Die Karte lässt sich nicht laden.', entry_loading: 'Karte wird geladen …', change_failed: 'Die Änderung konnte nicht gespeichert werden.', prices_kept: 'Die bisherigen Preise bleiben gespeichert.', delete_failed: 'Die Karte konnte nicht gelöscht werden.',
  photo_of_card: 'Dein Foto der Karte', show_cut: 'Zugeschnittene Karte zeigen', show_whole: 'Ganzes Foto zeigen', asked_on: 'Abgefragt am {day}', no_prices_yet: 'Für diese Karte wurden noch keine Preise geladen.', refreshing: 'Preise werden aktualisiert …', refresh: 'Preise aktualisieren',
  other_copies: 'Weitere Exemplare', delete_final: 'Endgültig löschen', keep: 'Behalten', delete_warning: 'Karte und Foto werden aus der App gelöscht. Das lässt sich nicht rückgängig machen.', delete_card: 'Karte löschen',

  // Centering
  centering: 'Centering', outer: 'Kartenkante', inner: 'Innenrahmen', left: 'links', right: 'rechts', top: 'oben', bottom: 'unten',
  frame_unclear: 'Auf dieser Karte ist kein Rahmen sicher zu erkennen, etwa bei Full-Art-Karten. Ziehe die vier Innenlinien auf eine durchgehende Randlinie. Gibt es keine, lässt sich das Centering so nicht messen.',
  card_flat: 'Deine Karte, entzerrt', lines: 'Messlinien', line_tap: 'Linie antippen und ziehen', line_back: 'Linie ein Stück nach links oder oben', line_forward: 'Linie ein Stück nach rechts oder unten', left_right: 'links / rechts', top_bottom: 'oben / unten',
  grade_ok: 'Vorderseite erfüllt die PSA-Centering-Vorgabe für {grade}.', grade: 'Note {n}', grade_none: 'Vorderseite liegt außerhalb der PSA-Vorgaben (schlechter als 90/10).', borderline: 'Knapp an der Grenze: Messfehler können hier entscheiden.',
  measured: 'Automatisch gemessen. Bitte prüfe, ob die Linien genau auf Kante und Rahmen liegen.', centering_only: 'Centering allein sagt keine PSA-Note voraus. Ecken, Kanten, Oberfläche und die Rückseite zählen ebenfalls und werden hier nicht geprüft.',

  // Einstellungen
  data: 'Daten und Lizenzen', catalog: '{cards} Karten, {prints} Drucke in 7 Sprachen, Stand {day}. Später erschienene Sets erkennt diese App-Version nicht.', data_local: 'Fotos und Sammlung liegen nur auf diesem Handy. Wenn du die App deinstallierst, sind sie weg.',
  license_lists: 'Set-Listen, Setnummern und Kartennamen: {link}, CC BY-SA 4.0, und YGOJSON, MIT', license_cards: 'Kartendaten und Bilder: {link}', license_prices: 'Preise: Cardmarket (tägliche Preisdatei) und TCGplayer (über TCGCSV), Wechselkurs von Frankfurter',
  license_models: 'Bildvergleich: DINOv2, Apache-2.0. Texterkennung: PaddleOCR, Apache-2.0', unofficial: 'Inoffizielle App, keine Verbindung zu Konami, Cardmarket oder PSA. Kartenbilder © Konami.',
  donate: 'App unterstützen', donate_about: 'Die App ist kostenlos. Wenn sie dir gefällt, kannst du freiwillig spenden. Den Betrag wählst du bei PayPal selbst.', donate_button: 'Mit PayPal spenden',
};
export type Texts = Record<keyof typeof de, string>;

/** Setzt Werte in die Platzhalter ein: „{n} Karten“. */
export const fill = (text: string, values: Record<string, string | number> = {}) => text.replace(/\{(\w+)\}/g, (all, k) => String(values[k] ?? all));
