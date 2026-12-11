import assert from 'node:assert/strict'
import test from 'node:test'
import { Ammo } from '../ammo.js'

test('ammo consumes bullets until the configured limit is reached', () => {
  const ammo = new Ammo(2)

  assert.equal(ammo.limit, 2)
  assert.equal(ammo.remaining, 2)
  assert.equal(ammo.consume(), true)
  assert.equal(ammo.consume(), true)
  assert.equal(ammo.remaining, 0)
  assert.equal(ammo.consume(), false)
  assert.equal(ammo.remaining, 0)
})

test('ammo limit must be a positive integer', () => {
  assert.throws(() => new Ammo(0), RangeError)
  assert.throws(() => new Ammo(1.5), RangeError)
})

test('ammo can be restored to its configured limit', () => {
  const ammo = new Ammo(2)
  ammo.consume()
  ammo.reset()

  assert.equal(ammo.remaining, 2)
})

test('reload replaces remaining bullets and respects its limit', () => {
  const ammo = new Ammo(100, 2)
  ammo.consume()
  ammo.consume()

  assert.equal(ammo.remaining, 98)
  assert.equal(ammo.totalLimit, 300)
  assert.equal(ammo.totalRemaining, 298)
  assert.equal(ammo.reload(), true)
  assert.equal(ammo.remaining, 100)
  assert.equal(ammo.reloadsRemaining, 1)
  assert.equal(ammo.totalRemaining, 200)
  assert.equal(ammo.reload(), true)
  assert.equal(ammo.remaining, 100)
  assert.equal(ammo.totalRemaining, 100)
  assert.equal(ammo.reload(), false)
  assert.equal(ammo.reloadsRemaining, 0)

  const fullAmmo = new Ammo(100, 2)
  fullAmmo.reload()
  fullAmmo.reload()
  assert.equal(fullAmmo.remaining, 100)
  assert.equal(fullAmmo.totalRemaining, 100)
})

test('reset restores ammo and reloads', () => {
  const ammo = new Ammo(10, 2)
  ammo.reload()
  ammo.consume()
  ammo.reset()

  assert.equal(ammo.remaining, 10)
  assert.equal(ammo.reloadsRemaining, 2)
  assert.equal(ammo.totalRemaining, 30)
})
