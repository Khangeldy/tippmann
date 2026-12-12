import assert from 'node:assert/strict'
import test from 'node:test'
import { EmojiTarget, Target } from '../target.js'

test('target becomes inactive after its configured number of hits', () => {
  const target = new Target({ x: 0, y: 0, health: 3 })

  assert.equal(target.takeDamage(100), true)
  assert.equal(target.health, 2)
  assert.equal(target.status, 'active')
  assert.equal(target.takeDamage(200), true)
  assert.equal(target.takeDamage(300), true)
  assert.equal(target.health, 0)
  assert.equal(target.status, 'inactive')
  assert.equal(target.takeDamage(400), false)
  assert.equal(target.health, 0)
})

test('target speed defaults to -60 px/s and halves after each hit', () => {
  const target = new Target({ x: 100, y: 0 })

  assert.equal(target.speed, -60)
  target.update(1000)
  assert.equal(target.x, 40)

  target.takeDamage(1000)
  assert.equal(target.speed, -30)
  target.update(1000)
  assert.equal(target.x, 10)

  target.takeDamage(2000)
  assert.equal(target.speed, -15)
})

test('target accepts a custom canvas speed', () => {
  const target = new Target({ x: 100, y: 0, speed: -48 })
  target.update(1000)

  assert.equal(target.x, 52)
  assert.equal(target.speed, -48)
})

test('inactive targets remain until their clear delay expires', () => {
  const target = new Target({
    x: 0,
    y: 0,
    health: 1,
    instantClear: false,
    clearDelay: 1500,
  })

  target.takeDamage(500)

  assert.equal(target.shouldClear(1999), false)
  assert.equal(target.shouldClear(2000), true)
})

test('instant-clear targets are removed as soon as they become inactive', () => {
  const target = new Target({
    x: 0,
    y: 0,
    health: 1,
    instantClear: true,
    clearDelay: 1500,
  })

  target.takeDamage(500)

  assert.equal(target.status, 'inactive')
  assert.equal(target.shouldClear(500), true)
})

test('health indicator appears after the first hit and changes color with health', () => {
  const target = new EmojiTarget({ x: 0, y: 0, health: 3 })
  const healthBarFills = []
  const ctx = {
    save() {},
    restore() {},
    translate() {},
    scale() {},
    beginPath() {},
    arc() {},
    moveTo() {},
    stroke() {},
    fillRect(...rect) {
      healthBarFills.push({ color: this.fillStyle, rect })
    },
    set fillStyle(color) {
      this.currentFillStyle = color
    },
    get fillStyle() {
      return this.currentFillStyle
    },
  }

  target.draw(ctx, 0)
  assert.equal(healthBarFills.length, 0)

  target.takeDamage(1)
  target.draw(ctx, 1)
  assert.equal(healthBarFills.at(-1).color, '#eab308')

  target.takeDamage(2)
  target.draw(ctx, 2)
  assert.equal(healthBarFills.at(-1).color, '#ef4444')
})

test('scales target features and health bar with a smaller target radius', () => {
  const target = new EmojiTarget({ x: 100, y: 80, radius: 30 })
  const arcRadii = []
  const healthBarHeights = []
  let scale = 1
  const ctx = {
    save() {},
    restore() {},
    translate() {},
    scale(x) {
      scale *= x
    },
    beginPath() {},
    arc(_x, _y, radius) {
      arcRadii.push(radius * scale)
    },
    moveTo() {},
    stroke() {},
    fillRect(_x, _y, _width, height) {
      healthBarHeights.push(height)
    },
    fillStyle: '',
  }

  target.takeDamage(0)
  target.draw(ctx, 0)

  assert.deepEqual(arcRadii, [30, 12, 3, 3])
  assert.deepEqual(
    healthBarHeights.map((height) => Number(height.toFixed(1))),
    [7.2, 4.8, 4.8],
  )
})
