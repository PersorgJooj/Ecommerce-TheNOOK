CREATE TABLE users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('owner','customer'))
);
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  expires timestamptz NOT NULL
);
CREATE TABLE categories (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text UNIQUE NOT NULL
);
CREATE TABLE products (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku text UNIQUE NOT NULL, name text NOT NULL, category_id integer NOT NULL REFERENCES categories,
  brand text NOT NULL, size text NOT NULL, color text NOT NULL, condition text NOT NULL,
  measurements text NOT NULL, description text NOT NULL, flaws text NOT NULL,
  price integer NOT NULL CHECK (price BETWEEN 1 AND 10000000),
  stock integer NOT NULL CHECK (stock >= 0),
  front text NOT NULL CHECK (front <> ''), back text NOT NULL CHECK (back <> '' AND back <> front),
  details text[] NOT NULL DEFAULT '{}',
  status text NOT NULL CHECK (status IN ('draft','published','archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE orders (
  id uuid PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users,
  request_key uuid NOT NULL,
  request_hash text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','preparing','ready_for_pickup','completed','cancelled')),
  total integer NOT NULL CHECK (total > 0),
  contact text NOT NULL, phone text NOT NULL, notes text NOT NULL,
  pickup_location text NOT NULL,
  payment_method text GENERATED ALWAYS AS ('demo_placeholder') STORED,
  payment_status text GENERATED ALWAYS AS ('unpaid') STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id,request_key)
);
CREATE TABLE order_items (
  order_id uuid REFERENCES orders,
  product_id integer REFERENCES products,
  snapshot jsonb NOT NULL,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  PRIMARY KEY(order_id,product_id)
);
CREATE TABLE pickup_codes (
  order_id uuid PRIMARY KEY REFERENCES orders,
  code text UNIQUE NOT NULL,
  invalidated_at timestamptz
);
CREATE TABLE order_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders,
  actor_id bigint NOT NULL REFERENCES users,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_customer_date ON orders(user_id, created_at DESC);
CREATE INDEX sessions_expiry ON sessions(expires);
