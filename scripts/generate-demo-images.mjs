import sharp from 'sharp'

const shades = ['#242526','#242529','#31394b','#767c65','#804533','#e0d8c6','#4c5865','#344962','#63624a','#923e49','#83768c','#aaa8a3','#344b65','#a99472']
const shapes = {
  tee: 'M140 132 L188 109 Q230 153 272 109 L320 132 L386 183 L354 250 L319 227 L318 446 Q228 461 142 446 L141 227 L106 250 L74 183 Z',
  long: 'M145 135 L188 108 Q230 144 272 108 L315 134 L366 177 L399 380 L346 393 L320 250 L318 449 Q230 459 142 449 L140 250 L114 393 L61 380 L94 177 Z',
  pants: 'M140 115 Q230 127 320 115 L335 273 L351 461 L249 461 L230 261 L211 461 L109 461 L125 273 Z'
}
const pants = new Set([7,8])
const long = new Set([4,6,10,11,12,13])
const stripe = new Set([2,12])
const graphic = new Set([1,9])
for (let i = 1; i < shades.length; i++) {
  for (const back of [false, true]) {
    const shape = shapes[pants.has(i) ? 'pants' : long.has(i) ? 'long' : 'tee']
    const panels = pants.has(i)
      ? (back ? '<path d="M150 162h64v71l-32 17-32-17z M246 162h64v71l-32 17-32-17z"/>' : '<path d="M146 150l45 18-11 58-42 13 M314 150l-45 18 11 58 42 13 M230 128v99"/>')
      : back ? '<path d="M142 167Q230 191 318 167 M147 425Q230 436 313 425"/>'
        : '<path d="M186 113Q230 174 274 113 M146 425Q230 436 314 425"/>' +
          (long.has(i) ? '<path d="M230 146v301 M163 213h49v52h-49z M248 213h49v52h-49z"/>' : '')
    const motif = stripe.has(i)
      ? Array.from({ length: 10 }, (_, band) => '<path d="M0 ' + (155 + band * 28) + 'h460" stroke="#efe8d4" stroke-opacity=".68" stroke-width="5"/>').join('')
      : graphic.has(i) && !back
        ? '<circle cx="230" cy="245" r="43" fill="none" stroke="#e2d3b6" stroke-width="4"/><path d="M189 267l28-47 19 24 13-13 22 36z" fill="#e2d3b6"/>'
        : ''
    const asset = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="575" viewBox="0 0 460 575">
      <defs><clipPath id="fabric"><path d="${shape}"/></clipPath></defs>
      <rect width="460" height="575" fill="${i % 2 ? '#bbb8ae' : '#d1ccc0'}"/>
      <path d="${shape}" transform="translate(3 7)" fill="#131310" opacity=".23"/>
      <path d="${shape}" fill="${shades[i]}" stroke="#262521" stroke-width="2"/>
      <g clip-path="url(#fabric)">${motif}</g>
      <g fill="none" stroke="#181716" stroke-opacity=".45" stroke-width="2">${panels}</g>
      <path d="M0 523h460" stroke="#38352c" stroke-opacity=".22"/>
      <text x="20" y="550" fill="#302e27" font-family="sans-serif" font-size="11" letter-spacing="2">DEMO ILLUSTRATION / ${back ? 'BACK' : 'FRONT'}</text>
      </svg>`
    const sku = 'no-' + String(i + 1).padStart(3, '0')
    await sharp(Buffer.from(asset)).webp({ quality: 85 }).toFile('public/demo/' + sku + (back ? '-back.webp' : '-front.webp'))
  }
}
