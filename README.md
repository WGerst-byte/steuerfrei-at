# SteuerFrei

**Barrierefreier Steuer-Ratgeber, Ersparnis-Rechner und Beleg-Tracker für Menschen mit Behinderung in Österreich.**

SteuerFrei ist eine installierbare Progressive Web App (PWA) für die Steuerjahre 2025 und 2026. Sie berechnet Pauschbeträge und tatsächliche Kosten nach § 34 und § 35 EStG, führt ein Fahrten- und Belegjournal und zeigt, welche Werte in welche Kennzahlen der Beilage L 1ab gehören.

Alle Finanz- und Gesundheitsdaten bleiben **ausschließlich lokal im Browser**. Es gibt keinen Server, kein Benutzerkonto, keine Analyse und keine Cloud-Übertragung.

![Startseite](docs/screenshots/home.png)

---

## Architektur-Übersicht

| Baustein | Umsetzung |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 7 |
| Styling | handgeschriebenes, tokenbasiertes CSS (kein externes UI-Framework, keine Webfonts) |
| PWA | `vite-plugin-pwa` (Workbox `generateSW`), eigenes `manifest.json`, Service Worker, Offline-Precache |
| Icons | eigenes SVG-Motiv, PNG-Varianten 192/512, maskable Icon, Apple-Touch-Icon |
| i18n | 7 Sprachen als lazy geladene JSON-Chunks; Deutsch ist Fallback; 917 Texte pro Sprache |
| Zustand | React Context + `localStorage` (`steuerfrei-at-data-v1`, `steuerfrei-at-settings-v1`) |
| Berechnung | reine TypeScript-Funktionen in `src/lib/calc.ts` |
| Export | CSV (UTF-8 mit BOM, Semikolon), JSON-Sicherung, Druckansicht/PDF über Browserdialog |
| Tests | TypeScript, i18n-Strukturprüfung, Playwright-End-to-End, axe-core-Audit |
| Hosting | statische Dateien aus `dist/`; Hash-Routing, daher kein Server-Rewrite nötig |

### Verzeichnisstruktur

```text
.
├─ public/
│  ├─ icons/                  # SVG- und PNG-App-Icons
│  └─ manifest.json           # PWA-Manifest
├─ scripts/
│  ├─ check-i18n.mjs          # Struktur- und Platzhalterprüfung aller Sprachen
│  └─ generate-icons.py       # reproduzierbare Icon-Erzeugung (Pillow)
├─ .github/workflows/
│  └─ deploy.yml              # automatische Veröffentlichung auf GitHub Pages
├─ src/
│  ├─ components/             # Header, Navigation, Formulare, Dialoge, KZ-Tabelle …
│  ├─ i18n/
│  │  ├─ dictionaries.ts      # Lazy-Loading der Sprachdateien
│  │  ├─ I18nProvider.tsx     # t(), list(), Formatierung
│  │  └─ locales/             # de, en, es, it, sr, hr, tr (vollständig)
│  ├─ lib/                    # Berechnung, Labels, Export, PWA-Hook
│  ├─ pages/                  # Home, Wizard, Wissen, Tracker, FinanzOnline
│  ├─ state/AppState.tsx      # lokale Datenhaltung und Migration
│  ├─ App.tsx                 # Hash-Router und App-Shell
│  ├─ main.tsx                # Sprach-Preload und Service-Worker-Registrierung
│  ├─ styles.css              # Designsystem, Dark/HC-Modus, Print, Responsive
│  └─ types.ts
├─ index.html
├─ vite.config.ts
└─ dist/                       # fertiger Production-Build
```

### Datenfluss

```text
Eingaben (Wizard/Tracker)
        │
        ▼
AppState (React Context) ──► localStorage (nur lokal)
        │
        ▼
calculate(profile, entries) ──► Freibeträge, Selbstbehalt, Steuerschätzung
        │
        ├──► Ergebnis-Ansicht
        ├──► FinanzOnline-KZ-Tabelle
        ├──► Druckansicht / PDF
        └──► CSV-/JSON-Export
```

