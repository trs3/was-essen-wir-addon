# Was essen wir? für Home Assistant OS

Gemeinsamer Familien-Essensplan mit Gerichten, Kochhistorie, Einkaufsliste und privatem Apple-Kalender-Abo. Die Anwendung läuft lokal in Home Assistant OS, beispielsweise in einer VM auf Proxmox. Im Betrieb ist keine Cloud-Anbindung nötig.

## Installieren

[![Repository in Home Assistant hinzufügen](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Ftrs3%2Fwas-essen-wir-addon)

Alternativ in **Einstellungen → Apps → App installieren → ⋮ → Repositories** (bei älteren HA-Versionen **Add-ons → Add-on-Store**) diese Adresse hinzufügen:

```text
https://github.com/trs3/was-essen-wir-addon
```

Danach **Was essen wir? → Installieren → Starten**. Den Image-Build abwarten; die VM benötigt dafür Internet, ausreichend RAM und mehrere GB freien Speicher. **Beim Booten starten** aktivieren und **Weboberfläche öffnen** wählen. Direkter Aufruf: `http://IP-DER-HA-VM:3000`.

Beim ersten Öffnen ein gemeinsames Haushalts-Passwort mit mindestens sechs Zeichen setzen. Beide iPhones verwenden dieselbe Serveradresse. Eine bestehende Installation lässt sich über **Einstellungen → Vollständige Sicherung herunterladen** und anschließend **Sicherung wiederherstellen** übertragen. Die Sicherung enthält eure privaten Daten und gehört nicht in dieses Repository. In der Zielinstallation einen neuen Kalender-Link erstellen.

## Daten und Updates

Die Daten liegen im dauerhaften privaten App-Verzeichnis `/data`. Bei Home-Assistant-Backups diese App mit auswählen; sie wird während der Sicherung kurz gestoppt. Vor Updates zusätzlich einen JSON-Export herunterladen. Änderungen mit neuer App-Version werden über den Store installiert.

Der Essensplan öffnet ein eigenes Browserfenster und verwendet seinen eigenen Haushaltszugang. Eine bestehende externe Home-Assistant-/Cloud-Adresse stellt den separaten Web-Port nicht automatisch bereit. Für unterwegs ein vorhandenes VPN oder einen HTTPS-Reverse-Proxy verwenden.

Weitere Informationen zu Port, HTTPS, Sicherungen und Fehlerdiagnose: [App-Dokumentation](was_essen_wir/DOCS.md).

## Version 1.6.0

- Unter „Gäste & Mengen → Personen verwalten“ könnt ihr Namen, Portionsfaktoren und individuelle Mengen direkt in einer Tabelle oder auf dem Handy in Karten ändern.
- Wechselt zwischen Gerichten und speichert alle Änderungen gemeinsam. Mit ↺ setzt ihr eine feste Menge auf den berechneten Wert zurück.
- Zieht die Personen am Griff in die gewünschte Reihenfolge oder nutzt dort die Pfeiltasten. Die Reihenfolge gilt auch für „Am Tisch“.

## Version 1.5.4

- Die Navigation zeigt bei „Historie“ die Anzahl vergangener eingeplanter Tage ohne Rückmeldung. „Nichts gekocht“ zählt als Rückmeldung.
- Unter „Gäste & Mengen → Personen verwalten“ lassen sich Namen alphabetisch oder per Pfeiltasten sortieren. Die Reihenfolge gilt auch für „Am Tisch“ und bleibt beim Bearbeiten erhalten.

## Version 1.5.3

Die Historie hat einen kompakteren Datumsabstand. Der heutige Gekocht!-Button steht rechts und verwendet das Logo-Kochtopfsymbol. Buttons und Kartenfarben reagieren mit sanften Übergängen. Erfolgreiches Kochen erhält eine Kochtopf- und Konfetti-Animation; neue Vorschläge blenden Gerichtname und Kategorie gemeinsam ein, ohne Symboldrehung oder künstliche Wartezeit. Reduzierte Bewegung wird berücksichtigt. In den Einstellungen steht automatisch die Paketversion.

Im App-Store nach Updates suchen und Version 1.5.3 installieren. Vorher sichern. Die [Raspberry-Pi-Anleitung](RASPBERRY-PI-ANLEITUNG.md) erklärt die Installation beider Apps neben Pi-hole ohne Home Assistant.

## Version 1.5.2

Der Wochenplan ist die neue Startansicht. Die heutige Karte ist hervorgehoben und enthält die Tagesaktionen. Die Gerichte stehen als kompakte Liste untereinander, mit größeren Namen und Kochinformationen neben dem dauerhaft sichtbaren Bearbeitungsstift. Tags und Zutaten sind in der Liste ausgeblendet; die Kochanzahl erscheint mit gelbem Kochtopfsymbol. Mobil stehen die Kochinformationen unter dem Namen. Der Wochenplan beginnt immer heute und benötigt kein Startdatumsfeld. Wochentag und Datum stehen auch heute oben; die Wochenkarten verwenden einheitlich geformte Buttons. Die Gestaltung entspricht „Wieder dran!“ mit hellen und dunklen Flächen, Desktop-Seitenleiste und mobiler Navigation.

Das optionale Modul **Gäste & Mengen** wird unter **Einstellungen → Euer Haushalt → Optionale Module** aktiviert. Personen erhalten Portionsfaktoren; alle stehen unter „Am Tisch“ und lassen sich per Antippen aktivieren. Aktive Personen nutzen die Farbe eingeplanter Gerichte. Neue Personen werden unter „Personen verwalten“ angelegt. Ihre Auswahl berechnet die Mengen pro Mahlzeit. Individuelle Mengen pro Person und Zutat sind möglich, beispielsweise ein Ei pro Kind. Die Daten sind in vollständigen JSON-Sicherungen enthalten und bleiben beim Ausschalten des Moduls erhalten.

Im App-Store nach Updates suchen und Version 1.5.2 installieren. Vorher eine Sicherung erstellen. Bestehende Haushaltsdaten bleiben erhalten; die App nicht deinstallieren. Alle Änderungen stehen im [Änderungsprotokoll](was_essen_wir/CHANGELOG.md).

## Stand der Prüfung

Für Version 1.5.3 wurden TypeScript-/Vite-Build, Frontendtests, Backend-/Pakettests und die ZIP-Struktur geprüft. Die Animationen wurden zusätzlich in Chromium und Safari/WebKit bei iPhone-Breite mit simulierten Serverantworten geprüft, einschließlich Speicherfehlern und reduzierter Bewegung. Ein Test auf einem echten iPhone sowie ein neuer Docker-/Supervisor-Prüflauf stehen für diesen Stand noch aus. Die folgenden Container-Ergebnisse beziehen sich auf Version 1.0.0.

Das ursprüngliche Paket wurde unter Docker Desktop auf Linux arm64 gebaut. Anmeldung, Kalender-Abo und Datenerhalt nach Container-Neustart wurden mit einem isolierten Test-Volume geprüft. Ein Start im echten Home-Assistant-Supervisor sowie ein amd64-Prüflauf stehen noch aus.
