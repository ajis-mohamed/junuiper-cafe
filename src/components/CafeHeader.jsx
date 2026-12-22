import { useEffect, useRef, useState } from 'react'

export default function CafeHeader({ table, tables, setTable, bagCount, onBagOpen, onHome, user, onAccount, onSignOut }) {
  const [open, setOpen] = useState(false)
  const pickerRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const closeOnOutside = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <header className="topbar">
      <button className="brand" type="button" onClick={onHome}>
        <span className="brand-mark">J</span>
        <span>Juniper <i>Cafe</i></span>
      </button>
      <div className="header-actions">
        <div className="table-picker" ref={pickerRef}>
          <button className="table-select" type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            <span className="dot" />
            <span className="table-select-label">{table?.label || table?.name} · {table?.zone}</span>
            <span className="table-chevron" aria-hidden="true">⌄</span>
          </button>
          {open && (
            <div className="table-popover" role="listbox" aria-label="Choose a table">
              {(tables.length ? tables : []).map((item) => (
                <button type="button" role="option" aria-selected={table?.id === item.id} className={`table-option ${table?.id === item.id ? 'selected' : ''}`} key={item.id} onClick={() => { setTable(item); setOpen(false) }}>
                  <strong>{item.label || item.name}</strong>
                  <span>{item.zone}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {user ? (
          <div className="account-menu">
            <button className="account-button" type="button" onClick={onSignOut} title="Sign out">
              <span>{(user.displayName || user.email || 'J').charAt(0).toUpperCase()}</span>
              <b>{user.displayName || 'Account'}</b>
            </button>
          </div>
        ) : (
          <button className="account-button account-signin" type="button" onClick={onAccount}>Sign in</button>
        )}
        <button className="bag-button" type="button" onClick={onBagOpen}>Bag <span>{bagCount}</span></button>
      </div>
    </header>
  )
}
