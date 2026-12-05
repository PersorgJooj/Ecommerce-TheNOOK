import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight, Boxes, ClipboardList, LayoutDashboard, Plus, Shirt, Tags, Users } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { Button } from './components/ui/button'
import { date, errorMessage, money, request, statusName, useQuery } from './data'
import type { Category, Order, Product } from './data'
import { Logout, Message } from './store'

const statuses = ['pending','preparing','ready_for_pickup','completed','cancelled']
const navigation = [
  ['', 'Overview', LayoutDashboard], ['products','Products',Shirt], ['categories','Categories',Tags],
  ['inventory','Inventory',Boxes], ['orders','Orders',ClipboardList], ['reports','Reports',ClipboardList],
  ['customers','Customers',Users]
] as const

export function OwnerLayout() {
  return <div className="owner-shell">
    <aside className="owner-sidebar">
      <Link to="/owner" className="brand" aria-label="NOOK owner home"><img src="/demo/nook-logo.webp" alt=""/></Link>
      <p className="eyebrow">OWNER WORKSPACE</p>
      <nav aria-label="Owner navigation">{navigation.map(([path, title, Icon]) => <NavLink key={path} to={path ? '/owner/' + path : '/owner'} end={!path}><Icon size={17}/>{title}</NavLink>)}</nav>
      <Link className="owner-store-link" to="/">View storefront <ArrowUpRight size={17}/></Link><Logout/>
    </aside>
    <main className="owner-main"><Outlet/></main>
  </div>
}

function Table({ headers, children }: { headers: string[]; children: ReactNode }) {
  return <div className="table-wrap" tabIndex={0} aria-label="Scrollable table">
    <table><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table>
  </div>
}
function OwnerHeading({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="section-heading owner-heading"><h1>{title}</h1>{children}</header>
}
type Report = { orders: { status: string; count: number; value: string }[]; inventory: { listings: number; available: number; sold_out: number; low_stock: number }; lowStock: Pick<Product, 'id' | 'sku' | 'name' | 'stock'>[] }
type Customer = { id: string; name: string; email: string; orders: number }

export function Overview() {
  const { data, error } = useQuery<Report>('/owner/reports')
  return <><OwnerHeading title="Overview"><Button asChild><Link to="/owner/products/new"><Plus size={17}/> Add garment</Link></Button></OwnerHeading>
    <Message error={error}>{data ? undefined : 'Loading shop totals…'}</Message>
    {data && <div className="metrics">
      {[['Published listings',data.inventory.listings],['Available listings',data.inventory.available],['Pending demo orders',data.orders.find(row => row.status === 'pending')?.count || 0],['Ready for pickup',data.orders.find(row => row.status === 'ready_for_pickup')?.count || 0]].map(([label,count]) => <div className="panel" key={label}><span>{label}</span><strong>{count}</strong></div>)}
    </div>}
    <section className="merch-section"><h2>Manage the shop</h2><div className="category-grid">
      <Link to="/owner/products">Manage listings<ArrowUpRight size={17}/></Link>
      <Link to="/owner/orders">Review orders and pickups<ArrowUpRight size={17}/></Link>
      <Link to="/owner/reports">View reports<ArrowUpRight size={17}/></Link>
    </div></section>
  </>
}

export function Listings() {
  const { data, error } = useQuery<Product[]>('/owner/products')
  return <><OwnerHeading title="Products"><Button asChild><Link to="/owner/products/new"><Plus size={17}/> Add garment</Link></Button></OwnerHeading>
    <Message error={error}>{data ? data.length ? undefined : 'No listings yet.' : 'Loading products…'}</Message>
    {!!data?.length && <Table headers={['Garment','SKU','Size','Condition','Price','Stock','Status','Action']}>
      {data.map(product => <tr key={product.id}><td><div className="table-product"><img src={product.front} alt=""/><div><strong>{product.name}</strong><small>{product.category}</small></div></div></td><td>{product.sku}</td><td>{product.size}</td><td>{product.condition}</td><td>{money(product.price)}</td><td>{product.stock}</td><td className="status">{product.status}</td><td><Link to={'/owner/products/' + product.id}>Edit</Link></td></tr>)}
    </Table>}
  </>
}

function PhotoField({ name, label, existing, required = false, multiple = false }: { name: string; label: string; existing: string[]; required?: boolean; multiple?: boolean }) {
  const [previews, setPreviews] = useState<string[]>([])
  useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews])
  const images = previews.length ? previews : existing
  return <div className="photo-field"><label>{label}<input type="file" name={name} accept="image/jpeg,image/png,image/webp" required={required} multiple={multiple}
    onChange={event => setPreviews(Array.from(event.target.files || [], file => URL.createObjectURL(file)))}/></label>
    {!!images.length && <div className="preview-images">{images.map((image,index) => <img src={image} alt={label + ' preview ' + (index + 1)} key={image}/>)}</div>}
  </div>
}

