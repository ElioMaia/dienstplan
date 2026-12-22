# Dienstplan

Mit Dienstplan erstellst du Wochenpläne von Montag bis Freitag. Öffne
`index.html` direkt im Browser. Die Ordner `js/` und `css/` müssen neben der
HTML-Datei liegen. Für die Nutzung brauchst du weder Node.js noch einen Server.

**Speichere den Plan vor dem Schließen als CSV.** Die Plandaten bleiben standardmäßig im
Arbeitsspeicher des Browsers. Für die Darstellung lädt die Seite Bootstrap
und Schriftarten von externen Anbietern.

## Einen Plan bearbeiten

- Wähle die Kalenderwoche in der Werkzeugleiste. Die Pfeile ändern die
  Datumsüberschriften des aktuellen Plans.
- Öffne mit **+ Dienst**, **Ereignis** oder einem Klick in die Tabelle das
  Bearbeitungsfenster. Auf breiten Bildschirmen steht es links neben dem Plan.
- Auf dem Smartphone wechselst du zwischen einzelnen Wochentagen und der
  Wochenansicht. Der gewählte Tag ist für neue Einträge voreingestellt.
  CSV und Druck enthalten immer die ganze Woche.
- Beim Eingeben der Startzeit schlägt die App eine Endzeit nach 7 Stunden
  und 48 Minuten Arbeit plus 30 Minuten Pause vor, sofern sie am selben Tag liegt.
  Beide Zeiten dürfen auch leer bleiben.
- Mit **Auf alle Tage anwenden** erstellst du einen Eintrag für alle fünf Tage.
- Klicke einen Eintrag an, um ihn zu ändern oder zu löschen. Ein erneuter
  Klick hebt die Auswahl auf. Änderungen an Tag oder Teammitglied verschieben
  den Eintrag. Über **+ Weiterer Dienst** ergänzt du einen zweiten Dienst.
- Dienste derselben Person dürfen direkt aneinandergrenzen, sich aber nicht
  überschneiden. Bei einer Überschneidung zeigt das Formular den betroffenen
  Tag und Dienst an. Bei **Auf alle Tage anwenden** bleibt dann die gesamte
  Woche unverändert.
- **Urlaub**, **Krank** und **Feiertag** ersetzen die Dienste des jeweiligen
  Tages. Umgekehrt ersetzt ein Dienst eine Abwesenheit. Die voreingestellte
  Tagesarbeitszeit von 7,8 Stunden lässt sich pro Abwesenheit ändern.
- Ereignisse können ganztägig oder zeitgebunden sein. Der Titel unterstützt
  Zeilenumbrüche und `**Fettdruck**`. Die Legende unter der Tabelle ist editierbar.
- **Esc** schließt das Menü oder das Bearbeitungsfenster. Bei unbestätigten
  Eingaben fragt die App vor dem Verwerfen nach.
- **Strg/Cmd + Z** macht die letzte Änderung rückgängig. **Strg/Cmd + Umschalt + Z**
  wiederholt sie. Der Verlauf umfasst bis zu 50 Änderungen einschließlich
  Kalenderwoche und Legende. Ein Import startet einen neuen Verlauf.
- **Strg/Cmd + Rücktaste** leert die Woche nach Bestätigung. In Textfeldern
  bleiben die üblichen Tastenkürzel zur Textbearbeitung aktiv.

## Stunden und Pausen

Ab 30 Minuten Abstand beginnt ein neuer Arbeitsblock. Die Tabelle zeigt
zwischen den Diensten **Pause** an.
Diese Zeit liegt außerhalb der Dienste und wird nicht zusätzlich abgezogen.
Bei mehr als sechs Stunden Arbeitszeit in einem Block zieht die App für
diesen Block einmal 30 Minuten ab. **Pause** erscheint beim
Dienst, der die Grenze überschreitet. Ist dieser
Dienst kürzer als 30 Minuten, verteilt sich der restliche Abzug rückwärts
auf vorherige Dienste desselben Blocks.

So verteilt sich die Pause auf zwei direkt aufeinanderfolgende Dienste.

| Dienst        | Brutto | Pausenabzug | Netto |
| ------------- | -----: | ----------: | ----: |
| 08:00–14:00   |   6:00 |        0:15 |  5:45 |
| 14:00–14:15   |   0:15 |        0:15 |  0:00 |
| **Insgesamt** |   6:15 |        0:30 |  5:45 |

Die Wochensumme erscheint, sobald für alle fünf Tage anrechenbare Einträge
vorliegen. Das Wochenziel beträgt 39 Stunden mit 30 Minuten Toleranz.
Die Tabelle und der CSV-Export verwenden dieselben Nettominuten.
Der Export rundet Dezimalstunden je Eintrag auf zwei Nachkommastellen.

## CSV und Druck

- **Exportieren → CSV herunterladen** lädt eine Kopie herunter. **Speichern**
  (**Strg/Cmd + S**) aktualisiert bei unverändertem Dateinamen und erteilter
  Freigabe die geöffnete Datei. Bei geändertem Namen, neuen Plänen oder
  fehlendem Zugriff öffnet die App den Speicherdialog oder startet einen
  Download. Erst nach erfolgreichem Speichern wechselt das Speicherziel.
