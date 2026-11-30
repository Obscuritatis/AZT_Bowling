# Bowling AZT 2026: losse app online zetten

Iedereen ziet de uitslag en de spelregels live, zonder aan te melden.
Alleen jij meldt je aan (e-mail en wachtwoord) om scores in te vullen.
Alles is gratis. Reken op ongeveer 15 minuten.

## 1. Firebase-project aanmaken (scores bewaren)

1. Ga naar https://console.firebase.google.com en meld je aan met een Google-account.
2. Klik op **Project toevoegen**, noem het bijvoorbeeld `azt-bowling`. Google Analytics mag uit.
3. Links in het menu: **Build > Firestore Database > Database maken**.
   Kies locatie **europe-west1 (Belgium)** en **productiemodus**.
4. Open in Firestore het tabblad **Regels**. Vervang alles door de inhoud van `firestore.rules`,
   zet je eigen e-mailadres op de plaats van `JOUW_EMAIL_HIER` en klik op **Publiceren**.
5. Links: **Build > Authentication > Aan de slag**. Zet **E-mail/wachtwoord** aan.
6. In Authentication, tabblad **Gebruikers > Gebruiker toevoegen**: hetzelfde e-mailadres
   als in stap 4 en een wachtwoord naar keuze. Dat is je beheerdersaccount.
7. Klik op het tandwiel naast **Projectoverzicht > Projectinstellingen**. Onderaan bij
   **Je apps** klik je op het web-icoon `</>`, geef een naam (bv. `bowling`) en klik op
   **App registreren**. Je krijgt een blok `firebaseConfig = { apiKey: ..., ... }`.
8. Neem die zes waarden over in `config.js` (in plaats van `VUL_IN`). Of stuur ze naar Claude,
   dan doet Claude het. Deze gegevens zijn niet geheim: de regels uit stap 4 beschermen de scores.

## 2. App online (GitHub Pages)

De app staat in deze repository en wordt via GitHub Pages gepubliceerd op
**https://obscuritatis.github.io/AZT_Bowling/**

1. Terug in Firebase: **Authentication > Instellingen > Geautoriseerde domeinen > Domein toevoegen**
   en vul `obscuritatis.github.io` in (zonder https). Anders lukt aanmelden niet.
2. Pas je iets aan in `config.js` op GitHub (potloodje > **Commit changes**), dan staat de nieuwe
   versie na een minuutje online.

## 3. Gebruiken

- Deel de link. Op een smartphone: link openen en **Zet op beginscherm**.
- Jij klikt rechtsboven op **Aanmelden**. Daarna zie je het tabblad **Invoer per baan**.
- Onder **Beheer** kun je testgegevens laden om te oefenen en daarna **Alles wissen** voor de echte avond.

## Testen zonder Firebase

Zolang `config.js` nog `VUL_IN` bevat, werkt de app in testmodus: alles wordt alleen
bewaard in de browser waarin je de app opent.
