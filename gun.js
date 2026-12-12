import { Ammo } from './ammo.js'
import { playShootSound } from './audio.js'
import bulletImage from './public/6a4DbfYF_o.png'
import fireShoot1 from './public/fireShoot_FireShoot1.png'
import fireShoot2 from './public/fireShoot_FireShoot2.png'

const MOBILE_GUN_SCALE = 0.6

export class Gun {
  #ctx
  #canvas
  #fireButton
  #width
  #height
  #aimLaneX
  #ammo
  #onAmmoChange
  #activeFirePointerId
  #fireInterval
  #enabled

  constructor(props) {
    this.#ctx = props.ctx
    this.#canvas = props.canvas
    this.#fireButton = props.fireButton
    this.#width = props.width
    this.#height = props.height
    this.#aimLaneX = Math.min(200, this.#width * 0.18)
    this.#ammo = new Ammo(props.bulletLimit, props.reloadLimit)
    this.#onAmmoChange = props.onAmmoChange
    this.#activeFirePointerId = null
    this.#fireInterval = null
    this.#enabled = true

    this.#onAmmoChange(
      this.#ammo.remaining,
      this.#ammo.limit,
      this.#ammo.reloadsRemaining,
      this.#ammo.totalRemaining,
    )

    this.mouse = {
      x: props.mobileControls ? this.#aimLaneX : this.#width / 2,
      y: this.#height / 2,
    }
    this.pointPos = {
      x: this.mouse.x,
      y: this.mouse.y,
    }
    this.gunPos = {
      x: this.mouse.x,
      y: this.mouse.y,
    }
    this.gunDist = {
      x: 0,
      y: 0,
    }

    this.mobileControls = props.mobileControls
    this.baseZoom = 2.5
    this.zoom = this.#getZoom(this.#width)
    this.visualScale = this.zoom / this.baseZoom

    this.gunImage = new Image()
    this.gunImage.src = props.image
    this.weight = props.weight * 2
    this.rateOfFire = 60000 / props.rateOfFire

    this.isMoving = {
      x: 'none',
      y: 'none',
    }
    this.movingRotation = 0
    this.baseRecoil = props.recoil
    this.recoil = this.baseRecoil * this.visualScale
    this.baseBarrelCoordenate = props.barrelCoordenate
    this.barrelCoordenate = {
      x: props.barrelCoordenate.x * this.visualScale,
      y: props.barrelCoordenate.y * this.visualScale,
    }

    this.bulletImage = new Image()
    this.bulletImage.src = bulletImage

    this.fireImages = [new Image(), new Image()]
    this.fireImages[0].src = fireShoot1
    this.fireImages[1].src = fireShoot2
    this.bullets = []

