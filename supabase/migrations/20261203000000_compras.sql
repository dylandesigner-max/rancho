-- Rancho · Fase B do Supabase: compras na nuvem (etapa 1 do plano da V2).
-- Rodar uma vez no SQL Editor do projeto, depois da fase A (ver docs/supabase.md).
--
-- O app cria compras e itens no aparelho (com id UUID gerado lá, para funcionar offline)
-- e sobe com upsert. created_at e updated_at vêm do aparelho: são os horários reais
-- das mudanças, mesmo quando sobem mais tarde.

-- ---------------------------------------------------------------------------
-- Compras
-- ---------------------------------------------------------------------------
create type public.purchase_status as enum ('scheduled', 'planning', 'shopping', 'done');

create table public.purchases (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  budget_cents integer not null check (budget_cents >= 0),
  status public.purchase_status not null default 'planning',
  -- Agenda (etapa 6).
  scheduled_at timestamptz,
  -- Valor do caixa ao concluir (etapa 4).
  checkout_cents integer check (checkout_cents >= 0),
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index purchases_owner_created on public.purchases (owner_id, created_at desc);

alter table public.purchases enable row level security;

-- Cada pessoa só vê e altera as próprias compras. (Parceiros, na etapa 7, ampliam estas regras.)
create policy "Compras: ler as próprias"
  on public.purchases for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Compras: criar as próprias"
  on public.purchases for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Compras: editar as próprias"
  on public.purchases for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Compras: apagar as próprias"
  on public.purchases for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- ---------------------------------------------------------------------------
-- Itens da compra
-- ---------------------------------------------------------------------------
create table public.purchase_items (
  id uuid primary key,
  purchase_id uuid not null references public.purchases (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  -- Categoria fixa do app (etapa 3); null = sem categoria.
  category text,
  quantity integer not null check (quantity >= 1),
  -- Preço unitário em centavos; null = ainda sem preço.
  unit_price_cents integer check (unit_price_cents >= 0),
  in_cart boolean not null default false,
  cart_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index purchase_items_purchase on public.purchase_items (purchase_id);

alter table public.purchase_items enable row level security;

-- Dono da compra = dono dos itens.
create function public.owns_purchase(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.purchases
    where id = target and owner_id = (select auth.uid())
  );
$$;

revoke execute on function public.owns_purchase(uuid) from public, anon;
grant execute on function public.owns_purchase(uuid) to authenticated;

create policy "Itens: ler os das próprias compras"
  on public.purchase_items for select to authenticated
  using (public.owns_purchase(purchase_id));

create policy "Itens: criar nas próprias compras"
  on public.purchase_items for insert to authenticated
  with check (public.owns_purchase(purchase_id));

create policy "Itens: editar nas próprias compras"
  on public.purchase_items for update to authenticated
  using (public.owns_purchase(purchase_id))
  with check (public.owns_purchase(purchase_id));

create policy "Itens: apagar das próprias compras"
  on public.purchase_items for delete to authenticated
  using (public.owns_purchase(purchase_id));
