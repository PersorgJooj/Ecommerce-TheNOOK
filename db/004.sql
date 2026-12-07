-- Each listing is one unique garment. Existing rows keep their recorded quantities.
-- Order items are never updated, so NOT VALID checks new lines without rewriting history.
ALTER TABLE order_items ADD CONSTRAINT order_items_single_piece CHECK (quantity = 1) NOT VALID;

-- A new listing starts with at most one piece. Existing stock above one is not truncated.
-- The API only lets it decrease, and cancelling a legacy order restores its recorded quantity.
CREATE FUNCTION products_single_piece_insert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.stock > 1 THEN
    RAISE EXCEPTION 'A new listing holds one garment' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER products_single_piece BEFORE INSERT ON products
  FOR EACH ROW EXECUTE FUNCTION products_single_piece_insert();
