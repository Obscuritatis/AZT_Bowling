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
2. **Token name**: `Bowling AZT`. **Expiration**: kies een datum na de bowlingavond.
3. **Repository access**: **Only select repositories** en kies **AZT_Bowling**.
4. **Permissions > Repository permissions > Contents**: zet op **Read and write**.
5. Klik onderaan op **Generate token** en kopieer de sleutel (begint met `github_pat_`).
6. Open de app, klik rechtsboven op **Beheerder**, plak de sleutel en klik op **Bewaar sleutel**.

De sleutel blijft alleen in die browser bewaard. Deel hem met niemand: wie hem heeft,
kan scores publiceren. Met **Afmelden** wis je hem uit de browser.

Tip: vul in op één toestel (bv. je laptop). Wat je invult maar nog niet publiceerde,
staat alleen op dat toestel.

## 2. Gebruiken

- De app staat op **https://obscuritatis.github.io/AZT_Bowling/** (GitHub Pages, tak `main`).
- Deel de link of de QR-code. Bovenaan staat de knop **Installeer als app** (Android en Chrome
  installeren meteen, op een iPhone toont de knop de stappen via Safari > Deel > Zet op beginscherm).
- Op een iPhone heeft de geïnstalleerde app een eigen geheugen: wil je daar invullen, plak je
  GitHub-sleutel dan ook in de geïnstalleerde app.
- Jij klikt rechtsboven op **Beheerder** (eenmalig, zie hierboven). Daarna zie je **Invoer per baan**.
- Na elk ingevuld wedstrijdblad klik je op **Publiceer uitslag**.

## Oefenen

Onder **Beheer** kun je testgegevens laden en alles wissen. Publiceer je testgegevens,
dan ziet iedereen ze. Wis daarna alles en publiceer opnieuw voor de echte avond.
