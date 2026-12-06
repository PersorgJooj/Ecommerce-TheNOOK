import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowLeft, ArrowRight, PackageCheck, Search, ShoppingBag, UserRound } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from './components/ui/button'
import { ApiError, date, errorMessage, labelStock, money, request, statusName, useCart, useQuery, useSession } from './data'
import { contactInput, newAccountInput, profileInput, signInInput } from '../shared/validation.mjs'
import { useFields } from './fields'
import type { Category, Item, Line, Order, Product, Quote, User } from './data'

export function Message({ error, children }: { error?: string; children?: ReactNode }) {
  if (error) return <p className="error" role="alert">{error}</p>
  return children ? <p className="muted" role="status">{children}</p> : null
}
export function RequireRole({ role }: { role: User['role'] }) {
  const { user, error, check } = useSession()
  const { pathname, search } = useLocation()
  if (user === undefined) return <div className="wrap page"><Message error={error}>Checking session…</Message>{error && <Button onClick={() => void check()}>Retry session check</Button>}</div>
  if (!user) return <Navigate to={'/login?next=' + encodeURIComponent(pathname + search)} replace />
  if (user.role !== role) return <main className="wrap page"><Message error="This account cannot access that page." /><Link to="/">Return to the shop</Link></main>
  return <Outlet />
}

export function StoreLayout() {
  const { user } = useSession()
  const count = useCart(state => state.lines.reduce((sum, line) => sum + line.quantity, 0))
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const term = search.get('q') || ''
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="wrap header-inner">
        <Link to="/" aria-label="NOOK home" className="brand"><img src="/demo/nook-logo.webp" alt="" /></Link>
        <nav aria-label="Shop navigation"><NavLink to="/" end>Home</NavLink><NavLink to="/shop">Shop</NavLink></nav>
        <form className="search" role="search" key={term} onSubmit={event => {
          event.preventDefault()
          navigate('/shop?q=' + encodeURIComponent(String(new FormData(event.currentTarget).get('q') || '').trim()))
        }}>
          <input type="search" name="q" defaultValue={term} aria-label="Search garments" placeholder="Search tees, jackets, and more" />
          <button aria-label="Search"><Search size={19} /></button>
        </form>
        <div className="header-actions">
          <Link aria-label={user?.role === 'owner' ? 'Owner dashboard' : user ? 'Account' : 'Sign in'} to={user?.role === 'owner' ? '/owner' : user ? '/account' : '/login'}><UserRound size={19}/><span>{user?.role === 'owner' ? 'Owner' : user ? 'Account' : 'Sign in'}</span></Link>
          <Link to="/cart" aria-label={'Bag, ' + count + ' items'}><ShoppingBag size={19}/><span>Bag</span><b>{count}</b></Link>
        </div>
      </div>
    </header>
    <main id="main"><Outlet /></main>
    <footer><div className="wrap footer-inner"><Link className="brand" to="/" aria-label="NOOK home"><img src="/demo/nook-logo.webp" alt="" /></Link><span>Thrift shop demo · Pickup only</span><Link to="/owner">Owner dashboard</Link></div></footer>
  </>
}

function ProductCard({ product }: { product: Product }) {
  return <article className="product-card">
    <Link to={'/shop/' + product.id}>
      <div className="card-photo">
        <img src={product.front} alt={product.name + ', front view'} loading="lazy" />
        {product.stock === 0 && <span className="stock-tag">{labelStock(product.stock, product.reserved_stock)}</span>}
      </div>
      <div className="card-info">
        <div className="card-title"><h3>{product.name}</h3><strong>{money(product.price)}</strong></div>
        <div className="card-meta"><span>{product.size}</span><span>{product.condition}</span></div>
        {product.stock > 0 && <div className="card-stock">{labelStock(product.stock, product.reserved_stock)}</div>}
      </div>
    </Link>
  </article>
}

