import { Gun } from './gun.js'
import { EmojiTarget } from './target.js'
import { TargetSpawner } from './target-spawner.js'
import { playOkLetsGoSound, playReloadSound } from './audio.js'
import { getStarsForAmmo } from './star-rating.js'
import gunPng from './public/ibBtxOym_o.png'

const FRAME_INTERVAL = 1000 / 60
const TARGET_HEALTH = 3
const TARGET_RADIUS = 50
const MOBILE_TARGET_RADIUS = 30
const TARGET_CLEAR_DELAY = 1500
const BULLET_LIMIT = 100
const RELOAD_LIMIT = 2
const TARGET_SPEEDS = [-66, -62, -58, -54]
const DEFAULT_GAME_LABELS = {
  ammo: 'Ammo',
  fire: 'Fire',
  reload: 'Reload ammo',
  reloadRemaining: 'reload remaining',
  reloadsRemaining: 'reloads remaining',
  allTargetsCleared: 'All targets cleared!',
  targetEscaped: 'A target reached the edge!',
  starRating: (count) => `${count} out of 3 stars`,
  restart: 'Restart',
}

function segmentCircleIntersection(start, end, target) {
  const deltaX = end.x - start.x
  const deltaY = end.y - start.y
  const offsetX = start.x - target.x
  const offsetY = start.y - target.y
  const a = deltaX * deltaX + deltaY * deltaY
  const c = offsetX * offsetX + offsetY * offsetY - target.radius ** 2

  if (c <= 0) return 0
  if (a === 0) return null

  const b = 2 * (offsetX * deltaX + offsetY * deltaY)
  const discriminant = b * b - 4 * a * c
  if (discriminant < 0) return null

  const intersection = (-b - Math.sqrt(discriminant)) / (2 * a)
  return intersection >= 0 && intersection <= 1 ? intersection : null
}

export class Scene {
  #canvas
  #ctx
  #width
  #height
  #gun
  #targets
  #targetSpawner
  #lastFrameTime
  #running
  #gameUi
  #ammoCounter
  #fireButton
  #reloadButton
  #gameOverDialog
  #gameOverTitle
  #gameOverStars
  #restartButton
  #ammoRemaining
  #labels
  #touchControls
  #devicePixelRatio
  #handleResize = () => {
    const width = window.innerWidth
    const height = window.innerHeight
    const devicePixelRatio = window.devicePixelRatio || 1
    const scaleX = width / this.#width
    const scaleY = height / this.#height

    if (
      width === this.#width &&
      height === this.#height &&
      devicePixelRatio === this.#devicePixelRatio
    ) {
      return
    }

