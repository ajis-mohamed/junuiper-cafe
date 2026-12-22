import { addDoc, collection, getFirestore, getDocs, query, where, limit, serverTimestamp } from 'firebase/firestore'
import app from '../firebase'

const db = getFirestore(app)

export async function createCustomerOrder(user, payload) {
  if (!user?.uid) throw new Error('Authentication is required before placing an order.')

  const items = (payload.items?.line_items || []).map((line) => ({
    id: String(line.id ?? ''),
    name: line.name || 'Menu item',
    quantity: Number(line.quantity ?? line.qty) || 1,
    unitPrice: Number(line.unit_price) || 0,
    modifier: line.modifier || '',
    image: line.image || line.photo || '',
  }))

  const orderRef = await addDoc(collection(db, 'orders'), {
    ownerUid: user.uid,
    customerUid: user.uid,
    tableId: payload.table_id || '',
    tableCode: payload.table_code || '',
    tableName: payload.table_name || payload.table_code || '',
    tableZone: payload.table_zone || '',
    items,
    notes: payload.notes || '',
    orderStatus: 'preparing',
    totalAmount: Number(payload.total_amount) || 0,
    createdAt: serverTimestamp(),
  })
  return orderRef.id
}

export async function fetchCustomerOrders(uid) {
  if (!uid) throw new Error('Authentication is required to fetch table orders.')
  const ordersQuery = query(
    collection(db, 'orders'),
    where('ownerUid', '==', uid),
    limit(25),
  )
  const fetchPromise = getDocs(ordersQuery)
  let timeoutId
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Unable to load your orders. Please try again.')), 5000)
  })
  let snapshot
  try {
    snapshot = await Promise.race([fetchPromise, timeoutPromise])
  } finally {
    clearTimeout(timeoutId)
  }
  return snapshot.docs.map((orderDoc) => {
    const data = orderDoc.data()
    const createdAt = data.createdAt?.toDate?.() || null
    return {
      id: orderDoc.id,
      tableId: data.tableId || '',
      tableCode: data.tableCode || '',
      tableName: data.tableName || data.tableCode || '',
      items: Array.isArray(data.items) ? data.items : [],
      note: data.notes || '',
      total: Number(data.totalAmount) || 0,
      status: data.orderStatus || data.status || 'pending',
      createdAt,
      created_at: createdAt?.toISOString?.() || '',
    }
  }).sort((left, right) => {
    const leftTime = left.createdAt?.getTime?.() || 0
    const rightTime = right.createdAt?.getTime?.() || 0
    return rightTime - leftTime
  })
}
