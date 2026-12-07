import { useState, useEffect, useRef } from 'react'
import BattleConsole from './BattleConsole.jsx'
import { CELL_STATE, makeShot, isGameOver, generateRandomBoard, BOARD_SIZE } from '../utils/gameLogic.js'
import { BattleshipAI } from '../utils/ai.js'
import { haptic } from '../utils/telegram.js'

function BattlePhase({ playerBoard, onGameEnd, aiDifficulty = 'easy' }) {
  const [playerBattleBoard, setPlayerBattleBoard] = useState(() => 
    playerBoard.map(row => [...row])
  )
  const [enemyBattleBoard, setEnemyBattleBoard] = useState(() => 
    Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(CELL_STATE.EMPTY))
  )
  const [currentTurn, setCurrentTurn] = useState('player')
  const [gameStatus, setGameStatus] = useState('playing')
  const [moveHistory, setMoveHistory] = useState([])
  const [ai] = useState(() => new BattleshipAI(aiDifficulty))
  const [aiBoard, setAiBoard] = useState(() => generateRandomBoard())
  const [isProcessing, setIsProcessing] = useState(false)
  const shotLock = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const unlock = () => {
    shotLock.current = false
    setIsProcessing(false)
  }

  // Добавление хода в историю
  const addMoveToHistory = (player, row, col, hit, sunk) => {
    setMoveHistory(prev => {
      const newHistory = [...prev, { player, row, col, hit, sunk, time: Date.now() }]
      return newHistory.slice(-10)
    })
  }

  // Обработка хода игрока
  const handlePlayerShot = async (row, col) => {
    if (currentTurn !== 'player' || gameStatus !== 'playing' || shotLock.current) return
    if (enemyBattleBoard[row][col] !== CELL_STATE.EMPTY) return

    shotLock.current = true
    setIsProcessing(true)
    haptic.light()

    // Анимация выстрела (задержка для реализма)
    await new Promise(resolve => setTimeout(resolve, 300))

    if (!mounted.current) return
    const result = makeShot(aiBoard, row, col)
    const newEnemyBoard = enemyBattleBoard.map(r => [...r])
    newEnemyBoard[row][col] = result.hit ? CELL_STATE.HIT : CELL_STATE.MISS

    if (result.sunk) {
      // Only reveal newly sunk cells that were already hit or are the current target.
      result.board.forEach((line, r) => line.forEach((cell, c) => {
        if (cell === CELL_STATE.SUNK && newEnemyBoard[r][c] === CELL_STATE.HIT) newEnemyBoard[r][c] = CELL_STATE.SUNK
      }))
    }
    setEnemyBattleBoard(newEnemyBoard)
    setAiBoard(result.board)
    addMoveToHistory('player', row, col, result.hit, result.sunk)

    if (result.hit) {
        haptic.success()
    } else {
        haptic.soft()
    }

    if (isGameOver(result.board)) {
      setGameStatus('playerWon')
      haptic.success()
      onGameEnd({ winner: 'player', playerBoard: playerBattleBoard, enemyBoard: newEnemyBoard })
      unlock()
      return
    }

    if (result.hit) {
      unlock()
      return
    }

    setCurrentTurn('ai')
    await ai.think()
    await handleAIShot(playerBattleBoard, newEnemyBoard)
  }

  // Обработка хода AI
  const handleAIShot = async (initialBoard, visibleEnemy) => {
    let board = initialBoard
    while (mounted.current) {
      const move = ai.getNextMove(board)
      await new Promise(resolve => setTimeout(resolve, 500))
      if (!mounted.current) return
      const result = makeShot(board, move.row, move.col)
      board = result.board
      setPlayerBattleBoard(board)
      ai.processShotResult(move.row, move.col, result.hit, result.sunk)
      addMoveToHistory('ai', move.row, move.col, result.hit, result.sunk)
      if (result.hit) haptic.warning()

      if (isGameOver(board)) {
        setGameStatus('playerLost')
        haptic.error()
        onGameEnd({ winner: 'ai', playerBoard: board, enemyBoard: visibleEnemy })
        unlock()
        return
      }
      if (!result.hit) break
      await ai.think()
    }
    if (!mounted.current) return
    setCurrentTurn('player')
    unlock()
  }

  return <BattleConsole ownBoard={playerBattleBoard} enemyBoard={enemyBattleBoard} moves={moveHistory}
    isMyTurn={currentTurn === 'player' && gameStatus === 'playing'} busy={isProcessing} onShot={handlePlayerShot} />
}

export default BattlePhase