    window.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse') {
        this.mouse.x = 200
        this.mouse.y = this.#getPointerPosition(event).y
      } else if (
        event.buttons !== 0 &&
        event.target !== this.#fireButton
      ) {
        this.#updateTouchAim(event)
      }
    })

    this.#canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return

      event.preventDefault()
      this.#capturePointer(event)
      this.#updateTouchAim(event)
    })

    window.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') {
        this.#startFiring(event.pointerId)
      }
    })

    this.#fireButton.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return

      event.preventDefault()
      this.#capturePointer(event)
      this.#startFiring(event.pointerId)
    })

    window.addEventListener('pointerup', (event) => {
      this.#stopFiring(event.pointerId)
    })
    window.addEventListener('pointercancel', (event) => {
      this.#stopFiring(event.pointerId)
    })
    window.addEventListener('lostpointercapture', (event) => {
      this.#stopFiring(event.pointerId)
    })
    window.addEventListener('blur', () => {
      this.#stopFiring(this.#activeFirePointerId)
    })
  }

  #getZoom(width) {
    return this.mobileControls
      ? Math.min(this.baseZoom, width / 320) * MOBILE_GUN_SCALE
      : this.baseZoom
  }

  #getPointerPosition(event) {
    const rect = this.#canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) {
      return { x: this.mouse.x, y: this.mouse.y }
    }

    return {
      x: ((event.clientX - rect.left) * this.#width) / rect.width,
      y: ((event.clientY - rect.top) * this.#height) / rect.height,
    }
  }

  #updateTouchAim(event) {
    this.mouse.x = this.#aimLaneX
    this.mouse.y = this.#getPointerPosition(event).y
  }

  #capturePointer(event) {
    if (event.currentTarget?.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId)
    }
  }

  #startFiring(pointerId) {
    if (!this.#enabled) return
    if (this.#activeFirePointerId !== null) return
    if (!this.#shoot()) return

    this.#activeFirePointerId = pointerId
    if (this.#ammo.remaining === 0) return

    this.#fireInterval = window.setInterval(() => {
      if (!this.#shoot() || this.#ammo.remaining === 0) {
        this.#stopFiring(pointerId)
      }
    }, this.rateOfFire)
  }

  #stopFiring(pointerId) {
    if (this.#activeFirePointerId !== pointerId) return

    window.clearInterval(this.#fireInterval)
    this.#fireInterval = null
    this.#activeFirePointerId = null
  }

  stopFiring() {
    if (this.#activeFirePointerId !== null) {
      this.#stopFiring(this.#activeFirePointerId)
    }
  }

  setEnabled(enabled) {
    this.#enabled = enabled
    if (!enabled) this.stopFiring()
  }

  reset() {
    this.stopFiring()
    this.#ammo.reset()
    this.#onAmmoChange(
      this.#ammo.remaining,
      this.#ammo.limit,
      this.#ammo.reloadsRemaining,
      this.#ammo.totalRemaining,
    )
    this.bullets.length = 0

    const x = this.mobileControls ? this.#aimLaneX : this.#width / 2
    const y = this.#height / 2
    this.mouse.x = x
    this.mouse.y = y
    this.pointPos.x = x
    this.pointPos.y = y
    this.gunPos.x = x
    this.gunPos.y = y
    this.gunDist.x = 0
    this.gunDist.y = 0
    this.movingRotation = 0
    this.isMoving.x = 'none'
    this.isMoving.y = 'none'
    this.recoil = this.baseRecoil * this.visualScale
  }

  reload() {
    if (!this.#ammo.reload()) return false

    this.#onAmmoChange(
      this.#ammo.remaining,
      this.#ammo.limit,
      this.#ammo.reloadsRemaining,
      this.#ammo.totalRemaining,
    )
    return true
  }

  #createCircle() {
    const action = 0.1
    const vel = 100
    const distX = this.mouse.x - this.pointPos.x
    const distY = this.mouse.y - this.pointPos.y
    this.velX = Math.abs(distX / vel)
    this.velY = Math.abs(distY / vel)
    this.pointPos.x += distX / (25 * action)
    this.pointPos.y += distY / (25 * action)

    this.#ctx.beginPath()
    this.#ctx.fillStyle = '#5DDE88'
    this.#ctx.arc(
      this.pointPos.x,
      this.pointPos.y,
      10 + Math.max(this.velX, this.velY),
      0,
      2 * Math.PI,
    )
    this.#ctx.fill()
  }

  #calculateDist() {
    this.gunDist.x = this.mouse.x - this.gunPos.x
    this.gunDist.y = this.mouse.y - this.gunPos.y
  }

  #calculateRotation() {
    const maxH = 5
    const maxV = 20
    const divisor = 300

    this.mouse.x > this.pointPos.x + 2
      ? (this.isMoving.x = 'right')
      : (this.isMoving.x = 'none')
    this.mouse.x < this.pointPos.x - 5 && (this.isMoving.x = 'left')
    this.mouse.y > this.pointPos.y + 2
      ? (this.isMoving.y = 'down')
      : (this.isMoving.y = 'none')
    this.mouse.y < this.pointPos.y - 5 && (this.isMoving.y = 'up')

    switch (this.isMoving.x) {
      case 'right':
        this.isMoving.y === 'up' &&
          this.movingRotation < maxH &&
          (this.movingRotation += this.gunDist.x / divisor)
        this.isMoving.y === 'down' &&
          this.movingRotation > -maxH &&
          (this.movingRotation -= this.gunDist.x / divisor)
        break
      case 'left':
        this.isMoving.y === 'up' &&
          this.movingRotation > -maxH &&
          (this.movingRotation += this.gunDist.x / divisor)
        this.isMoving.y === 'down' &&
          this.movingRotation < maxH &&
          (this.movingRotation -= this.gunDist.x / divisor)
        break
      case 'none':
        if (this.isMoving.y === 'none') {
          this.movingRotation < 0 && (this.movingRotation += 0.2)
          this.movingRotation > 0 && (this.movingRotation -= 0.2)
        }
        break
      default:
        break
    }
  }

  #calculateRecoil() {
    this.gunPos.x -= this.recoil
    this.movingRotation -= this.recoil / 30
  }

  #shootFire() {
    this.#ctx.save()
    this.#ctx.translate(this.gunPos.x + this.recoil, this.gunPos.y)
    this.#ctx.rotate((this.movingRotation * Math.PI) / 180)

    const selected = Math.random() > 0.5 ? 1 : 0
    this.#ctx.beginPath()
    this.#ctx.shadowColor = 'yellow'
    this.#ctx.shadowBlur = 100
    this.#ctx.drawImage(
      this.fireImages[selected],
      this.barrelCoordenate.x,
      this.barrelCoordenate.y -
        (this.fireImages[selected].width * 4 * this.visualScale) / 2.5,
      this.fireImages[selected].width * 4 * this.visualScale,
      this.fireImages[selected].height * 4 * this.visualScale,
    )
    this.#ctx.fill()
    this.#ctx.restore()
  }

  #shoot() {
    if (!this.#ammo.consume()) return false

    this.#onAmmoChange(
      this.#ammo.remaining,
      this.#ammo.limit,
      this.#ammo.reloadsRemaining,
      this.#ammo.totalRemaining,
    )
    playShootSound()
    this.#calculateRecoil()
    this.#shootFire()
    this.#createBullet()
    return true
  }

  #createBullet() {
    const randomRotation = Math.random() * 8 - 4
    this.bullets.push({
      origin: {
        x: this.gunPos.x + this.recoil,
        y: this.gunPos.y,
      },
      barrelPos: { ...this.barrelCoordenate },
      rotation: this.movingRotation + randomRotation,
      x: 0,
      previousX: 0,
      y: 0,
      velocity: Math.random() * 50 + 50,
    })
  }

  #bulletPoint(bullet, offsetX) {
    const angle = (bullet.rotation * Math.PI) / 180
    const localX = bullet.barrelPos.x + offsetX
    const localY = bullet.barrelPos.y + bullet.y

    return {
      x: bullet.origin.x + localX * Math.cos(angle) - localY * Math.sin(angle),
      y: bullet.origin.y + localX * Math.sin(angle) + localY * Math.cos(angle),
    }
  }

  #renderBullets() {
    for (const bullet of this.bullets) {
      this.#ctx.save()
      this.#ctx.translate(bullet.origin.x, bullet.origin.y)
      this.#ctx.rotate((bullet.rotation * Math.PI) / 180)
      this.#ctx.beginPath()
      this.#ctx.shadowColor = 'yellow'
      this.#ctx.shadowBlur = 20
      this.#ctx.shadowOffsetX = 0
      this.#ctx.shadowOffsetY = 0
      this.#ctx.drawImage(
        this.bulletImage,
        bullet.barrelPos.x + bullet.x,
        bullet.barrelPos.y + bullet.y,
        this.bulletImage.width * this.zoom,
        this.bulletImage.height * this.zoom,
      )
      this.#ctx.fill()
      this.#ctx.restore()
    }
  }

  #createGun() {
    this.#ctx.save()
    this.#ctx.translate(this.gunPos.x, this.gunPos.y)
    this.#ctx.rotate((this.movingRotation * Math.PI) / 180)
    this.#ctx.shadowColor = 'rgba(0,0,0, 0.1)'
    this.#ctx.shadowOffsetX = 20 * this.visualScale
    this.#ctx.shadowOffsetY = 20 * this.visualScale
    this.#ctx.drawImage(
      this.gunImage,
      -61 * this.zoom,
      -20 * this.zoom,
      this.gunImage.width * this.zoom,
      this.gunImage.height * this.zoom,
    )
    this.#ctx.restore()
  }

  update() {
    this.#calculateDist()
    this.#calculateRotation()
    this.gunPos.x += this.gunDist.x / this.weight
    this.gunPos.y += this.gunDist.y / this.weight

    for (const bullet of this.bullets) {
      bullet.previousX = bullet.x
      bullet.x += bullet.velocity
    }
  }

  draw() {
    this.#createGun()
    this.#createCircle()
    this.#renderBullets()
  }

  getBulletSegments() {
    return this.bullets.map((bullet) => ({
      bullet,
      start: this.#bulletPoint(bullet, bullet.previousX),
      end: this.#bulletPoint(bullet, bullet.x),
    }))
  }

  consumeBullet(bullet) {
    const bulletIndex = this.bullets.indexOf(bullet)
    if (bulletIndex === -1) return false

    this.bullets.splice(bulletIndex, 1)
    return true
  }

  removeOffscreenBullets(width, height) {
    this.bullets = this.bullets.filter((bullet) => {
      const { x, y } = this.#bulletPoint(bullet, bullet.x)
      return x >= -100 && x <= width + 100 && y >= -100 && y <= height + 100
    })
  }

  resize(scaleX, scaleY, width, height) {
    this.#width = width
    this.#height = height
    this.#aimLaneX = Math.min(200, width * 0.18)

    for (const point of [this.mouse, this.pointPos, this.gunPos]) {
      point.x *= scaleX
      point.y *= scaleY
    }

    if (this.mobileControls) {
      this.mouse.x = this.#aimLaneX
      this.pointPos.x = this.#aimLaneX
      this.gunPos.x = this.#aimLaneX
      this.zoom = this.#getZoom(width)
      this.visualScale = this.zoom / this.baseZoom
      this.recoil = this.baseRecoil * this.visualScale
      this.barrelCoordenate = {
        x: this.baseBarrelCoordenate.x * this.visualScale,
        y: this.baseBarrelCoordenate.y * this.visualScale,
      }
    }

    for (const bullet of this.bullets) {
      bullet.origin.x *= scaleX
      bullet.origin.y *= scaleY
      bullet.barrelPos.x *= scaleX
      bullet.barrelPos.y *= scaleY
      bullet.x *= scaleX
      bullet.previousX *= scaleX
      bullet.y *= scaleY
      bullet.velocity *= scaleX
    }
  }
}
