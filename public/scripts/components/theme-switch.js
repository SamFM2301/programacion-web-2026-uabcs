import { getSavedTheme, saveTheme, applyTheme } from '../utils/theme.js'

const themeSwitch = document.querySelector('.theme-switch')

// INTERRUPTOR DE TEMA
if (themeSwitch) {
  themeSwitch.setAttribute('aria-checked', String(getSavedTheme() === 'dark'))

  themeSwitch.addEventListener('click', () => {
    let newTheme = 'dark'

    if (themeSwitch.getAttribute('aria-checked') === 'true') {
      newTheme = 'light'
    }

    themeSwitch.setAttribute('aria-checked', String(newTheme === 'dark'))
    applyTheme(newTheme)
    saveTheme(newTheme)
  })
}
