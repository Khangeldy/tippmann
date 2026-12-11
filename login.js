import { playOkLetsGoSound, stopAllSounds } from './audio.js'
import { isSoundMuted, setSoundMuted } from './audio-preferences.js'

const translations = {
  en: {
    title: 'XAlmaty',
    eyebrow: 'Canvas game',
    subtitle: 'A tiny 2D shooting game.',
    play: 'Play',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
    muteSound: 'Mute sounds',
    unmuteSound: 'Unmute sounds',
    about: 'About',
    aboutTitle: 'About this game',
    aboutText: 'A small shooting game built with the Canvas API.',
    close: 'Close',
    languageLabel: 'Choose language',
    ammo: 'Ammo',
    fire: 'Fire',
    reload: 'Reload ammo',
    reloadRemaining: 'reload remaining',
    reloadsRemaining: 'reloads remaining',
    allTargetsCleared: 'All targets cleared!',
    targetEscaped: 'A target reached the edge!',
    starRating: (count) => `${count} out of 3 stars`,
    restart: 'Restart',
  },
  ru: {
    title: 'XAlmaty',
    eyebrow: 'Игра на Canvas',
    subtitle: 'Небольшая 2D-игра в жанре стрельбы.',
    play: 'Играть',
    soundOn: 'Звук: Вкл.',
    soundOff: 'Звук: Выкл.',
    muteSound: 'Выключить звук',
    unmuteSound: 'Включить звук',
    about: 'Об игре',
    aboutTitle: 'Об этой игре',
    aboutText: 'Небольшая игра про стрельбу, созданная с помощью Canvas API.',
    close: 'Закрыть',
    languageLabel: 'Выбрать язык',
    ammo: 'Патроны',
    fire: 'Огонь',
    reload: 'Перезарядить',
    reloadRemaining: 'перезарядка осталась',
    reloadsRemaining: 'перезарядок осталось',
    allTargetsCleared: 'Все цели уничтожены!',
    targetEscaped: 'Цель достигла края!',
    starRating: (count) => `${count} из 3 звёзд`,
    restart: 'Заново',
  },
  kk: {
    title: 'XAlmaty',
    eyebrow: 'Canvas ойыны',
    subtitle: 'Қарапайым 2D ату ойыны.',
    play: 'Ойнау',
    soundOn: 'Дыбыс: қосулы',
    soundOff: 'Дыбыс: өшірулі',
    muteSound: 'Дыбысты өшіру',
    unmuteSound: 'Дыбысты қосу',
    about: 'Ойын туралы',
    aboutTitle: 'Ойын туралы',
    aboutText: 'Canvas API көмегімен жасалған шағын ату ойыны.',
    close: 'Жабу',
    languageLabel: 'Тілді таңдау',
    ammo: 'Оқ',
    fire: 'Ату',
    reload: 'Қайта оқтау',
    reloadRemaining: 'қайта оқтау қалды',
    reloadsRemaining: 'қайта оқтау қалды',
    allTargetsCleared: 'Барлық нысана жойылды!',
    targetEscaped: 'Нысана шетке жетті!',
    starRating: (count) => `${count} / 3 жұлдыз`,
    restart: 'Қайта бастау',
  },
}

