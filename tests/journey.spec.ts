import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

async function ownerLogin(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(process.env.DEMO_OWNER_EMAIL!)
  await page.getByLabel('Password').fill(process.env.DEMO_OWNER_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
}

async function register(page: Page, name: string) {
  await page.goto('/register')
  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByLabel('Email').fill(randomUUID() + '@nook.test')
  await page.getByLabel('Password').fill(randomUUID())
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Account', exact: true })).toBeVisible()
}

test('owner uploads a garment and fulfills a customer pickup', async ({ browser }) => {
  const owner = await browser.newPage()
  const buyer = await browser.newPage()
  const name = 'Browser customer ' + randomUUID().slice(0,6)
  const garment = 'Browser jacket ' + randomUUID().slice(0,6)
  await ownerLogin(owner)
  await owner.getByRole('link', { name: 'Add garment' }).click()
  await owner.getByLabel('Garment name').fill(garment)
  await owner.getByLabel('Item SKU').fill('UI-' + randomUUID().slice(0,8))
  await owner.getByLabel('Actual size').fill('M')
  await owner.getByLabel('Color').fill('Black')
  await owner.getByRole('combobox', { name: 'Category', exact: true }).selectOption({ label: 'Outerwear' })
  await owner.getByLabel('Price (PHP)').fill('399.50')
  await owner.getByLabel('Description').fill('Local demonstration garment')
  await owner.getByLabel('Imperfections').fill('None observed')
  await owner.getByLabel('Front photo').setInputFiles('public/demo/no-001-front.webp')
  await owner.getByLabel('Back photo').setInputFiles('public/demo/no-001-back.webp')
  await expect(owner.getByAltText('Back photo preview 1')).toBeVisible()
  await owner.getByRole('combobox', { name: 'Listing status', exact: true }).selectOption('published')
  await owner.getByRole('button', { name: 'Save garment' }).click()
  await expect(owner.getByRole('cell', { name: garment })).toBeVisible()

  await buyer.goto('/shop')
  const search = buyer.getByRole('searchbox')
  await search.fill(garment)
  await search.press('Enter')
  await buyer.getByRole('link', { name: new RegExp(garment) }).click()
  const listing = buyer.url()
  await expect(buyer.getByRole('heading', { name: garment })).toBeVisible()
  await buyer.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(buyer.getByAltText(garment + ' — Back')).toBeVisible()
  await buyer.getByRole('button', { name: 'Add to bag' }).click()
  await buyer.getByRole('link', { name: 'View bag' }).click()
  await buyer.getByRole('link', { name: /Checkout/ }).click()
  await expect(buyer.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await register(buyer, name)
  await buyer.goto('/cart')
  await buyer.getByRole('link', { name: /Checkout/ }).click()
  await buyer.getByLabel('Phone').fill('09171234567')
  await buyer.getByRole('button', { name: 'Continue to demo payment' }).click()
  await expect(buyer.getByRole('heading', { name: 'Simulated QR payment' })).toBeVisible()
  await buyer.getByLabel('I understand this is a simulation.').check()
  await buyer.getByRole('button', { name: 'Confirm demo order' }).click()
  await expect(buyer.getByRole('heading', { name: 'Demo order receipt' })).toBeVisible()
  const receipt = buyer.url()
  await expect(buyer.getByText('Payment: unpaid · Demo only')).toBeVisible()
  await buyer.emulateMedia({ media: 'print' })
  await expect(buyer.getByRole('button', { name: 'Print receipt' })).toBeHidden()
  await buyer.emulateMedia({ media: 'screen' })

  await owner.getByRole('link', { name: 'Orders', exact: true }).click()
  const order = owner.locator('.order-manage').filter({ hasText: name })
  await order.getByRole('button', { name: 'Approve demo fulfillment' }).click()
  await order.getByRole('button', { name: 'Mark ready for pickup' }).click()
  await expect(order.getByText('ready for pickup', { exact: true })).toBeVisible()
  await buyer.getByRole('button', { name: 'Refresh status' }).click()
  const code = await buyer.locator('.pickup-code code').innerText()
  await owner.getByLabel('Pickup code').fill(code)
  await owner.getByRole('button', { name: 'Verify code' }).click()
  await owner.getByRole('button', { name: 'Confirm handover' }).click()
  await expect(order.getByText('completed', { exact: true })).toBeVisible()
  await buyer.goto(receipt)
  await expect(buyer.locator('.receipt .status')).toHaveText('completed')
  await expect(buyer.getByRole('heading', { name: 'Pickup code' })).toBeHidden()
  await buyer.goto(listing)
  await expect(buyer.getByRole('button', { name: 'Add to bag' })).toBeDisabled()
  await owner.getByRole('link', { name: 'Reports', exact: true }).click()
  await expect(owner.getByRole('cell', { name: 'completed', exact: true })).toBeVisible()
  await owner.getByRole('button', { name: 'Sign out' }).click()
  await owner.goto('/owner')
  await expect(owner.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await buyer.close()
  await owner.close()
})

test('responsive storefront and owner screens have no page overflow', async ({ browser }, testInfo) => {
  const customer = await browser.newPage()
  const owner = await browser.newPage()
  await register(customer, 'Responsive customer')
  await ownerLogin(owner)
  const first = await customer.request.get('/api/products')
  const products = await first.json() as { id: number; stock: number }[]
  const id = products.find(product => product.stock > 0)!.id
  const routes = [
    { name: 'home', path: '/', heading: /secondhand/i, page: customer },
    { name: 'catalog', path: '/shop', heading: 'Shop thrift', page: customer },
    { name: 'detail', path: '/shop/' + id, heading: /.+/, page: customer },
    { name: 'checkout', path: '/checkout?buy=' + id, heading: 'Pickup contact', page: customer },
    { name: 'overview', path: '/owner', heading: 'Overview', page: owner },
    { name: 'products', path: '/owner/products', heading: 'Products', page: owner },
    { name: 'add', path: '/owner/products/new', heading: 'Listing details', page: owner },
    { name: 'edit', path: '/owner/products/' + id, heading: 'Garment photos', page: owner }
  ]
  for (const width of [360, 390, 768, 1440]) {
    for (const { name, path, heading, page } of routes) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path)
      const target = name === 'detail' ? page.locator('.detail h1') : page.getByRole('heading', { name: heading, exact: typeof heading === 'string' })
      await expect(target).toBeVisible()
      if (name === 'products') await expect(page.getByRole('table')).toBeVisible()
      const bodyWidth = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(bodyWidth, name + ' at ' + width).toBeLessThanOrEqual(width)
      await page.screenshot({ path: testInfo.outputPath(name + '-' + width + '.png'), fullPage: true })
    }
  }
})

test('catalog filters, resets, and blocks purchase of sold-out listings', async ({ page }) => {
  await page.goto('/shop')
  await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption({ label: 'Graphic Tees' })
  await page.getByRole('combobox', { name: 'Availability', exact: true }).selectOption('sold')
  await expect(page.getByText('1 garment', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: /Cherry Ringer Tee/ }).click()
  const detail = page.locator('.detail')
  await expect(detail.getByRole('heading', { name: 'Cherry Ringer Tee' })).toBeVisible()
  await expect(detail.getByText('Sold out', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add to bag' })).toBeDisabled()
  await page.getByRole('link', { name: 'Continue browsing' }).click()
  await page.getByLabel('Max ₱').fill('250')
  await expect(page.getByRole('link', { name: /Stone Crew Tee/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Concrete Graphic Tee/ })).toBeHidden()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await page.getByRole('link', { name: /Concrete Graphic Tee/ }).click()
  await page.getByRole('button', { name: 'Buy now' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(page).toHaveURL(/next=%2Fcheckout/)
})

test('customer login resumes checkout, reports failures, and restores the session after reload', async ({ page }) => {
  await page.goto('/shop')
  await page.getByRole('link', { name: /Concrete Graphic Tee/ }).click()
  await page.getByRole('button', { name: 'Buy now' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await page.getByLabel('Email').fill(process.env.DEMO_CUSTOMER_EMAIL!)
  await page.getByLabel('Password').fill('invalid-demo-password')
  const signIn = page.getByRole('button', { name: 'Sign in', exact: true })
  await signIn.click()
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.')
  await page.route('**/api/login', route => route.abort('connectionrefused'))
  await signIn.click()
  await expect(page.getByRole('alert')).toContainText('/api/health')
  await page.unroute('**/api/login')
  await page.getByLabel('Password').fill(process.env.DEMO_CUSTOMER_PASSWORD!)
  await signIn.click()
  await expect(page.getByRole('heading', { name: 'Pickup contact' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Pickup contact' })).toBeVisible()
  await page.getByRole('link', { name: 'Account', exact: true }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.goto('/account')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})
