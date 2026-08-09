Bolusrechner PWA v4 - speziell für GitHub Pages

Wesentliche Änderungen:
- Service Worker wird relativ zum aktuellen GitHub-Pages-Repository registriert.
- Der Scope orientiert sich automatisch am aktuellen Repository-Pfad.
- Keine harte Annahme über Benutzername oder Repository-Name.
- Offline-Prüfung kontrolliert den tatsächlichen Cache direkt.
- Falls Dateien fehlen, zeigt die Diagnose genau an, welche Datei fehlt.
- Cache-Warmup kann aus den Einstellungen erneut ausgelöst werden.
- Die App wartet nicht mehr dauerhaft auf eine MessageChannel-Antwort.
- Alte v3/v2-Cache-Versionen werden automatisch entfernt.
- Navigation und statische Dateien werden Cache-First bedient.
- Voreinstellungen werden lokal gespeichert.

GitHub Pages:
1. Den INHALT dieses Ordners in das Repository hochladen.
   Wichtig: index.html muss im veröffentlichten Root liegen.
2. In GitHub unter Settings -> Pages den passenden Branch/Ordner veröffentlichen.
3. Warten, bis die Pages-URL per HTTPS erreichbar ist.
4. Die Pages-URL auf dem iPhone direkt in Safari öffnen.
5. Warten, bis "Offline bereit" erscheint.
6. Falls nicht: "Diagnose" aufklappen.
7. Erst danach "Teilen" -> "Zum Home-Bildschirm".
8. Die installierte App einmal online öffnen und "Offline bereit" prüfen.
9. Danach Flugmodus testen.

Hinweis zu Updates:
GitHub Pages kann kurzzeitig noch alte Dateien ausliefern. Bei einem Update die Seite einmal neu laden.
Die v4 verwendet einen neuen Cache-Namen, damit alte v3-Dateien nicht weiterverwendet werden.

Wichtiger Hinweis:
iOS verwaltet den Webspeicher selbst. Die v4 ist auf eine möglichst robuste Offline-Nutzung ausgelegt,
aber keine PWA kann garantieren, dass iOS den Cache unter allen Umständen unbegrenzt behält.
