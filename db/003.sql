-- Keep historical listing IDs and stock. Archive demo listings that still use a generated view.
UPDATE products
SET status = 'archived'
WHERE sku ~ '^NO-(00[1-9]|01[0-6])$'
  AND status <> 'archived'
  AND (front = '/demo/' || lower(sku) || '-front.webp'
       OR back = '/demo/' || lower(sku) || '-back.webp');