export function ProductEditor() {
  const { id } = useParams()
  const products = useQuery<Product[]>('/owner/products')
  const categories = useQuery<Category[]>('/categories')
  const product = products.data?.find(row => String(row.id) === id)
  const navigate = useNavigate()
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [status,setStatus] = useState<Product['status']>(product?.status || 'draft')
  useEffect(() => { setStatus(product?.status || 'draft') }, [product])
  const fields = [
    ['name','Garment name',120],['sku','Item SKU',40],['size','Actual size',40],['color','Color',40],
    ['brand','Brand (optional)',80],['measurements','Measurements (optional)',250]
  ] as const
  return <>
    <Link className="back-link" to="/owner/products"><ArrowLeft size={17}/> Products</Link>
    <OwnerHeading title={id ? 'Edit garment' : 'Add garment'}/>
    <Message error={error || products.error || categories.error}>{id && !products.data ? 'Loading product…' : id && !product ? 'Listing not found.' : undefined}</Message>
    {(!id || product) && categories.data && <form className="form editor" onSubmit={async event => {
      event.preventDefault(); setBusy(true); setError('')
      const form = new FormData(event.currentTarget)
      const price = String(form.get('pesos'))
      if (!/^\d+(\.\d{1,2})?$/.test(price)) { setError('Enter a valid PHP amount with up to two decimal places.'); setBusy(false); return }
      const [whole, fraction = ''] = price.split('.')
      form.set('price', String(Number(whole) * 100 + Number(fraction.padEnd(2,'0'))))
      form.delete('pesos')
      for (const [key,value] of [...form.entries()]) if (value instanceof File && value.size === 0 && value.name === '') form.delete(key)
      try {
        await request(id ? '/owner/products/' + id : '/owner/products', id ? 'PATCH' : 'POST', form)
        navigate('/owner/products')
      } catch (error) { setError(errorMessage(error)); window.scrollTo({ top: 0, behavior: 'auto' }) }
      finally { setBusy(false) }
    }} key={id || 'new'}>
      <section className="panel form"><h2>Listing details</h2>
        <div className="fields">{fields.map(([name,label,max]) => <label key={name}>{label}<input name={name} defaultValue={product?.[name]} maxLength={max} required={name !== 'brand' && name !== 'measurements'}/></label>)}
          <label>Category<select name="category_id" defaultValue={product?.category_id} required><option value="">Select category</option>{categories.data.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label>Condition<select name="condition" defaultValue={product?.condition || 'Good'}>{['Like new','Very good','Good','Fair'].map(condition => <option key={condition}>{condition}</option>)}</select></label>
          <label>Price (PHP)<input name="pesos" type="number" min=".01" max="100000" step=".01" required defaultValue={product ? product.price / 100 : undefined}/></label>
          {!product && <label>Available quantity<input name="stock" type="number" min="0" max="1000" defaultValue={1} required/></label>}
        </div>
        {product ? <p className="muted"><Link to="/owner/inventory">Adjust stock in Inventory</Link></p> : <label className="check"><input type="checkbox" name="identical" value="yes"/> Quantities above one are genuinely identical pieces.</label>}
        <label>Description<textarea name="description" defaultValue={product?.description} maxLength={1000} required/></label>
        <label>Imperfections<textarea name="flaws" defaultValue={product?.flaws} placeholder="Describe flaws, or enter None observed or Unknown" maxLength={500} required/></label>
      </section>
      <section className="panel form"><h2>Garment photos</h2>
        <PhotoField name="front" label="Front photo" required={!product} existing={product ? [product.front] : []}/>
        <PhotoField name="back" label="Back photo" required={!product} existing={product ? [product.back] : []}/>
        <PhotoField name="details" label="Detail photos (up to 3)" existing={product?.details || []} multiple/>
        {!!product?.details.length && <label className="check"><input type="checkbox" name="clear_details" value="yes"/> Remove existing detail photos</label>}
        <p className="muted">JPEG, PNG or WebP · 6 MB per photo</p>
        <label>Listing status<select name="status" value={status} onChange={event => setStatus(event.target.value as Product['status'])}>
          <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
        </select></label>
        <Button disabled={busy}>{busy ? 'Saving…' : 'Save garment'}</Button>
      </section>
    </form>}
  </>
}

export function Inventory() {
  const { data, error, refresh } = useQuery<Product[]>('/owner/products')
  const [result,setResult] = useState({ error: '', notice: '' })
  return <><OwnerHeading title="Inventory"/>
    <p className="muted">Apply a stock adjustment to an individual listing. Use a negative number to remove pieces.</p>
    <Message error={result.error || error}>{result.notice || (data ? undefined : 'Loading inventory…')}</Message>
    {!!data?.length && <Table headers={['Garment','SKU','Status','Available','Adjust stock']}>{data.map(product => <tr key={product.id}>
      <td>{product.name}</td><td>{product.sku}</td><td className="status">{product.status}</td><td>{product.stock}</td>
      <td><form className="stock-adjust" onSubmit={async event => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        try {
          await request('/owner/inventory/' + product.id, 'PATCH', { delta: Number(form.get('delta')), identical: form.has('identical') })
          setResult({ notice: product.name + ' stock updated.', error: '' }); refresh()
        } catch (error) { setResult({ notice: '', error: errorMessage(error) }) }
      }}>
        <input name="delta" aria-label={'Stock adjustment for ' + product.name} type="number" min="-1000" max="1000" required/>
        <label className="check"><input type="checkbox" name="identical"/> Identical pieces</label><Button variant="secondary">Apply</Button>
      </form></td>
    </tr>)}</Table>}
  </>
}

