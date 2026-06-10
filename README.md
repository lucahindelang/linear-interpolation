# Lineare Interpolation Web-App

Statische Web-App zur Berechnung einer linearen Interpolation zwischen zwei Punkten.

## Funktionen

- Eingabe von zwei Stuetzpunkten `(x0, y0)` und `(x1, y1)`
- Berechnung des interpolierten Werts fuer einen frei waehlbaren `x`
- Ausgabe von Steigung `m`, Achsenabschnitt `b` und Ergebnis `y(x)`
- Wertetabelle mit 11 Punkten zwischen `x0` und `x1`
- Textausgabe zum Kopieren
- Speicherung der Eingaben im Browser (localStorage)

## Formel

```text
y = y0 + (x - x0) * (y1 - y0) / (x1 - x0)
```

## GitHub Pages

1. Dateien in ein GitHub-Repository hochladen.
2. In GitHub unter `Settings -> Pages` als Source den Branch mit `index.html` auswaehlen.
3. Die erzeugte URL oeffnen, zum Beispiel:

```text
https://DEIN-NAME.github.io/DEIN-REPO/
```

Die App benoetigt keinen Build-Schritt und kann direkt als statische Seite gehostet werden.
