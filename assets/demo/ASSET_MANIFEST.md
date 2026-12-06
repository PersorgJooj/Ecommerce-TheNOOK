# NOOK demo image assets

The runtime catalog uses 32 locally optimized WebP images for 16 fictional items. ImageGen produced two photorealistic flat-lay contact sheets. Each front and reconstructed back was cut as a separate image, keeping the same garment, neutral concrete texture, soft studio lighting, and garment-only framing. The graphic designs are original synthetic artwork. These illustrative assets depict fictional stock.

| SKU | Item | Front and back filenames in `public/demo/` |
| --- | --- | --- |
| NO-001 | Concrete Graphic Tee | `no-001-front.webp`, `no-001-back.webp` |
| NO-002 | Night Transit Tee | `no-002-front.webp`, `no-002-back.webp` |
| NO-003 | Off Hours Stripe | `no-003-front.webp`, `no-003-back.webp` |
| NO-004 | Washed Pocket Tee | `no-004-front.webp`, `no-004-back.webp` |
| NO-005 | Rust Check Overshirt | `no-005-front.webp`, `no-005-back.webp` |
| NO-006 | Stone Crew Tee | `no-006-front.webp`, `no-006-back.webp` |
| NO-007 | Slate Windbreaker | `no-007-front.webp`, `no-007-back.webp` |
| NO-008 | Rail Straight Jeans | `no-008-front.webp`, `no-008-back.webp` |
| NO-009 | Utility Chinos | `no-009-front.webp`, `no-009-back.webp` |
| NO-010 | Cherry Ringer Tee | `no-010-front.webp`, `no-010-back.webp` |
| NO-011 | Dusk Long Sleeve | `no-011-front.webp`, `no-011-back.webp` |
| NO-012 | Loopback Sweatshirt | `no-012-front.webp`, `no-012-back.webp` |
| NO-013 | Indigo Stripe Shirt | `no-013-front.webp`, `no-013-back.webp` |
| NO-014 | Canvas Field Jacket | `no-014-front.webp`, `no-014-back.webp` |
| NO-015 | Washed Canvas Cap | `no-015-front.webp`, `no-015-back.webp` |
| NO-016 | Canvas Crossbody Pouch | `no-016-front.webp`, `no-016-back.webp` |

`public/demo/nook-shop-rack.webp` is the actual shop photo used on the homepage and sign-in screen. The original tee pair remains a reference. See the [asset credits](../../docs/ASSET_CREDITS.md) for the photo provenance. The runtime logo is a tight crop of the supplied NOOK artwork in `assets/brand/nook-logo.webp`.

The established `/demo/no-001-*` through `/demo/no-014-*` URLs now serve the refreshed images. Existing database mappings, quantities, statuses and owner photo replacements continue to work. Run `npm run db:catalog` to add the two new accessory SKUs to an existing install. The seed inserts only missing SKUs and never updates existing listing records.