---

## Funktionen

### Steuer-Assistent (7 Schritte)

1. **Grunddaten** – Steuerjahr, Grad der Behinderung, Behindertenpass, Pflegegeld, Diät, Erwerbssituation
2. **Mobilität** – Unzumutbarkeit öffentlicher Verkehrsmittel, § 29b-StVO-Nachweis, Kfz- oder Taxifreibetrag
3. **Fahrten** – Fahrten zu Ärzt:innen, Spital, Therapie, Apotheke und Reha; Kilometergeld oder Ticketkosten
4. **Hilfsmittel** – Rollstuhl, Hörgerät, Sehbehelf, Prothese, orthopädische Schuhe, barrierefreier Umbau
5. **Heilbehandlung** – Arzt-, Spitals-, Therapie-, Medikamenten- und Kurkosten inkl. Haushaltsersparnis
6. **Einkommen & Selbstbehalt** – allgemeine Krankheitskosten, Selbstbehaltssatz, Kinder, Alleinverdiener, Ersparnisschätzung
7. **Ergebnis** – Zusammenfassung, KZ-Tabelle, Export, Neuberechnung

Jede Eingabe wird automatisch lokal gespeichert. Über die Schrittleiste kann jederzeit zu einem früheren Schritt zurückgekehrt werden.

### Pauschbeträge und Zusatzkosten

- Pauschbetrag für Behinderung nach GdB (25–34 %: 124 € … ab 95 %: 1.198 €; 45–54 %: 401 € usw.)
- Diätverpflegung: 70 € / 51 € / 42 € pro Monat
- Kfz-Freibetrag: 190 € pro Monat; Taxikosten ohne Kfz: höchstens 153 € pro Monat
- Amtliches Kilometergeld für Pkw 2025/2026: 0,50 € pro km
- Haushaltsersparnis bei Kur/Reha mit Vollpension: 5,23 € pro Tag bzw. 156,96 € pro Monat
- Tatsächliche Hilfsmittel- und Heilbehandlungskosten zusätzlich zum Pauschbetrag (KZ 476)
- Allgemeine Krankheitskosten mit Selbstbehalt (KZ 730)

### FinanzOnline-Ausfüllhilfe

Die App erzeugt aus den Eingaben eine Tabelle mit Bereich, Kennzahl, Betrag und Hinweis, unter anderem:

| Bereich | Kennzahl |
| --- | --- |
| 3.6 Pauschbetrag für Behinderung | GdB-Feld |
| 3.7 Diätverpflegung | Diät-Kästchen |
| 3.9 Freibetrag eigenes Kfz | Kfz-Kästchen |
| 3.10 Taxikosten | 435 (Partner: 436) |
| 3.11 Hilfsmittel und Heilbehandlung | 476 (Partner: 417) |
| 3.12 Tatsächliche Kosten | 439 (Partner: 418) |
| Krankheitskosten mit Selbstbehalt | 730 |

Zusätzlich: Druckansicht/PDF, CSV-Export für das Archiv oder die Steuerberatung, vollständige JSON-Datensicherung und Import.

### Wissen und Leichte Sprache

- 12 Themenseiten zu § 34/§ 35 EStG, Fristen, Nachweisen, Selbstbehalt und typischen Fehlern
- Suche und Themenfilter
- Glossar mit 15 Steuerbegriffen; in Fremdsprachen wird der deutsche Originalbegriff in Klammern angezeigt
- Optionaler Modus „Leichte Sprache“ mit besonders kurzen Zusammenfassungen
- Offizielle Quellen (BMF, RIS, FinanzOnline) sind verlinkt

### Barrierefreiheit

