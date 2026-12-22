import { useState } from 'react'
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => { try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : initialValue } catch { return initialValue } })
  const setStored = (next) => setValue((current) => { const resolved = typeof next === 'function' ? next(current) : next; try { localStorage.setItem(key, JSON.stringify(resolved)) } catch { /* storage unavailable */ } return resolved })
  return [value, setStored]
}
