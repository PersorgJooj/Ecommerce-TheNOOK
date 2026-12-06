import { makePool, transaction } from '../server/db.mjs'

// Workflow fixtures for disposable test databases only. These images are not product photography.
const garments = [
  ['Concrete Graphic Tee','Graphic Tees','XL','Washed black','Very good',349,1,'Light fading at the collar.'],
  ['Night Transit Tee','Graphic Tees','L','Charcoal','Good',275,1,'Small mark near the hem.'],
  ['Off Hours Stripe','Vintage Shirts','M','Navy and ivory','Very good',320,1,'Minor pilling under the arms.'],
  ['Washed Pocket Tee','Essentials','L','Sage','Like new',240,1,'None observed.'],
  ['Rust Check Overshirt','Vintage Shirts','XL','Rust','Good',420,1,'Light cuff wear.'],
  ['Stone Crew Tee','Essentials','S','Cream','Very good',220,1,'None observed.'],
  ['Slate Windbreaker','Outerwear','L','Slate','Good',590,1,'Faint crease on the sleeve.'],
  ['Rail Straight Jeans','Bottoms','W30','Indigo','Very good',490,1,'Light fading at the knees.'],
  ['Utility Chinos','Bottoms','W32','Olive','Good',370,1,'Small mark on the back pocket.'],
  ['Cherry Ringer Tee','Graphic Tees','S','Cherry','Fair',195,0,'Visible wear along the neckline.'],
  ['Dusk Long Sleeve','Essentials','M','Lilac','Very good',290,1,'None observed.'],
  ['Loopback Sweatshirt','Outerwear','XL','Heather gray','Very good',510,1,'Light sleeve pilling.'],
  ['Indigo Stripe Shirt','Vintage Shirts','L','Blue and white','Good',345,1,'Light wear at the button placket.'],
  ['Canvas Field Jacket','Outerwear','M','Sand','Fair',630,0,'Soft fading and scuffs on the cuffs.'],
  ['Washed Canvas Cap','Accessories','One size','Black','Very good',240,1,'Light wear along the brim.'],
  ['Canvas Crossbody Pouch','Accessories','One size','Brown','Good',290,1,'Minor edge wear along the zip.']
]

async function seedTestCatalog(db) {
  for (const category of new Set(garments.map(row => row[1]))) {
    await db.query('INSERT INTO categories(name) VALUES($1) ON CONFLICT DO NOTHING', [category])
  }
  for (const [index, [name, category, size, color, condition, pesos, stock, flaws]] of garments.entries()) {
    const sku = 'NO-' + String(index + 1).padStart(3, '0')
    await db.query(
      `INSERT INTO products(sku,name,category_id,brand,size,color,condition,measurements,description,flaws,price,stock,front,back,status)
      VALUES($1,$2,(SELECT id FROM categories WHERE name=$3),'',$4,$5,$6,'',$7,$8,$9,$10,$11,$12,'published') ON CONFLICT(sku) DO NOTHING`,
      [sku,name,category,size,color,condition,'Fictional thrift listing. Images are illustrative demo assets.',flaws,pesos*100,stock,'/demo/nook-shop-rack.webp','/demo/nook-logo.webp'])
  }
}

const pool = makePool(process.env.DATABASE_ADMIN_URL)
try {
  await transaction(pool, seedTestCatalog)
} finally {
  await pool.end()
}
