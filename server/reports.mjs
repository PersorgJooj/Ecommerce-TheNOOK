import { transaction } from './db.mjs'

async function summarize(db, filter) {
  const values = [filter.from, filter.through, filter.status]
  const { rows: orders } = await db.query(`
    SELECT status,count(*)::int AS count,sum(total)::text AS value
    FROM orders WHERE ($1::date IS NULL OR created_at >= $1)
    AND ($2::date IS NULL OR created_at < $2::date + 1)
    AND ($3::text IS NULL OR status=$3) GROUP BY status ORDER BY status`, values)
  const { rows: [sales] } = await db.query(`
    SELECT count(*) FILTER (WHERE s.reversed_at IS NULL)::int AS count,
           COALESCE(sum(s.total_amount) FILTER (WHERE s.reversed_at IS NULL),0)::text AS value,
           count(*) FILTER (WHERE s.reversed_at IS NOT NULL)::int AS reversed_count,
           COALESCE(sum(s.total_amount) FILTER (WHERE s.reversed_at IS NOT NULL),0)::text AS reversed_value
    FROM sales_transactions s JOIN orders o ON o.id=s.order_id
    WHERE ($1::date IS NULL OR s.recorded_at >= $1) AND ($2::date IS NULL OR s.recorded_at < $2::date + 1)
    AND ($3::text IS NULL OR o.status=$3)`, values)
  const { rows: [inventory] } = await db.query(`
    SELECT count(*)::int AS listings, count(*) FILTER (WHERE available_quantity>0)::int AS available,
           count(*) FILTER (WHERE quantity_on_hand=0)::int AS sold_out,
           count(*) FILTER (WHERE available_quantity=1)::int AS low_stock,
           COALESCE(sum(quantity_on_hand),0)::integer AS physical_units,
           COALESCE(sum(reserved_quantity),0)::integer AS reserved_units,
           COALESCE(sum(available_quantity),0)::integer AS available_units
    FROM products p JOIN inventory i ON i.product_id=p.id WHERE p.status='published'`)
  const { rows: lowStock } = await db.query(`
    SELECT p.id,p.sku,p.name,i.available_quantity AS stock,i.quantity_on_hand AS physical_stock,
           i.reserved_quantity AS reserved_stock
    FROM products p JOIN inventory i ON i.product_id=p.id
    WHERE p.status='published' AND i.available_quantity<=1 ORDER BY i.available_quantity,p.name`)
  return { orders, sales, inventory, lowStock }
}

export async function generateReport(pool, filter, ownerId) {
  return transaction(pool, async db => {
    await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
    const summary = await summarize(db, filter)
    if (!ownerId) return summary
    const { rows: [report] } = await db.query(
      'INSERT INTO reports(owner_id,period_start,period_end,filters,summary_data) VALUES($1,$2,$3,$4,$5) RETURNING id,generated_at',
      [ownerId, filter.from, filter.through, filter, summary]
    )
    return { ...summary, ...report }
  })
}
