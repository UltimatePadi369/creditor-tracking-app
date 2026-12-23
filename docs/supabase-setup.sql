-- Credit Book cloud tables. Run once in the Supabase SQL Editor.
-- Each signed-in user can only see and change their own rows. Nothing can be deleted.

create table public.contacts (
  user_id uuid not null default auth.uid() references auth.users (id),
  id text not null,
  type text not null check (type in ('customer', 'supplier', 'both')),
  name text not null check (trim(name) <> ''),
  phone text,
  notes text,
  credit_limit_pesewas bigint,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.transactions (
  user_id uuid not null default auth.uid() references auth.users (id),
  id text not null,
  client_uuid text not null,
  contact_id text not null,
  direction text not null check (direction in
    ('credit_given', 'payment_received', 'credit_taken', 'payment_made')),
  amount_pesewas bigint not null check (amount_pesewas > 0),
  channel text check (channel in ('cash', 'momo', 'bank')),
  note text,
  promised_due_date date,
  is_voided boolean not null default false,
  void_reason text,
  occurred_at timestamptz not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id),
  unique (user_id, client_uuid),
  foreign key (user_id, contact_id) references public.contacts (user_id, id)
);

-- The server's clock decides what is new, because phone clocks can be wrong.
create function public.stamp_row() returns trigger language plpgsql as $$
begin
  new.server_updated_at := now();
  return new;
end $$;

create trigger contacts_stamp before insert or update on public.contacts
  for each row execute function public.stamp_row();
create trigger transactions_stamp before insert or update on public.transactions
  for each row execute function public.stamp_row();

-- Money entries are never rewritten; they are only voided, and stay voided.
create function public.protect_entry() returns trigger language plpgsql as $$
begin
  if new.amount_pesewas <> old.amount_pesewas
     or new.direction <> old.direction
     or new.contact_id <> old.contact_id
     or new.occurred_at <> old.occurred_at
     or (old.is_voided and not new.is_voided) then
    raise exception 'void the entry instead';
  end if;
  return new;
end $$;

create trigger transactions_protect before update on public.transactions
  for each row execute function public.protect_entry();

alter table public.contacts enable row level security;
alter table public.transactions enable row level security;

revoke all on public.contacts, public.transactions from anon, authenticated;
grant select, insert, update on public.contacts, public.transactions to authenticated;

create policy own_contacts on public.contacts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_transactions on public.transactions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