export function Home() {
  const products = useQuery<Product[]>('/products')
  const categories = useQuery<Category[]>('/categories')
  const loading = (!products.data && !products.error) || (!categories.data && !categories.error)
  return <>
    <section className="hero">
      <div className="hero-image"><img src="/demo/nook-shop-rack.webp" alt="Graphic tees on hangers inside the NOOK thrift shop" fetchPriority="high" /></div>
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <h1>SECONDHAND.<br/>STREET READY.</h1>
          <p>Browse secondhand clothing, order online and pick up at NOOK.</p>
          <Button asChild><Link to="/shop">Shop the drop <ArrowRight size={19}/></Link></Button>
        </div>
      </div>
    </section>
    {loading ? <div className="wrap catalog-loading"><Message>Loading garments…</Message></div> : <div className="wrap">
      {(products.data?.length ?? 0) > 0 && <section className="category-section" aria-labelledby="categories">
        <h2 id="categories">Shop by category</h2>
        <Message error={categories.error}>{categories.data ? undefined : 'Loading categories…'}</Message>
        <div className="category-grid">{categories.data?.filter(category => products.data?.some(product => product.category_id === category.id)).map(category => <Link key={category.id} to={'/shop?category=' + category.id}>
          {category.name}<ArrowRight size={17}/>
        </Link>)}</div>
      </section>}
      <section className="merch-section drops">
        <div className="section-heading"><h2>Latest drops</h2><Link to="/shop">View all <ArrowRight size={17}/></Link></div>
        <Message error={products.error}>{products.data ? products.data.length ? undefined : 'No garments are listed yet.' : undefined}</Message>
        <div className="product-grid">{products.data?.slice(0, 5).map(product => <ProductCard key={product.id} product={product}/>)}</div>
      </section>
      {products.data?.some(product => product.stock > 0 && product.price < 35000) && <section className="merch-section">
        <div className="section-heading"><h2>Thrift finds under ₱350</h2><Link to="/shop?max=349.99">Shop under ₱350 <ArrowRight size={17}/></Link></div>
        <div className="product-grid">{products.data?.filter(product => product.stock > 0 && product.price < 35000).slice(0, 5).map(product => <ProductCard key={product.id} product={product}/>)}</div>
      </section>}
      <aside className="pickup-note"><PackageCheck/><div><strong>Collect your finds in person</strong><p>Pickup only. Checkout uses a simulated payment and does not collect money.</p></div></aside>
    </div>}
  </>
}

