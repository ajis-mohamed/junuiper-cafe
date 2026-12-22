import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { tables as sampleTables, initialOrders as sampleOrders } from './data/sampleMenu'
import { createOrder } from './api/cmsClient'
import { useCafeData } from './hooks/useCafeData'
import { useLocalStorage } from './hooks/useLocalStorage'
import OrderDrawer from './components/OrderDrawer'
import CoffeeSteam from './components/three/CoffeeSteam'
import OurStory from './components/OurStory'
import CafeHeader from './components/CafeHeader'
import AuthModal from './components/AuthModal'
import TableOrdersDrawer from './components/TableOrdersDrawer'
import { auth } from './firebase'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { createCustomerOrder, fetchCustomerOrders } from './api/customerOrders'
import './App.css'
import './components/MenuImage.css'

function MenuImage({ item }) {
  const [failedSrc, setFailedSrc] = useState('')
  const imageSrc = item.image || item.photo || item.imageUrl || item.photo_url || ''
  const imgFailed = failedSrc === imageSrc
  useEffect(() => setFailedSrc(''), [imageSrc])
  const handleError = (event) => {
    if (import.meta.env.DEV) console.warn('[MenuCard] image failed', { id: item.id, imageSrc, error: event })
    setFailedSrc(imageSrc)
  }
  if (!imageSrc || imgFailed) return <span className="card-image-placeholder" aria-label={`${item.name} placeholder`} style={{ display: 'block', width: '100%', height: '100%', background: 'linear-gradient(135deg, #ead8c6, #f5ede2)' }} />
  return <img src={imageSrc} alt={item.name} loading="lazy" className="menu-item-image" onError={handleError} />
}

const localCategories = [{ id: 'all', label: 'All day' }, { id: 'coffee', label: 'Coffee' }, { id: 'matcha', label: 'Matcha' }, { id: 'bakery', label: 'Bakery' }, { id: 'plates', label: 'Plates' }]
const money = (value) => `₹${value}`
const titleize = (value) => value.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

