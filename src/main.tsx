import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { Account, Auth, Cart, Catalog, Checkout, Detail, Home, Receipt, RequireRole, StoreLayout } from './store'
import { Categories, Customers, Inventory, Listings, Orders, Overview, OwnerLayout, ProductEditor, Reports } from './owner'
import { request, useSession } from './data'
import type { User } from './data'
import './style.css'

function App() {
  const { pathname } = useLocation()
  const setUser = useSession(state => state.setUser)
  useEffect(() => {
    request<User | null>('/session').then(setUser).catch(() => setUser(null))
  }, [setUser])
  useEffect(() => { window.scrollTo(0,0) }, [pathname])
  return <Routes>
    <Route element={<StoreLayout/>}>
      <Route index element={<Home/>}/>
      <Route path="shop" element={<Catalog/>}/>
      <Route path="shop/:id" element={<Detail/>}/>
      <Route path="cart" element={<Cart/>}/>
      <Route path="login" element={<Auth/>}/>
      <Route path="register" element={<Auth/>}/>
      <Route element={<RequireRole role="customer"/>}>
        <Route path="account" element={<Account/>}/>
        <Route path="account/orders/:id" element={<Receipt/>}/>
        <Route path="checkout" element={<Checkout/>}/>
      </Route>
      <Route path="*" element={<div className="wrap page"><h1>Page unavailable</h1><Link to="/">Return to the shop</Link></div>}/>
    </Route>
    <Route element={<RequireRole role="owner"/>}>
      <Route path="owner" element={<OwnerLayout/>}>
        <Route index element={<Overview/>}/>
        <Route path="products" element={<Listings/>}/>
        <Route path="products/new" element={<ProductEditor/>}/>
        <Route path="products/:id" element={<ProductEditor/>}/>
        <Route path="categories" element={<Categories/>}/>
        <Route path="inventory" element={<Inventory/>}/>
        <Route path="orders" element={<Orders/>}/>
        <Route path="reports" element={<Reports/>}/>
        <Route path="customers" element={<Customers/>}/>
      </Route>
    </Route>
  </Routes>
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>)
