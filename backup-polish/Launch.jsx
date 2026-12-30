import { useCallback, useState } from 'react'
import Splash from './Splash.jsx'

export default function Launch() {
  const [show, setShow] = useState(true)
  const end = useCallback(() => setShow(false), [])
  return show ? <Splash onDone={end} /> : null
}
