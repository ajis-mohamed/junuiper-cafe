import { buildMediaMap, cmsRequest, mediaUrl, unwrapItems } from './cmsClient'

export { buildMediaMap, unwrapItems }

const toNumber = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  const parsed = Number.parseFloat(String(value ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(parsed) ? parsed : 0
}

export function normalizeMenuItem(entry, index, mediaMap = new Map()) {
  const item = entry?.data ?? entry ?? {}
  const name = item.name || item.title || `Menu item ${index + 1}`
  const categorySlug = String(item.category_slug || item.category || 'coffee').trim().toLowerCase().replace(/\s+/g, '-') || 'coffee'
  const recordIdValue = entry?.recordId ?? item.recordId ?? item.id ?? null
  const recordId = recordIdValue == null ? null : String(recordIdValue)
  const directPhoto = item.photo ?? item.PHOTO ?? item.image_url ?? item.image
    ?? entry?.media?.[0]?.url ?? item.media?.[0]?.url ?? ''
  const attachedImage = recordId ? mediaMap.get(recordId) : ''
  const image = attachedImage || mediaUrl(directPhoto) || ''
  const normalized = {
    ...item,
    id: String(recordId ?? `cms-menu-${index}`),
    recordId,
    name,
    category_slug: categorySlug,
    category_label: item.category_label || categorySlug.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
    price: toNumber(item.price),
    in_stock: item.in_stock ?? true,
    modifiers: Array.isArray(item.modifiers) ? item.modifiers : [],
    description: item.description || item.summary || '',
    long_description: item.long_description || item.description || item.summary || '',
    image,
    photo: image,
    imageUrl: image,
    photo_url: image,
    tags: Array.isArray(item.tags) ? item.tags : [],
  }
  if (import.meta.env.DEV && !normalized.image) console.warn('[MenuItems] no image after normalization', normalized.recordId)
  return normalized
}

export async function fetchMenuItems() {
  const raw = await cmsRequest('/menuitems')
  const mediaMap = buildMediaMap(raw)
  return unwrapItems(raw).map((entry, index) => normalizeMenuItem(entry, index, mediaMap))
}
