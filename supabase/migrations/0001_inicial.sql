-- Caderno de Aulas: estrutura inicial.
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em Run (uma vez só).
--
-- Regra central: toda linha tem professora_id, e o RLS só deixa a dona ver ou mexer.

begin;

create table public.alunas (
  id uuid primary key default gen_random_uuid(),
  professora_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (length(trim(nome)) between 1 and 120),
  plano text not null check (plano in ('Light', 'Standard', 'Fluency')),
  valor numeric(10, 2) not null default 0 check (valor >= 0),
  dia_vencimento smallint not null default 5 check (dia_vencimento between 1 and 31),
  inicio date,
  aulas_anteriores integer not null default 0 check (aulas_anteriores >= 0),
  interesses text not null default '',
  status text not null default 'Ativa' check (status in ('Ativa', 'Inativa')),
  criada_em timestamptz not null default now(),
  unique (id, professora_id)
);

-- As chaves estrangeiras usam (aluna_id, professora_id) juntas. Assim é impossível
-- ligar uma aula ou um pagamento à aluna de outra professora.
create table public.horarios (
  id uuid primary key default gen_random_uuid(),
  aluna_id uuid not null,
  professora_id uuid not null default auth.uid(),
  dia text not null check (dia in ('Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom')),
  hora time not null,
  foreign key (aluna_id, professora_id)
    references public.alunas (id, professora_id) on delete cascade
);

create table public.aulas (
  id uuid primary key default gen_random_uuid(),
  aluna_id uuid not null,
  professora_id uuid not null default auth.uid(),
  data date not null,
  observacao text not null default '',
  criada_em timestamptz not null default now(),
  foreign key (aluna_id, professora_id)
    references public.alunas (id, professora_id) on delete cascade
);

-- Existir a linha significa "pago". O valor fica gravado, então reajustar a
-- mensalidade não muda o histórico.
create table public.pagamentos (
  aluna_id uuid not null,
  professora_id uuid not null default auth.uid(),
  mes text not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  pago_em date not null,
  valor numeric(10, 2) not null check (valor >= 0),
  primary key (aluna_id, mes),
  foreign key (aluna_id, professora_id)
    references public.alunas (id, professora_id) on delete cascade
);

create table public.ideias (
  id uuid primary key default gen_random_uuid(),
  professora_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null default '',
  texto text not null default '',
  link text not null default '',
  criada_em date not null default current_date
);

create index on public.alunas (professora_id);
create index on public.horarios (professora_id);
create index on public.horarios (aluna_id, professora_id);
create index on public.aulas (professora_id, data desc);
create index on public.aulas (aluna_id, professora_id);
create index on public.pagamentos (professora_id, mes);
create index on public.ideias (professora_id);

-- Segurança: RLS ligado e uma política igual em todas as tabelas.
do $$
declare
  t text;
begin
  foreach t in array array['alunas', 'horarios', 'aulas', 'pagamentos', 'ideias'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "so a dona" on public.%I for all to authenticated
         using ((select auth.uid()) = professora_id)
         with check ((select auth.uid()) = professora_id)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Salva a aluna e os horários de uma vez: ou grava tudo, ou nada.
-- "security invoker" mantém o RLS valendo aqui dentro.
create function public.salvar_aluna(p jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := (p ->> 'id')::uuid;
begin
  if v_id is null then
    insert into public.alunas
      (nome, plano, valor, dia_vencimento, inicio, aulas_anteriores, interesses, status)
    values
      (p ->> 'nome', p ->> 'plano', (p ->> 'valor')::numeric, (p ->> 'dia_vencimento')::smallint,
       (p ->> 'inicio')::date, (p ->> 'aulas_anteriores')::integer, p ->> 'interesses', p ->> 'status')
    returning id into v_id;

    if coalesce((p ->> 'primeiro_mes_pago')::boolean, false) and p ->> 'inicio' is not null then
      insert into public.pagamentos (aluna_id, mes, pago_em, valor)
      values (v_id, left(p ->> 'inicio', 7), (p ->> 'inicio')::date, (p ->> 'valor')::numeric);
    end if;
  else
    update public.alunas set
      nome = p ->> 'nome',
      plano = p ->> 'plano',
      valor = (p ->> 'valor')::numeric,
      dia_vencimento = (p ->> 'dia_vencimento')::smallint,
      inicio = (p ->> 'inicio')::date,
      aulas_anteriores = (p ->> 'aulas_anteriores')::integer,
      interesses = p ->> 'interesses',
      status = p ->> 'status'
    where id = v_id;
    if not found then
      raise exception 'Aluna não encontrada';
    end if;
  end if;

  delete from public.horarios where aluna_id = v_id;
  insert into public.horarios (aluna_id, dia, hora)
  select v_id, h ->> 'dia', (h ->> 'hora')::time
  from jsonb_array_elements(coalesce(p -> 'horarios', '[]'::jsonb)) as h;

  return v_id;
end $$;

-- Importa um backup inteiro em uma conta vazia. Se algo falhar, nada é gravado.
create function public.importar_backup(p jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (select 1 from public.alunas) or exists (select 1 from public.ideias) then
    raise exception 'A importação só funciona em uma conta vazia';
  end if;

  insert into public.alunas
    (id, nome, plano, valor, dia_vencimento, inicio, aulas_anteriores, interesses, status)
  select x.id, x.nome, x.plano, x.valor, x.dia_vencimento, x.inicio,
         x.aulas_anteriores, x.interesses, x.status
  from jsonb_to_recordset(p -> 'alunas') as x
    (id uuid, nome text, plano text, valor numeric, dia_vencimento smallint, inicio date,
     aulas_anteriores integer, interesses text, status text);

  insert into public.horarios (aluna_id, dia, hora)
  select (a ->> 'id')::uuid, h ->> 'dia', (h ->> 'hora')::time
  from jsonb_array_elements(p -> 'alunas') as a,
       jsonb_array_elements(a -> 'horarios') as h;

  insert into public.aulas (id, aluna_id, data, observacao)
  select x.id, x.aluna_id, x.data, x.observacao
  from jsonb_to_recordset(p -> 'aulas') as x
    (id uuid, aluna_id uuid, data date, observacao text);

  insert into public.pagamentos (aluna_id, mes, pago_em, valor)
  select x.aluna_id, x.mes, x.pago_em, x.valor
  from jsonb_to_recordset(p -> 'pagamentos') as x
    (aluna_id uuid, mes text, pago_em date, valor numeric);

  insert into public.ideias (id, titulo, texto, link, criada_em)
  select x.id, x.titulo, x.texto, x.link, x.criada_em
  from jsonb_to_recordset(p -> 'ideias') as x
    (id uuid, titulo text, texto text, link text, criada_em date);
end $$;

revoke all on function public.salvar_aluna(jsonb) from public, anon;
revoke all on function public.importar_backup(jsonb) from public, anon;
grant execute on function public.salvar_aluna(jsonb) to authenticated;
grant execute on function public.importar_backup(jsonb) to authenticated;

commit;
