// Run only in the private workspace. Never reset, drop or connect to a demo database.
import { readFileSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import pg from 'pg'

const [action, name] = process.argv.slice(2)
const admin = new URL(process.env.DATABASE_ADMIN_URL)
const app = new URL(process.env.DATABASE_URL)
if (admin.host !== '127.0.0.1:55494' || admin.username !== 'nook_test_admin' ||
    admin.search || !/^[a-f0-9]{32}$/.test(app.password)) throw Error('Invalid test configuration')

async function connect(database) {
  admin.pathname = '/' + database
  const client = new pg.Client({ connectionString: admin.href, connectionTimeoutMillis: 4000 })
  await client.connect()
  const { rows } = await client.query('SHOW data_directory')
  if (realpathSync(rows[0].data_directory) !== realpathSync(resolve('../pg'))) {
    await client.end()
    throw Error('PostgreSQL is outside the test workspace')
  }
  return client
}

const db = await connect('postgres')
try {
  if (action === 'init') {
    await db.query("CREATE ROLE nook_test_app LOGIN PASSWORD '" + app.password + "'")
    await db.query('CREATE DATABASE nook_fixture')
    await db.query('CREATE DATABASE nook_legacy_fixture')
    const old = await connect('nook_legacy_fixture')
    try {
      await old.query(readFileSync('db/001.sql', 'utf8'))
      await old.query(`
        CREATE TABLE schema_migrations(filename text PRIMARY KEY);
        INSERT INTO schema_migrations VALUES ('001.sql');
        INSERT INTO users(email,name,password_hash,role) VALUES
          ('a@example.test','Owner','unused','owner'),('b@example.test','Buyer','unused','customer');
        INSERT INTO categories(name) VALUES ('Legacy');
        INSERT INTO products(sku,name,category_id,brand,size,color,condition,measurements,description,flaws,price,stock,front,back,status)
          SELECT 'OLD-'||n,'Shirt',1,'','M','Blue','Good','','Sample','None',100,1,'/front','/back','published'
          FROM generate_series(1,3) n;`)
    } finally { await old.end() }
  } else if (action === 'clone' && /^nook_(run|legacy)_[a-f0-9]{32}$/.test(name)) {
    const source = name.startsWith('nook_legacy_') ? 'nook_legacy_fixture' : 'nook_fixture'
    await db.query('CREATE DATABASE ' + name + ' TEMPLATE ' + source)
  } else throw Error('Invalid fixture request')
} finally { await db.end() }
