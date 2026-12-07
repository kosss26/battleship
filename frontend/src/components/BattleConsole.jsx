import { useState } from 'react'
import BattleBoard, { LETTERS } from './BattleBoard.jsx'

export default function BattleConsole({ ownBoard, enemyBoard, moves, isMyTurn, busy, onShot }) {
  const [showFleet, setShowFleet] = useState(false)
  const last = moves.at(-1)
  const active = !showFleet && isMyTurn && !busy
  const turn = !isMyTurn ? 'Ход противника' : busy ? 'Выстрел…' : 'Ваш ход'
  return (
    <section className="naval-battle" aria-label="Морской бой">
      <header className="naval-head">
        <div><p>ОПЕРАЦИЯ · ОТКРЫТОЕ МОРЕ</p><h2>Боевой радар</h2></div>
        <span className="naval-turn" data-ready={active} role="status">{turn}</span>
      </header>
      <div className="naval-tabs" aria-label="Поля боя">
        <button type="button" aria-pressed={!showFleet} onClick={() => setShowFleet(false)}>Поле противника</button>
        <button type="button" aria-pressed={showFleet} onClick={() => setShowFleet(true)}>Мой флот</button>
      </div>
      <BattleBoard board={showFleet ? ownBoard : enemyBoard} own={showFleet}
        canShoot={active} onShot={onShot} />
      <footer className="naval-log" aria-live="polite">
        <span>РАДИОСВЯЗЬ</span>
        {last ? <strong>{['player', 'me'].includes(last.player) ? 'Вы' : 'Противник'} · {LETTERS[last.col]}{last.row + 1} · {last.sunk ? 'Потоплен' : last.hit ? 'Попадание' : 'Промах'}</strong>
          : <strong>{showFleet ? 'Здесь виден ваш флот' : 'Коснитесь клетки, чтобы выстрелить'}</strong>}
      </footer>
    </section>
  )
}
