# Quellen, Messwerte und Grenzen (Stand 24.12.2026)

## Quellen
| Zweck | Quelle | Bemerkung |
|---|---|---|
| Set-Listen, Setnummern aller Regionen, Seltenheiten | Yugipedia | CC BY-SA 4.0 |
| Kartennamen, Kartenbilder, Kartencodes | YGOPRODeck | Bilder liegen verkleinert in der App, kein Direktabruf |
| Namen es/ja, Auflagen, Erscheinungsdaten | YGOJSON | MIT |
| Preise Europa | Cardmarket, öffentliche Preisdatei | täglich; die App lädt nur den nötigen Ausschnitt |
| Preise USA | TCGplayer über TCGCSV | Zuordnung nach Nummer, Seltenheit und Auflage; Programmkennung ist Pflicht |
| Dollarkurs | Frankfurter | |
| PSA 10 | keine | Es gibt keine freie Quelle. Die App zeigt „nicht verfügbar“ und verlinkt verkaufte Exemplare auf eBay |

## Erkennung
Kanten suchen (`locate.ts`), Kandidaten mit den Katalogbildern vergleichen (DINOv2), Setnummer, Kartencode und Name lesen (PaddleOCR). Als sicher gilt ein Druck nur mit zwei unabhängigen Belegen und Abstand zum nächsten. Sonst fragt die App.

Gemessen an 122 beschrifteten Scans, die per Programm wie Handyfotos verfremdet wurden (schräg, verrauscht, unscharf, einfarbiger Untergrund). An einem Teil davon wurden die Einstellungen angepasst:
- Karte richtig: 122 von 122
- genauer Druck ohne Rückfrage richtig: 116, Rückfrage: 6, **sicher und falsch: 0**
- Kartenkante höchstens 1,2 % daneben: 115 von 122

Auf unruhigem Untergrund wird die Karte meist noch erkannt, die Kante fürs Centering stimmt aber nur in 17 von 40 Fällen. Meist meldet die App dann „kein Rahmen sicher zu erkennen“, in 2 von 40 Fällen war das Ergebnis trotzdem falsch.

## Preise
72 Stichproben gegen die Originaldaten: alle 41 vergleichbaren Cardmarket-Werte und alle 47 TCGplayer-Werte gleich. Geprüft ist damit das Ablesen, nicht jede Zuordnung von Karte zu Produkt.

## Grenzen
- Cardmarket nennt in der Produktdatei weder Set noch Seltenheit. Die Zuordnung ist aus Kartenliste, Datum und Reihenfolge abgeleitet. Wo sie nicht eindeutig ist (vor allem alte Sets), wählt der Nutzer die Fassung.
- Cardmarket hat einen Preis für alle Sprachen und Auflagen. Eine 1. Auflage kann deutlich mehr wert sein.
- „Letzter Verkauf“ ist der Tagesschnitt echter Verkäufe, kein Einzelverkauf.
- Die Seltenheit wird nicht aus dem Foto geraten, wenn ein Druck mehrere hat.
- Neue Sets brauchen einen neuen Katalog und eine selbst gebaute App (siehe README).
