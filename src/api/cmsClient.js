const DEFAULT_BASE_URL = '/cms/api/v1/public/cafe-digital-menu-table-order-app'

export function unwrapItems(raw) {
  if (Array.isArray(raw)) return raw
  if (!raw || typeof raw !== 'object') return []
  if (Array.isArray(raw.data)) return raw.data
  if (Array.isArray(raw.data?.items)) return raw.data.items
  if (Array.isArray(raw.data?.entries)) return raw.data.entries
  if (Array.isArray(raw.items)) return raw.items
  if (Array.isArray(raw.results)) return raw.results
  return []
}

export function mediaUrl(value) {
  const media = Array.isArray(value) ? value[0] : value
  const candidate = typeof media === 'string'
    ? media
    : media?.url || media?.src || media?.path || media?.fileUrl || media?.downloadUrl || ''
  if (!candidate) return ''
  if (candidate.startsWith('/')) return `https://api.buildfree.dev${candidate}`
  return candidate
}

export function buildMediaMap(raw) {
  const entries = unwrapItems(raw)
  const mediaEntries = []
  for (const candidate of [raw?.media, raw?.data?.media, ...entries.map((entry) => entry?.media)]) {
    if (Array.isArray(candidate)) mediaEntries.push(...candidate)
  }
  return [...mediaEntries]
    .sort((left, right) => Number(right?.type === 'IMAGE') - Number(left?.type === 'IMAGE'))
    .reduce((mediaMap, media) => {
      const recordId = media?.recordId == null ? '' : String(media.recordId)
      const url = mediaUrl(media)
      if (recordId && url && !mediaMap.has(recordId)) mediaMap.set(recordId, url)
      return mediaMap
    }, new Map())
}

export async function cmsRequest(path, options = {}) {
  const configuredBaseUrl = (import.meta.env.VITE_CMS_BASE_URL || '').trim()
  const baseUrl = (import.meta.env.PROD
    ? (configuredBaseUrl && !configuredBaseUrl.startsWith('/cms') ? configuredBaseUrl : '/api/cms')
    : (configuredBaseUrl || DEFAULT_BASE_URL)
  ).replace(/\/$/, '')
  const endpoint = `${baseUrl}/${String(path).replace(/^\/+/, '')}`
  const headers = {
    Accept: 'application/json',
    ...(options.headers || {}),
  }
  const apiKey = import.meta.env.VITE_CMS_API_KEY
  if (apiKey) headers['x-api-key'] = apiKey
  if (options.body) headers['Content-Type'] = 'application/json'

  const response = await fetch(endpoint, { ...options, headers })
  const text = await response.text()
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('text/html') || /^\s*<!doctype/i.test(text)) {
    throw new Error(`CMSX returned HTML instead of JSON from ${endpoint} (status ${response.status}). Verify the /cms proxy and restart Vite.`)
  }
  if (!response.ok) {
    throw new Error(`CMSX request failed for ${endpoint} (status ${response.status}${response.statusText ? ` ${response.statusText}` : ''}).`)
  }
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`CMSX returned invalid JSON from ${endpoint} (status ${response.status}).`)
  }
}

const toNumber = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  const parsed = Number.parseFloat(String(value ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(parsed) ? parsed : 0
}

export async function fetchTables() {
  const raw = await cmsRequest('/tables')
  const mediaMap = buildMediaMap(raw)
  return unwrapItems(raw).filter((entry) => entry?.data !== undefined || entry?.recordId).map((entry, index) => {
    const item = entry.data ?? entry
    const id = String(entry.recordId ?? item.id ?? `cms-table-${index}`)
    const code = item.table_code || item.code || item.name || `T-${index + 1}`
    return {
      id, recordId: id, code, label: item.label || item.name || code,
      name: item.label || item.name || code, zone: item.zone || 'Main',
      seats: toNumber(item.seats), status: item.status || (item.is_active === false ? 'inactive' : 'active'),
      image: mediaMap.get(id) || item.image || item.photo || '',
    }
  }).filter((table) => table.code)
}

export async function fetchCategories() {
  const raw = await cmsRequest('/categories')
  const mediaMap = buildMediaMap(raw)
  return unwrapItems(raw).map((entry, index) => {
    const item = entry.data ?? entry
    const id = String(entry.recordId ?? item.id ?? `cms-category-${index}`)
    const slug = item.slug || item.category_slug || `category-${index + 1}`
    const name = item.name || item.title || item.label || slug.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
    return { id, recordId: id, slug, name, label: name, sortOrder: toNumber(item.sort_order ?? item.sortOrder), image: mediaMap.get(id) || item.image || item.photo || '' }
  }).filter((category) => category.slug)
    .sort((left, right) => left.sortOrder - right.sortOrder)
}

export async function fetchOrders() {
  const raw = await cmsRequest('/orders')
  const mediaMap = buildMediaMap(raw)
  return unwrapItems(raw).map((entry, index) => {
    const item = entry.data ?? entry
    const nestedItems = item.items?.line_items || item.line_items || item.items
    const items = Array.isArray(nestedItems)
      ? nestedItems.map((line, lineIndex) => ({
          id: String(line.id ?? line.menu_item_id ?? `${entry.recordId}-${lineIndex}`),
          name: line.name || line.title || 'Menu item',
          quantity: toNumber(line.quantity ?? line.qty) || 1,
          price: toNumber(line.unit_price ?? line.price),
          note: line.modifier || line.note || '',
          image: line.image || line.photo || '',
        }))
      : []
    const id = String(entry.recordId ?? item.id ?? `cms-order-${index}`)
    return {
      id: item.order_code || item.code || id,
      recordId: id, tableId: item.table_id || item.table?.id || '',
      tableCode: item.table_code || item.table?.code || item.table || '',
      table_name: item.table_name || item.table_label || item.table_code || item.table?.name || '',
      items, total: toNumber(item.total_amount ?? item.total),
      status: item.status || 'pending', createdAt: item.created_at || item.createdAt || entry.createdAt || '',
      created_at: item.created_at || item.createdAt || entry.createdAt || '',
      note: item.notes || item.note || '', image: mediaMap.get(id) || '',
    }
  })
}

export async function createOrder(payload) {
  const raw = await cmsRequest('/orders', { method: 'POST', body: JSON.stringify(payload) })
  if (raw.success === false) throw new Error(raw.message || 'CMSX rejected the order.')
  return raw
}
