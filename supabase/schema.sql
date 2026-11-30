-- Troca troca de músicas
-- Cole tudo no SQL Editor do Supabase e clique em Run (uma vez só).
-- No final aparece a chave secreta do site: guarde-a.

create schema if not exists privado;
revoke all on schema privado from anon, authenticated;

create table if not exists privado.config (
  chave text not null
);

insert into privado.config (chave)
select replace(gen_random_uuid()::text, '-', '')
where not exists (select 1 from privado.config);

-- Confere se o navegador mandou a chave certa no cabeçalho x-troca-chave
create or replace function public.chave_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from privado.config
    where chave = coalesce(
      (current_setting('request.headers', true)::json) ->> 'x-troca-chave',
      ''
    )
  );
$$;

create table if not exists public.rodadas (
  id uuid primary key default gen_random_uuid(),
  dono text not null check (dono in ('lucas', 'rodrigo')),
  numero int not null,
  titulo text not null,
  spotify_playlist_id text not null,
  capa text,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);

create table if not exists public.musicas (
  id uuid primary key default gen_random_uuid(),
  rodada_id uuid not null references public.rodadas (id) on delete cascade,
  spotify_id text not null,
  nome text not null,
  artistas text[] not null default '{}',
  album text,
  capa text,
  duracao_ms int,
  posicao int not null default 0,
  descricao text not null default '',
  labels text[] not null default '{}',
  destaque_s int,
  adicionada_em timestamptz not null default now(),
  unique (rodada_id, spotify_id)
);

create table if not exists public.reacoes (
  musica_id uuid not null references public.musicas (id) on delete cascade,
  quem text not null check (quem in ('lucas', 'rodrigo')),
  reacao text check (reacao in ('amei', 'fogo')),
  comentario text not null default '',
  ouvida boolean not null default false,
  atualizada_em timestamptz not null default now(),
  primary key (musica_id, quem)
);

create index if not exists musicas_rodada_idx on public.musicas (rodada_id);

alter table public.rodadas enable row level security;
alter table public.musicas enable row level security;
alter table public.reacoes enable row level security;

drop policy if exists "so com chave" on public.rodadas;
drop policy if exists "so com chave" on public.musicas;
drop policy if exists "so com chave" on public.reacoes;

create policy "so com chave" on public.rodadas
  for all to anon, authenticated using (public.chave_ok()) with check (public.chave_ok());
create policy "so com chave" on public.musicas
  for all to anon, authenticated using (public.chave_ok()) with check (public.chave_ok());
create policy "so com chave" on public.reacoes
  for all to anon, authenticated using (public.chave_ok()) with check (public.chave_ok());

grant select, insert, update, delete on public.rodadas, public.musicas, public.reacoes to anon, authenticated;
grant execute on function public.chave_ok() to anon, authenticated;

-- A chave do site:
select chave as "guarde esta chave" from privado.config;
