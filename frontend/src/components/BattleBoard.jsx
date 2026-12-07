import { useId } from 'react'
import { CELL_STATE } from '../utils/gameLogic.js'
import '../styles/naval-battle.css'

export const LETTERS = 'АБВГДЕЖЗИК'
export const SHIP_NAMES = ['', 'Катер', 'Эсминец', 'Крейсер', 'Линкор']
const CELL_NAMES = ['Вода', 'Корабль', 'Промах', 'Попадание', 'Потоплен']

const HULLS = [
  '',
  'M-4-1.6 -2.7-2.6 1-2.2 4.1 0 1 2.2 -2.7 2.6 -4 1.6Z',
  'M-4-2.2 -1-3.1 8-2.9 12-2.1 14.3 0 12 2.1 8 2.9 -1 3.1 -4 2.2Z',
  'M-4-2.1 -1-3.25 14-3.4 20-2.9 24.3 0 20 2.9 14 3.4 -1 3.25 -4 2.1Z',
  'M-4-2.4 -1-3.45 19-3.6 27-3.2 31-2.5 34.35 0 31 2.5 27 3.2 19 3.6 -1 3.45 -4 2.4Z',
]
const TURRETS = [[], [], [8.2], [3,15.8], [2,8,21,27.1]]

export function shipRuns(board, own) {
  const occupies = (r, c) => own
    ? [CELL_STATE.SHIP, CELL_STATE.HIT, CELL_STATE.SUNK].includes(board[r]?.[c])
    : board[r]?.[c] === CELL_STATE.SUNK
  const visited = new Set()
  const ships = []
  board.forEach((line, r) => line.forEach((_, c) => {
    if (!occupies(r,c) || visited.has(r * 10 + c)) return
    const vertical = occupies(r+1,c)
    let size = 0
    while (occupies(r + (vertical ? size : 0), c + (vertical ? 0 : size))) {
      visited.add((r + (vertical ? size : 0)) * 10 + c + (vertical ? 0 : size))
      size++
    }
    ships.push({r,c,size,vertical,sunk:board[r][c] === CELL_STATE.SUNK})
  }))
  return ships
}

export function shipAt(board, own, row, col) {
  return shipRuns(board, own).find(({ r, c, size, vertical }) => vertical
    ? c === col && row >= r && row < r + size
    : r === row && col >= c && col < c + size)
}

function Hull({ size, fill }) {
  const bridge = size === 1 ? -1.3 : size === 2 ? 1 : size === 3 ? 8 : 13
  return <>
    <path className="naval-wake" d={`M${size*10-6} 0 Q${size*4} -5 -5 -4 M${size*10-6} 0 Q${size*4} 5 -5 4`} />
    <path className="naval-hull" fill={`url(#${fill})`} d={HULLS[size]} />
    <path className="naval-deckline" d={`M-2 0H${Math.max(1,size*10-7)}`} />
    <rect className="naval-bridge" x={bridge} y={size===1?-1:-1.6} width={size===1?2:4} height={size===1?2:3.2} rx=".4" />
    {TURRETS[size]?.map(x => <g key={x} className="naval-turret">
      <rect x={x-1.3} y="-1.3" width="2.6" height="2.6" rx=".45" />
      <path d={`M${x+.4} -.45h2.3 m-2.3 .9h2.3`} />
    </g>)}
  </>
}

export default function BattleBoard({ board, own, canShoot, onShot, last, pending, shotIndex }) {
  const id = useId()
  const seaId = `${id}-sea`, hullId = `${id}-hull`
  const shapes = shipRuns(board, own)
  return (
    <div className="naval-panel">
      <div className="naval-cols" aria-hidden="true">{Array.from(LETTERS, l => <span key={l}>{l}</span>)}</div>
      <div className="naval-rows" aria-hidden="true">{board.map((_, i) => <span key={i}>{i+1}</span>)}</div>
      <div className="naval-chart" data-board={own ? 'fleet' : 'target'} aria-label={own ? 'Мой флот' : 'Поле противника'}>
        <svg className="naval-sea" viewBox="0 0 100 100" aria-hidden="true">
          <defs><pattern id={seaId} width="26" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-16)">
            <path d="M-1 2c5-1.5 9 2 15 .2s9-2 14-.1M3 9c5-1 7 1.2 10 .2m5-2c2-.6 4-.5 7 .3" />
          </pattern></defs>
          <rect width="100" height="100" fill={`url(#${seaId})`} />
          <circle cx="50" cy="50" r="13" /><circle cx="50" cy="50" r="26" /><circle cx="50" cy="50" r="39" /><circle cx="50" cy="50" r="49" />
        </svg>
        <svg className="naval-ships" viewBox="0 0 100 100" aria-hidden="true">
          <defs><linearGradient id={hullId} x1="0%" y1="0%" x2="0%" y2="100%"><stop stopColor="#74939b"/><stop offset=".47" stopColor="#496575"/><stop offset=".53" stopColor="#344c60"/><stop offset="1" stopColor="#1c3243"/></linearGradient></defs>
          {shapes.map(({r,c,size,vertical,sunk}) => (
            <g key={r*10+c} data-sunk={sunk} data-size={size} transform={`translate(${c*10+5} ${r*10+5}) rotate(${vertical ? 90 : 0})`}>
              <Hull size={size} fill={hullId}/>
            </g>
          ))}
        </svg>
        <div className="naval-cells">{board.map((line,r) => line.map((value,c) => {
          const key = r*10+c
          const label = `${LETTERS[c]}${r+1} · ${CELL_NAMES[value]}`
          const fx = last?.row === r && last?.col === c ? <i key={shotIndex} aria-hidden="true" className="naval-fx" data-effect={last.sunk ? 'sunk' : last.hit ? 'hit' : 'miss'}/> : null
          if (own) return <span key={key} className="naval-cell" data-state={value} title={label}>{fx}</span>
          return <button key={key} type="button" className="naval-cell" aria-label={label}
            disabled={!canShoot || value !== CELL_STATE.EMPTY} data-state={value}
            data-target={pending?.row === r && pending?.col === c}
            onClick={() => onShot(r,c)}>{fx}</button>
        }))}</div>
      </div>
    </div>
  )
}
