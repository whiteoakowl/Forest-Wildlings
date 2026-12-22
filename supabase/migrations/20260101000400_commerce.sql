-- Phase 7: shop, memberships, payments. Money is always integer cents.
create table public.product_categories (id smallint primary key, slug text not null unique, name text not null);
insert into public.product_categories values (1,'uniforms','Uniforms'),(2,'patches','Badges and patches'),(3,'guidebooks','Guidebooks and journals'),(4,'supplies','Supplies and kits'),(5,'merchandise','Merchandise');

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, name text not null, description text not null default '',
  category_id smallint not null references public.product_categories,
  badge_id uuid references public.badges on delete restrict, -- set = earned patch, sold only against an achievement
  image_path text, status text not null default 'draft' check (status in ('draft','active','retired')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index on public.products (badge_id) where badge_id is not null;
create index on public.products (category_id);
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete cascade,
  name text not null default 'Standard', sku text not null unique,
  price_cents int not null check (price_cents > 0), stock int not null default 0 check (stock >= 0),
  active boolean not null default true, updated_at timestamptz not null default now()
);
create index on public.product_variants (product_id);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  variant_id uuid not null references public.product_variants on delete cascade,
  earned_badge_id uuid references public.earned_badges on delete cascade,
  quantity int not null check (quantity between 1 and 50),
  created_at timestamptz not null default now()
);
create unique index on public.cart_items (user_id, variant_id, coalesce(earned_badge_id, '00000000-0000-0000-0000-000000000000'));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start 5001) unique,
  user_id uuid not null references public.profiles on delete restrict,
  status text not null default 'pending' check (status in ('pending','paid','processing','shipped','delivered','cancelled','refunded')),
  subtotal_cents int not null, total_cents int not null, currency text not null default 'usd',
  shipping jsonb, tracking text,
  stripe_session_id text unique, stripe_payment_intent text unique, refunded_cents int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.orders (user_id, created_at desc);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  variant_id uuid references public.product_variants on delete set null,
  earned_badge_id uuid references public.earned_badges on delete set null,
  description text not null, unit_cents int not null, quantity int not null check (quantity > 0)
);
create index on public.order_items (order_id);
create index on public.order_items (earned_badge_id);

create table public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null, description text not null default '',
  audience text not null check (audience in ('family','group')),
  billing text not null check (billing in ('month','year','once')),
  price_cents int not null check (price_cents > 0),
  active boolean not null default false, updated_at timestamptz not null default now()
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete restrict,
  plan_id uuid not null references public.membership_plans on delete restrict,
  stripe_customer_id text, stripe_subscription_id text unique, stripe_session_id text unique,
  status text not null default 'incomplete', current_period_end timestamptz, cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.subscriptions (user_id);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete set null,
  order_id uuid references public.orders on delete set null, subscription_id uuid references public.subscriptions on delete set null,
  kind text not null check (kind in ('order','membership','refund')),
  amount_cents int not null, currency text not null default 'usd',
  status text not null check (status in ('succeeded','failed')),
  stripe_ref text not null unique, receipt_url text, created_at timestamptz not null default now()
);
create index on public.payments (user_id);
create table public.stripe_events (id text primary key, type text not null, processed_at timestamptz not null default now());

-- A patch can only be put in a basket against an unordered achievement of your own child.
create function private.check_cart() returns trigger language plpgsql security definer set search_path = '' as $$
declare b uuid;
begin
  select p.badge_id into b from public.product_variants v join public.products p on p.id = v.product_id where v.id = new.variant_id and v.active and p.status = 'active';
  if not found then raise exception 'This item is not available'; end if;
  if b is not null then
    if new.quantity <> 1 or not exists (select 1 from public.earned_badges e where e.id = new.earned_badge_id and e.badge_id = b and e.patch_status = 'eligible' and private.guards_child(e.child_id))
      then raise exception 'Patches can only be ordered for a badge your child has earned'; end if;
  elsif new.earned_badge_id is not null then raise exception 'Not a badge patch'; end if;
  return new;
