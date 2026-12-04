-- Rancho · Etapa 8 da V2: parceiros e compras compartilhadas.
-- Rodar uma vez no SQL Editor do projeto, depois de 20261204120000_lembretes.sql
-- (ver docs/supabase.md).
--
-- Parceria: uma pessoa convida outra pelo e-mail da conta. O convite vale para o e-mail
-- (a resposta é sempre a mesma, para não revelar quem tem conta) e vira parceria quando a
-- pessoa aceita. Entre parceiros, quem criou uma compra pode convidar para ela; quem aceita
-- pode tudo, menos excluir: adicionar e editar itens, marcar no carrinho e concluir.
--
-- O app não escreve direto nas tabelas novas: tudo passa pelas funções abaixo.

-- ---------------------------------------------------------------------------
-- Quem está usando o app (e-mail da conta), para os convites por e-mail
-- ---------------------------------------------------------------------------
create function public.my_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(email) from auth.users where id = (select auth.uid());
$$;

revoke execute on function public.my_email() from public, anon;
grant execute on function public.my_email() to authenticated;

-- ---------------------------------------------------------------------------
-- Parcerias (convite pendente ou aceito)
-- ---------------------------------------------------------------------------
create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references auth.users (id) on delete cascade,
  -- E-mail convidado, sempre em minúsculas. Pode ainda não ter conta.
  invitee_email text not null check (invitee_email = lower(invitee_email) and char_length(invitee_email) between 3 and 320),
  -- Conta de quem aceitou (preenchida no aceite).
  invitee_id uuid references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique (inviter_id, invitee_email),
  check ((status = 'accepted') = (invitee_id is not null))
);

create index partnerships_invitee_email on public.partnerships (invitee_email);
create index partnerships_invitee on public.partnerships (invitee_id);

alter table public.partnerships enable row level security;

-- Só leitura (para o aviso em tempo real); mudanças pelas funções.
create policy "Parcerias: ver as próprias"
  on public.partnerships for select to authenticated
  using (
    (select auth.uid()) in (inviter_id, invitee_id)
    or (status = 'pending' and invitee_email = (select public.my_email()))
  );

-- São parceiros (convite aceito, em qualquer direção)?
create function public.is_partner(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.partnerships
    where status = 'accepted'
      and ((inviter_id = (select auth.uid()) and invitee_id = other)
        or (invitee_id = (select auth.uid()) and inviter_id = other))
  );
$$;

revoke execute on function public.is_partner(uuid) from public, anon;
grant execute on function public.is_partner(uuid) to authenticated;

