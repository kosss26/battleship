import { useEffect, useRef, useState } from 'react'
import BattleBoard, { LETTERS, SHIP_NAMES, shipAt, shipRuns } from './BattleBoard.jsx'
import { haptic } from '../utils/telegram.js'
import { playBattleSound, unlockBattleAudio } from '../utils/battleSound.js'

const get = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(`night-battle:${key}`) ?? JSON.stringify(fallback)) === true } catch { return fallback }
}
const save = (key, value) => {
  try { localStorage.setItem(`night-battle:${key}`, JSON.stringify(value)) } catch { /* Private browsing. */ }
}
const mine = move => move?.player === 'me' || move?.player === 'player'

export default function BattleConsole({ ownBoard, enemyBoard, moves, isMyTurn, busy, onShot }) {
  const [showFleet, setShowFleet] = useState(false)
  const [pending, setPending] = useState(null)
  const [sound, setSound] = useState(() => get('sound', false))
  const [vibration, setVibration] = useState(() => get('vibration', true))
  const latest = useRef(null)
  const last = moves.at(-1)
  const isMine = mine(last)
  const active = !showFleet && isMyTurn && !busy
  const turn = !isMyTurn ? 'Ход противника' : busy ? 'Выстрел…' : 'Ваш ход'
  const ownLeft = shipRuns(ownBoard, true).filter(ship => !ship.sunk).length
  const enemyLeft = 10 - shipRuns(enemyBoard, false).length
  const sunkShip = last?.sunk && shipAt(isMine ? enemyBoard : ownBoard, !isMine, last.row, last.col)
  const result = last?.sunk ? sunkShip ? `${SHIP_NAMES[sunkShip.size]} потоплен` : 'Корабль потоплен' : last?.hit ? 'Попадание' : 'Промах'
  const recent = last && (showFleet ? !isMine : isMine) ? last : null
  const [effect, setEffect] = useState(null)

  useEffect(() => {
    if (!last || latest.current === last) return
    latest.current = last
    setPending(null)
    setEffect(last)
    const type = last.sunk ? 'sunk' : last.hit ? 'hit' : 'miss'
    if (sound && !document.hidden) playBattleSound(type)
    if (vibration && !document.hidden) {
      if (last.sunk) haptic.success()
      else if (last.hit) haptic.medium()
      else if (mine(last)) haptic.soft()
    }
    const timer = setTimeout(() => setEffect(null), 720)
    return () => clearTimeout(timer)
    // Preferences apply to new shots only, not a result replayed by a toggle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last])

  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => setPending(null), 1200)
    return () => clearTimeout(timer)
  }, [pending])

  const shoot = (row, col) => {
    if (sound) unlockBattleAudio()
    setPending({ row, col })
    onShot(row, col)
  }
  return (
    <section className="naval-battle" aria-label="Морской бой">
      <header className="naval-head">
        <div><p>МОРСКОЙ БОЙ <b> / </b> БОЕВОЙ РАДАР</p><h2>Ночной бой</h2></div>
        <div className="naval-command">
          <span className="naval-turn" data-ready={isMyTurn && !busy} role="status">{turn}</span>
          <span className="naval-forces">Флот <b>{ownLeft}</b><i>:</i><b>{enemyLeft}</b></span>
        </div>
      </header>
      <div className="naval-tabs" aria-label="Поля боя">
        <button type="button" aria-pressed={!showFleet} onClick={() => setShowFleet(false)}>Поле противника</button>
        <button type="button" aria-pressed={showFleet} onClick={() => setShowFleet(true)}>Мой флот</button>
      </div>
      <BattleBoard board={showFleet ? ownBoard : enemyBoard} own={showFleet}
        canShoot={active} onShot={shoot} last={effect === recent ? recent : null} pending={pending}
        shotIndex={last ? `${last.player}-${last.row}-${last.col}` : ''} />
      <footer className="naval-log" aria-live="polite" data-result={last?.sunk ? 'sunk' : last?.hit ? 'hit' : last ? 'miss' : 'ready'}>
        <span>{last ? `${LETTERS[last.col]}${last.row+1}` : '10×10'}</span>
        <strong>{last ? `${!isMine ? 'Противник: ' : ''}${result}${isMine && last.hit && isMyTurn ? ' · Стреляйте ещё' : ''}`
          : showFleet ? 'Здесь виден ваш флот' : 'Коснитесь клетки, чтобы выстрелить'}</strong>
      </footer>
      <div className="naval-controls" aria-label="Эффекты боя">
        <button type="button" aria-pressed={sound} onClick={() => { if (!sound) unlockBattleAudio(); setSound(!sound); save('sound', !sound) }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h4l4-4v12l-4-4H4zM16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/></svg>Звук
        </button>
        <button type="button" aria-pressed={vibration} onClick={() => { setVibration(!vibration); save('vibration', !vibration) }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="6" width="8" height="12" rx="1.5"/><path d="m5 7-2 3 2 2-2 2 2 3m14-10 2 3-2 2 2 2-2 3"/></svg>Вибрация
        </button>
      </div>
    </section>
  )
}
