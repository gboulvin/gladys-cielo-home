# Cielo Home

Cielo Home (Breez) Klimaanlagen: Modus, Sollwert, Lüfter und Temperatur, über die Cielo-Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Cielo Home** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Erzeugen Sie einen API-Schlüssel im [Cielo-Webportal](https://home.cielowigle.com): Menü öffnen, Bereich **Home Assistant** wählen und den Schlüssel kopieren (ein Schlüssel gilt nur einmal; für einen neuen muss der alte widerrufen werden). Fügen Sie ihn in das Feld **API-Schlüssel** der Integration ein und speichern Sie. **Aktualisierungsintervall** legt fest, wie oft die Cloud gelesen wird (mindestens 60 s, standardmäßig 120 s). Die Schaltfläche **Verbindung testen** prüft den Schlüssel.

## Verwendung

Starten Sie eine Suche: Jedes Cielo-Gerät (Breez Max, Breez Edge Pro, Thermostate) erscheint mit Ein/Aus, Modus, Zieltemperatur, Lüfter, Temperatur und Luftfeuchtigkeit. Änderungen in der Cielo-App oder per Fernbedienung werden bei der nächsten Aktualisierung übernommen. Die Integration nutzt nur die Cielo-Cloud.

## Szenen und Dashboards

**Auslöser:** _Modus geändert_ und _Gerät offline_, mit Gerätefilter.

**Aktionen:** _Klimaanlage steuern_ (Betrieb, Modus, Sollwert, Lüfter: leere Felder bleiben unverändert) und _Klimaanlagen aktualisieren_.

**Widget:** _Klimaanlagen_ zeigt Temperatur, Sollwert und Modus jeder Anlage, mit Ein/Aus-Taste.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-cielo-home/issues).
