# Bowling AZT 2026: losse app online zetten

Iedereen ziet de uitslag en de spelregels live, zonder aan te melden.
Alleen jij meldt je aan (e-mail en wachtwoord) om scores in te vullen.
Alles is gratis. Reken op ongeveer 15 minuten.

## 1. Supabase koppelen (scores bewaren)

Je kunt een bestaand Supabase-project gebruiken. De app maakt er één eigen tabel bij,
`bowling_banen`, en raakt de rest van dat project niet aan.

1. Open je Supabase-project en ga links naar **SQL Editor**.
2. Open `supabase.sql` uit deze repository, vervang beide keren `JOUW_EMAIL_HIER` door het
   e-mailadres waarmee jij je wilt aanmelden, plak alles in de editor en klik op **Run**.
3. Heb je in dat project nog geen gebruiker met dat e-mailadres? Ga naar
   **Authentication > Users > Add user > Create new user**, vul het e-mailadres en een wachtwoord
   in en vink **Auto Confirm User** aan. Bestaat die gebruiker al, dan gebruik je gewoon dat wachtwoord.
4. **Project Settings > API** (of **Data API**): neem de **Project URL** en de **anon public** key
   over in `config.js`. Of stuur ze naar Claude. Die twee zijn niet geheim: de regels uit stap 2
   beschermen de scores. Deel nooit de **service_role** key.

Alleen het e-mailadres uit stap 2 kan scores invullen. Andere gebruikers van je project
kunnen de scores lezen, maar niet aanpassen.

Gebruik je een gratis project dat een week niet gebruikt wordt, dan pauzeert Supabase het.
Kijk dan een paar dagen voor de avond even in het dashboard en klik zo nodig op **Restore project**.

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
