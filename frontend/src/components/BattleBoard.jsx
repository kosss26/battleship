import { CELL_STATE } from '../utils/gameLogic.js'
import '../styles/naval-battle.css'

export const LETTERS = 'АБВГДЕЖЗИК'
const names = ['Вода', 'Корабль', 'Промах', 'Попадание', 'Потоплен']

function shipRuns(board, own) {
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
    ships.push({r,c,size,vertical})
  }))
  return ships
}

export default function BattleBoard({ board, own, canShoot, onShot }) {
  return (
    <div className="naval-panel">
      <div className="naval-cols" aria-hidden="true">{Array.from(LETTERS, l => <span key={l}>{l}</span>)}</div>
      <div className="naval-rows" aria-hidden="true">{board.map((_, i) => <span key={i}>{i+1}</span>)}</div>
      <div className="naval-chart" data-board={own ? 'fleet' : 'target'} aria-label={own ? 'Мой флот' : 'Поле противника'}>
        <svg className="naval-ships" viewBox="0 0 100 100" aria-hidden="true">
          {shipRuns(board, own).map(({r,c,size,vertical}) => {
            const len = size*10
            return <g key={r*10+c} transform={`translate(${c*10+5} ${r*10+5}) rotate(${vertical ? 90 : 0})`}>
              <path className="naval-hull" d={`M-4 -2.7 L${len-8} -3.2 L${len-5.8} 0 L${len-8} 3.2 L-4 2.7Z`} />
              <path className="naval-deck" d={`M-1 -1.2H${Math.max(1,len-10)}V1.2H-1Z`} />
            </g>
          })}
        </svg>
        <div className="naval-cells">{board.map((line,r) => line.map((value,c) => {
          const key = r*10+c
          const label = `${LETTERS[c]}${r+1} · ${names[value]}`
          if (own) return <span key={key} className="naval-cell" data-state={value} title={label} />
          return <button key={key} type="button" className="naval-cell" aria-label={label}
            disabled={!canShoot || value !== CELL_STATE.EMPTY} data-state={value} onClick={() => onShot(r,c)} />
        }))}</div>
      </div>
    </div>
  )
}