    this.#width = width
    this.#height = height
    this.#devicePixelRatio = devicePixelRatio
    this.#canvas.width = Math.round(width * devicePixelRatio)
    this.#canvas.height = Math.round(height * devicePixelRatio)
    this.#ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
    this.#ctx.imageSmoothingEnabled = false
    this.#gun.resize(scaleX, scaleY, width, height)
    this.#targets.forEach((target) => {
      target.x *= scaleX
      target.y *= scaleY
    })
  }

  constructor(canvas, labels = DEFAULT_GAME_LABELS) {
    if (!canvas) {
      throw new TypeError('Scene requires a canvas element.')
    }

    this.#canvas = canvas
    this.#ctx = canvas.getContext('2d')
    if (!this.#ctx) {
      throw new Error('Could not create a 2D canvas context.')
    }

    this.#width = window.innerWidth
    this.#height = window.innerHeight
    this.#devicePixelRatio = window.devicePixelRatio || 1
    this.#canvas.width = Math.round(this.#width * this.#devicePixelRatio)
    this.#canvas.height = Math.round(this.#height * this.#devicePixelRatio)
    this.#ctx.setTransform(
      this.#devicePixelRatio,
      0,
      0,
      this.#devicePixelRatio,
      0,
      0,
    )
    this.#ctx.imageSmoothingEnabled = false

    this.#gameUi = document.getElementById('game-ui')
    this.#ammoCounter = document.getElementById('ammo-counter')
    this.#fireButton = document.getElementById('fire-button')
    this.#reloadButton = document.getElementById('reload-button')
    this.#gameOverDialog = document.getElementById('game-over-dialog')
    this.#gameOverTitle = document.getElementById('game-over-title')
    this.#gameOverStars = document.getElementById('game-over-stars')
    this.#restartButton = document.getElementById('restart-button')
    if (
      !this.#gameUi ||
      !this.#ammoCounter ||
      !this.#fireButton ||
      !this.#reloadButton ||
      !this.#gameOverDialog ||
      !this.#gameOverTitle ||
      !this.#gameOverStars ||
      !this.#restartButton
    ) {
      throw new Error('Game HUD elements are missing from the document.')
    }
    this.#labels = labels
    this.#touchControls = window.matchMedia('(any-pointer: coarse)').matches
    this.#fireButton.textContent = labels.fire
    this.#fireButton.setAttribute('aria-label', labels.fire)
    this.#restartButton.textContent = labels.restart
    this.#restartButton.addEventListener('click', () => {
      playOkLetsGoSound()
      this.restart()
    })
    this.#gameOverDialog.addEventListener('cancel', (event) => {
      event.preventDefault()
    })

    this.#gun = new Gun({
      ctx: this.#ctx,
      canvas: this.#canvas,
      width: this.#width,
      height: this.#height,
      image: gunPng,
      weight: 3.4,
      rateOfFire: 600,
      recoil: 40,
      barrelCoordenate: {
        x: 235,
        y: -20,
      },
      bulletLimit: BULLET_LIMIT,
      reloadLimit: RELOAD_LIMIT,
      fireButton: this.#fireButton,
      mobileControls: this.#touchControls,
      onAmmoChange: (remaining, limit, reloadsRemaining, totalRemaining) => {
        this.#ammoRemaining = totalRemaining
        this.#updateAmmoCounter(remaining, limit, reloadsRemaining)
      },
    })
    this.#reloadButton.addEventListener('click', () => {
      if (this.#gun.reload()) playReloadSound()
    })
    this.#reloadButton.addEventListener('pointerdown', (event) => {
      event.stopPropagation()
    })

    this.#targets = []
    this.#targetSpawner = new TargetSpawner()

    this.#lastFrameTime = performance.now()
    this.#running = false
  }

  start() {
    if (this.#running) return

    this.#canvas.hidden = false
    this.#gameUi.hidden = false
    this.#targets = []
    this.#targetSpawner.reset(performance.now())
    window.addEventListener('resize', this.#handleResize, { passive: true })
    this.#handleResize()
    this.#running = true
    requestAnimationFrame(this.#animate)
  }

  restart() {
    if (this.#gameOverDialog.open) this.#gameOverDialog.close()
    this.#canvas.classList.remove('game-shake')
    this.#canvas.classList.remove('game-blocked')
    this.#targets = []
    this.#targetSpawner.reset(performance.now())
    this.#gun.reset()
    this.#gun.setEnabled(true)
    this.#lastFrameTime = performance.now()
    this.#running = true
    requestAnimationFrame(this.#animate)
  }

  #updateAmmoCounter(remaining, limit, reloadsRemaining) {
    const ammoText = `${this.#labels.ammo}: ${remaining} / ${limit}`
    this.#ammoCounter.textContent = ammoText
    this.#ammoCounter.setAttribute('aria-label', ammoText)
    this.#fireButton.disabled = remaining === 0
    this.#fireButton.setAttribute(
      'aria-label',
      `${this.#labels.fire}: ${remaining}`,
    )
    this.#reloadButton.disabled = reloadsRemaining === 0
    this.#reloadButton.hidden = reloadsRemaining === 0
    const reloadCountLabel = reloadsRemaining === 1
      ? this.#labels.reloadRemaining
      : this.#labels.reloadsRemaining
    const reloadLabel = `${this.#labels.reload}, ${reloadsRemaining} ${reloadCountLabel}`
    this.#reloadButton.setAttribute('aria-label', reloadLabel)
    this.#reloadButton.title = reloadLabel
  }

  #animate = (timestamp) => {
    if (!this.#running) return
    requestAnimationFrame(this.#animate)

    const elapsed = timestamp - this.#lastFrameTime
    if (elapsed < FRAME_INTERVAL) return
    this.#lastFrameTime = timestamp - (elapsed % FRAME_INTERVAL)

    this.#ctx.clearRect(0, 0, this.#width, this.#height)
    const spawnPosition = this.#targetSpawner.spawnIfDue(timestamp, {
      targets: this.#targets,
      width: this.#width,
      height: this.#height,
      radius: this.#touchControls ? MOBILE_TARGET_RADIUS : TARGET_RADIUS,
    })
    if (spawnPosition) {
      this.#targets.push(
        new EmojiTarget({
          ...spawnPosition,
          health: TARGET_HEALTH,
          instantClear: false,
          clearDelay: TARGET_CLEAR_DELAY,
          speed:
            TARGET_SPEEDS[
              Math.floor(Math.random() * TARGET_SPEEDS.length)
            ],
        }),
      )
    }

    this.#gun.update()
    this.#targets.forEach((target) => target.update(FRAME_INTERVAL))

    if (
      this.#targets.some(
        (target) => target.status === 'active' && target.x <= target.radius,
      )
    ) {
      this.#gun.draw()
      this.#targets.forEach((target) => target.draw(this.#ctx, timestamp))
      this.#finishGame('targetEscaped')
      return
    }

    this.#resolveBulletHits(timestamp)
    if (
      this.#targetSpawner.isComplete &&
      this.#targets.every((target) => target.status === 'inactive')
    ) {
      this.#gun.draw()
      this.#targets.forEach((target) => target.draw(this.#ctx, timestamp))
      this.#finishGame('allTargetsCleared')
      return
    }

    this.#targets = this.#targets.filter((target) => !target.shouldClear(timestamp))
    this.#gun.draw()
    this.#targets.forEach((target) => target.draw(this.#ctx, timestamp))
  }

  #finishGame(result) {
    if (!this.#running) return

    this.#running = false
    this.#gun.setEnabled(false)
    this.#canvas.classList.add('game-blocked')
    this.#gameOverTitle.textContent = this.#labels[result]
    const stars = getStarsForAmmo(this.#ammoRemaining)
    const starElements = Array.from({ length: 3 }, (_, index) => {
      const star = document.createElement('span')
      star.textContent = index < stars ? '★' : '☆'
      star.className = index < stars ? 'earned-star' : 'unearned-star'
      star.setAttribute('aria-hidden', 'true')
      return star
    })
    this.#gameOverStars.replaceChildren(...starElements)
    this.#gameOverStars.setAttribute(
      'aria-label',
      this.#labels.starRating(stars),
    )

    if (result === 'targetEscaped') {
      this.#canvas.classList.add('game-shake')
    }

    this.#gameOverDialog.showModal()
  }

  #resolveBulletHits(timestamp) {
    for (const { bullet, start, end } of this.#gun.getBulletSegments()) {
      let firstHit = null
      let firstIntersection = Infinity

      for (const target of this.#targets) {
        if (target.status !== 'active') continue

        const intersection = segmentCircleIntersection(start, end, target)
        if (intersection !== null && intersection < firstIntersection) {
          firstHit = target
          firstIntersection = intersection
        }
      }

      if (firstHit) {
        firstHit.takeDamage(timestamp)
        this.#gun.consumeBullet(bullet)
      }
    }

    this.#gun.removeOffscreenBullets(this.#width, this.#height)
  }
}
