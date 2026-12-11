import okLetsGoSoundData from './ok-lets-go-sound.js?raw'
import { shootSound } from './sound.js'
import { isSoundMuted } from './audio-preferences.js'

const okLetsGoSoundUrl = `data:audio/mpeg;base64,${okLetsGoSoundData.replace(/\s/g, '')}`
const reloadSoundUrl = `${import.meta.env.BASE_URL}reload.wav`
const activeSounds = new Set()

function playSound(source, label, volume = 1) {
  if (isSoundMuted()) return

  const sound = new Audio(source)
  sound.volume = volume
  activeSounds.add(sound)
  const removeSound = () => activeSounds.delete(sound)
  sound.addEventListener('ended', removeSound, { once: true })
  sound.addEventListener('error', removeSound, { once: true })
  sound.play().catch((error) => {
    removeSound()
    console.error(`Failed to play ${label}.`, error)
  })
}

export function playOkLetsGoSound() {
  playSound(okLetsGoSoundUrl, 'the start sound')
}

export function playShootSound() {
  playSound(shootSound, 'the shooting sound', 0.5)
}

export function playReloadSound() {
  playSound(reloadSoundUrl, 'the reload sound', 0.7)
}

export function stopAllSounds() {
  activeSounds.forEach((sound) => sound.pause())
  activeSounds.clear()
}