end $$;
create trigger check_cart before insert or update on public.cart_items for each row execute function private.check_cart();

-- Turns the caller's basket into a pending order using database prices, and holds the stock.
create function public.create_order() returns uuid language plpgsql security definer set search_path = '' as $$
declare o uuid; r record; total int := 0;
begin
  if not private.is_adult() then raise exception 'Only an adult can check out'; end if;
  insert into public.orders (user_id, subtotal_cents, total_cents) values (auth.uid(), 0, 0) returning id into o;
  for r in select c.*, v.price_cents, v.stock, v.active, v.name as vname, p.name as pname, p.status as pstatus, e.patch_status
    from public.cart_items c join public.product_variants v on v.id = c.variant_id join public.products p on p.id = v.product_id
    left join public.earned_badges e on e.id = c.earned_badge_id where c.user_id = auth.uid() order by v.id for update of v
  loop
    if not r.active or r.pstatus <> 'active' then raise exception '% is no longer available', r.pname; end if;
    if r.stock < r.quantity then raise exception 'Only % of % left', r.stock, r.pname; end if;
    if r.earned_badge_id is not null then
      update public.earned_badges set patch_status = 'ordered' where id = r.earned_badge_id and patch_status = 'eligible';
      if not found then raise exception 'The % patch was already ordered', r.pname; end if;
    end if;
    update public.product_variants set stock = stock - r.quantity where id = r.variant_id;
    insert into public.order_items (order_id, variant_id, earned_badge_id, description, unit_cents, quantity)
      values (o, r.variant_id, r.earned_badge_id, r.pname || case when r.vname <> 'Standard' then ' (' || r.vname || ')' else '' end, r.price_cents, r.quantity);
    total := total + r.price_cents * r.quantity;
  end loop;
  if total = 0 then raise exception 'Your basket is empty'; end if;
  update public.orders set subtotal_cents = total, total_cents = total where id = o;
  return o;
end $$;

-- Releases stock and patches. Service role (expired or failed checkout) and shop managers only.
create function public.release_order(p_order uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (coalesce(auth.role(), '') = 'service_role' or private.has_perm('shop.manage')) then raise exception 'Not allowed'; end if;
  if p_status not in ('cancelled','refunded') then raise exception 'Invalid status'; end if;
  update public.orders set status = p_status where id = p_order and status in ('pending','paid','processing') and (p_status = 'refunded' or status = 'pending');
  if not found then return; end if;
  update public.product_variants v set stock = v.stock + i.quantity from (select variant_id, sum(quantity)::int as quantity from public.order_items where order_id = p_order group by 1) i where i.variant_id = v.id;
  update public.earned_badges e set patch_status = 'eligible' from public.order_items i where i.order_id = p_order and i.earned_badge_id = e.id and e.patch_status = 'ordered';
end $$;

create function public.set_order_status(p_order uuid, p_status text, p_tracking text) returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if not private.has_perm('shop.manage') then raise exception 'Not allowed'; end if;
  select * into o from public.orders where id = p_order for update;
  if not ((o.status = 'paid' and p_status in ('processing','shipped')) or (o.status = 'processing' and p_status = 'shipped') or (o.status = 'shipped' and p_status = 'delivered'))
    then raise exception 'An order that is % cannot become %', o.status, p_status; end if;
  update public.orders set status = p_status, tracking = coalesce(nullif(p_tracking, ''), tracking) where id = p_order;
  if p_status in ('shipped','delivered') then
    update public.earned_badges e set patch_status = case p_status when 'shipped' then 'shipped' else 'received' end from public.order_items i where i.order_id = p_order and i.earned_badge_id = e.id;
  end if;
  insert into public.notifications (user_id, title, href) values (o.user_id, 'Order ' || o.number || ' is now ' || p_status, '/family/orders');
end $$;
