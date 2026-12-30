import { useEffect, useState } from 'react'

const css = `
.splash-pair { transform-origin: 50% 100%; animation: wiggle 1.6s ease-in-out infinite; }
@keyframes wiggle { 0%, 100% { transform: rotate(-1deg) scale(1.02); } 50% { transform: rotate(1deg) scale(1.02); } }
.splash-blink { opacity: 0; animation: splash-blink 1.5s 0.3s infinite; }
@keyframes splash-blink { 0%, 80%, 100% { opacity: 0; } 83%, 93% { opacity: 1; } }
.splash-hello { animation: hello 0.6s 0.3s ease-out backwards; }
@keyframes hello { from { opacity: 0; transform: translateY(-12px) scale(0.9); } }
.splash-drop { transition: transform 0.8s cubic-bezier(0.5, -0.3, 0.8, 0.6), opacity 0.8s; }
.splash-gone { transform: translateY(110%); }
@media (prefers-reduced-motion: reduce) { .splash-pair, .splash-hello { animation: none; } .splash-gone { transform: none; opacity: 0; } }
`

export default function Splash({ onDone }) {
  const [falling, setFalling] = useState(false)

  useEffect(() => {
    const fall = setTimeout(() => setFalling(true), 3200)
    const done = setTimeout(onDone, 4100)
    return () => { clearTimeout(fall); clearTimeout(done) }
  }, [onDone])

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden" style={{ background: '#fdfdfd' }} onClick={onDone}>
      <style>{css}</style>
      <h1 className="splash-hello px-6 pt-[calc(env(safe-area-inset-top)+16dvh)] text-center text-4xl font-extrabold">There you are!</h1>
      <div className={'splash-drop mx-auto w-full max-w-md ' + (falling ? 'splash-gone' : '')}>
        <svg viewBox="0 0 1206 1354" preserveAspectRatio="xMidYMin slice" className="splash-pair block max-h-[70dvh] w-full" role="img" aria-label="A duck and a fox saying hello">
          <image href="/splash.webp" width="1206" height="1354" />
          <g className="splash-blink"><g transform="rotate(20 349 480)"><ellipse cx="349" cy="480" rx="42" ry="49" fill="#fdfcf8" /><path d="M317 476q32 30 64 0" fill="none" stroke="#7d5033" strokeWidth="18" strokeLinecap="round" /></g><g transform="rotate(12 663 561)"><ellipse cx="663" cy="561" rx="41" ry="49" fill="#fdfcf8" /><path d="M631 557q32 30 64 0" fill="none" stroke="#7d5033" strokeWidth="18" strokeLinecap="round" /></g><g transform="rotate(-20 680 1061)"><ellipse cx="680" cy="1061" rx="43" ry="47" fill="#fcbe83" /><path d="M648 1057q32 30 64 0" fill="none" stroke="#7d5033" strokeWidth="18" strokeLinecap="round" /></g><g transform="rotate(-20 956 967)"><ellipse cx="956" cy="967" rx="43" ry="47" fill="#fdbd7f" /><path d="M924 963q32 30 64 0" fill="none" stroke="#7d5033" strokeWidth="18" strokeLinecap="round" /></g></g>
        </svg>
      </div>
    </div>
  )
}
