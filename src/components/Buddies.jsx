// Your own illustration, cut into layers and gently animated
const css = `
.mascot g { transform-box: fill-box; transform-origin: 50% 100%; }
.duck { animation: breathe 4.2s ease-in-out infinite; }
.fox { animation: breathe 3.6s ease-in-out -1s infinite; }
@keyframes breathe { 50% { transform: translateY(-7px) scale(1.008, 1.018); } }
.mascot .blink { opacity: 0; animation: blink 5s infinite; }
.fox .blink { animation-delay: 1.7s; }
@keyframes blink { 0%, 95%, 100% { opacity: 0; } 96%, 98% { opacity: 1; } }
.sway { animation: sway 4s ease-in-out infinite; }
@keyframes sway { 50% { transform: translate(5px, -9px) rotate(4deg); } }
.mascot .twinkle { transform-origin: center; animation: twinkle 2.8s ease-in-out infinite; }
@keyframes twinkle { 50% { opacity: 0.4; transform: scale(0.75); } }
.fall { opacity: 0; animation: fall 9s linear infinite; }
@keyframes fall { 10%, 75% { opacity: 1; } 100% { opacity: 0; transform: translate(50px, 760px) rotate(160deg); } }
@media (prefers-reduced-motion: reduce) { .mascot g { animation: none !important; } }
`

export default function Buddies() {
  return (
    <svg viewBox="0 80 1402 990" className="mascot mx-auto h-full w-full" role="img" aria-label="A duck and a fox sitting on the grass">
      <style>{css}</style>
      <image href="/mascot/base.webp" x="43" y="659" width="1320" height="374" />
      <g className="duck"><image href="/mascot/duck.webp" x="177" y="129" width="611" height="740" /><g className="blink"><ellipse cx="469" cy="456" rx="30" ry="36" fill="#fefdfa" /><path d="M445 456q24 18 48 0" fill="none" stroke="#7d4f2a" strokeWidth="10" strokeLinecap="round" /></g><g className="blink"><ellipse cx="657" cy="437" rx="30" ry="36" fill="#fefdfa" /><path d="M633 437q24 18 48 0" fill="none" stroke="#7d4f2a" strokeWidth="10" strokeLinecap="round" /></g></g>
      <g className="fox"><image href="/mascot/fox.webp" x="675" y="371" width="585" height="531" /><g className="blink"><ellipse cx="853" cy="591" rx="30" ry="36" fill="#febc69" /><path d="M829 591q24 18 48 0" fill="none" stroke="#7d4f2a" strokeWidth="10" strokeLinecap="round" /></g><g className="blink"><ellipse cx="995" cy="602" rx="30" ry="36" fill="#febd6a" /><path d="M971 602q24 18 48 0" fill="none" stroke="#7d4f2a" strokeWidth="10" strokeLinecap="round" /></g></g>
      <g className="twinkle"><image href="/mascot/d0.webp" x="754" y="192" width="83" height="99" /></g>
      <g className="sway"><image href="/mascot/d1.webp" x="188" y="230" width="90" height="105" /></g>
      <g className="sway"><image href="/mascot/d2.webp" x="242" y="243" width="70" height="84" /></g>
      <g className="twinkle"><image href="/mascot/d3.webp" x="1028" y="256" width="55" height="61" /></g>
      <g className="sway"><image href="/mascot/d4.webp" x="859" y="271" width="110" height="105" /></g>
      <g className="sway"><image href="/mascot/d5.webp" x="1004" y="338" width="173" height="35" /></g>
      <g className="sway"><image href="/mascot/d6.webp" x="1180" y="379" width="23" height="36" /></g>
      <g className="sway"><image href="/mascot/d7.webp" x="111" y="395" width="107" height="76" /></g>
      <g className="sway"><image href="/mascot/d8.webp" x="1191" y="427" width="104" height="84" /></g>
      <g className="sway"><image href="/mascot/d9.webp" x="1260" y="525" width="29" height="29" /></g>
      <g className="twinkle"><image href="/mascot/d10.webp" x="111" y="547" width="57" height="65" /></g>
      <g className="fall" style={{ animationDelay: "0s" }}><image href="/mascot/d4.webp" x="150" y="60" width="66" height="63" /></g>
      <g className="fall" style={{ animationDelay: "-3s" }}><image href="/mascot/d4.webp" x="700" y="60" width="66" height="63" /></g>
      <g className="fall" style={{ animationDelay: "-6s" }}><image href="/mascot/d4.webp" x="1180" y="60" width="66" height="63" /></g>
    </svg>
  )
}
