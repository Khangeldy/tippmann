const STORAGE_KEY = 'tippmann.soundMuted'

function readMutedPreference() {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === 'true'
  } catch (error) {
    console.error('Unable to read the saved sound preference.', error)
    return false
  }
}

let muted = readMutedPreference()

export function isSoundMuted() {
  return muted
}

export function setSoundMuted(value) {
  if (typeof value !== 'boolean') {
    throw new TypeError('Sound mute preference must be a boolean.')
  }

  muted = value
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, String(value))
  } catch (error) {
    console.error('Unable to save the sound preference.', error)
  }

  return muted
}
