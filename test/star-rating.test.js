import assert from 'node:assert/strict'
import test from 'node:test'
import { getStarsForAmmo } from '../star-rating.js'

test('awards 3 stars with at least 150 bullets remaining', () => {
  assert.equal(getStarsForAmmo(150), 3)
  assert.equal(getStarsForAmmo(300), 3)
})

test('awards 2 stars with 11 to 149 bullets remaining', () => {
  assert.equal(getStarsForAmmo(11), 2)
  assert.equal(getStarsForAmmo(149), 2)
})

test('awards 1 star with at most 10 bullets remaining', () => {
  assert.equal(getStarsForAmmo(0), 1)
  assert.equal(getStarsForAmmo(10), 1)
})
