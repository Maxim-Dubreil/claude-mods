import type { Pet } from './pet.js'

// SVG drawn as an image: no theme variables reach it, so the colors are fixed.
const FUR = '#D97757'
const PINK = '#F29C94'
const INK = '#3B2620'
const BALL = '#6A9BCC'

// One 2.4 s loop: the paw taps the ball, it rolls away (turning as it goes), slows and
// rolls back; the eyes follow it. Tail and blink run on their own clocks.
const SOURCE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 28" width="48" height="28">
<style>
.tail{transform-origin:40px 24px;animation:swish 2s ease-in-out infinite alternate}
.blink{transform-box:fill-box;transform-origin:center;animation:blink 4s infinite}
.look{animation:look 2.4s infinite}
.paw{animation:tap 2.4s infinite}
.ball{transform-box:fill-box;transform-origin:center;animation:roll 2.4s infinite}
@keyframes swish{from{transform:rotate(-12deg)}to{transform:rotate(10deg)}}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes look{0%,8%{transform:translateX(0)}45%{transform:translateX(-.8px)}92%,100%{transform:translateX(0)}}
@keyframes tap{0%{transform:translate(0,0)}4%{transform:translate(-2px,-1.5px)}8%{transform:translate(-3px,0)}16%,100%{transform:translate(0,0)}}
@keyframes roll{0%,8%{transform:translateX(0) rotate(0);animation-timing-function:ease-out}45%{transform:translateX(-9px) rotate(-172deg);animation-timing-function:ease-in-out}92%,100%{transform:translateX(0) rotate(0)}}
@media (prefers-reduced-motion:reduce){.tail,.blink,.look,.paw,.ball{animation:none}}
</style>
<g class="ball"><circle cx="16" cy="24.5" r="3" fill="${BALL}"/><path d="M13.2 24.5 Q16 21.8 18.8 24.5" stroke="#fff" stroke-width=".8" fill="none"/></g>
<path class="tail" d="M40 24 C46 24 46.5 16 43 13.5" stroke="${FUR}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<ellipse cx="34" cy="22.5" rx="7.5" ry="5" fill="${FUR}"/>
<ellipse cx="28.5" cy="26.3" rx="2" ry="1.2" fill="${FUR}"/>
<ellipse class="paw" cx="24" cy="25.4" rx="2.2" ry="1.4" fill="${FUR}"/>
<path d="M23.5 10 L24.5 2.5 L29.5 6.5 Z M32.5 6.5 L37.5 2.5 L38.5 10 Z" fill="${FUR}" stroke="${FUR}" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M25.2 8.4 L25.7 4.8 L28 6.8 Z M34 6.8 L36.3 4.8 L36.8 8.4 Z" fill="${PINK}"/>
<ellipse cx="31" cy="12" rx="8.5" ry="7" fill="${FUR}"/>
<ellipse cx="25.8" cy="14.8" rx="1.3" ry=".7" fill="${PINK}" opacity=".7"/><ellipse cx="36.2" cy="14.8" rx="1.3" ry=".7" fill="${PINK}" opacity=".7"/>
<g class="blink"><g class="look"><ellipse cx="28" cy="12.4" rx="1.5" ry="1.8" fill="${INK}"/><ellipse cx="34" cy="12.4" rx="1.5" ry="1.8" fill="${INK}"/><circle cx="28.5" cy="11.7" r=".55" fill="#fff"/><circle cx="34.5" cy="11.7" r=".55" fill="#fff"/></g></g>
<ellipse cx="31" cy="14.3" rx=".8" ry=".55" fill="${PINK}"/>
<path d="M30 15 Q30.5 15.6 31 15 Q31.5 15.6 32 15" stroke="${INK}" stroke-width=".45" fill="none" stroke-linecap="round"/>
</svg>`

/** A cute drawn cat sitting at the right of the band, playing with a ball that rolls toward the tip. */
export const cat: Pet = {
  id: 'cat',
  label: 'Chat dessiné qui joue à la balle (desktop)',
  still: 'ᓚᘏᗢ',
  svg: { source: SOURCE, width: 31, height: 18 },
}
