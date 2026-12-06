const photoListings = [
  {
    sku: 'DEMO-PHOTO-TRACK-JACKET',
    name: 'Black track jacket',
    category: 'Outerwear',
    color: 'Black and white',
    condition: 'Fair',
    price: 59000,
    file: 'track-jacket',
    flaws: 'The Smithsonian records a faded, broken zipper pull.'
  },
  {
    sku: 'DEMO-PHOTO-VELOUR-PANTS',
    name: 'Red velveteen pants',
    category: 'Bottoms',
    color: 'Red',
    condition: 'Good',
    price: 42000,
    file: 'red-velveteen-pants',
    flaws: 'Uninspected. Flaws are unknown.'
  }
]

export async function seedCatalog(db) {
  await db.query(`
    INSERT INTO categories(name)
    VALUES ('Graphic Tees'), ('Vintage Shirts'), ('Essentials'), ('Outerwear'), ('Bottoms'), ('Accessories')
    ON CONFLICT (name) DO NOTHING
  `)

  for (const { sku, name, category, color, condition, price, file, flaws } of photoListings) {
    const image = '/demo/garments/' + file
    await db.query(`
      INSERT INTO products(
        sku, name, category_id, brand, size, color, condition, measurements,
        description, flaws, price, stock, front, back, status
      )
      VALUES (
        $1, $2, (SELECT id FROM categories WHERE name = $3), '', 'Unknown', $4, $5, '',
        $6, $7, $8, 1, $9, $10, 'published'
      )
      ON CONFLICT (sku) DO NOTHING
    `, [
      sku, name, category, color, condition,
      'Academic demo listing with Smithsonian collection photography. Price, condition grade and stock are simulated.',
      flaws, price, image + '-front.webp', image + '-back.webp'
    ])
  }
}
