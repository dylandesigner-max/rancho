-- Rancho · Etapa 5 da V2 (navegação, Agenda e Dados pessoais).
-- Rodar uma vez no SQL Editor do projeto, depois das migrações anteriores (ver docs/supabase.md).
-- O app funciona antes dela: só os lembretes e os dados pessoais opcionais deixam de subir.

-- Lembretes da compra agendada, em minutos antes (2 dias, 1 dia, 1 hora, 30 min).
alter table public.purchases
  add column reminders integer[] not null default '{}'
  check (reminders <@ array[2880, 1440, 60, 30]);

-- Dados pessoais opcionais. Sem CPF: o app não tem uso para ele (LGPD, minimização).
alter table public.profiles
  -- Aniversário sem o ano: "dd/mm".
  add column birthday text check (birthday ~ '^[0-3][0-9]/[01][0-9]$'),
  -- Telefone só com dígitos (DDD + número).
  add column phone text check (phone ~ '^[0-9]{10,11}$');
