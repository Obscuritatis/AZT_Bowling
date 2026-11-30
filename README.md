# Bowling AZT 2026: losse app online zetten

Iedereen ziet de uitslag en de spelregels live, zonder aan te melden.
Alleen jij meldt je aan (e-mail en wachtwoord) om scores in te vullen.
Alles is gratis. Reken op ongeveer 15 minuten.

## 1. Supabase-project aanmaken (scores bewaren)

1. Ga naar https://supabase.com, klik op **Start your project** en meld je aan (bv. met GitHub).
2. Klik op **New project**. Naam bv. `azt-bowling`, kies een databasewachtwoord (bewaar het)
   en regio **West EU (Ireland)** of **Central EU (Frankfurt)**. Klik op **Create new project**.
3. Links: **SQL Editor**. Open `supabase.sql` uit deze repository, vervang beide keren
   `JOUW_EMAIL_HIER` door jouw e-mailadres, plak alles in de editor en klik op **Run**.
4. Links: **Authentication > Users > Add user > Create new user**: hetzelfde e-mailadres
   en een wachtwoord naar keuze. Vink **Auto Confirm User** aan. Dat is je beheerdersaccount.
5. **Authentication > Sign In / Providers**: zet **Allow new users to sign up** uit,
   zodat niemand anders een account kan maken.
6. **Authentication > URL Configuration**: zet **Site URL** op
   `https://obscuritatis.github.io/AZT_Bowling/`.
7. **Project Settings > API** (of **Data API**): neem de **Project URL** en de **anon public** key
   over in `config.js`. Of stuur ze naar Claude. Die twee zijn niet geheim: de regels uit stap 3
   beschermen de scores. Deel nooit de **service_role** key.

**Let op:** een gratis Supabase-project wordt gepauzeerd na een week zonder gebruik.
Open een paar dagen voor de bowlingavond het Supabase-dashboard en klik zo nodig op
**Restore project**. Je gegevens blijven bewaard.

## 2. App online (GitHub Pages)

De app staat in deze repository en wordt via GitHub Pages gepubliceerd op
**https://obscuritatis.github.io/AZT_Bowling/**

1. Pas je iets aan in `config.js` op GitHub (potloodje > **Commit changes**), dan staat de nieuwe
   versie na een minuutje online.

## 3. Gebruiken

- Deel de link. Op een smartphone: link openen en **Zet op beginscherm**.
- Jij klikt rechtsboven op **Aanmelden**. Daarna zie je het tabblad **Invoer per baan**.
- Onder **Beheer** kun je testgegevens laden om te oefenen en daarna **Alles wissen** voor de echte avond.

## Testen zonder Supabase

Zolang `config.js` nog `VUL_IN` bevat, werkt de app in testmodus: alles wordt alleen
bewaard in de browser waarin je de app opent.
