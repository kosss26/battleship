import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'
import { io as connect } from 'socket.io-client'
import { validFleet } from '../utils/fleet.js'
import { sessionSecret } from '../utils/session.js'
import { initGameSocket } from '../socket/gameSocket.js'
import { generateRandomBoard } from '../../frontend/src/utils/gameLogic.js'

test('original random placement produces a valid fleet', () => {
  for (let n = 0; n < 100; n++) assert.equal(validFleet(generateRandomBoard()), true)
  assert.equal(validFleet(Array.from({ length: 10 }, () => Array(10).fill(0))), false)
})

test('two confirmed local players can match, place fleets, shoot and finish', async t => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  const server = createServer()
  const io = new Server(server)
  initGameSocket(io)
  const clients = []
  t.after(async () => {
    clients.forEach(socket => socket.disconnect())
    await io.close()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = `http://127.0.0.1:${server.address().port}`
  const createPlayer = (id) => {
    const token = jwt.sign({ userId: id, telegramId: id + 100 }, sessionSecret(), { expiresIn: '1m' })
    const s = connect(url, { auth: { token }, transports: ['websocket'], reconnection: false })
    clients.push(s)
    return s
  }
  const receive = (socket, event) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.off(event, handler); reject(Error(event)) }, 2500)
    function handler(data) { clearTimeout(timer); resolve(data) }
    socket.once(event, handler)
  })
  const a = createPlayer(1), b = createPlayer(2)
  await Promise.all([receive(a,'connect'), receive(b,'connect')])
  const waiting = receive(a,'game:searching')
  a.emit('game:search', { rating: 1000 })
  await waiting
  const finding = Promise.all([receive(a,'game:found'), receive(b,'game:found')])
  b.emit('game:search', { rating: 1000 })
  const [matchA, matchB] = await finding
  assert.equal(matchA.gameId, matchB.gameId)
  const starting = Promise.all([receive(a,'game:started'), receive(b,'game:started')])
  const fleet = generateRandomBoard()
  a.emit('game:placement-ready', { board: generateRandomBoard() })
  b.emit('game:placement-ready', { board: fleet })
  const [startedA, startedB] = await starting
  assert.equal(startedA.isYourTurn, true)
  assert.equal(startedB.isYourTurn, false)
  const water = fleet.flat().indexOf(0)
  const next = Promise.all([receive(a,'game:move:result'), receive(b,'game:move:received'), receive(b,'game:turn:changed')])
  a.emit('game:move', { row: Math.floor(water / 10), col: water % 10 })
  const [first, second, turn] = await next
  assert.equal(first.hit, false)
  assert.equal(second.hit, false)
  assert.equal(turn.isYourTurn, true)
  const ending = Promise.all([receive(a,'game:finished'), receive(b,'game:finished')])
  a.emit('game:leave')
  const [finishedA, finishedB] = await ending
  assert.equal(finishedA.isWinner, false)
  assert.equal(finishedB.isWinner, true)
})
