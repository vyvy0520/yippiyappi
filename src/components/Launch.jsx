import { useCallback, useEffect, useState } from 'react'
import Splash from './Splash.jsx'

export default function Launch() {
  // This memory survives a refresh, but is cleared when the app is closed
  const [show, setShow] = useState(() => {
    try { return !sessionStorage.getItem('launched') } catch { return true }
  })
  useEffect(() => {
    try { sessionStorage.setItem('launched', 'yes') } catch { /* fine without it */ }
  }, [])
  const end = useCallback(() => setShow(false), [])
  return show ? <Splash onDone={end} /> : null
}
