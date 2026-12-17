import { describeShip } from '../i18n/en.plan'
import type { Need, Size } from './rules'

interface Props {
  size: Size
  needs: Need[]
  launching: boolean
}

const HULL = 'M200 22c16 36 58 68 58 122 0 46-26 76-58 76s-58-30-58-76c0-54 42-86 58-122z'
const SCALE: Record<Size, number> = { few: 0.74, editorial: 1, platform: 1 }
const STARS = [
  [30, 40],
  [78, 128],
  [112, 24],
  [290, 34],
  [318, 84],
  [376, 150],
  [24, 190],
  [326, 196],
]

export default function Ship({ size, needs, launching }: Props) {
  const part = (need: Need) => ({
    'data-part': need,
    className: needs.includes(need) ? 'part on' : 'part',
  })

  return (
    <svg className="ship" viewBox="0 0 400 290" role="img" aria-label={describeShip(size, needs)}>
      <clipPath id="hull">
        <path d={HULL} />
      </clipPath>
      <g className="ship-stars">
        {STARS.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={x % 4 ? 1.6 : 2.4} />
        ))}
      </g>
      <circle className="ship-moon" cx="354" cy="46" r="20" />
      <ellipse className="ship-hill-far" cx="200" cy="312" rx="290" ry="76" />

      <g className={launching ? 'ship-launching' : undefined}>
        <g
          style={{ transform: `scale(${SCALE[size]})`, transformOrigin: '200px 252px' }}
          className="ship-size"
        >
          <g {...part('headless')}>
            <path d="M150 88C128 70 116 66 104 66" fill="none" className="ship-dash" />
            <path d="M84 34c7 12 18 20 18 36 0 13-8 21-18 21s-18-8-18-21c0-16 11-24 18-36z" fill="#ff7a2f" />
            <circle cx="84" cy="68" r="7.500" fill="#fff" />
          </g>
          <g {...part('integrations')}>
            <path d="M140 118h120" stroke="#14234b" strokeWidth="5" />
            <path d="M84 100h56v36H84zM260 100h56v36h-56z" fill="#0b5cad" stroke="#14234b" strokeWidth="2" />
            <path
              d="M102.700 100v36M121.300 100v36M278.700 100v36M297.300 100v36M84 118h56M260 118h56"
              stroke="#9ccbfa"
              strokeWidth="2"
            />
          </g>
          <g className={size === 'platform' ? 'part on' : 'part'}>
            <path
              d="M122 152c5 14 16 24 16 44 0 18-7 30-16 30s-16-12-16-30c0-20 11-30 16-44z"
              fill="#d5e5f7"
            />
            <path
              d="M278 152c5 14 16 24 16 44 0 18-7 30-16 30s-16-12-16-30c0-20 11-30 16-44z"
              fill="#b9d0ec"
            />
            <path d="M113 226h18l-9 22zM269 226h18l-9 22z" fill="#ffc93c" />
          </g>

          <g className={needs.includes('ai') ? 'part on' : 'part'}>
            <path d="M58 146a142 13 0 0 1 284 0" fill="none" className="ship-dash" />
          </g>
          <path d="M160 188l-32 54 46-14zM240 188l32 54-46-14z" fill="#ff7a2f" />
          <g className="ship-flame">
            <path d="M181 218h38l-19 40z" fill="#ffc93c" />
            <path d="M189 218h22l-11 24z" fill="#ff7a2f" />
          </g>
          <path d={HULL} fill="#fff" />
          <g clipPath="url(#hull)">
            <g {...part('visual')}>
              <path d="M130 96l140-44v34l-140 44z" fill="#ffc93c" />
              <path d="M130 196l140-44v28l-140 44z" fill="#ff7a2f" />
              <circle cx="168" cy="160" r="9" fill="#8cc4ff" />
            </g>
            <path d="M200 0h80v240h-80z" fill="#14234b" opacity=".13" />
          </g>
          <circle cx="200" cy="122" r="23" fill="#14234b" />
          <circle cx="200" cy="122" r="16" fill="#7cc4ff" />
          <path
            d="M190 116a12 12 0 0 1 9-6"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />

          <g {...part('languages')}>
            <path d="M176 76V36M224 76V36" stroke="#5f78ad" strokeWidth="3" strokeLinecap="round" />
            <path d="M175 36h-32l8 8-8 8h32z" fill="#0b5cad" />
            <path d="M225 36h32l-8 8 8 8h-32z" fill="#ff7a2f" />
          </g>
          <g {...part('review')}>
            <rect x="164" y="168" width="72" height="16" rx="8" fill="#14234b" />
            <circle cx="180" cy="176" r="4" fill="#ff7a2f" />
            <circle cx="200" cy="176" r="4" fill="#ffc93c" />
            <circle cx="220" cy="176" r="4" fill="#7ee0a8" />
          </g>
          <g {...part('shop')}>
            <path d="M258 205c18 0 30 6 42 14" fill="none" className="ship-dash" />
            <path d="M296 216h50v36h-50z" fill="#b9793f" />
            <path d="M296 216h50v9h-50z" fill="#8d5524" />
            <path d="M315 216h12v16l-6-4-6 4z" fill="#ffc93c" />
          </g>
          <g {...part('ai')}>
            <path d="M58 146a142 13 0 0 0 284 0" fill="none" className="ship-dash" />
            <g className="ship-companion">
              <path d="M342 130v-9" stroke="#5f78ad" strokeWidth="2.500" />
              <circle cx="342" cy="119" r="3" fill="#ff7a2f" />
              <circle cx="342" cy="146" r="16" fill="#ffc93c" />
              <rect x="331" y="139" width="22" height="11" rx="5.500" fill="#14234b" />
              <circle cx="337.500" cy="144.500" r="2.200" fill="#fff" />
              <circle cx="346.500" cy="144.500" r="2.200" fill="#fff" />
            </g>
          </g>
        </g>
      </g>
      <ellipse className="ship-hill" cx="200" cy="342" rx="330" ry="84" />
    </svg>
  )
}
