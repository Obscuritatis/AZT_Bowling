# Bowling AZT 2026: losse app online zetten

Iedereen ziet de uitslag en de spelregels live, zonder aan te melden.
Alleen jij kunt scores invullen en publiceren. Alles is gratis en draait enkel op GitHub.

## 1. Beheerder worden (eenmalig, ongeveer 5 minuten)

Alles draait op GitHub. Kijkers hebben niets nodig: ze openen de link of scannen de QR-code.
Jij vult de scores in en klikt op **Publiceer uitslag**. De app schrijft dan het bestand
`scores.json` in deze repository en na ongeveer een minuut ziet iedereen de nieuwe stand.
Wie de app open heeft, krijgt de nieuwe stand vanzelf (de app kijkt elke 30 seconden).

Om te mogen publiceren heb je een GitHub-sleutel (token) nodig:

1. Ga naar https://github.com/settings/personal-access-tokens/new
2. **Token name**: `Bowling AZT`. **Resource owner**: kies **pz-wzc**. **Expiration**: kies een datum na de bowlingavond.
3. **Repository access**: **Only select repositories** en kies **AZT_Bowling**.
4. **Permissions > Repository permissions > Contents**: zet op **Read and write**.
5. Klik onderaan op **Generate token** en kopieer de sleutel (begint met `github_pat_`).
6. Open de app, klik rechtsboven op **Beheerder**, plak de sleutel en klik op **Bewaar sleutel**.

De sleutel blijft alleen in die browser bewaard. Deel hem met niemand: wie hem heeft,
kan scores publiceren. Met **Afmelden** wis je hem uit de browser.

Tip: vul in op één toestel (bv. je laptop). Wat je invult maar nog niet publiceerde,
staat alleen op dat toestel.

## 2. Gebruiken

- De app staat op **https://pz-wzc.github.io/AZT_Bowling/** (GitHub Pages, tak `main`).
- Deel de link of de QR-code. Bovenaan staat de knop **Installeer als app** (Android en Chrome
  installeren meteen, op een iPhone toont de knop de stappen via Safari > Deel > Zet op beginscherm).
- Op een iPhone heeft de geïnstalleerde app een eigen geheugen: wil je daar invullen, plak je
  GitHub-sleutel dan ook in de geïnstalleerde app.
- Jij klikt rechtsboven op **Beheerder** (eenmalig, zie hierboven). Daarna zie je **Invoer per baan**.
- Na elk ingevuld wedstrijdblad klik je op **Publiceer uitslag**.

## Elk jaar opnieuw

1. **Nieuwe sleutel.** Je GitHub-sleutel vervalt op de datum die je koos. Maak een week voor de
   bowlingavond een nieuwe (zelfde stappen als in deel 1, of open de oude sleutel op GitHub en klik
   op **Regenerate token**). Klik in de app op **Afmelden**, dan op **Beheerder** en plak de nieuwe sleutel.
   Vul onder **Beheer** ook de vervaldatum van de sleutel in: de app waarschuwt je dan vanaf 30 dagen
   op voorhand (alleen jij ziet die melding).
2. **Nieuwe editie.** Onder **Beheer** klik je op **Nieuwe editie starten**. De banen worden leeg,
   de titel toont het nieuwe jaar. Klik op **Publiceer uitslag** zodat iedereen de nieuwe editie ziet.
3. **Vergelijken.** Het tabblad **Erelijst** toont de winnaars van elk jaar. In **Uitslag** kies je
   bovenaan een ouder jaar om de volledige stand van toen te bekijken.

Elke editie staat als eigen bestand in de map `data` (bv. `data/2027.json`), de lijst van edities
in `data/edities.json`. Een oude editie verbeteren kan door dat bestand op GitHub aan te passen.

**Datum van de avond.** De datum onder de titel staat in `data/edities.json` bij `datums`,
bv. `"datums": {"2027": "2027-03-03", "2028": "2028-03-01"}`. Pas dat bestand op GitHub aan
(potloodje > **Commit changes**) zodra de datum van een nieuwe editie vastligt.

## Oefenen

Onder **Beheer** kun je testgegevens laden en alles wissen. Publiceer je testgegevens,
dan ziet iedereen ze. Wis daarna alles en publiceer opnieuw voor de echte avond.
