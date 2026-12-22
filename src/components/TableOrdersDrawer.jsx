import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const money = (value) => `₹${Number(value) || 0}`

export default function TableOrdersDrawer({ open, onClose, orders, loading, error, retry, onExploreMenu }) {
  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open, onClose])

  const formatDate = (value) => {
    if (!value) return 'Date unavailable'
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(value)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="drawer-shade table-orders-shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.aside className="drawer table-orders-drawer" role="dialog" aria-modal="true" aria-label="Your table orders" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }} onMouseDown={(event) => event.stopPropagation()}>
            <div className="drawer-head">
              <div>
                <p className="eyebrow">YOUR COFFEE MOMENTS</p>
                <h2>Your Table Orders</h2>
                <p className="table-orders-subtitle">Your coffee moments, all in one place.</p>
              </div>
              <button type="button" aria-label="Close table orders" onClick={onClose}>×</button>
            </div>
            <div className="table-orders-drawer-body">
              {loading ? (
                <div className="table-orders-skeleton" aria-label="Loading table orders">
                  {[0, 1].map((item) => <div className="order-skeleton-card" key={item}><span /><span /><span /><span /></div>)}
                </div>
              ) : error ? (
                <div className="table-orders-empty-state">
                  <span className="empty-order-mark">!</span>
                  <h2>Unable to load your orders.</h2>
                  <p>{error}</p>
                  <button type="button" className="explore-table-orders" onClick={retry}>Retry</button>
                </div>
              ) : !orders.length ? (
                <div className="table-orders-empty-state">
                  <span className="empty-order-mark">JC</span>
                  <h2>No table orders yet.</h2>
                  <p>Your next coffee moment is waiting.</p>
                  <button type="button" className="explore-table-orders" onClick={() => { onClose(); onExploreMenu() }}>Explore Coffee <span>→</span></button>
                </div>
              ) : (
                <div className="table-orders-drawer-list">
                  {orders.map((order) => (
                    <article className="table-order-drawer-card" key={order.id}>
                      <header>
                        <div>
                          <p>TABLE {order.tableCode || order.tableName || '—'}</p>
                          <h3>Order {order.id}</h3>
                        </div>
                        <span className={`order-status status-${String(order.status).toLowerCase().replace(/\s+/g, '-')}`}>{order.status}</span>
                      </header>
                      <div className="table-order-drawer-items">
                        {(order.items || []).map((item, index) => (
                          <div className="table-order-drawer-item" key={`${item.id || item.name}-${index}`}>
                            {item.image ? <img src={item.image} alt={item.name} /> : <span className="table-order-item-fallback">JC</span>}
                            <div>
                              <h4>{item.name}</h4>
                              {item.modifier && <p>{item.modifier}</p>}
                            </div>
                            <div className="table-order-item-meta"><span>{item.quantity}×</span><strong>{money(item.unitPrice || item.price)}</strong></div>
                          </div>
                        ))}
                      </div>
                      {order.note && <p className="table-order-drawer-note"><span>Table note</span>{order.note}</p>}
                      <footer>
                        <p>{formatDate(order.createdAt)}</p>
                        <strong>Total <span>{money(order.total)}</span></strong>
                      </footer>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
