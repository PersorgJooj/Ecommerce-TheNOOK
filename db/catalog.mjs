export async function seedCatalog(db) {
  await db.query(`
    INSERT INTO categories(name)
    VALUES ('Graphic Tees'), ('Vintage Shirts'), ('Essentials'), ('Outerwear'), ('Bottoms'), ('Accessories')
    ON CONFLICT (name) DO NOTHING
  `)
}
