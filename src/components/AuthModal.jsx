import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../firebase'

export default function AuthModal({ open, onClose, user, onAuthenticated, message }) {
  const [mode, setMode] = useState('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    setError('')
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [open, onClose])

  const submit = async (event) => {
    event.preventDefault()
    if (!isFirebaseConfigured) {
      setError('Firebase authentication is not configured yet. Add the real VITE_FIREBASE_API_KEY in .env.')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (mode === 'signup') {
        const credential = await createUserWithEmailAndPassword(auth, email, password)
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() })
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
      onClose()
      onAuthenticated?.()
    } catch (requestError) {
      setError(requestError?.message?.replace('Firebase:', '').trim() || 'Unable to continue. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured) {
      setError('Firebase authentication is not configured yet. Add the real VITE_FIREBASE_API_KEY in .env.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await signInWithPopup(auth, new GoogleAuthProvider())
      onClose()
      onAuthenticated?.()
    } catch (requestError) {
      setError(requestError?.message?.replace('Firebase:', '').trim() || 'Google sign-in could not be completed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="auth-shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div className="auth-modal" role="dialog" aria-modal="true" aria-label={mode === 'signin' ? 'Sign in' : 'Create account'} initial={{ opacity: 0, y: 22, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: .98 }} transition={{ duration: .28 }} onMouseDown={(event) => event.stopPropagation()}>
            <button className="auth-close" type="button" aria-label="Close" onClick={onClose}>×</button>
            <span className="auth-mark">J</span>
            <p className="auth-kicker">JUNIPER CAFE</p>
            <h2>{mode === 'signin' ? 'Welcome back.' : 'Join the Juniper table.'}</h2>
            <p className="auth-intro">{mode === 'signin' ? 'Sign in to keep your coffee moments close.' : 'Create an account for a more personal cafe experience.'}</p>
            {message && <p className="auth-required-message">{message}</p>}

            <button className="google-auth" type="button" onClick={signInWithGoogle} disabled={busy}>
              <span aria-hidden="true">G</span> Continue with Google
            </button>
            <div className="auth-divider"><span>or continue with email</span></div>

            <form onSubmit={submit}>
              {mode === 'signup' && (
                <label><span>Name</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" autoComplete="name" /></label>
              )}
              <label><span>Email</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
              <label><span>Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required /></label>
              {error && <p className="auth-error">{error}</p>}
              <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
            </form>
            <p className="auth-switch">{mode === 'signin' ? 'New to Juniper?' : 'Already have an account?'} <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError('') }}>{mode === 'signin' ? 'Create account' : 'Sign in'}</button></p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