- Grundschrift 18 px, Fließtext großzügig, Zeilenhöhe 1,65
- Schriftgrößen 100 %, 125 %, 150 % – gut sichtbar oben rechts
- Farbschemata Hell, Dunkel und Hoher Kontrast
- Klickflächen mindestens 48 × 48 px, Formularfelder 52 px hoch
- Sichtbarer Fokusring, Skip-Link, semantische Landmarks, `aria-current`, `aria-live`
- Formulare mit Labels, Hinweisen, Fehlermeldungen und `aria-describedby`
- Tab-Navigation im Tracker mit Pfeiltasten, Dialoge als native `<dialog>`-Elemente
- `prefers-reduced-motion`, `forced-colors` und Druck-Stylesheet
- Responsiv ohne horizontalen Überlauf – auch bei 150 % Schriftgröße auf 390 px Breite

> Die Oberfläche ist an **WCAG 2.2 AAA** orientiert. Automatisiert geprüft wurden WCAG 2.2 A/AA und Best Practices mit axe-core (0 Verstöße). Ein vollständiges AAA-Zertifikat – insbesondere Gebärdensprache und ein durchgängiges Leichte-Sprache-Angebot – ist damit nicht ausgestellt.

### Datenschutz

- Speicherung ausschließlich in `localStorage` des Browsers
- Keine Übertragung von Finanz- oder Gesundheitsdaten
- Keine Tracking-, Analyse- oder Werbe-Cookies
- Keine externen Schriften, Skripte oder CDNs
- Daten jederzeit als JSON exportierbar und vollständig löschbar
- Service Worker cached nur App-Dateien, keine Nutzerdaten

---

## Entwicklung

Voraussetzungen: Node.js ≥ 20.19 oder ≥ 22.12, npm.

```bash
npm install
npm run dev        # Entwicklungsserver
npm run build      # TypeScript-Prüfung + Production-Build in dist/
npm run preview    # Production-Build lokal ansehen
npm run check:i18n # alle 7 Sprachdateien auf Struktur und Platzhalter prüfen
```

### PWA installieren

Die App über **HTTPS** oder `localhost` öffnen:

- **Android/Chrome:** Browsermenü → „App installieren“; alternativ Installationssymbol in der Adressleiste
- **iPhone/iPad:** in Safari → Teilen → „Zum Home-Bildschirm“
- **Desktop:** Installationssymbol in der Adressleiste oder Browsermenü → „SteuerFrei installieren“

Nach dem ersten Laden ist die App offline verfügbar. Änderungen an `public/manifest.json` oder den Icons erfordern einen neuen Build.

---

## Auf GitHub veröffentlichen

### 1. Repository anlegen

