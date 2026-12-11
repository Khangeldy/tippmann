const TARGETS_PER_ROUND = 33
const MIN_SPAWN_DELAY = 900
const MAX_SPAWN_DELAY = 1700
const RETRY_DELAY = 250
const STACK_CHANCE = 0.25
const MAX_OVERLAPPING_TARGETS = 3
const POSITION_ATTEMPTS = 24

export class TargetSpawner {
  #random
  #spawnedCount
  #nextSpawnAt

  constructor({ random = Math.random } = {}) {
    if (typeof random !== 'function') {
      throw new TypeError('TargetSpawner random source must be a function.')
    }

    this.#random = random
    this.reset(0)
  }

  get spawnedCount() {
    return this.#spawnedCount
  }

  get isComplete() {
    return this.#spawnedCount === TARGETS_PER_ROUND
  }

  reset(now = performance.now()) {
    if (!Number.isFinite(now)) {
      throw new TypeError('TargetSpawner reset time must be finite.')
    }

    this.#spawnedCount = 0
    this.#nextSpawnAt = now
  }

  spawnIfDue(now, { targets, width, height, radius }) {
    if (this.isComplete || now < this.#nextSpawnAt) return null

    const position = this.#findPosition({ targets, width, height, radius })
    if (!position) {
      this.#nextSpawnAt = now + RETRY_DELAY
      return null
    }

    this.#spawnedCount += 1
    this.#nextSpawnAt =
      now + MIN_SPAWN_DELAY + this.#random() * (MAX_SPAWN_DELAY - MIN_SPAWN_DELAY)

    return { ...position, radius }
  }

  #findPosition({ targets, width, height, radius }) {
    const minX = width + radius + 1
    const maxX = width + radius * 2
    const minY = radius + 24
    const maxY = height - radius - 24
    const randomY = () =>
      maxY > minY
        ? minY + this.#random() * (maxY - minY)
        : height / 2
    const canPlace = (x, y) => {
      if (x - radius <= width) return false

      const overlapCount = targets.reduce((count, target) => {
        const distance = Math.hypot(target.x - x, target.y - y)
        return distance < target.radius + radius ? count + 1 : count
      }, 0)

      return overlapCount < MAX_OVERLAPPING_TARGETS
    }

    if (targets.length && this.#random() < STACK_CHANCE) {
      const activeTargets = targets.filter((target) => target.status === 'active')

      for (let attempt = 0; attempt < POSITION_ATTEMPTS; attempt += 1) {
        if (activeTargets.length === 0) break

        const anchor =
          activeTargets[Math.floor(this.#random() * activeTargets.length)]
        const x = anchor.x + (this.#random() * 0.6 - 0.3) * radius
        const y = Math.max(
          minY,
          Math.min(maxY, anchor.y + (this.#random() * 0.6 - 0.3) * radius),
        )

        if (canPlace(x, y)) return { x, y }
      }
    }

    for (let attempt = 0; attempt < POSITION_ATTEMPTS; attempt += 1) {
      const x = minX + this.#random() * (maxX - minX)
      const y = randomY()

      if (canPlace(x, y)) return { x, y }
    }

    return null
  }
}
