# CODEWOORD - Het Raadspel

Een interactief klassenspel voor op het grootscherm. Twee teams spelen tegen elkaar: een speler zit met de rug naar het scherm, de klas ziet het woord. De speler stelt ja/nee-vragen en probeert het woord te raden voordat de tijd op is.

## Starten

Start een lokale webserver vanuit de projectmap:

```bash
python3 -m http.server 8080
```

Open vervolgens [http://localhost:8080](http://localhost:8080) in de browser.

## Spelverloop

1. Vul twee teamnamen in en klik **START SPEL**
2. Het scherm toont welk team aan de beurt is — de speler gaat met de rug naar het scherm zitten
3. Druk op **TOON WOORD** (of spatie) als de speler klaar zit
4. Het woord verschijnt groot in beeld met een aftellende timer
5. De speler stelt ja/nee-vragen aan de klas en probeert te raden
6. **Geraden?** → Druk op spatie of klik de knop → punt voor het team
7. **Tijd op?** → Geen punt, volgende beurt
8. De beurt gaat automatisch naar het andere team
9. Na alle rondes verschijnt de eindstand met de winnaar

## Bediening

| Toets   | Actie                          |
|---------|--------------------------------|
| `spatie` | Toon woord / Geraden / Volgende |
| `P`      | Pas (woord overslaan)           |

## Configuratie

Alle instellingen staan in `woorden.txt`:

```
timer=60
variabele
hyperlink
padding
print
...
```

- **Eerste regel**: `timer=` gevolgd door het aantal seconden per beurt
- **Overige regels**: één woord per regel (wordt automatisch geschud)
- Het aantal rondes wordt berekend op basis van het aantal woorden

## Scores opslaan

Na afloop kun je de scores downloaden als tekstbestand via de knop **SCORES OPSLAAN**.

## Bestanden

| Bestand        | Beschrijving                              |
|----------------|-------------------------------------------|
| `index.html`   | Pagina-structuur (5 spelschermen)         |
| `style.css`    | Neon game show styling en animaties       |
| `script.js`    | Spellogica, timer en geluidseffecten      |
| `woorden.txt`  | Woordenlijst en timerinstellingen         |

## Woordenlijst

De meegeleverde woorden zijn beginnersbegrippen uit:

- **HTML** — heading, hyperlink, afbeelding, tabel, tag, element, ...
- **CSS** — selector, eigenschap, kleur, marge, padding, lettertype, ...
- **Python** — print, invoer, lijst, voorwaarde, herhaling, woordenboek, ...
- **Algemeen** — variabele, datatype, loop, functie, operator, syntax, ...

Pas de lijst aan door `woorden.txt` te bewerken.
