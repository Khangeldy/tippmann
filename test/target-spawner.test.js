import assert from 'node:assert/strict'
import test from 'node:test'
import { TargetSpawner } from '../target-spawner.js'

const field = (targets = []) => ({
  targets,
  width: 1000,
  height: 600,
  radius: 50,
})

function seededRandom(seed = 1) {
  let state = seed

  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

test('spawner emits one target immediately, then waits a random interval', () => {
  const spawner = new TargetSpawner({ random: () => 0.5 })
  spawner.reset(0)

  const first = spawner.spawnIfDue(0, field())
  assert.ok(first)
  assert.equal(spawner.spawnedCount, 1)
  assert.equal(spawner.spawnIfDue(0, field([first])), null)
  assert.equal(spawner.spawnIfDue(1299, field([first])), null)

  const second = spawner.spawnIfDue(1300, field([first]))
  assert.ok(second)
  assert.equal(spawner.spawnedCount, 2)
})

test('spawns begin fully outside the browser right edge', () => {
  const spawner = new TargetSpawner({ random: () => 0.999 })
  const spawn = spawner.spawnIfDue(0, field())

  assert.ok(spawn)
  assert.ok(spawn.x - spawn.radius > field().width)
})

test('overlapping targets are limited to groups of three', () => {
  const spawner = new TargetSpawner({ random: () => 0 })
  const targets = []
  spawner.reset(0)

  for (let index = 0; index < 4; index += 1) {
    const spawn = spawner.spawnIfDue(index * 900, field(targets))
    if (spawn) targets.push({ ...spawn, status: 'active' })
  }

  assert.equal(spawner.spawnedCount, 3)
  assert.equal(targets.length, 3)
})

test('spawner marks the finite 33-target round complete', () => {
  const spawner = new TargetSpawner({ random: seededRandom() })
  const targets = []
  spawner.reset(0)
  let now = 0
  let lastUpdate = 0

  for (let index = 0; index < 33; index += 1) {
    let spawn = null
    let attempts = 0
    while (!spawn && attempts < 1000) {
      const elapsed = now - lastUpdate
      targets.forEach((target) => {
        target.x -= (60 * elapsed) / 1000
      })
      lastUpdate = now
      spawn = spawner.spawnIfDue(now, {
        targets,
        width: 1600,
        height: 900,
        radius: 50,
      })
      if (!spawn) {
        now += 250
        attempts += 1
      }
    }

    assert.ok(spawn)
    targets.push({ ...spawn, status: 'active' })
    now += 900
  }

  assert.equal(spawner.spawnedCount, 33)
  assert.equal(spawner.isComplete, true)
  assert.equal(spawner.spawnIfDue(now + 40000, field(targets)), null)
})