-- Convidar pelo e-mail. Não diz se o e-mail tem conta. Se a outra pessoa já tinha
-- convidado quem está convidando, a parceria é aceita na hora.
create function public.invite_partner(p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  my text := public.my_email();
  target text := lower(trim(p_email));
  target_id uuid;
begin
  if me is null then
    raise exception 'Sem conta.';
  end if;
  if target !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(target) > 320 then
    raise exception 'E-mail inválido.';
  end if;
  if target = my then
    return;
  end if;
  select id into target_id from auth.users where lower(email) = target;

  -- Já são parceiros: nada a fazer.
  if target_id is not null and public.is_partner(target_id) then
    return;
  end if;

  -- A outra pessoa já tinha convidado: aceita.
  if target_id is not null then
    update public.partnerships
      set status = 'accepted', invitee_id = me, accepted_at = now()
      where inviter_id = target_id and invitee_email = my and status = 'pending';
    if found then
      return;
    end if;
  end if;

  if (select count(*) from public.partnerships where inviter_id = me and status = 'pending') >= 20 then
    raise exception 'Limite de convites pendentes.';
  end if;

  insert into public.partnerships (inviter_id, invitee_email)
  values (me, target)
  on conflict (inviter_id, invitee_email) do nothing;
end;
$$;

revoke execute on function public.invite_partner(text) from public, anon;
grant execute on function public.invite_partner(text) to authenticated;

-- Aceitar ou recusar um convite recebido (recusar apaga o convite).
create function public.respond_partner_invite(p_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_accept then
    update public.partnerships
      set status = 'accepted', invitee_id = (select auth.uid()), accepted_at = now()
      where id = p_id and status = 'pending' and invitee_email = public.my_email()
        and inviter_id <> (select auth.uid());
  else
    delete from public.partnerships
      where id = p_id and status = 'pending' and invitee_email = public.my_email();
  end if;
end;
$$;

revoke execute on function public.respond_partner_invite(uuid, boolean) from public, anon;
grant execute on function public.respond_partner_invite(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Pessoas na compra (além de quem criou)
-- ---------------------------------------------------------------------------
create table public.purchase_members (
  purchase_id uuid not null references public.purchases (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- invited = convite esperando resposta; accepted = está na compra.
  status text not null default 'invited' check (status in ('invited', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (purchase_id, user_id)
);

create index purchase_members_user on public.purchase_members (user_id);

alter table public.purchase_members enable row level security;

-- Quem criou ou quem aceitou o convite pode ver e mexer na compra.
create function public.can_use_purchase(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.purchases where id = target and owner_id = (select auth.uid())
  ) or exists (
    select 1 from public.purchase_members
    where purchase_id = target and user_id = (select auth.uid()) and status = 'accepted'
  );
$$;

revoke execute on function public.can_use_purchase(uuid) from public, anon;
grant execute on function public.can_use_purchase(uuid) to authenticated;

create policy "Pessoas na compra: ver"
  on public.purchase_members for select to authenticated
  using (user_id = (select auth.uid()) or public.can_use_purchase(purchase_id));

-- Remover a parceria (ou cancelar/recusar o convite). Quem deixa de ser parceiro sai das
-- compras do outro; cada compra continua com quem a criou.
create function public.remove_partnership(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pship public.partnerships;
  me uuid := (select auth.uid());
begin
  select * into pship from public.partnerships where id = p_id;
  if not found then
    return;
  end if;
  if not (me in (pship.inviter_id, pship.invitee_id) or (pship.status = 'pending' and pship.invitee_email = public.my_email())) then
    return;
  end if;
  delete from public.partnerships where id = p_id;
  if pship.status = 'accepted' then
    delete from public.purchase_members m
      using public.purchases p
      where p.id = m.purchase_id
        and ((p.owner_id = pship.inviter_id and m.user_id = pship.invitee_id)
          or (p.owner_id = pship.invitee_id and m.user_id = pship.inviter_id));
  end if;
end;
$$;

revoke execute on function public.remove_partnership(uuid) from public, anon;
grant execute on function public.remove_partnership(uuid) to authenticated;

-- Parceiros e convites de quem está usando o app.
-- kind: partner (aceito), sent (enviado, pendente) ou received (recebido, pendente).
create function public.list_partners()
returns table (id uuid, kind text, user_id uuid, name text, email text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select (select auth.uid()) as uid, public.my_email() as email)
  -- Parceiros (o outro lado da parceria aceita).
  select p.id, 'partner'::text, u.id, coalesce(pr.name, ''), lower(u.email), p.created_at
  from public.partnerships p
  cross join me
  join auth.users u on u.id = case when p.inviter_id = me.uid then p.invitee_id else p.inviter_id end
  left join public.profiles pr on pr.id = u.id
  where p.status = 'accepted' and me.uid in (p.inviter_id, p.invitee_id)
  union all
  -- Convites enviados (só o e-mail: não revela se tem conta).
  select p.id, 'sent'::text, null::uuid, ''::text, p.invitee_email, p.created_at
  from public.partnerships p
  cross join me
  where p.status = 'pending' and p.inviter_id = me.uid
  union all
  -- Convites recebidos.
  select p.id, 'received'::text, u.id, coalesce(pr.name, ''), lower(u.email), p.created_at
  from public.partnerships p
  cross join me
  join auth.users u on u.id = p.inviter_id
  left join public.profiles pr on pr.id = u.id
  where p.status = 'pending' and p.invitee_email = me.email and p.inviter_id <> me.uid;
$$;

revoke execute on function public.list_partners() from public, anon;
grant execute on function public.list_partners() to authenticated;

-- Quem criou a compra escolhe os parceiros que recebem convite. Quem fica de fora da lista
-- sai da compra (ou tem o convite cancelado). Compra concluída não muda.
create function public.share_purchase(p_purchase uuid, p_users uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if not exists (select 1 from public.purchases where id = p_purchase and owner_id = me and status <> 'done') then
    raise exception 'Só quem criou pode compartilhar uma compra não concluída.';
  end if;
  delete from public.purchase_members
    where purchase_id = p_purchase and not (user_id = any (coalesce(p_users, '{}')));
  insert into public.purchase_members (purchase_id, user_id)
    select p_purchase, u from unnest(coalesce(p_users, '{}')) as u
    where u <> me and public.is_partner(u)
  on conflict (purchase_id, user_id) do nothing;
end;
$$;

revoke execute on function public.share_purchase(uuid, uuid[]) from public, anon;
grant execute on function public.share_purchase(uuid, uuid[]) to authenticated;

-- Aceitar ou recusar o convite para uma compra (recusar apaga o convite).
create function public.respond_purchase_invite(p_purchase uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_accept then
    update public.purchase_members set status = 'accepted'
      where purchase_id = p_purchase and user_id = (select auth.uid()) and status = 'invited';
  else
    delete from public.purchase_members
      where purchase_id = p_purchase and user_id = (select auth.uid()) and status = 'invited';
  end if;
end;
$$;

revoke execute on function public.respond_purchase_invite(uuid, boolean) from public, anon;
grant execute on function public.respond_purchase_invite(uuid, boolean) to authenticated;

-- Sair de uma compra de outra pessoa.
create function public.leave_purchase(p_purchase uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.purchase_members where purchase_id = p_purchase and user_id = (select auth.uid());
$$;

revoke execute on function public.leave_purchase(uuid) from public, anon;
grant execute on function public.leave_purchase(uuid) to authenticated;

-- Pessoas de cada compra que a conta vê, com nome (para "Com Ana" e a folha Compartilhar),
-- e os convites de compra recebidos (com nome, data e orçamento da compra).
-- role: owner (criou), member (na compra), invited (convite pendente).
create function public.list_purchase_people()
returns table (
  purchase_id uuid,
  user_id uuid,
  role text,
  name text,
  email text,
  purchase_name text,
  scheduled_at timestamptz,
  budget_cents integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with visible as (
    select p.* from public.purchases p
    where p.owner_id = (select auth.uid())
       or exists (select 1 from public.purchase_members m where m.purchase_id = p.id and m.user_id = (select auth.uid()))
  ),
  people as (
    select v.id as purchase_id, v.owner_id as user_id, 'owner'::text as role from visible v
    union all
    select m.purchase_id, m.user_id, case m.status when 'accepted' then 'member' else 'invited' end
    from public.purchase_members m join visible v on v.id = m.purchase_id
  )
  select pe.purchase_id, pe.user_id, pe.role, coalesce(pr.name, ''), lower(u.email),
         v.name, v.scheduled_at, v.budget_cents
  from people pe
  join visible v on v.id = pe.purchase_id
  join auth.users u on u.id = pe.user_id
  left join public.profiles pr on pr.id = pe.user_id
  -- Quem só foi convidado vê a compra pelo convite, mas não os outros convidados.
  where public.can_use_purchase(pe.purchase_id) or pe.role = 'owner' or pe.user_id = (select auth.uid());
$$;

revoke execute on function public.list_purchase_people() from public, anon;
grant execute on function public.list_purchase_people() to authenticated;

-- ---------------------------------------------------------------------------
-- Compras e itens: quem está na compra também lê e altera (excluir continua só de quem criou)
-- ---------------------------------------------------------------------------
drop policy "Compras: ler as próprias" on public.purchases;
drop policy "Compras: criar as próprias" on public.purchases;
drop policy "Compras: editar as próprias" on public.purchases;

create policy "Compras: ler as próprias e as compartilhadas"
  on public.purchases for select to authenticated
  using ((select auth.uid()) = owner_id or public.can_use_purchase(id));

-- O app envia com upsert: para quem está na compra, a linha já existe e vira atualização.
create policy "Compras: criar as próprias"
  on public.purchases for insert to authenticated
  with check ((select auth.uid()) = owner_id or public.can_use_purchase(id));

create policy "Compras: editar as próprias e as compartilhadas"
  on public.purchases for update to authenticated
  using (public.can_use_purchase(id))
  with check (public.can_use_purchase(id));

-- Ninguém muda o dono de uma compra.
create function public.keep_purchase_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id <> old.owner_id then
    raise exception 'O dono da compra não muda.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger purchases_keep_owner
  before update on public.purchases
  for each row execute function public.keep_purchase_owner();

drop policy "Itens: ler os das próprias compras" on public.purchase_items;
drop policy "Itens: criar nas próprias compras" on public.purchase_items;
drop policy "Itens: editar nas próprias compras" on public.purchase_items;
drop policy "Itens: apagar das próprias compras" on public.purchase_items;

create policy "Itens: ler"
  on public.purchase_items for select to authenticated
  using (public.can_use_purchase(purchase_id));

create policy "Itens: criar"
  on public.purchase_items for insert to authenticated
  with check (public.can_use_purchase(purchase_id));

create policy "Itens: editar"
  on public.purchase_items for update to authenticated
  using (public.can_use_purchase(purchase_id))
  with check (public.can_use_purchase(purchase_id));

create policy "Itens: apagar"
  on public.purchase_items for delete to authenticated
  using (public.can_use_purchase(purchase_id));

-- ---------------------------------------------------------------------------
-- Lembretes: chegam também para quem está na compra
-- ---------------------------------------------------------------------------
create or replace function public.claim_due_reminders(grace_minutes integer default 15)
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
  ),
  people as (
    select d.id, d.owner_id as user_id from due d
    union
    select m.purchase_id, m.user_id from public.purchase_members m
    where m.status = 'accepted' and m.purchase_id in (select id from due)
  )
  select d.id, d.minutes, d.name, d.budget_cents, d.scheduled_at, s.endpoint, s.p256dh, s.auth, s.time_zone
  from claimed c
  join due d on d.id = c.purchase_id and d.minutes = c.minutes
  join people pe on pe.id = d.id
  join public.push_subscriptions s on s.owner_id = pe.user_id;
$$;

-- ---------------------------------------------------------------------------
-- Tempo real: o app recebe aviso das mudanças (respeitando as regras acima)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.purchases, public.purchase_items, public.purchase_members, public.partnerships;
