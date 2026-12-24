-- Tibia Logs: una tabla de documentos y sus reglas. Se puede ejecutar más de una vez.
create table if not exists public.docs (
  col text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);
create table if not exists public.duenos (uid uuid primary key references auth.users (id) on delete cascade);

alter table public.docs enable row level security;
alter table public.duenos enable row level security;  -- sin reglas: nadie la lee ni la cambia desde la web

create or replace function public.es_dueno() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.duenos where uid = (select auth.uid())) $$;
revoke all on function public.es_dueno() from public;
grant execute on function public.es_dueno() to anon, authenticated;

create or replace function public.docs_fecha() returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists docs_fecha on public.docs;
create trigger docs_fecha before update on public.docs for each row execute function public.docs_fecha();

revoke all on public.duenos from anon, authenticated;
revoke all on public.docs from anon, authenticated;
grant select on public.docs to anon;
grant select, insert, update, delete on public.docs to authenticated;
grant select, insert, update, delete on public.docs to service_role;  -- el programa de la exp

-- Público: solo estas cuatro colecciones. Una colección nueva es privada mientras no se añada aquí.
drop policy if exists lo_publico on public.docs;
create policy lo_publico on public.docs for select to anon, authenticated
  using (col in ('pub', 'pubcfg', 'expmeta', 'exprank'));

-- Cada cuenta lee lo suyo (people/<cuenta>/…).
drop policy if exists lo_mio on public.docs;
create policy lo_mio on public.docs for select to authenticated
  using (split_part(col, '/', 1) = 'people' and split_part(col, '/', 2) = (select auth.uid())::text);

-- El dueño lee y escribe todo.
drop policy if exists dueno on public.docs;
create policy dueno on public.docs for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));
