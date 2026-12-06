import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight, Boxes, ClipboardList, LayoutDashboard, Plus, Shirt, Tags, Users } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import { categoryInput, centavosInput, conditions, inventoryInput, orderStatuses, pickupCodeInput, productInput, reportInput } from '../shared/validation.mjs'
import { useFields } from './fields'
import { Button } from './components/ui/button'
import { date, errorMessage, money, request, statusName, useQuery } from './data'
import type { Category, Order, Product } from './data'
import { Logout, Message } from './store'

const statuses = orderStatuses
const navigation = [
  ['', 'Overview', LayoutDashboard], ['products','Products',Shirt], ['categories','Categories',Tags],
  ['inventory','Inventory',Boxes], ['orders','Orders',ClipboardList], ['reports','Reports',ClipboardList],
  ['customers','Customers',Users]
] as const

export function OwnerLayout() {
  return <div className="owner-shell">
    <aside className="owner-sidebar">
      <Link to="/owner" className="brand" aria-label="NOOK owner home"><img src="/demo/nook-logo.webp" alt=""/></Link>
      <p className="workspace-label">Owner workspace</p>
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
type Report = {
  id?: string; generated_at?: string
  orders: { status: string; count: number; value: string }[]
  sales: { count: number; value: string; reversed_count: number; reversed_value: string }
  inventory: { listings: number; available: number; sold_out: number; low_stock: number; physical_units: number; reserved_units: number; available_units: number }
  lowStock: Pick<Product, 'id' | 'sku' | 'name' | 'stock' | 'physical_stock' | 'reserved_stock'>[]
}
type Customer = { id: string; name: string; email: string; orders: number }

export function Overview() {
  const { data, error } = useQuery<Report>('/owner/reports')
  return <><OwnerHeading title="Overview"><Button asChild><Link to="/owner/products/new"><Plus size={17}/> Add garment</Link></Button></OwnerHeading>
    <Message error={error}>{data ? undefined : 'Loading shop totals…'}</Message>
    {data && <dl className="metrics">
      {[['Published listings',data.inventory.listings],['Available listings',data.inventory.available],['Pending demo orders',data.orders.find(row => row.status === 'pending')?.count || 0],['Ready for pickup',data.orders.find(row => row.status === 'ready_for_pickup')?.count || 0]].map(([label,count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
    </dl>}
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

const pesosInput = z.string().trim()
  .regex(/^\d+(?:\.\d{1,2})?$/, 'Enter a price in PHP with up to two decimal places.')
  .transform(value => {
    const [whole, fraction = ''] = value.split('.')
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  })
  .pipe(centavosInput)
const photoInput = z.custom<File>(file => file instanceof File, 'Choose an image file.')
  .refine(file => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type), 'Choose a JPEG, PNG or WebP photo.')
  .refine(file => file.size <= 6 * 1024 * 1024, 'Choose a photo of 6 MB or less.')
type PhotoFields = Pick<ReturnType<typeof useFields>, 'field' | 'feedback'>

function PhotoField({ name, label, existing, fields, required = false, multiple = false }: { name: string; label: string; existing: string[]; fields: PhotoFields; required?: boolean; multiple?: boolean }) {
  const [previews, setPreviews] = useState<string[]>([])
  useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews])
  const images = previews.length ? previews : existing
  const control = fields.field(name)
  return <div className={'photo-field' + (multiple ? ' photo-details' : ' primary-photo')}><label>{label}<input {...control} type="file" accept="image/jpeg,image/png,image/webp" required={required} multiple={multiple}
    onChange={event => {
      control.onChange(event)
      setPreviews(Array.from(event.target.files || []).filter(file => photoInput.safeParse(file).success).map(file => URL.createObjectURL(file)))
    }}/>{fields.feedback(name)}</label>
    {images.length > 0 ? <div className="preview-images">{images.map((image,index) => <img src={image} alt={label + ' preview ' + (index + 1)} key={image}/>)}</div> : !multiple && <p className="photo-empty">No photo selected</p>}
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
  const validation = useFields(productInput.safeExtend({
    price: pesosInput,
    front: z.array(photoInput).min(id ? 0 : 1, 'Choose a front photo.').max(1, 'Choose one front photo.'),
    back: z.array(photoInput).min(id ? 0 : 1, 'Choose a back photo.').max(1, 'Choose one back photo.'),
    details: z.array(photoInput).max(3, 'Choose up to three detail photos.')
  }), form => {
    const data = new FormData(form)
    const files = (name: string) => data.getAll(name).filter(file => file instanceof File && file.name !== '')
    return { ...Object.fromEntries(data), ...(id && { stock: 0 }), front: files('front'), back: files('back'), details: files('details') }
  })
  const fields = [
    ['name','Garment name',120],['sku','Item SKU',40],['size','Actual size',40],['color','Color',40],
    ['brand','Brand (optional)',80],['measurements','Measurements (optional)',250]
  ] as const
  return <>
    <Link className="back-link" to="/owner/products"><ArrowLeft size={17}/> Products</Link>
    <OwnerHeading title={id ? 'Edit garment' : 'Add garment'}/>
    <Message error={error || products.error || categories.error}>{id && !products.data ? 'Loading product…' : id && !product ? 'Listing not found.' : undefined}</Message>
    {(!id || product) && categories.data && <form className="form editor" ref={validation.formRef} noValidate onSubmit={async event => {
      event.preventDefault(); setError('')
      const result = validation.validate(event.currentTarget)
      if (!result.success) return
      setBusy(true)
      const form = new FormData(event.currentTarget)
      form.set('price', String(result.data.price))
      for (const [key,value] of [...form.entries()]) if (value instanceof File && value.size === 0 && value.name === '') form.delete(key)
      try {
        await request(id ? '/owner/products/' + id : '/owner/products', id ? 'PATCH' : 'POST', form)
        navigate('/owner/products')
      } catch (error) { if (!validation.fromApi(error)) { setError(errorMessage(error)); window.scrollTo({ top: 0, behavior: 'auto' }) } }
      finally { setBusy(false) }
    }} key={id || 'new'}>
      <section className="panel form"><h2>Listing details</h2>
        <div className="fields">{fields.map(([name,label,max]) => <label key={name}>{label}<input {...validation.field(name)} defaultValue={product?.[name]} maxLength={max} required={name !== 'brand' && name !== 'measurements'}/>{validation.feedback(name)}</label>)}
          <label>Category<select {...validation.field('category_id')} defaultValue={product?.category_id} required><option value="">Select category</option>{categories.data.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{validation.feedback('category_id')}</label>
          <label>Condition<select {...validation.field('condition')} defaultValue={product?.condition || 'Good'}>{conditions.map(condition => <option key={condition}>{condition}</option>)}</select>{validation.feedback('condition')}</label>
          <label>Price (PHP)<input {...validation.field('price')} type="number" min=".01" max="100000" step=".01" required defaultValue={product ? product.price / 100 : undefined}/>{validation.feedback('price')}</label>
          {!product && <label>Available quantity<input {...validation.field('stock')} type="number" min="0" max="1000" defaultValue={1} required/>{validation.feedback('stock')}</label>}
        </div>
        {product ? <p className="muted"><Link to="/owner/inventory">Adjust stock in Inventory</Link></p> : <label className="check"><input type="checkbox" {...validation.field('identical')} value="yes"/> Quantities above one are genuinely identical pieces. {validation.feedback('identical')}</label>}
        <label>Description<textarea {...validation.field('description')} defaultValue={product?.description} maxLength={1000} required/>{validation.feedback('description')}</label>
        <label>Imperfections<textarea {...validation.field('flaws')} defaultValue={product?.flaws} placeholder="Describe flaws, or enter None observed or Unknown" maxLength={500} required/>{validation.feedback('flaws')}</label>
      </section>
      <section className="panel form"><h2>Garment photos</h2>
        <div className="photo-pair"><PhotoField fields={validation} name="front" label="Front photo" required={!product} existing={product ? [product.front] : []}/>
        <PhotoField fields={validation} name="back" label="Back photo" required={!product} existing={product ? [product.back] : []}/></div>
        <PhotoField fields={validation} name="details" label="Detail photos (up to 3)" existing={product?.details || []} multiple/>
        {!!product?.details.length && <label className="check"><input type="checkbox" name="clear_details" value="yes"/> Remove existing detail photos</label>}
        <p className="muted">JPEG, PNG or WebP · 6 MB per photo</p>
        <label>Listing status<select {...validation.field('status')} value={status} onChange={event => { validation.field('status').onChange(event); setStatus(event.target.value as Product['status']) }}>
          <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
        </select>{validation.feedback('status')}</label>
        <Button disabled={busy}>{busy ? 'Saving…' : 'Save garment'}</Button>
      </section>
    </form>}
  </>
}

function InventoryAdjustment({ product, saved }: { product: Product; saved: () => void }) {
  const fields = useFields(inventoryInput, form => {
    const data = new FormData(form)
    const delta = String(data.get('delta') || '').trim()
    return { delta: delta ? Number(delta) : undefined, identical: data.has('identical') }
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return <form className="stock-adjust" ref={fields.formRef} noValidate onSubmit={async event => {
    event.preventDefault()
    setError('')
    const result = fields.validate(event.currentTarget)
    if (!result.success) return
    setBusy(true)
    try {
      await request('/owner/inventory/' + product.id, 'PATCH', result.data)
      saved()
    } catch (error) { if (!fields.fromApi(error)) setError(errorMessage(error)) }
    finally { setBusy(false) }
  }}>
    <div className="stock-controls">
      <input {...fields.field('delta')} aria-label={'Stock adjustment for ' + product.name} type="number" min="-1000" max="1000" required/>
      <label className="check"><input {...fields.field('identical')} type="checkbox"/> Identical pieces</label>
      <Button variant="secondary" disabled={busy}>{busy ? 'Applying…' : 'Apply'}</Button>
    </div>
    {fields.feedback('delta')}<Message error={error}/>
  </form>
}

export function Inventory() {
  const { data, error, refresh } = useQuery<Product[]>('/owner/products')
  const [notice,setNotice] = useState('')
  return <><OwnerHeading title="Inventory"/>
    <p className="muted">Use a negative adjustment to remove pieces from an individual listing.</p>
    <Message error={error}>{notice || (data ? undefined : 'Loading inventory…')}</Message>
    {!!data?.length && <Table headers={['Garment','SKU','Status','Physical','Reserved','Available','Adjust stock']}>{data.map(product => <tr key={product.id}>
      <td><div className="table-product"><img src={product.front} alt="" loading="lazy"/><strong>{product.name}</strong></div></td>
      <td>{product.sku}</td><td className="status">{product.status}</td><td>{product.physical_stock}</td><td>{product.reserved_stock}</td><td>{product.stock}</td>
      <td><InventoryAdjustment product={product} saved={() => { setNotice(product.name + ' stock updated.'); refresh() }}/></td>
    </tr>)}</Table>}
  </>
}

export function Categories() {
  const { data,error,refresh } = useQuery<Category[]>('/categories')
  const fields = useFields(categoryInput)
  const [editing,setEditing] = useState<Category>()
  const [actionError,setActionError] = useState('')
  return <><OwnerHeading title="Categories"/><Message error={error || actionError}/>
    <form className="panel form narrow" ref={fields.formRef} noValidate key={editing?.id || 'new'} onSubmit={async event => {
      event.preventDefault(); setActionError('')
      const form = event.currentTarget
      const result = fields.validate(form)
      if (!result.success) return
      try {
        await request(editing ? '/owner/categories/' + editing.id : '/owner/categories', editing ? 'PATCH' : 'POST', result.data)
        form.reset(); setEditing(undefined); refresh()
      } catch (error) { if (!fields.fromApi(error)) setActionError(errorMessage(error)) }
    }}>
      <label>{editing ? 'Rename category' : 'New category'}<input {...fields.field('name')} defaultValue={editing?.name} maxLength={60} required/>{fields.feedback('name')}</label>
      <div className="actions"><Button>{editing ? 'Save name' : 'Add category'}</Button>{editing && <Button type="button" variant="secondary" onClick={() => { fields.clear(); setEditing(undefined) }}>Cancel</Button>}</div>
    </form>
    {data && <Table headers={['Category','Action']}>{data.map(category => <tr key={category.id}><td>{category.name}</td><td><button className="text-button" onClick={() => { fields.clear(); setEditing(category) }}>Rename</button></td></tr>)}</Table>}
  </>
}

export function Orders() {
  const { data,error,refresh } = useQuery<Order[]>('/owner/orders')
  const [status,setStatus] = useState('')
  const fields = useFields(pickupCodeInput)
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
  return <><OwnerHeading title="Orders"><Button variant="secondary" onClick={refresh}>Refresh orders</Button></OwnerHeading><Message error={error || actionError}>{notice}</Message>
    <section className="panel form"><h2>Verify pickup</h2>
      <form className="pickup-verify" ref={fields.formRef} noValidate onSubmit={async event => {
        event.preventDefault(); setReview(undefined); setActionError(''); setNotice('')
        const result = fields.validate(event.currentTarget)
        if (!result.success) return
        setBusy(true)
        try { setReview({ ...(await request<{ id: string; contact: string }>('/owner/pickup/lookup', 'POST', result.data)), code: result.data.code }) }
        catch (error) { if (!fields.fromApi(error)) setActionError(errorMessage(error)) }
        finally { setBusy(false) }
      }}>
        <label>Pickup code<input {...fields.field('code')} value={code} onChange={event => { fields.field('code').onChange(event); setCode(event.target.value); setReview(undefined) }} required maxLength={24} minLength={24} autoComplete="off"/>{fields.feedback('code')}</label>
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
      {order.status === 'pending' && <p>{order.legacy_stock_deducted ? 'Legacy demo order' : order.simulated_payment_acknowledged_at ? 'Customer acknowledged the simulated QR step.' : 'Awaiting customer acknowledgement of the simulated QR step.'}</p>}
      {order.simulated_payment_confirmed_at && <p>Simulated payment confirmed.</p>}
      <div className="actions">
        {order.status === 'pending' && <>
          <Button disabled={busy || !(order.legacy_stock_deducted || order.simulated_payment_acknowledged_at)} onClick={() => void transition(order.id,'approve')}>Confirm simulated payment</Button>
          <Button variant="secondary" disabled={busy} onClick={() => {
            if (window.confirm('Reject this order and release its items?')) void transition(order.id,'reject')
          }}>Reject order</Button>
        </>}
        {order.status === 'confirmed' && <Button disabled={busy} onClick={() => void transition(order.id,'prepare')}>Start preparation</Button>}
        {order.status === 'preparing' && <Button disabled={busy} onClick={() => void transition(order.id,'ready')}>Mark ready for pickup</Button>}
        {['pending','confirmed','preparing','ready_for_pickup'].includes(order.status) && <Button variant="secondary" disabled={busy} onClick={() => {
          if (window.confirm('Cancel this order and return its items to available stock?')) void transition(order.id,'cancel')
        }}>Cancel order</Button>}
      </div>
    </article>)}
  </>
}

export function Reports() {
  const fields = useFields(reportInput, form => Object.fromEntries([...new FormData(form)].filter(([, value]) => value)))
  const current = useQuery<Report>('/owner/reports')
  const saved = useQuery<{ id: string; generated_at: string }[]>('/owner/reports/saved')
  const [report, setReport] = useState<Report>()
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const data = report || current.data
  async function loadReport(id: string) {
    setBusy(true); setActionError('')
    try { setReport(id ? await request<Report>('/owner/reports/saved/' + id) : undefined) }
    catch (error) { setActionError(errorMessage(error)) }
    finally { setBusy(false) }
  }
  return <><OwnerHeading title="Reports"/>
    <form className="panel form" ref={fields.formRef} noValidate onSubmit={async event => {
      event.preventDefault()
      const result = fields.validate(event.currentTarget)
      if (!result.success) return
      setBusy(true); setActionError('')
      try {
        setReport(await request<Report>('/owner/reports', 'POST', result.data))
        saved.refresh()
      } catch (error) { setActionError(errorMessage(error)) }
      finally { setBusy(false) }
    }}>
      <div className="fields">
        <label>From<input type="date" {...fields.field('from')}/>{fields.feedback('from')}</label><label>Through<input type="date" {...fields.field('through')}/>{fields.feedback('through')}</label>
        <label>Order status<select {...fields.field('status')}><option value="">All</option>{statuses.map(status => <option value={status} key={status}>{statusName(status)}</option>)}</select></label>
      </div><Button disabled={busy}>Generate report</Button>
    </form>
    <label className="order-filter">Saved report<select value={report?.id || ''} disabled={busy} onChange={event => void loadReport(event.target.value)}>
      <option value="">Current summary</option>
      {saved.data?.map(item => <option key={item.id} value={item.id}>#{item.id} · {new Date(item.generated_at).toLocaleString('en-PH')}</option>)}
    </select></label>
    <Message error={actionError || current.error || saved.error}>{data ? undefined : 'Loading reports…'}</Message>
    {data && <>
      <section className="merch-section"><h2>Demo orders</h2><p className="muted">Order values are simulated. Payment remains unpaid.</p>
        {data.orders.length ? <Table headers={['Status','Orders','Demo order value']}>{data.orders.map(row => <tr key={row.status}><td className="status">{statusName(row.status)}</td><td>{row.count}</td><td>{money(Number(row.value))}</td></tr>)}</Table> : <Message>No orders match this report.</Message>}
      </section>
      <section className="merch-section"><h2>Owner-confirmed demo sales</h2>
        <p className="muted">Simulated transactions only. Actual revenue is zero.</p>
        <Table headers={['Active sales','Demo value','Reversed sales','Reversed demo value']}><tr>
          <td>{data.sales.count}</td><td>{money(Number(data.sales.value))}</td>
          <td>{data.sales.reversed_count}</td><td>{money(Number(data.sales.reversed_value))}</td>
        </tr></Table>
      </section>
      <section className="merch-section"><h2>Published inventory</h2>
        <Table headers={['Listings','Available listings','Sold out','Physical units','Reserved units','Available units']}><tr><td>{data.inventory.listings}</td><td>{data.inventory.available}</td><td>{data.inventory.sold_out}</td><td>{data.inventory.physical_units}</td><td>{data.inventory.reserved_units}</td><td>{data.inventory.available_units}</td></tr></Table>
        {data.lowStock.length > 0 && <Table headers={['Low-stock garment','SKU','Physical','Reserved','Available']}>{data.lowStock.map(item => <tr key={item.id}>
          <td><Link to={'/owner/products/' + item.id}>{item.name}</Link></td><td>{item.sku}</td><td>{item.physical_stock}</td><td>{item.reserved_stock}</td><td>{item.stock}</td>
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