export function Categories() {
  const { data,error,refresh } = useQuery<Category[]>('/categories')
  const [editing,setEditing] = useState<Category>()
  const [actionError,setActionError] = useState('')
  return <><OwnerHeading title="Categories"/><Message error={error || actionError}/>
    <form className="panel form narrow" key={editing?.id || 'new'} onSubmit={async event => {
      event.preventDefault(); setActionError('')
      const form = event.currentTarget
      try {
        await request(editing ? '/owner/categories/' + editing.id : '/owner/categories', editing ? 'PATCH' : 'POST', Object.fromEntries(new FormData(form)))
        form.reset(); setEditing(undefined); refresh()
      } catch (error) { setActionError(errorMessage(error)) }
    }}>
      <label>{editing ? 'Rename category' : 'New category'}<input name="name" defaultValue={editing?.name} maxLength={60} required/></label>
      <div className="actions"><Button>{editing ? 'Save name' : 'Add category'}</Button>{editing && <Button type="button" variant="secondary" onClick={() => setEditing(undefined)}>Cancel</Button>}</div>
    </form>
    {data && <Table headers={['Category','Action']}>{data.map(category => <tr key={category.id}><td>{category.name}</td><td><button className="text-button" onClick={() => setEditing(category)}>Rename</button></td></tr>)}</Table>}
  </>
}

