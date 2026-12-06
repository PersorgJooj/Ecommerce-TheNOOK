-- Existing orders already reduced physical stock at checkout.
ALTER TABLE orders ADD COLUMN legacy_stock_deducted boolean NOT NULL DEFAULT true;
ALTER TABLE orders ALTER COLUMN legacy_stock_deducted SET DEFAULT false;
ALTER TABLE orders ADD COLUMN reservation_expires_at timestamptz;
ALTER TABLE orders DROP CONSTRAINT orders_status_check;
ALTER TABLE orders ADD CHECK (status IN (
  'pending','confirmed','preparing','ready_for_pickup','completed','cancelled','rejected','expired'
));
CREATE INDEX orders_pending_expiry ON orders (reservation_expires_at) WHERE status='pending';

CREATE TABLE inventory_reservations (
  order_id uuid NOT NULL,
  product_id integer NOT NULL,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  closed_at timestamptz,
  disposition text CHECK (disposition IN ('finalized','released')),
  CHECK ((closed_at IS NULL) = (disposition IS NULL)),
  PRIMARY KEY (order_id, product_id),
  FOREIGN KEY (order_id, product_id) REFERENCES order_items
);
CREATE INDEX inventory_reservations_active ON inventory_reservations (product_id) WHERE closed_at IS NULL;

-- The original product stock column is the sole physical quantity.
CREATE VIEW inventory AS
SELECT p.id AS product_id, p.stock AS quantity_on_hand,
       COALESCE(r.quantity, 0)::integer AS reserved_quantity,
       (p.stock - COALESCE(r.quantity, 0))::integer AS available_quantity
FROM products p
LEFT JOIN (
  SELECT product_id, sum(quantity) AS quantity
  FROM inventory_reservations WHERE closed_at IS NULL GROUP BY product_id
) r ON r.product_id=p.id;

CREATE VIEW customers AS SELECT id, name, email FROM users WHERE role='customer';
CREATE VIEW owners AS SELECT id, name, email FROM users WHERE role='owner';

CREATE TABLE payments (
  order_id uuid PRIMARY KEY REFERENCES orders,
  amount integer NOT NULL CHECK (amount > 0),
  acknowledged_at timestamptz,
  confirmed_at timestamptz,
  confirmed_by bigint REFERENCES users,
  CHECK ((confirmed_at IS NULL) = (confirmed_by IS NULL))
);

CREATE TABLE sales_transactions (
  order_id uuid PRIMARY KEY REFERENCES payments(order_id),
  total_amount integer NOT NULL CHECK (total_amount > 0),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  reversed_at timestamptz
);
CREATE INDEX sales_transactions_recorded ON sales_transactions (recorded_at);

CREATE TABLE reports (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id bigint NOT NULL REFERENCES users,
  report_type text NOT NULL DEFAULT 'demo_sales_and_inventory' CHECK (report_type='demo_sales_and_inventory'),
  period_start date,
  period_end date,
  generated_at timestamptz NOT NULL DEFAULT now(),
  filters jsonb NOT NULL,
  summary_data jsonb NOT NULL,
  CHECK (period_start <= period_end)
);
CREATE INDEX reports_owner_generated ON reports (owner_id, id DESC);

-- Automated expiry has no human actor.
ALTER TABLE order_events ALTER COLUMN actor_id DROP NOT NULL;
ALTER TABLE order_events ADD CHECK (actor_id IS NOT NULL OR status='expired');
