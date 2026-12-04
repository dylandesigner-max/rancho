-- Rancho · Etapa 7 da V2: lembretes por push.
-- Rodar uma vez no SQL Editor do projeto, depois de 20261203120000_navegacao_e_agenda.sql
-- (ver docs/supabase.md).
--
-- O app guarda aqui os aparelhos que aceitaram receber lembretes. Todo minuto o Worker da
-- Cloudflare chama claim_due_reminders() com a chave secreta: a função separa os lembretes
-- que venceram, anota que foram enviados (para não repetir) e devolve para quem mandar.

-- ---------------------------------------------------------------------------
-- Aparelhos inscritos (um por navegador/app instalado)
-- ---------------------------------------------------------------------------
create table public.push_subscriptions (
  -- Endereço do serviço de push do aparelho (Apple, Google, Mozilla...).
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- Chaves públicas do aparelho para cifrar o aviso (base64url).
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  -- Fuso do aparelho, para escrever "Sábado, 9h" na hora certa.
  time_zone text not null default 'America/Sao_Paulo' check (char_length(time_zone) <= 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index push_subscriptions_owner on public.push_subscriptions (owner_id);

alter table public.push_subscriptions enable row level security;

create policy "Aparelhos: ler os próprios"
  on public.push_subscriptions for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Aparelhos: apagar os próprios"
  on public.push_subscriptions for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- Inscreve (ou atualiza) este aparelho na conta de quem entrou. Se o aparelho era de outra
-- conta (saiu e entrou outra pessoa), passa a ser desta: um aparelho avisa uma conta só.
create function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_time_zone text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sem conta.';
  end if;
  insert into public.push_subscriptions (endpoint, owner_id, p256dh, auth, time_zone)
  values (p_endpoint, (select auth.uid()), p_p256dh, p_auth, coalesce(nullif(p_time_zone, ''), 'America/Sao_Paulo'))
  on conflict (endpoint) do update
    set owner_id = excluded.owner_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        time_zone = excluded.time_zone,
        updated_at = now();
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Lembretes já enviados (só o Worker mexe; sem regras para o app)
-- ---------------------------------------------------------------------------
create table public.reminder_deliveries (
  purchase_id uuid not null references public.purchases (id) on delete cascade,
  -- Minutos antes da compra (2880, 1440, 60 ou 30).
  minutes integer not null,
  -- Horário da compra no envio: se ela for remarcada, os lembretes valem de novo.
  scheduled_at timestamptz not null,
  sent_at timestamptz not null default now(),
  primary key (purchase_id, minutes, scheduled_at)
);

alter table public.reminder_deliveries enable row level security;

-- ---------------------------------------------------------------------------
-- Lembretes vencidos: anota e devolve um por aparelho
-- ---------------------------------------------------------------------------
-- Vence quando "horário da compra - minutos" já passou há menos de grace_minutes (se o
-- Worker ficou parado mais que isso, o aviso atrasado não sai). Só compras ainda agendadas
-- e no futuro: começou, concluiu ou excluiu antes da hora = sem aviso.
create function public.claim_due_reminders(grace_minutes integer default 15)
returns table (
  purchase_id uuid,
  minutes integer,
  name text,
  budget_cents integer,
  scheduled_at timestamptz,
  endpoint text,
  p256dh text,
  auth text,
  time_zone text
)
language sql
security definer
set search_path = ''
as $$
  with due as (
    select p.id, r.minutes, p.owner_id, p.name, p.budget_cents, p.scheduled_at
    from public.purchases p
    cross join lateral unnest(p.reminders) as r (minutes)
    where p.status = 'scheduled'
      and p.scheduled_at > now()
      and p.scheduled_at - make_interval(mins => r.minutes) <= now()
      and p.scheduled_at - make_interval(mins => r.minutes) > now() - make_interval(mins => grace_minutes)
  ),
  claimed as (
    insert into public.reminder_deliveries (purchase_id, minutes, scheduled_at)
    select id, minutes, scheduled_at from due
    on conflict do nothing
    returning reminder_deliveries.purchase_id, reminder_deliveries.minutes
  )
  select d.id, d.minutes, d.name, d.budget_cents, d.scheduled_at, s.endpoint, s.p256dh, s.auth, s.time_zone
  from claimed c
  join due d on d.id = c.purchase_id and d.minutes = c.minutes
  join public.push_subscriptions s on s.owner_id = d.owner_id;
$$;

revoke execute on function public.claim_due_reminders(integer) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(integer) to service_role;