export function Orders() {
  const { data,error,refresh } = useQuery<Order[]>('/owner/orders')
  const [status,setStatus] = useState('')
  const [code,setCode] = useState('')
  const [review,setReview] = useState<{ id: string; contact: string; code: string }>()
  const [actionError,setActionError] = useState('')
  const [notice,setNotice] = useState('')
  const [busy,setBusy] = useState(false)
  async function transition(orderId: string, action: string) {
    setBusy(true); setActionError(''); setNotice('')
    try {
      await request('/owner/orders/' + orderId + '/transition', 'POST', { action, code: review?.code, confirmed: action === 'complete' })
      setReview(undefined); setCode(''); setNotice('Order updated.'); refresh()
    } catch (error) { setActionError(errorMessage(error)) }
    finally { setBusy(false) }
  }
  const orders = data?.filter(order => !status || order.status === status)
  return <><OwnerHeading title="Orders"/><Message error={error || actionError}>{notice}</Message>
    <section className="panel form"><h2>Verify pickup</h2>
      <form className="actions" onSubmit={async event => {
        event.preventDefault(); setBusy(true); setReview(undefined); setActionError(''); setNotice('')
        try { setReview({ ...(await request<{ id: string; contact: string }>('/owner/pickup/lookup', 'POST', { code })), code }) }
        catch (error) { setActionError(errorMessage(error)) }
        finally { setBusy(false) }
      }}>
        <label>Pickup code<input value={code} onChange={event => { setCode(event.target.value); setReview(undefined) }} required maxLength={24} minLength={24} autoComplete="off"/></label>
        <Button disabled={busy}>Verify code</Button>
      </form>
      {review && <div><p>Active pickup for <strong>{review.contact}</strong> · {review.id.slice(0,8).toUpperCase()}</p>
        <Button disabled={busy} onClick={() => void transition(review.id,'complete')}>Confirm handover</Button></div>}
    </section>
    <label className="order-filter">Order status<select value={status} onChange={event => setStatus(event.target.value)}><option value="">All</option>{statuses.map(value => <option key={value} value={value}>{statusName(value)}</option>)}</select></label>
    <Message>{orders ? orders.length ? undefined : 'No orders match this view.' : 'Loading orders…'}</Message>
    {orders?.map(order => <article className="panel order-manage" key={order.id}>
      <div className="section-heading"><h2>{order.contact} · {order.id.slice(0,8).toUpperCase()}</h2><span className="status">{statusName(order.status)}</span></div>
      <p className="muted">{date(order.created_at)} · {order.phone} · {money(order.total)} · Unpaid demo order</p>
      <ul>{order.items.map(item => <li key={item.id}>{item.sku} · {item.name} × {item.quantity}</li>)}</ul>
      {order.notes && <p>Pickup notes: {order.notes}</p>}
      <div className="actions">
        {order.status === 'pending' && <Button disabled={busy} onClick={() => void transition(order.id,'approve')}>Approve demo fulfillment</Button>}
        {order.status === 'preparing' && <Button disabled={busy} onClick={() => void transition(order.id,'ready')}>Mark ready for pickup</Button>}
        {!['completed','cancelled'].includes(order.status) && <Button variant="secondary" disabled={busy} onClick={() => {
          if (window.confirm('Cancel this order and restore reserved stock?')) void transition(order.id,'cancel')
        }}>Cancel order</Button>}
      </div>
    </article>)}
  </>
}

export function Reports() {
  const [query,setQuery] = useState('')
  const { data,error } = useQuery<Report>('/owner/reports' + query)
  return <><OwnerHeading title="Reports"/>
    <form className="panel form" onSubmit={event => {
      event.preventDefault()
      const params = new URLSearchParams()
      for (const [key,value] of new FormData(event.currentTarget)) if (value) params.set(key, String(value))
      setQuery('?' + params.toString())
    }}>
      <div className="fields">
        <label>From<input type="date" name="from"/></label><label>Through<input type="date" name="through"/></label>
        <label>Order status<select name="status"><option value="">All</option>{statuses.map(status => <option value={status} key={status}>{statusName(status)}</option>)}</select></label>
      </div><Button>Generate report</Button>
    </form>
    <Message error={error}>{data ? undefined : 'Loading reports…'}</Message>
    {data && <>
      <section className="merch-section"><h2>Demo orders</h2><p className="muted">Order values are simulated. Payment remains unpaid.</p>
        {data.orders.length ? <Table headers={['Status','Orders','Demo order value']}>{data.orders.map(row => <tr key={row.status}><td className="status">{statusName(row.status)}</td><td>{row.count}</td><td>{money(Number(row.value))}</td></tr>)}</Table> : <Message>No orders match this report.</Message>}
      </section>
      <section className="merch-section"><h2>Published inventory</h2>
        <Table headers={['Listings','Available','Sold out','One remaining']}><tr><td>{data.inventory.listings}</td><td>{data.inventory.available}</td><td>{data.inventory.sold_out}</td><td>{data.inventory.low_stock}</td></tr></Table>
        {data.lowStock.length > 0 && <Table headers={['Low-stock garment','SKU','Available']}>{data.lowStock.map(item => <tr key={item.id}>
          <td><Link to={'/owner/products/' + item.id}>{item.name}</Link></td><td>{item.sku}</td><td>{item.stock}</td>
        </tr>)}</Table>}
      </section>
    </>}
  </>
}

export function Customers() {
  const { data,error } = useQuery<Customer[]>('/owner/customers')
  return <><OwnerHeading title="Customers"/>
    <Message error={error}>{data ? data.length ? undefined : 'No customer accounts yet.' : 'Loading customers…'}</Message>
    {!!data?.length && <Table headers={['Name','Email','Demo orders']}>{data.map(customer => <tr key={customer.id}><td>{customer.name}</td><td>{customer.email}</td><td>{customer.orders}</td></tr>)}</Table>}
  </>
}
