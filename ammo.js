export class Ammo {
  #limit
  #remaining
  #reloadsLimit
  #reloadsRemaining

  constructor(limit, reloadsLimit = 0) {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new RangeError('Bullet limit must be a positive integer.')
    }
    if (!Number.isInteger(reloadsLimit) || reloadsLimit < 0) {
      throw new RangeError('Reload limit must be a non-negative integer.')
    }

    this.#limit = limit
    this.#remaining = limit
    this.#reloadsLimit = reloadsLimit
    this.#reloadsRemaining = reloadsLimit
  }

  get limit() {
    return this.#limit
  }

  get totalLimit() {
    return this.#limit * (this.#reloadsLimit + 1)
  }

  get remaining() {
    return this.#remaining
  }

  get reloadsRemaining() {
    return this.#reloadsRemaining
  }

  get totalRemaining() {
    return this.#remaining + this.#reloadsRemaining * this.#limit
  }

  consume() {
    if (this.#remaining === 0) return false

    this.#remaining -= 1
    return true
  }

  reload() {
    if (this.#reloadsRemaining === 0) return false

    this.#remaining = this.#limit
    this.#reloadsRemaining -= 1
    return true
  }

  reset() {
    this.#remaining = this.#limit
    this.#reloadsRemaining = this.#reloadsLimit
  }
}