- Der Status unter dem Dateinamen zeigt ungespeicherte Änderungen an.
  Ein reiner Download bestätigt keinen Schreibvorgang. In diesem Fall
  bleibt der Warnhinweis beim Schließen aktiv.
- CSV-Export und Speichern übernehmen gültige Änderungen am ausgewählten Eintrag.
  Einen neuen Eintrag musst du vorher über das Formular hinzufügen.
- Ein erfolgreicher Import ersetzt den Plan samt Kalenderwoche und Legende.
  Bei einem Lesefehler oder ungültigen Daten bleiben der bisherige Plan,
  die Auswahl und das Speicherziel erhalten.
- CSV-Dateien verwenden UTF-8 und eine Kopfzeile. Der Export trennt Felder
  mit Semikolon. Der Import unterstützt auch Komma, ältere Tabellen ohne
  Typ-Spalte und ältere Exporte mit einer zusätzlichen Spalte für Fehlzeiten.
- Start- und Endzeit müssen gemeinsam gesetzt sein und am selben Tag liegen.
  Ungültige Zeiten, unbekannte Wochentage, überlappende Dienste derselben
  Person oder widersprüchliche Abwesenheiten führen zum Abbruch des Imports.
  Die Legende behält einfache Textformatierung,
  Absätze und Listen. HTML-Attribute werden beim Import entfernt.
- **Exportieren → Als PDF drucken** öffnet den Druckdialog für A4 im Querformat. Die App
  skaliert den Plan und blendet Formular und Werkzeugleiste aus.

## Optionale Wiederherstellung

Unter **… → Lokale Wiederherstellung** kannst du für die aktuelle Sitzung
eine Sicherung aktivieren. Nach Bestätigung legt die App eine Kopie des
ungespeicherten Wochenplans im lokalen Browserspeicher ab. Sie enthält
Namen und Abwesenheiten und ist für Personen mit Zugriff auf dasselbe
Browserprofil lesbar. Noch offene Formulareingaben sind nicht enthalten.

Beim erneuten Öffnen kannst du die Kopie laden oder verwerfen. Ein bestätigter
Speichervorgang, der Import eines anderen Plans oder das Deaktivieren der
Option entfernt die Kopie. Ein reiner Download lässt sie bestehen.
Die Verfügbarkeit des lokalen Speichers hängt vom Browser ab.

## Projektstruktur

| Pfad                         | Aufgabe                                                          |
| ---------------------------- | ---------------------------------------------------------------- |
| `index.html`                 | Markup und Ladereihenfolge der Skripte                           |
| `css/`                       | Basis, Bedienelemente, Tabelle und gemeinsames Drucklayout       |
| `js/app.js`                  | Initialisierung, Aktualisierung der Ansicht und Tastaturkürzel   |
| `js/config.js`               | Wochentage, Abwesenheitsarten, Arbeitszeit und Pausenvorgaben    |
| `js/domain/`                 | Zeitangaben, ISO-Wochen, Validierung und Pausenberechnung        |
| `js/state/schedule-store.js` | Dienste und Ereignisse anlegen, ändern, verschieben und löschen  |
| `js/state/history.js`        | Änderungsverlauf und Vergleich mit dem gespeicherten Stand       |
| `js/services/`               | CSV einlesen und erzeugen, Dateiaktionen und Druckvorbereitung   |
| `js/ui/`                     | Formular, Auswahl, Tabelle, Textformatierung und Wochensteuerung |
| `tests/`                     | Fachlogik, CSV-Kompatibilität und Bedienabläufe                  |

Die Skripte verwenden den gemeinsamen Namensraum `window.Dienstplan`.
`config.js` legt ihn an, `app.js` startet die Anwendung zum Schluss.
Die Fachlogik arbeitet ohne DOM. Die aktuelle Auswahl gehört zum Editor.
Der CSV-Import baut zunächst einen separaten Plan auf und ersetzt den
aktiven Plan erst nach erfolgreicher Prüfung.

## Entwicklung

Für die Entwicklungswerkzeuge brauchst du npm und eine kompatible
Node.js-Version, zum Beispiel Node.js 22 ab 22.22.2 oder Node.js 24 ab
24.15.0. Installiere die Werkzeuge aus der Lockdatei und führe alle Prüfungen aus.

```sh
npm ci
npm run check
```

| Befehl                 | Aufgabe                                               |
| ---------------------- | ----------------------------------------------------- |
| `npm test`             | Tests mit dem Node.js-Test-Runner und jsdom ausführen |
| `npm run lint`         | JavaScript mit ESLint prüfen                          |
| `npm run format:check` | Formatierung mit Prettier prüfen                      |
| `npm run format`       | Quelldateien und Tests formatieren                    |

Die UI-Tests laden das HTML und führen die lokalen Skripte in der Reihenfolge
der Seite aus. Dateiauswahl und Druckdialog werden simuliert. Prüfe bei
Änderungen an diesen Schnittstellen zusätzlich den CSV-Rundlauf und die
Druckvorschau im Browser.
