-- ចាបហួយ ភ្នំពេញ: sales, stock and back-office schema.
-- Money is whole Riel (integer). Times are timestamptz (UTC).
-- Applied by `npm run db:migrate`, which records it in schema_migrations.

-- Replaces the first prototype, which kept every record as one JSON row.
drop table if exists records;

-- Catalogue -----------------------------------------------------------------
create table categories (
  id          text primary key,
  name        text not null check (length(trim(name)) > 0),
  slug        text not null unique,
  description text not null default '',
  created_at  timestamptz not null default now()
);

create table products (
  id                  text primary key,
  sku                 text not null unique check (sku ~ '^[A-Za-z0-9_-]{3,24}$'),
  name                text not null check (length(trim(name)) >= 2),
  category_id         text not null references categories (id) on delete restrict,
  price_khr           integer not null check (price_khr > 0),
  cost_khr            integer not null check (cost_khr >= 0),
  stock               integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  unit                text not null default '',
  description         text not null default '',
  spice_options       text[] not null default '{}',
  image_url           text not null default '',
  featured            boolean not null default false,
  active              boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index products_category_idx on products (category_id);

-- Customers and orders ------------------------------------------------------
create table customers (
  id         text primary key,
  name       text not null,
  phone      text not null,
  -- digits only, so "012 345 678" and "012345678" are the same customer
  phone_key  text generated always as (regexp_replace(phone, '[^0-9+]', '', 'g')) stored unique,
  address    text not null default '',
  note       text not null default '',
  created_at timestamptz not null default now()
);

create table orders (
  id               text primary key,
  code             text not null unique,
  customer_id      text references customers (id) on delete set null,
  customer_name    text not null,
  customer_phone   text not null,
  delivery_address text not null,
  note             text not null default '',
  payment_method   text not null check (payment_method in ('cod', 'aba_khqr', 'wing')),
  status           text not null default 'pending'
                   check (status in ('pending', 'confirmed', 'delivering', 'completed', 'cancelled')),
  subtotal_khr     integer not null check (subtotal_khr >= 0),
  delivery_fee_khr integer not null check (delivery_fee_khr >= 0),
  total_khr        integer not null check (total_khr = subtotal_khr + delivery_fee_khr),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index orders_created_idx on orders (created_at desc);
create index orders_status_idx on orders (status);
create index orders_customer_idx on orders (customer_id);

-- Each line keeps a copy of the product as sold (name, price, cost), so
-- reports stay correct after a product is renamed, repriced or deleted.
create table order_items (
  order_id       text not null references orders (id) on delete cascade,
  line_no        integer not null,
  product_id     text not null,
  product_name   text not null,
  sku            text not null,
  unit_price_khr integer not null check (unit_price_khr >= 0),
  unit_cost_khr  integer not null check (unit_cost_khr >= 0),
  quantity       integer not null check (quantity > 0),
  spice_option   text not null default '',
  image_url      text not null default '',
  primary key (order_id, line_no)
);
create index order_items_product_idx on order_items (product_id);

-- Stock ledger (history kept even if the product is deleted) ---------------
create table stock_movements (
  id              text primary key,
  product_id      text not null,
  product_name    text not null,
  delta           integer not null,
  resulting_stock integer not null check (resulting_stock >= 0),
  reason          text not null,
  created_by      text not null,
  created_at      timestamptz not null default now()
);
create index stock_movements_created_idx on stock_movements (created_at desc);
create index stock_movements_product_idx on stock_movements (product_id);

-- Back office ---------------------------------------------------------------
create table expenses (
  id         text primary key,
  title      text not null check (length(trim(title)) > 0),
  category   text not null check (category in
               ('raw_materials', 'charcoal_gas', 'spices_oil', 'packaging', 'delivery', 'utilities_rent', 'other')),
  amount_khr integer not null check (amount_khr > 0),
  date       date not null,
  note       text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);
create index expenses_date_idx on expenses (date desc);

create table staff (
  id            text primary key,
  name          text not null,
  email         text not null,
  phone         text not null default '',
  role          text not null check (role in ('admin', 'cashier', 'stock_manager', 'delivery')),
  active        boolean not null default true,
  password_hash text,            -- scrypt; null = cannot sign in yet
  created_at    timestamptz not null default now()
);
create unique index staff_email_idx on staff (lower(email));

create table sessions (
  token_hash text primary key,   -- sha256 of the cookie value; the token itself is never stored
  staff_id   text not null references staff (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_staff_idx on sessions (staff_id);

create table inquiries (
  id         text primary key,
  name       text not null,
  phone      text not null,
  subject    text not null default '',
  message    text not null,
  created_at timestamptz not null default now()
);

-- Exactly one row of shop settings.
create table settings (
  id                          smallint primary key default 1 check (id = 1),
  shop_name                   text not null,
  tagline                     text not null default '',
  phone                       text not null default '',
  email                       text not null default '',
  address                     text not null default '',
  opening_hours               text not null default '',
  currency                    text not null default 'KHR' check (currency in ('KHR', 'USD')),
  exchange_rate               integer not null default 4100 check (exchange_rate > 0),
  delivery_fee_khr            integer not null default 0 check (delivery_fee_khr >= 0),
  free_delivery_threshold_khr integer not null default 0 check (free_delivery_threshold_khr >= 0),
  default_low_stock_threshold integer not null default 5 check (default_low_stock_threshold >= 0),
  delivery_zones              text[] not null default '{}',
  updated_at                  timestamptz not null default now()
);