export function showLoginScreen(onPlay) {
  const screen = document.createElement('main')
  screen.className = 'welcome-screen'
  screen.innerHTML = `
    <div class="welcome-tools absolute right-4 top-4 flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-end gap-2 sm:right-8 sm:top-8">
      <nav class="language-switcher flex gap-2"
        role="group" aria-label="${translations.en.languageLabel}">
        <button class="language-button" type="button" data-language="en" aria-pressed="true">EN</button>
        <button class="language-button" type="button" data-language="ru" aria-pressed="false">RU</button>
        <button class="language-button" type="button" data-language="kk" aria-pressed="false">ҚАЗ</button>
      </nav>
      <button class="language-button sound-toggle-button" type="button" data-sound-toggle aria-pressed="false">
        ${translations.en.soundOn}
      </button>
    </div>
    <section class="welcome-card flex w-[min(90vw,28rem)] flex-col items-center gap-6 rounded-2xl p-8 text-center sm:p-12">
      <div>
        <p class="mb-2 text-sm font-semibold uppercase tracking-[0.3em] text-emerald-300" data-i18n="eyebrow">${translations.en.eyebrow}</p>
        <h1 class="text-5xl font-extrabold tracking-[0.12em] text-white" data-i18n="title">XAlmaty</h1>
        <p class="mt-3 text-lg text-slate-200" data-i18n="subtitle">${translations.en.subtitle}</p>
      </div>
      <div class="flex w-full flex-col gap-3">
        <button class="menu-button play-button" type="button" data-i18n="play">${translations.en.play}</button>
        <button class="menu-button about-button" type="button" data-i18n="about">${translations.en.about}</button>
      </div>
    </section>
    <dialog class="about-dialog" aria-labelledby="about-title">
      <h2 class="text-2xl font-bold text-white" id="about-title" data-i18n="aboutTitle">${translations.en.aboutTitle}</h2>
      <p class="mt-3 text-slate-200" data-i18n="aboutText">${translations.en.aboutText}</p>
      <form method="dialog" class="mt-6">
        <button class="menu-button play-button" type="submit" data-i18n="close">${translations.en.close}</button>
      </form>
    </dialog>
  `

  const languageLabel = screen.querySelector('.language-switcher')
  const languageButtons = screen.querySelectorAll('[data-language]')
  const soundToggleButton = screen.querySelector('[data-sound-toggle]')
  const aboutDialog = screen.querySelector('.about-dialog')
  let selectedLanguage = 'en'

  function updateSoundToggle() {
    const words = translations[selectedLanguage]
    const muted = isSoundMuted()
    soundToggleButton.textContent = muted ? words.soundOff : words.soundOn
    soundToggleButton.setAttribute('aria-pressed', String(muted))
    soundToggleButton.setAttribute(
      'aria-label',
      muted ? words.unmuteSound : words.muteSound,
    )
  }

  languageButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const language = button.dataset.language
      const words = translations[language]
      selectedLanguage = language

      document.documentElement.lang = language
      screen.querySelectorAll('[data-i18n]').forEach((element) => {
        element.textContent = words[element.dataset.i18n]
      })
      languageLabel.setAttribute('aria-label', words.languageLabel)
      languageButtons.forEach((languageButton) => {
        languageButton.setAttribute(
          'aria-pressed',
          String(languageButton === button),
        )
      })
      updateSoundToggle()
    })
  })

  soundToggleButton.addEventListener('click', () => {
    const muted = setSoundMuted(!isSoundMuted())
    if (muted) stopAllSounds()
    updateSoundToggle()
  })

  screen.querySelector('.about-button').addEventListener('click', () => {
    aboutDialog.showModal()
  })
  screen.querySelector('[data-i18n="play"]').addEventListener('click', () => {
    playOkLetsGoSound()
    screen.remove()
    onPlay(translations[selectedLanguage])
  })

  updateSoundToggle()
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const resetParallax = () => {
      screen.style.setProperty('--parallax-x', '0px')
      screen.style.setProperty('--parallax-y', '0px')
    }

    screen.addEventListener('pointermove', (event) => {
      const bounds = screen.getBoundingClientRect()
      const distance = event.pointerType === 'touch' ? 8 : 18
      const relativeX = (event.clientX - bounds.left) / bounds.width - 0.5
      const relativeY = (event.clientY - bounds.top) / bounds.height - 0.5

      screen.style.setProperty(
        '--parallax-x',
        `${relativeX * -distance}px`,
      )
      screen.style.setProperty(
        '--parallax-y',
        `${relativeY * -distance}px`,
      )
    })
    screen.addEventListener('pointerleave', resetParallax)
    screen.addEventListener('pointerup', resetParallax)
    screen.addEventListener('pointercancel', resetParallax)
  }

  document.body.append(screen)
}
