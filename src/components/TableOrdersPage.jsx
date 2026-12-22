import { useEffect, useState } from 'react'
import CafeHeader from './CafeHeader'
import { fetchCustomerOrders } from '../api/customerOrders'
import './TableOrders.css'

export default function TableOrdersPage({ user, table, tables, setTable, bagCount, onBagOpen, onHome, onExploreMenu, onSignOut }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setOrders([])
    setError('')
    if (!user?.uid) return
    let active = true
    setLoading(true)
    fetchCustomerOrders(user.uid)
      .then((items) => { if (active) setOrders(items) })
      .catch((requestError) => { if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load your table orders.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user?.uid])

  const formatDate = (value) => {
    if (!value) return 'Date unavailable'
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(value)
  }

  return (
    <main className="table-orders-page">
      <CafeHeader table={table} tables={tables} setTable={setTable} bagCount={bagCount} onBagOpen={onBagOpen} onHome={onHome} user={user} onAccount={() => {}} onSignOut={onSignOut} />
      <section className="table-orders-shell">
        <header className="table-orders-heading">
          <p>YOUR JUNIPER MOMENTS</p>
          <h1>Your Table Orders</h1>
          <p>Every coffee moment, all in one place.</p>
        </header>
        {loading ? (
          <div className="table-orders-loading"><span /><p>Preparing your orders…</p></div>
        ) : error ? (
          <div className="table-orders-empty"><h2>We couldn't load your orders.</h2><p>{error}</p></div>
        ) : !orders.length ? (
          <div className="table-orders-empty">
            <span className="empty-order-mark">JC</span>
            <h2>No table orders yet.</h2>
            <p>Your next coffee moment is waiting.</p>
            <button type="button" onClick={onExploreMenu}>Explore Coffee <span>→</span></button>
          </div>
        ) : (
          <div className="table-orders-list">
            {orders.map((order) => (
              <article className="table-order-card" key={order.id}>
                <div className="table-order-card-head">
                  <div>
                    <p>TABLE {order.tableCode || order.tableName || '—'}</p>
                    <h2>Order {order.id}</h2>
                  </div>
                  <span className={`order-status status-${String(order.status).toLowerCase().replace(/\s+/g, '-')}`}>{order.status}</span>
                </div>
                <div className="table-order-items">
                  {order.items.map((item, index) => (
                    <div className="table-order-item" key={`${item.id || item.name}-${index}`}>
                      <div>
                        <h3>{item.name}</h3>
                        {item.modifier && <p>{item.modifier}</p>}
                      </div>
                      <p><span>{item.quantity}×</span> ₹{item.unitPrice}</p>
                    </div>
                  ))}
                </div>
                {order.note && <p className="table-order-note"><span>Table note</span>{order.note}</p>}
                <footer>
                  <div><span>Ordered</span><p>{formatDate(order.createdAt)}</p></div>
                  <div><span>Total</span><strong>₹{order.total}</strong></div>
                </footer>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