export default function App() {
  const reduced = useReducedMotion()
  const {
    menuItems, tables, categories: cmsCategories,
    loading, error, retry, useSampleMenu, setUseSampleMenu,
    useSampleTables, setUseSampleTables, useSampleCategories, setUseSampleCategories,
    useAllSampleData,
  } = useCafeData()
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [table, setTable] = useLocalStorage('juniper-table', sampleTables[3])
  const [cart, setCart] = useLocalStorage('juniper-bag', [])
  const [orders, setOrders] = useState([])
  const [bagOpen, setBagOpen] = useState(false)
  const [detail, setDetail] = useState(null)
  const [route, setRoute] = useState(window.location.pathname)
  const [bagToast, setBagToast] = useState(false)
  const [tableOrdersOpen, setTableOrdersOpen] = useState(false)
  const [customerOrders, setCustomerOrders] = useState([])
  const [customerOrdersUid, setCustomerOrdersUid] = useState('')
  const [tableOrdersLoading, setTableOrdersLoading] = useState(false)
  const [tableOrdersError, setTableOrdersError] = useState('')
  const toastTimerRef = useRef(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [loginMessage, setLoginMessage] = useState('')

  useEffect(() => onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser)
    setAuthLoading(false)
    setOrders([])
    setCustomerOrders([])
    setCustomerOrdersUid('')
    setTableOrdersError('')
    if (!nextUser) setTableOrdersOpen(false)
  }), [])

  useEffect(() => {
    if (route === '/login' && user) {
      const returnTo = sessionStorage.getItem('juniper-return-to') || '/app/table-orders'
      sessionStorage.removeItem('juniper-return-to')
      navigate(returnTo)
    }
  }, [route, user])

  useEffect(() => {
    if (route === '/app/table-orders' && !authLoading && !user) {
      sessionStorage.setItem('juniper-return-to', '/app/table-orders')
      setLoginMessage('Please sign in to view your table orders.')
      navigate('/login')
    }
    if (route === '/app/table-orders' && !authLoading && user) {
      navigate('/')
      setTableOrdersOpen(true)
      loadCustomerOrders(false)
    }
  }, [route, authLoading, user])

  useEffect(() => {
    const handlePopState = () => setRoute(window.location.pathname)
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = (path) => {
    if (window.location.pathname !== path) window.history.pushState({}, '', path)
    setRoute(path)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    if (!loading && tables.length && !tables.some((item) => item.id === table.id)) setTable(tables[0])
  }, [loading, tables, table.id, setTable])

  const categories = useMemo(() => {
    if (cmsCategories.length) {
      return [{ id: 'all', slug: 'all', name: 'All day', label: 'All day' }, ...cmsCategories.map((item) => ({
        id: item.slug, slug: item.slug, name: item.name, label: item.name,
      }))]
    }
    const discovered = [...new Set(menuItems.map((item) => item.category_slug).filter(Boolean))]
    if (!discovered.length) return localCategories
    return [{ id: 'all', slug: 'all', label: 'All day', name: 'All day' }, ...discovered.map((slug) => ({ id: slug, slug, label: titleize(slug), name: titleize(slug) }))]
  }, [cmsCategories, menuItems])
  const shown = useMemo(() => menuItems.filter((item) => {
    const query = search.toLowerCase()
    return (category === 'all' || item.category_slug === category) && (!query || `${item.name} ${item.description} ${(item.tags || []).join(' ')}`.toLowerCase().includes(query))
  }), [category, menuItems, search])
  const add = (item, note = '') => {
    setCart((current) => {
      const existing = current.find((line) => line.id === item.id && line.note === note)
      return existing
        ? current.map((line) => line === existing ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { ...item, quantity: 1, note }]
    })
    setDetail(null)
    setBagToast(true)
    window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setBagToast(false), 3000)
  }
  useEffect(() => () => window.clearTimeout(toastTimerRef.current), [])
  const change = (id, note, delta) => setCart((current) => current.map((line) => line.id === id && line.note === note ? { ...line, quantity: line.quantity + delta } : line).filter((line) => line.quantity > 0))
  const removeFromCart = (id, note) => setCart((current) => current.filter((line) => !(line.id === id && line.note === note)))
  const order = async (note) => {
    if (!cart.length) return
    if (!user) {
      sessionStorage.setItem('juniper-return-to', '/app/table-orders')
      setAuthOpen(true)
      return
    }
    const payload = {
      table_code: table.code || table.id,
      table_id: table.id,
      table_name: table.label || table.name,
      ownerUid: user.uid,
      customerUid: user.uid,
      items: { line_items: cart.map(({ id, name, quantity, price, note: itemNote, image }) => ({ id, name, qty: quantity, quantity, unit_price: price, modifier: itemNote, image })) },
      notes: note,
      status: 'pending',
      total_amount: cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
      created_at: new Date().toISOString(),
    }
    try {
      const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
      const total = subtotal + Math.round(subtotal * .05)
      const tempId = `JC-${Date.now()}`
      const savedPayload = {
        ...payload,
        table_zone: table.zone,
        status: 'preparing',
        total_amount: total,
      }
      const placedOrder = {
        id: tempId,
        tableId: table.id,
        tableCode: table.code || table.id,
        tableName: table.label || table.name,
        tableZone: table.zone,
        items: cart.map(({ id, name, quantity, price, note: itemNote, image }) => ({
          id,
          name,
          quantity,
          unitPrice: price,
          modifier: itemNote,
          image: image || '',
        })),
        note,
        total,
        status: 'preparing',
        createdAt: new Date(),
      }

      setOrders((current) => [placedOrder, ...current])
      setCustomerOrders((current) => customerOrdersUid === user.uid ? [placedOrder, ...current] : [placedOrder])
      setCustomerOrdersUid(user.uid)
      setTableOrdersError('')
      setCart([])

      createCustomerOrder(user, savedPayload).then((firestoreOrderId) => {
        setCustomerOrders((current) => current.map((order) => order.id === tempId ? { ...order, id: firestoreOrderId } : order))
        setOrders((current) => current.map((order) => order.id === tempId ? { ...order, id: firestoreOrderId } : order))
      }).catch((saveError) => {
        setCustomerOrders((current) => current.filter((order) => order.id !== tempId))
        setOrders((current) => current.filter((order) => order.id !== tempId))
        setTableOrdersError(saveError?.message || 'Unable to save your order.')
        if (import.meta.env.DEV) console.warn('[Orders] Firestore order save failed', saveError)
      })

      createOrder({
        ...savedPayload,
        ownerUid: user.uid,
        customerUid: user.uid,
        order_status: 'preparing',
      }).catch((cmsError) => {
        if (import.meta.env.DEV) console.warn('[Orders] CMSX mirror failed after verified local save', cmsError)
      })
      return placedOrder
    } catch (requestError) {
      if (import.meta.env.DEV) console.warn('[Orders] Table order could not be saved', requestError)
      throw requestError
    }
  }
  const chooseSampleMenu = () => { setUseSampleMenu(true); setCategory('all') }
  const chooseSampleData = () => { useAllSampleData(); setCategory('all') }
  const requestTableOrders = () => {
    openTableOrders()
  }
  const loadCustomerOrders = async (silent = false) => {
    if (!user?.uid) return
    if (!silent && customerOrdersUid !== user.uid) setTableOrdersLoading(true)
    setTableOrdersError('')
    if (customerOrdersUid && customerOrdersUid !== user.uid) {
      setCustomerOrders([])
      setCustomerOrdersUid('')
    }
    try {
      const items = await fetchCustomerOrders(user.uid)
      setCustomerOrders(items)
      setCustomerOrdersUid(user.uid)
    } catch (requestError) {
      setCustomerOrdersUid(user.uid)
      if (silent && customerOrders.length) {
        setTableOrdersError('')
      } else {
        setCustomerOrders([])
        setTableOrdersError(requestError instanceof Error ? requestError.message : 'Unable to load your orders.')
      }
    } finally {
      setTableOrdersLoading(false)
    }
  }
  const openTableOrders = () => {
    if (authLoading) return
    if (!user) {
      sessionStorage.setItem('juniper-return-to', '/app/table-orders')
      setLoginMessage('Please sign in to view your table orders.')
      navigate('/login')
      return
    }
    setBagOpen(false)
    setTableOrdersOpen(true)
    if (customerOrdersUid === user.uid) {
      setTableOrdersLoading(false)
      loadCustomerOrders(true)
    } else {
      setCustomerOrders([])
      setTableOrdersLoading(true)
      loadCustomerOrders(false)
    }
  }
  const signOutCustomer = async () => {
    setOrders([])
    setCustomerOrders([])
    setCustomerOrdersUid('')
    setTableOrdersOpen(false)
    setBagToast(false)
    await signOut(auth)
    navigate('/')
  }

  if (route === '/login') {
    return (
      <>
        <CafeHeader table={table} tables={tables} setTable={setTable} bagCount={cart.reduce((sum, item) => sum + item.quantity, 0)} onBagOpen={() => setBagOpen(true)} onHome={() => navigate('/')} user={user} onAccount={() => setAuthOpen(true)} onSignOut={signOutCustomer} />
        {!user && (
          <main className="login-route">
            <p>{loginMessage || 'Please sign in to continue.'}</p>
            <button type="button" onClick={() => setAuthOpen(true)}>Sign in to Juniper Cafe</button>
          </main>
        )}
        <AuthModal
          open={!user}
          onClose={() => navigate('/')}
          user={user}
          message={loginMessage || 'Please sign in to view your table orders.'}
          onAuthenticated={() => {
            const returnTo = sessionStorage.getItem('juniper-return-to') || '/app/table-orders'
            sessionStorage.removeItem('juniper-return-to')
            setLoginMessage('')
            navigate(returnTo)
          }}
        />
        <OrderDrawer open={bagOpen} onClose={() => setBagOpen(false)} cart={cart} table={table} tables={tables} setTable={setTable} changeQuantity={change} removeItem={removeFromCart} placeOrder={order} />
      </>
    )
  }
  if (route === '/our-story') {
    return (
      <>
        <OurStory
          table={table}
          tables={tables}
          setTable={setTable}
          bagCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
          onBagOpen={() => setBagOpen(true)}
          user={user}
          onAccount={() => setAuthOpen(true)}
          onSignOut={signOutCustomer}
          onHome={() => navigate('/')}
          onExploreMenu={() => {
            navigate('/')
            window.setTimeout(() => document.querySelector('.menu-section')?.scrollIntoView({ behavior: 'smooth' }), 80)
          }}
        />
        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} user={user} />
        <OrderDrawer open={bagOpen} onClose={() => setBagOpen(false)} cart={cart} table={table} tables={tables} setTable={setTable} changeQuantity={change} removeItem={removeFromCart} placeOrder={order} />
        <TableOrdersDrawer open={tableOrdersOpen} onClose={() => setTableOrdersOpen(false)} orders={customerOrders} loading={tableOrdersLoading} error={tableOrdersError} retry={() => loadCustomerOrders(false)} onExploreMenu={() => navigate('/')} />
      </>
    )
  }
  return <main>
    <CafeHeader table={table} tables={tables} setTable={setTable} bagCount={cart.reduce((sum, item) => sum + item.quantity, 0)} onBagOpen={() => setBagOpen(true)} onHome={() => navigate('/')} user={user} onAccount={() => setAuthOpen(true)} onSignOut={signOutCustomer} />
    <AnimatePresence>
      {bagToast && (
        <motion.div className="bag-toast" role="status" aria-live="polite" initial={{ opacity: 0, y: -18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: .98 }} transition={{ duration: .28, ease: [.22, 1, .36, 1] }}>
          <span className="toast-success">✓</span>
          <div className="toast-copy"><strong>Added to your bag!</strong><p>Your item has been added successfully.</p><button type="button" onClick={() => { setBagOpen(true); setBagToast(false) }}>View Your Bag <span>→</span></button></div>
          <button className="toast-close" type="button" aria-label="Dismiss notification" onClick={() => setBagToast(false)}>×</button>
        </motion.div>
      )}
    </AnimatePresence>
    <section className="hero" aria-label="Wake Up. Smell the Coffee.">
      <img
        className="hero-reference"
        src="/Dynamic%20Coffee%20Splash%20with%20Flying%20Beans.png"
        alt="Coffee cup with a dynamic splash of coffee and flying roasted beans"
      />
      <div className="hero-vignette" aria-hidden="true" />
      <CoffeeSteam />
      <div className="hero-content">
        <p className="hero-kicker">THE ART OF SLOW COFFEE</p>
        <h1><span>Wake Up.</span><span>Smell the Coffee.</span></h1>
        <p className="hero-description">Discover the rich aroma, smooth taste and comforting warmth of coffee crafted for your beautiful everyday moments.</p>
        <div className="hero-actions">
          <button className="hero-primary" onClick={() => document.querySelector('.menu-section')?.scrollIntoView({ behavior: 'smooth' })}>Explore Our Coffee <span>→</span></button>
          <button className="hero-secondary" onClick={() => navigate('/our-story')}>Discover Our Story</button>
        </div>
      </div>
      <div className="hero-scroll" aria-hidden="true"><span /></div>
    </section>
    <section className="menu-section wrap"><div className="menu-heading"><div><p className="eyebrow">AT YOUR TABLE · {table.name.toUpperCase()}</p><h2>Take your time.</h2></div><button className="text-button" onClick={requestTableOrders}>View table orders <span>→</span></button></div>
      {(loading || error || useSampleMenu || useSampleTables || useSampleCategories) && <div className={`menu-status ${error ? 'is-error' : ''}`}><span>{loading ? 'Loading CMSX collections…' : error || 'Using local sample data.'}</span>{!loading && error && <><button onClick={retry}>Retry</button><button onClick={chooseSampleData}>Use sample data</button></>}{(useSampleMenu || useSampleTables || useSampleCategories) && !error && <button onClick={retry}>Try CMSX again</button>}</div>}
      <div className="category-row">{categories.map((item) => <button className={`category ${category === item.id ? 'active' : ''}`} key={item.id} onClick={() => setCategory(item.id)}>{category === item.id && <motion.span layoutId="active-pill" className="pill-fill" transition={{ type: 'spring', bounce: 0.2 }} />}<span>{item.label}</span></button>)}</div>
      <motion.div className="menu-grid" layout><AnimatePresence mode="popLayout">{shown.map((item, index) => <motion.article className="menu-card" layout key={item.id} initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ delay: reduced ? 0 : index * 0.045 }}><button className="card-image" onClick={() => setDetail(item)}><MenuImage item={item} /><span>{item.category_label}</span></button><div className="card-details"><div><h3>{item.name}</h3><p>{item.description}</p></div><div className="card-footer"><strong>{money(item.price)}</strong><button className="add-button" onClick={() => add(item)}>+ Add</button></div></div></motion.article>)}</AnimatePresence></motion.div>
      {!loading && !shown.length && <div className="empty"><p>{error && !useSampleMenu ? 'The CMSX menu is unavailable.' : 'Nothing on the menu quite matches that.'}</p>{error && !useSampleMenu ? <button onClick={chooseSampleMenu}>Use sample menu</button> : <button onClick={() => { setSearch(''); setCategory('all') }}>Reset filters</button>}</div>}</section>
    <footer className="wrap footer"><span>JUNIPER CAFE</span><span>Good things, slowly.</span><span>{table.zone} · {table.seats} seats</span></footer>
    <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} user={user} />
    <OrderDrawer open={bagOpen} onClose={() => setBagOpen(false)} cart={cart} table={table} tables={tables} setTable={setTable} changeQuantity={change} removeItem={removeFromCart} placeOrder={order} />
    <TableOrdersDrawer open={tableOrdersOpen} onClose={() => setTableOrdersOpen(false)} orders={customerOrders} loading={tableOrdersLoading} error={tableOrdersError} retry={() => loadCustomerOrders(false)} onExploreMenu={() => navigate('/')} />
  </main>
}
function Detail({ item, onClose, onAdd }) { const [note, setNote] = useState(''); return <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}><motion.div className="detail-modal" initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 28, opacity: 0 }} onMouseDown={(event) => event.stopPropagation()}><button className="close" onClick={onClose}>×</button><img src={item.image} alt="" /><div className="detail-content"><p className="eyebrow">{item.category_label}</p><h2>{item.name}</h2><p>{item.long_description}</p><div className="tag-row">{(item.tags || []).map((tag) => <span key={tag}>{tag}</span>)}</div><label className="note-label">A little note for the bar<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Oat milk, less ice..." /></label><div className="detail-buy"><strong>{money(item.price)}</strong><button className="primary-button" onClick={() => onAdd(item, note)}>Add to bag</button></div></div></motion.div></motion.div> }
