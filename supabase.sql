-- Bowling AZT 2026: plak dit volledig in Supabase > SQL Editor en klik op Run.
-- Vervang eerst JOUW_EMAIL_HIER (2 keer) door het e-mailadres van de beheerder.

create table if not exists public.bowling_banen (
  nr         int primary key check (nr between 1 and 12),
  afdeling   text not null default '',
  spelers    jsonb not null default '[]'::jsonb,
  bijgewerkt timestamptz not null default now()
);

alter table public.bowling_banen enable row level security;

-- Iedereen mag de scores lezen, zonder aanmelden.
drop policy if exists "iedereen leest" on public.bowling_banen;
create policy "iedereen leest" on public.bowling_banen
  for select to anon, authenticated using (true);

-- Alleen de beheerder mag invullen, aanpassen en wissen.
drop policy if exists "beheerder schrijft" on public.bowling_banen;
create policy "beheerder schrijft" on public.bowling_banen
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'JOUW_EMAIL_HIER')
  with check ((auth.jwt() ->> 'email') = 'JOUW_EMAIL_HIER');

-- Live updates naar iedereen die meekijkt.
alter publication supabase_realtime add table public.bowling_banen;
