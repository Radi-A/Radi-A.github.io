Bolusrechner PWA v3

Verbesserungen für den Offline-Betrieb:
- App-Dateien werden beim ersten Online-Start vollständig vorab gecacht.
- Die Startseite wird bevorzugt aus dem lokalen Cache geladen.
- CSS, JavaScript, Manifest und Icons werden Cache-First geladen.
- Alte Cache-Versionen werden beim Update entfernt.
- Die App prüft selbst, ob alle Offline-Dateien vorhanden sind.
- Im Hauptfenster erscheint „Offline bereit“, sobald der Cache vollständig ist.
- In den Einstellungen kann „Offline-Dateien neu speichern“ ausgeführt werden.
- Wenn vom Browser unterstützt, wird persistenter Speicher angefordert.
- Die persönlichen Faktoren bleiben lokal auf dem Gerät gespeichert.

Empfohlene Installation auf dem iPhone:
1. PWA über eine HTTPS-Adresse in Safari öffnen.
2. Warten, bis „Offline bereit“ angezeigt wird.
3. Safari -> Teilen -> Zum Home-Bildschirm.
4. Die installierte App einmal mit Internet vom Home-Bildschirm aus öffnen.
5. Prüfen, dass dort ebenfalls „Offline bereit“ erscheint.
6. Danach Flugmodus einschalten und testen.

Hinweis:
iOS verwaltet PWA-Webspeicher selbst. Die App ist auf möglichst zuverlässige Offline-Nutzung ausgelegt,
aber eine PWA kann nicht garantieren, dass iOS ihren Cache unter allen Umständen unbegrenzt behält.
