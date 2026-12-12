const DEFAULT_HEALTH = 3
const DEFAULT_CLEAR_DELAY = 1500
const HIT_FEEDBACK_DURATION = 250

export class Target {
  constructor({
    x,
    y,
    radius = 50,
    health = DEFAULT_HEALTH,
    instantClear = false,
    clearDelay = DEFAULT_CLEAR_DELAY,
    speed = -60,
  }) {
    if (!Number.isInteger(health) || health < 1) {
      throw new RangeError('Target health must be a positive integer.')
    }
    if (!Number.isFinite(clearDelay) || clearDelay < 0) {
      throw new RangeError('Target clearDelay must be a non-negative number.')
    }
    if (!Number.isFinite(speed)) {
      throw new RangeError('Target speed must be a finite number.')
    }

    this.x = x
    this.y = y
    this.radius = radius
    this.health = health
    this.maxHealth = health
    this.instantClear = instantClear
    this.clearDelay = clearDelay
    this.speed = speed
    this.status = 'active'
    this.lastHitAt = null
    this.inactiveAt = null
  }

  update(deltaMs) {
    if (this.status === 'active') {
      this.x += (this.speed * deltaMs) / 1000
    }
  }

  takeDamage(now = performance.now()) {
    if (this.status !== 'active') return false

    this.speed /= 2
    this.health -= 1
    this.lastHitAt = now

    if (this.health === 0) {
      this.status = 'inactive'
      this.inactiveAt = now
    }

    return true
  }

  shouldClear(now = performance.now()) {
    return (
      this.status === 'inactive' &&
      (this.instantClear || now - this.inactiveAt >= this.clearDelay)
    )
  }

  draw() {
    throw new Error('Target subclasses must implement draw().')
  }
}

function drawHealthIndicator(ctx, target) {
  if (target.lastHitAt === null) return

  const { x, y, radius, health, maxHealth } = target
  const scale = radius / 50
  const barWidth = radius * 2
  const barHeight = 8 * scale
  const border = 2 * scale
  const barX = x - radius
  const barY = y - radius - 16 * scale
  const healthRatio = health / maxHealth
  const healthColor =
    health === maxHealth
      ? '#22c55e'
      : health > 1
        ? '#eab308'
        : '#ef4444'

  ctx.fillStyle = '#111827'
  ctx.fillRect(
    barX - border,
    barY - border,
    barWidth + border * 2,
    barHeight + border * 2,
  )
  ctx.fillStyle = '#374151'
  ctx.fillRect(barX, barY, barWidth, barHeight)
  ctx.fillStyle = healthColor
  ctx.fillRect(barX, barY, barWidth * healthRatio, barHeight)
}

export class EmojiTarget extends Target {
  draw(ctx, now = performance.now()) {
    if (this.shouldClear(now)) return

    const isSad =
      this.status === 'inactive' ||
      (this.lastHitAt !== null && now - this.lastHitAt < HIT_FEEDBACK_DURATION)
    const { x, y, radius } = this

    ctx.save()
    ctx.translate(x, y)
    ctx.scale(radius / 50, radius / 50)
    ctx.beginPath()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 3
    ctx.arc(0, 0, 50, 0, Math.PI * 2, true)

    if (isSad) {
      ctx.moveTo(20, 25)
      ctx.arc(0, 25, 20, 0, Math.PI, true)
    } else {
      ctx.moveTo(35, 0)
      ctx.arc(0, 0, 35, 0, Math.PI, false)
    }

    ctx.moveTo(-10, -10)
    ctx.arc(-15, -10, 5, 0, Math.PI * 2, true)
    ctx.moveTo(20, -10)
    ctx.arc(15, -10, 5, 0, Math.PI * 2, true)
    ctx.stroke()
    ctx.restore()

    drawHealthIndicator(ctx, this)
  }
}
