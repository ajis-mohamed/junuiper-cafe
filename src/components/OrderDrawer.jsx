import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
const money = (n) => `₹${n}`
export default function OrderDrawer({ open, onClose, cart, table, tables, setTable, changeQuantity, removeItem, placeOrder }) {
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const [orderError, setOrderError] = useState('')
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0); const tax = Math.round(subtotal * .05)
  const submit = async () => {
    setOrderError('')
    try {
      const paid = await placeOrder(note)
      if (paid) setSent(true)
    } catch (error) {
      setOrderError(error?.message || 'Your order could not be placed. Please try again.')
    }
  }
  return <AnimatePresence>{open && <motion.div className="drawer-shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}><motion.aside className="drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 28, stiffness: 270 }} onMouseDown={(e) => e.stopPropagation()}>
    <div className="drawer-head"><div><p className="eyebrow">YOUR TABLE ORDER</p><h2>{sent ? 'Order sent.' : 'Your bag'}</h2></div><button onClick={onClose}>×</button></div>
    {sent ? <div className="drawer-empty">Thank you. Your order is on its way to the kitchen.<br /><button className="primary-button" onClick={() => { setSent(false); onClose() }}>Back to menu</button></div> : !cart.length ? <div className="drawer-empty"><span className="empty-bag-icon" aria-hidden="true">♢</span><h2>Your bag is waiting for something delicious.</h2><button className="primary-button" onClick={onClose}>Explore Our Coffee <span>→</span></button></div> : <><div className="order-lines">{cart.map((line) => <div className="order-line" key={`${line.id}-${line.note}`}><div className="order-thumb">{line.image ? <img src={line.image} alt={line.name} onError={(event) => { event.currentTarget.style.display = 'none'; if (import.meta.env.DEV) console.warn('[Orders] image failed', { id: line.id, imageSrc: line.image, error: event }) }} /> : <span>JC</span>}</div><div className="order-line-copy"><h3>{line.name}</h3><p>{line.note || 'No special notes'}</p><strong>{money(line.price)}</strong></div><div className="order-actions"><div className="qty"><button type="button" aria-label={`Decrease ${line.name}`} onClick={() => changeQuantity(line.id, line.note, -1)}>−</button><span>{line.quantity}</span><button type="button" aria-label={`Increase ${line.name}`} onClick={() => changeQuantity(line.id, line.note, 1)}>+</button></div><button className="remove-item" type="button" onClick={() => removeItem(line.id, line.note)}>Remove</button></div></div>)}</div><div className="summary"><label className="table-field"><span>Your Table</span><span className="table-select-wrap"><select value={table.id} onChange={(e) => setTable(tables.find((item) => item.id === e.target.value))}>{tables.map((item) => <option key={item.id} value={item.id}>{item.label || item.name} · {item.zone}</option>)}</select><b aria-hidden="true">⌄</b></span></label><label className="table-note-field"><span>A Note for Your Table</span><span className="note-icon" aria-hidden="true">✎</span><textarea className="table-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Any special request? Tell us how you'd like your coffee or food prepared..." rows="3" /></label><div className="summary-row"><span>Subtotal</span><span>{money(subtotal)}</span></div><div className="summary-row"><span>Taxes</span><span>{money(tax)}</span></div><div className="summary-row total"><span>Total</span><span>{money(subtotal + tax)}</span></div>                {orderError && <p className="payment-error" role="alert">{orderError}</p>}<button className="primary-button" onClick={submit}>Place Table Order · {money(subtotal + tax)}</button></div></>}
  </motion.aside></motion.div>}</AnimatePresence>
}
