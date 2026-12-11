import './style.css'
import { showLoginScreen } from './login.js'
import { Scene } from './scene.js'

showLoginScreen((gameLabels) => {
  const canvas = document.getElementById('game')
  const scene = new Scene(canvas, gameLabels)
  scene.start()
})