export function Catalog() {
  const products = useQuery<Product[]>('/products')
  const categories = useQuery<Category[]>('/categories')
  const [params, setParams] = useSearchParams()
  const value = (key: string) => params.get(key) || ''
  const update = (key: string, nextValue: string) => setParams(previous => {
    const next = new URLSearchParams(previous)
    if (nextValue) next.set(key, nextValue)
    else next.delete(key)
    return next
  }, { replace: true })
  const select = (title: string, key: string, options: string[]) => <label>{title}<select value={value(key)} onChange={event => update(key, event.target.value)}><option value="">All</option>{options.map(option => <option key={option}>{option}</option>)}</select></label>
  const options = (key: 'size' | 'color' | 'condition') => [...new Set(products.data?.map(product => product[key]))].sort()
  const term = value('q').toLowerCase()
  const filtered = products.data?.filter(product =>
    (!term || [product.name, product.category, product.brand, product.sku, product.description].join(' ').toLowerCase().includes(term)) &&
    (!value('category') || String(product.category_id) === value('category')) &&
    (!value('size') || product.size === value('size')) &&
    (!value('color') || product.color === value('color')) &&
    (!value('condition') || product.condition === value('condition')) &&
    (!value('min') || product.price >= Number(value('min')) * 100) &&
    (!value('max') || product.price <= Number(value('max')) * 100) &&
    (!value('stock') || (value('stock') === 'available' ? product.stock > 0 :
      value('stock') === 'reserved' ? product.stock === 0 && product.reserved_stock > 0 : product.physical_stock === 0))
  )
  if (value('sort') === 'low') filtered?.sort((a,b) => a.price - b.price)
  if (value('sort') === 'high') filtered?.sort((a,b) => b.price - a.price)
  if (value('sort') === 'name') filtered?.sort((a,b) => a.name.localeCompare(b.name))
  return <div className="wrap page">
    <div className="section-heading"><h1>Shop thrift</h1></div>
    <div className="catalog">
      <aside className="filters">
        <div className="section-heading"><h2>Filters</h2><button className="text-button" onClick={() => setParams({})}>Reset</button></div>
        <label>Category<select value={value('category')} onChange={event => update('category', event.target.value)}><option value="">All</option>{categories.data?.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
        {select('Actual size', 'size', options('size'))}{select('Color', 'color', options('color'))}{select('Condition', 'condition', options('condition'))}
        <div className="price-filter"><label>Min ₱<input type="number" min="0" value={value('min')} onChange={event => update('min', event.target.value)}/></label><label>Max ₱<input type="number" min="0" value={value('max')} onChange={event => update('max', event.target.value)}/></label></div>
        <label>Availability<select value={value('stock')} onChange={event => update('stock', event.target.value)}><option value="">All</option><option value="available">Available</option><option value="sold">Sold out</option><option value="reserved">Temporarily reserved</option></select></label>
      </aside>
      <section>
        <div className="section-heading catalog-toolbar"><p aria-live="polite">{filtered?.length ?? '…'} {filtered?.length === 1 ? 'garment' : 'garments'}{term ? ' for “' + value('q') + '”' : ''}</p><label>Sort<select value={value('sort')} onChange={event => update('sort', event.target.value)}><option value="">Latest</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="name">Name</option></select></label></div>
        <Message error={products.error || categories.error}>{filtered ? filtered.length ? undefined : 'No garments match these filters.' : 'Loading garments…'}</Message>
        <div className="product-grid catalog-grid">{filtered?.map(product => <ProductCard key={product.id} product={product}/>)}</div>
      </section>
    </div>
  </div>
}

export function Detail() {
  const { id } = useParams()
  const { data: product, error } = useQuery<Product>('/products/' + id)
  const [photo, setPhoto] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const navigate = useNavigate()
  useEffect(() => { setPhoto(0); setQuantity(1); setNotice(''); setActionError('') }, [id])
  if (!product) return <div className={error ? "wrap page" : "wrap page catalog-loading"}><Message error={error}>Loading garment…</Message><Link to="/shop">Continue browsing</Link></div>
  const images = [product.front, product.back, ...product.details]
  const photoLabel = (index: number) => index === 0 ? 'Front' : index === 1 ? 'Back' : 'Detail ' + (index - 1)
  async function add(buyNow: boolean) {
    if (!product) return
    setActionError('')
    setNotice('')
    try {
      const { stock } = await request<Product>('/products/' + product.id)
      const cart = useCart.getState()
      const existing = buyNow ? 0 : cart.lines.find(line => line.id === product.id)?.quantity || 0
      const nextQuantity = quantity + existing
      if (nextQuantity > stock || nextQuantity > 20) throw new Error('The requested quantity is unavailable. Check your bag or continue browsing.')
      if (!buyNow && !existing && cart.lines.length >= 30) throw new Error('The bag can hold up to 30 different garments.')
      if (buyNow) navigate('/checkout?buy=' + product.id + '&quantity=' + quantity)
      else {
        cart.setQuantity(product.id, nextQuantity)
        setNotice('Added to your bag.')
      }
    } catch (error) { setActionError(errorMessage(error)) }
  }
  return <div className="wrap page">
    <Link className="back-link" to="/shop"><ArrowLeft size={17}/> All garments</Link>
    <div className="detail">
      <section className="gallery" aria-label="Product photos">
        <img className="detail-image" src={images[photo]} alt={product.name + ' — ' + photoLabel(photo)} />
        <div className="thumbs">{images.map((image, index) => <button key={index} aria-pressed={photo === index} onClick={() => setPhoto(index)}>
          <img src={image} alt="" /><span>{photoLabel(index)}</span>
        </button>)}</div>
      </section>
      <section className="detail-copy">
        <h1>{product.name}</h1>
        <p className="product-reference">{product.category} / {product.sku}</p>
        <div className="detail-price-row"><p className="detail-price">{money(product.price)}</p>
          <p className={product.stock ? 'available' : 'muted'}>{labelStock(product.stock, product.reserved_stock)}</p>
        </div>
        <p>{product.description}</p>
        <dl className="specs">
          {[['Actual size',product.size],['Color',product.color],['Condition',product.condition],['Brand',product.brand],['Measurements',product.measurements],['Imperfections',product.flaws]].filter(([, value]) => value).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {product.stock > 1 && <label className="quantity">Quantity<input type="number" min="1" max={Math.min(20, product.stock)} value={quantity} onChange={event => setQuantity(Math.max(1, Math.min(20, product.stock, Number(event.target.value))))}/></label>}
        <div className="actions"><Button disabled={!product.stock} onClick={() => void add(false)}><ShoppingBag size={18}/> Add to bag</Button>
          {product.stock ? <Button variant="secondary" onClick={() => void add(true)}>Buy now</Button> : <Button asChild variant="secondary"><Link to="/shop">Continue browsing</Link></Button>}
        </div>
        <Message error={actionError}>{notice}</Message>
        {notice && <Link to="/cart">View bag</Link>}
        <p className="muted">Pickup only · Simulated checkout</p>
      </section>
    </div>
  </div>
}

export function Auth() {
  const { pathname } = useLocation()
  const register = pathname === '/register'
  const [params] = useSearchParams()
  const next = params.get('next') || ''
  const navigate = useNavigate()
  const { setUser } = useSession()
  const [error, setError] = useState('')
  const fields = useFields(register ? newAccountInput : signInInput)
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const result = fields.validate(event.currentTarget)
    if (!result.success) return
    setBusy(true)
    try {
      const user = await request<User>(register ? '/register' : '/login', 'POST', result.data)
      setUser(user)
      const destination = /^\/(?![\\/])/.test(next) && !next.includes('\\') ? next : ''
      navigate(user.role === 'owner' ? '/owner' : destination || '/account', { replace: true })
    } catch (error) { if (!fields.fromApi(error)) setError(errorMessage(error)) }
    finally { setBusy(false) }
  }
  return <div className="wrap auth-page">
    <div className="auth-editorial"><img src="/demo/nook-shop-rack.webp" alt="" /></div>
    <section className="auth-content">
    <h1>{register ? 'Create account' : 'Sign in'}</h1>
    <form className="form" ref={fields.formRef} noValidate onSubmit={submit} key={pathname}>
      {register && <label>Name<input {...fields.field('name')} required maxLength={100} autoComplete="name"/>{fields.feedback('name')}</label>}
      <label>Email<input type="email" {...fields.field('email')} required autoComplete="email"/>{fields.feedback('email')}</label>
      <label>Password<input type="password" {...fields.field('password')} required minLength={register ? 10 : undefined} maxLength={72} autoComplete={register ? 'new-password' : 'current-password'}/>{fields.feedback('password')}</label>
      <Message error={error}/><Button disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</Button>
    </form>
    <Link className="back-link" to={(register ? '/login' : '/register') + (next ? '?next=' + encodeURIComponent(next) : '')}>{register ? 'Already have an account? Sign in' : 'New to NOOK? Create an account'}</Link>
  </section></div>
}

export function Cart() {
  const { lines, setQuantity } = useCart()
  const { data, error } = useQuery<Product[]>('/products')
  const missing = data && lines.some(line => (data.find(product => product.id === line.id)?.stock ?? 0) < line.quantity)
  const total = lines.reduce((sum, row) => sum + (data?.find(product => product.id === row.id)?.price ?? 0) * row.quantity, 0)
  return <div className="wrap page">
    <h1>Your bag</h1>
    <Message error={error}>{lines.length ? data ? undefined : 'Checking stock…' : 'Your bag is empty.'}</Message>
    <div className="bag-layout">
      <section aria-label="Bag items">{data && lines.map(line => {
      const product = data.find(item => item.id === line.id)
      return <article className="bag-row" key={line.id}>
        {product && <img src={product.front} alt=""/>}
        <div>{product ? <Link to={'/shop/' + line.id}><strong>{product.name}</strong></Link> : <strong>Unavailable listing</strong>}
        <p className="muted">{product ? product.size + ' · ' + money(product.price) : 'This garment is no longer listed.'}</p>
        {product && product.stock < line.quantity && <p className="error">{labelStock(product.stock, product.reserved_stock)}. Update your bag.</p>}</div>
        {product && product.stock > 0 && <label>Quantity<select value={line.quantity} onChange={event => setQuantity(line.id, Number(event.target.value))}>
          {line.quantity > product.stock && <option value={line.quantity}>{line.quantity} (unavailable)</option>}
          {Array.from({ length: Math.min(product.stock, 20) }, (_, index) => <option key={index}>{index+1}</option>)}</select></label>}
        <button className="text-button bag-remove" onClick={() => setQuantity(line.id, 0)}>Remove</button>
      </article>
      })}
      <Button className="bag-back" asChild variant="secondary"><Link to="/shop">Continue browsing</Link></Button>
      </section>
      {!!lines.length && data && <aside className="panel bag-summary">
        <h2>Bag summary</h2>
        <p className="muted">Free pickup · Simulated payment</p>
        {missing ? <p className="error">Update unavailable items to continue.</p> : <>
          <p className="total"><span>Subtotal</span><strong>{money(total)}</strong></p>
          <Button asChild><Link to="/checkout">Checkout <ArrowRight size={17}/></Link></Button>
        </>}
      </aside>}
    </div>
  </div>
}

function Items({ items }: { items: Item[] }) {
  return <ul className="items">{items.map(item => <li key={item.id}><span><strong>{item.name}</strong><small>{item.sku}, {item.size}, {item.color}, {item.condition}<br/>{money(item.price)} × {item.quantity}</small></span><b>{money(item.price * item.quantity)}</b></li>)}</ul>
}

export function Checkout() {
  const { user } = useSession()
  const cart = useCart()
  const [params] = useSearchParams()
  const buy = Number(params.get('buy'))
  const quantity = Number(params.get('quantity') || '1')
  const lines: Line[] = buy ? [{ id: buy, quantity }] : cart.lines
  const lineKey = JSON.stringify(lines)
  const [quote, setQuote] = useState<Quote>()
  const [contact, setContact] = useState<{ contact: string; phone: string; notes: string }>()
  const [draft, setDraft] = useState(() => ({ contact: user?.name || '', phone: '', notes: '' }))
  const fields = useFields(contactInput)
  const [quoteChanged, setQuoteChanged] = useState(false)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [key, setKey] = useState(() => crypto.randomUUID())
  const navigate = useNavigate()
  useEffect(() => {
    let active = true
    setQuote(undefined); setContact(undefined); setError(''); setQuoteChanged(false)
    const items = JSON.parse(lineKey) as Line[]
    if (items.length) request<Quote>('/quote', 'POST', items).then(data => {
      if (active) setQuote(data)
    }).catch(error => {
      if (!active) return
      setError(errorMessage(error))
      setQuoteChanged(error instanceof ApiError && error.code === 'STOCK_CHANGED')
    })
    return () => { active = false }
  }, [lineKey, refresh])
  async function placeOrder() {
    if (!quote || !contact) return
    setBusy(true); setError('')
    try {
      const order = await request<{ id: string }>('/orders', 'POST', { lines, quote: quote.quote, key, ...contact })
      if (!buy) cart.clear()
      navigate('/account/orders/' + order.id, { replace: true })
    } catch (error) {
      if (fields.fromApi(error, ['contact', 'phone', 'notes'])) {
        setContact(undefined)
      } else {
        setError(errorMessage(error))
        setQuoteChanged(error instanceof ApiError && ['QUOTE_CHANGED', 'STOCK_CHANGED'].includes(error.code || ''))
      }
    }
    finally { setBusy(false) }
  }
  return <div className="wrap page">
    <Link className="back-link" to={buy ? '/shop/' + buy : '/cart'}><ArrowLeft size={17}/>{buy ? 'Back to garment' : 'Back to bag'}</Link>
    <h1>Checkout</h1>
    <Message error={error}>{!lines.length ? 'Your bag is empty.' : !quote ? 'Checking availability and prices…' : undefined}</Message>
    {error && <div className="actions">{quoteChanged && <Button variant="secondary" onClick={() => { setRefresh(value => value + 1); setKey(crypto.randomUUID()) }}>Refresh quote</Button>}<Link to="/shop">Continue browsing</Link></div>}
    {quote && <div className="checkout">
      <section className="panel checkout-contact">
        <h2>{contact ? 'Review pickup details' : 'Pickup contact'}</h2>
        {contact ? <>
          <p>{contact.contact} · {contact.phone}</p>
          {contact.notes && <p>{contact.notes}</p>}
          <p>Reserve your items to continue to the shop’s simulated QR payment. No money is collected.</p>
          <div className="actions"><Button disabled={busy || quoteChanged} onClick={() => void placeOrder()}>{busy ? 'Reserving…' : 'Reserve items'}</Button><Button variant="secondary" disabled={busy} onClick={() => { setContact(undefined); fields.clear() }}>Edit contact</Button></div>
        </> : <form className="form" ref={fields.formRef} noValidate onSubmit={event => {
          event.preventDefault()
          const result = fields.validate(event.currentTarget)
          if (!result.success) return
          const form = new FormData(event.currentTarget)
          const nextDraft = { contact: String(form.get('contact')), phone: String(form.get('phone')), notes: String(form.get('notes')) }
          if (JSON.stringify(nextDraft) !== JSON.stringify(draft)) setKey(crypto.randomUUID())
          setDraft(nextDraft)
          setError('')
          setContact(result.data)
        }}>
          <label>Contact name<input {...fields.field('contact')} defaultValue={draft.contact} autoComplete="name" maxLength={120} required/>{fields.feedback('contact')}</label>
          <label>Phone<input {...fields.field('phone', 'phone-example')} defaultValue={draft.phone} type="tel" inputMode="tel" autoComplete="tel" maxLength={24} required/>
            {fields.feedback('phone')}<span className="field-hint" id="phone-example">For example, 09171234567 or +639171234567.</span></label>
          <label>Pickup notes (optional)<textarea {...fields.field('notes')} defaultValue={draft.notes} maxLength={500}/>{fields.feedback('notes')}</label>
          <Button>Review pickup details<ArrowRight size={17}/></Button>
        </form>}
      </section>
      <section className="panel checkout-summary"><h2>Order summary</h2><Items items={quote.rows}/><p className="total"><span>Total</span><strong>{money(quote.total)}</strong></p><p className="muted">Free pickup at the NOOK demo counter. Location and hours are placeholders.</p></section>
    </div>}
  </div>
}

export function Logout() {
  const { setUser } = useSession()
  const [error, setError] = useState('')
  const navigate = useNavigate()
  async function logout() {
    try {
      await request('/logout', 'POST')
      setUser(null)
      navigate('/')
    } catch (error) { setError(errorMessage(error)) }
  }
  return <><Button variant="secondary" onClick={() => void logout()}>Sign out</Button><Message error={error}/></>
}
export function Account() {
  const { user, setUser } = useSession()
  const orders = useQuery<Order[]>('/orders')
  const fields = useFields(profileInput)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  return <div className="wrap page"><div className="section-heading"><h1>Account</h1><Logout/></div>
    <form className="panel form narrow" ref={fields.formRef} noValidate onSubmit={async event => {
      event.preventDefault(); setError(''); setNotice('')
      const result = fields.validate(event.currentTarget)
      if (!result.success) return
      try {
        setUser(await request<User>('/account', 'PATCH', result.data))
        setNotice('Profile saved.')
      } catch (error) { if (!fields.fromApi(error)) setError(errorMessage(error)) }
    }}>
      <h2>Profile</h2><p>{user?.email}</p><label>Name<input {...fields.field('name')} defaultValue={user?.name} required maxLength={100}/>{fields.feedback('name')}</label><Button>Save profile</Button><Message error={error}>{notice}</Message>
    </form>
    <section className="merch-section"><h2>Order history</h2><Message error={orders.error}>{orders.data ? orders.data.length ? undefined : 'No orders yet.' : 'Loading orders…'}</Message>
      {orders.data?.map(order => <Link className="order-link" key={order.id} to={'/account/orders/' + order.id}><span>{date(order.created_at)} · {order.id.slice(0,8).toUpperCase()}</span><span>{statusName(order.status)}</span><strong>{money(order.total)}</strong><ArrowRight size={18}/></Link>)}
    </section>
  </div>
}
export function Receipt() {
  const { id } = useParams()
  const { data: order, error, refresh } = useQuery<Order>('/orders/' + id)
  const [info, setInfo] = useState('')
  const [paymentError, setPaymentError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!order) return <div className="wrap page"><Message error={error}>Loading order…</Message></div>
  const pending = order.status === 'pending'
  const receipt = ['confirmed','preparing','ready_for_pickup','completed'].includes(order.status)
  const heading = receipt ? 'Demo order receipt' : pending ? 'Pending demo order' : 'Demo order summary'
  async function acknowledge() {
    setBusy(true); setPaymentError('')
    try {
      await request('/orders/' + id + '/payment-acknowledgement', 'POST')
      refresh()
    } catch (error) { setPaymentError(errorMessage(error)) }
    finally { setBusy(false) }
  }
  return <div className="wrap page receipt">
    <div className="actions no-print receipt-actions"><Link to="/account"><ArrowLeft size={17}/> Order history</Link><Button variant="secondary" onClick={refresh}>Refresh status</Button>{receipt && <Button variant="secondary" onClick={() => window.print()}>Print receipt</Button>}</div>
    <article className="panel receipt-paper">
      <div className="receipt-heading"><h1>{heading}</h1><strong className="status">{statusName(order.status)}</strong></div>
      <p className="receipt-ref">Order {order.id}</p><p className="muted">{date(order.created_at)}</p>
      <p className="receipt-payment">Payment: unpaid · Demo only</p>
      {pending && <section>
        {order.reservation_expires_at && <p>Items reserved until {new Date(order.reservation_expires_at).toLocaleString('en-PH')}.</p>}
        {order.legacy_stock_deducted || order.simulated_payment_acknowledged_at
          ? <p>Awaiting owner confirmation of simulated payment.</p>
          : <>
            <h2>Simulated QR payment</h2>
            <div className="qr-demo" aria-label="Non-scannable shop payment placeholder"><ShoppingBag size={40}/><strong>DEMO QR</strong><span>No payment collected</span></div>
            <Button disabled={busy} onClick={() => void acknowledge()}>Acknowledge simulated payment</Button>
            <Message error={paymentError}/>
          </>}
      </section>}
      {order.simulated_payment_confirmed_at && <p>Owner confirmed the simulated payment.</p>}
      {order.status === 'preparing' && <p>Your order is being prepared.</p>}
      {order.status === 'ready_for_pickup' && <p>Your order is ready for collection.</p>}
      {order.status === 'expired' && <p>The reservation expired. You can check the shop for current availability.</p>}
      <Items items={order.items}/><p className="total"><span>Total</span><strong>{money(order.total)}</strong></p>
      <p>Pickup contact: {order.contact}</p><p>{order.pickup_location}</p>
      {order.code && <section className="pickup-code no-print"><h2>Pickup code</h2><code>{order.code}</code>
        <Button variant="secondary" onClick={async () => {
          try { await navigator.clipboard.writeText(order.code!); setInfo('Code copied.') }
          catch { setInfo('Select the code to copy it manually.') }
        }}>Copy code</Button><Message>{info}</Message>
      </section>}
    </article>
  </div>
}