1. Auf [github.com](https://github.com) anmelden.
2. Oben rechts **+ → New repository** wählen.
3. Name z. B. `steuerfrei-at`, Sichtbarkeit **Public** (für kostenlose GitHub Pages).
4. **Kein** README, **keine** `.gitignore` und **keine** Lizenz beim Anlegen hinzufügen – diese Dateien sind bereits im Projekt.
5. **Create repository** klicken und die angezeigte Repository-URL kopieren.

### 2. Variante A: GitHub Desktop (ohne Kommandozeile)

1. [GitHub Desktop](https://desktop.github.com/) installieren und mit dem GitHub-Konto anmelden. GitHub Desktop bringt Git mit.
2. **File → Add local repository** wählen und diesen Projektordner öffnen:
   `C:\Users\wgers\Documents\deepseek-harness\default-workspace`
3. GitHub Desktop meldet, dass noch kein Repository existiert → **create a repository** anklicken.
4. Name `steuerfrei-at`, lokalen Pfad bestätigen, **Create repository**.
5. Links unter **Changes** prüfen: `node_modules`, `dist`, `.npm-cache` und `tmp` dürfen **nicht** auftauchen – sie stehen in `.gitignore`.
6. Commit-Nachricht z. B. `Initial commit: barrierefreie SteuerFrei PWA` eingeben → **Commit to main**.
7. Oben **Publish repository** klicken, Haken bei „Keep this code private“ entfernen, falls das Repository öffentlich sein soll → **Publish repository**.

### 3. Variante B: Git-Kommandozeile

Git für Windows installieren: [git-scm.com/download/win](https://git-scm.com/download/win) oder:

```powershell
winget install --id Git.Git -e --source winget
```

Danach ein neues Terminal öffnen und im Projektordner ausführen:

```powershell
cd "C:\Users\wgers\Documents\deepseek-harness\default-workspace"
git init -b main
git add .
git status
```

`git status` muss `node_modules/`, `dist/`, `.npm-cache/` und `tmp/` ignorieren. Dann:

```powershell
git commit -m "Initial commit: barrierefreie SteuerFrei PWA"
git remote add origin https://github.com/<DEIN-USER>/steuerfrei-at.git
git push -u origin main
```

Beim ersten Push öffnet sich die GitHub-Anmeldung (Browser oder Personal Access Token). Die Repository-URL aus Schritt 1 verwenden.

### 4. GitHub Pages aktivieren

Das Projekt enthält bereits den Workflow `.github/workflows/deploy.yml`. Er baut die App bei jedem Push auf `main` und veröffentlicht sie auf GitHub Pages.

1. Im Repository **Settings → Pages** öffnen.
2. Unter **Build and deployment → Source** die Option **GitHub Actions** wählen.
3. Einmal **Actions → Deploy to GitHub Pages → Run workflow** starten, falls nicht bereits ein Push den Workflow ausgelöst hat.
4. Nach dem grünen Lauf erscheint die URL:
   `https://<DEIN-USER>.github.io/steuerfrei-at/`

Der Workflow setzt den Vite-Basispfad automatisch über `actions/configure-pages` (`VITE_BASE`). Dadurch funktionieren Assets, Manifest, Icons und Service Worker auch im Unterpfad eines Projekt-Repositories. Die App erfüllt auf GitHub Pages die HTTPS-Voraussetzung für die PWA-Installation.

> **Eigenen Build für Pages testen:**
>
> ```powershell
> $env:VITE_BASE="/steuerfrei-at/"
> npm run build
> Remove-Item Env:VITE_BASE
> ```
>
> Für eine eigene Domain oder ein Repository `<user>.github.io` ist `VITE_BASE="/"` richtig.

### 5. Vor der Veröffentlichung prüfen

- **Lizenz wählen:** Ohne Lizenz darf der Code rechtlich nicht frei weiterverwendet werden. Für eine offene Veröffentlichung ist z. B. die [MIT-Lizenz](https://choosealicense.com/licenses/mit/) eine einfache Option. Die Lizenzdatei `LICENSE` muss selbst angelegt werden; das Projekt enthält bewusst keine vorgegebene Lizenz.
- **Screenshots prüfen:** Die Beispielwerte in `docs/screenshots/` sind fiktiv. Vor dem Push kontrollieren, dass keine echten personenbezogenen Daten enthalten sind.
- **Keine Geheimnisse committen:** Das Projekt benötigt keine API-Schlüssel, `.env`-Dateien oder Zugangsdaten.
- **Rechtsstand prüfen:** Vor einer dauerhaften öffentlichen Veröffentlichung die Steuerwerte und Formulare erneut mit BMF/RIS abgleichen.
- **Datenschutz:** Die App überträgt keine Nutzerdaten. Das ist im README und in der App dokumentiert.

### 6. Spätere Änderungen veröffentlichen

Nach jeder Änderung:

```powershell
git add .
git commit -m "Beschreibung der Änderung"
git push
```

GitHub Actions baut und deployt automatisch. Der Service Worker aktualisiert die installierte PWA beim nächsten Laden; die App verwendet `autoUpdate`.

---

## Icons neu erzeugen

```bash
python scripts/generate-icons.py
```

Das Skript benötigt Pillow und erzeugt alle PNG-Varianten aus dem in `public/icons/icon.svg` hinterlegten Motiv.

---

## Rechtlicher Stand und Quellen

Rechtsstand der hinterlegten Werte: **Jänner 2026**, Steuerjahre 2025 und 2026.

- [BMF: Außergewöhnliche Belastungen bei Behinderungen](https://www.bmf.gv.at/themen/steuern/arbeitnehmerveranlagung/was-kann-ich-geltend-machen/aussergewoehnliche-belastungen/aussergewoehnliche-belastungen-bei-behinderung.html)
- [BMF: Beilage L 1ab 2025](https://formulare.bmf.gv.at/service/formulare/inter-Steuern/pdfs/2025/L1ab.pdf)
- [BMF: Steuertarif 2025/2026](https://www.bmf.gv.at/themen/steuern/arbeitnehmerveranlagung/steuertarif-steuerabsetzbetraege/steuertarif-steuerabsetzbetraege.html)
- [BMF: Kilometergeld](https://www.bmf.gv.at/themen/steuern/kraftfahrzeuge/kilometergeld.html)
- [RIS: § 35 EStG 1988](https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570)
- [FinanzOnline](https://finanzonline.bmf.gv.at/)

### Wichtige Hinweise und Grenzen

- Die App liefert eine **unverbindliche Schätzung**, keine Steuerberatung.
- Ob Kosten anerkannt werden, entscheidet das Finanzamt im Einzelfall.
- Belege sind mindestens **sieben Jahre** aufzubewahren und nicht mit der Erklärung zu übermitteln.
- Bei **ganzjährigem Pflegegeldbezug** entfällt der Pauschbetrag für Behinderung; Diät-, Kfz- und Taxifreibeträge bleiben grundsätzlich möglich.
- **Unterjähriger Pflegegeldbezug** und die Frage, ob der Pauschbetrag in diesem Jahr zusteht, sind rechtlich besonders zu prüfen. Die App geht von der Antwort „ganzjährig Ja/Nein“ aus und ersetzt keine Einzelfallprüfung.
- Bei tatsächlichen Kosten nach **KZ 439** dürfen die Pauschalen 3.6, 3.7, 3.9 und 3.10 nicht zusätzlich eingetragen werden. Die App weist darauf hin; die Variante ist als Orientierung gedacht.
- Fahrtkosten zur Apotheke werden nur bei engem Zusammenhang mit einer Heilbehandlung anerkannt; die Rechtsprechung ist streng.
- Die Steuerschätzung verwendet den Einkommensteuertarif und den Selbstbehalt, berücksichtigt aber keine weiteren Absetzbeträge, Sonderausgaben oder individuelle Besonderheiten.

---

## Qualitätssicherung

Durchgeführt mit dem Production-Build (`dist/`) auf einem lokalen HTTP-Server:

- `tsc --noEmit --noUnusedLocals --noUnusedParameters`: fehlerfrei
- `npm run check:i18n`: 7 Sprachen, je 917 Texte, identische Schlüssel, Array-Längen und Platzhalter
- axe-core: **0 Verstöße** auf Übersicht, Wizard-Schritt 1 und 7, Wissen, Tracker, FinanzOnline, Einstellungen und Glossar-Dialog (WCAG 2.2 A/AA + Best Practices)
- Playwright: kompletter Wizard-Durchlauf, lokale Speicherung, Sprachwechsel aller 7 Sprachen, CSV-, JSON-Export, Import, Reset
- Offline-Test: App startet nach dem ersten Laden ohne Netzwerk; Sprachwechsel und Wissensseite funktionieren offline
- Mobile 390 px: kein horizontaler Überlauf bei 100 % und 150 % Schriftgröße
- PWA: Manifest ohne Fehler, Service Worker mit Scope `/`, Installierbarkeit gegeben (Headless-Test meldet nur den erwarteten Incognito-Hinweis)
- Bundle: Haupt-Chunk ca. 115 kB gzip, Sprach-Chunks je ca. 18–20 kB gzip, Precache ca. 925 kB

![Wizard](docs/screenshots/wizard.png)

![Ergebnis](docs/screenshots/result.png)

![Wissen](docs/screenshots/knowledge.png)

---

## Lizenz und Kontakt

Dieses Projekt dient als barrierefreier Steuer-Ratgeber. Es steht Ihnen frei, den Code an Ihre Bedürfnisse anzupassen. Bitte prüfen Sie vor einer Veröffentlichung die aktuellen gesetzlichen Werte und lassen Sie die Inhalte fachlich prüfen.

**SteuerFrei 2026**
