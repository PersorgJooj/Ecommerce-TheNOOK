# NOOK garment photography credits

The active demo has one real shop photograph in the editorial areas. Migration `003.sql` archives the 16 legacy seeded SKUs wherever a generated view remains. Fresh installations do not seed generated products. None of the eight supplied shop photos shows a verified front/back pair. See the [existing asset manifest](../assets/demo/ASSET_MANIFEST.md) for their provenance.

## Sources reviewed

| Candidate | Evidence | Disposition |
| --- | --- | --- |
| Shop rack photographs in `docs/references/nook/images/` | The user supplied eight permission-cleared shop photos directly in chat. The sixth upload matches `shop-rack-01.webp`, the repository’s local copy. | Used that photo for editorial placement. The other views serve as references for washed colors, graphics, stripes, denim and hanger presentation. |
| Black tee in `assets/demo/products/oversized-black-tee/` | The reference includes a front image and a paired concept. The files do not establish independently photographed sides of the same physical garment or redistribution terms. | Excluded from the verified pair count. |
| Wikimedia Commons, Openverse, Metropolitan Museum of Art, Unsplash and Pexels | The Cloud proxy denied access to source pages or image endpoints. | No files acquired and no per-file terms verified. |

## Accepted assets

| Local file | Source and credit | Reuse terms | Modifications | Subject and pairing |
| --- | --- | --- | --- | --- |
| `public/demo/nook-shop-rack.webp` | Permission-cleared NOOK shop photo supplied by the user in chat (sixth image), from the existing optimized copy at `docs/references/nook/images/shop-rack-01.webp`. Credit: NOOK shop photo, supplied by the project owner. The individual photographer was not identified. | Project-specific permission confirmed by the uploader for reuse in the NOOK storefront and repository. No public license URL was supplied. | The existing WebP was copied byte for byte. The site applies the existing display crop. | Actual NOOK thrift display. Editorial asset, no product SKU or front/back pairing. |

## Catalog update boundaries

Use local WebP or JPEG files and keep original orientation and sold-out presentation in CSS. An owner-managed upload or edit must take precedence over a seeded asset update. Any update to an existing seed row must first verify its identity and existing image paths. Where a replacement depicts a different physical garment, use a new SKU and preserve the historical listing and its stock accounting. A retired demo listing must retain its ID and order references. Existing orders, accounts, stock, reservations, payments, sales, and owner uploads are outside the asset update.
