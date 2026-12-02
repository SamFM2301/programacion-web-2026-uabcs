const STORAGE_KEY = 'mente-preferences'

// PREFERENCIA GUARDADA
export function getSavedTheme() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))

    if (saved && saved.theme === 'dark') {
      return 'dark'
    }

    return 'light'
  } catch {
    return 'light'
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme }))
  } catch {
    return
  }
}

// APLICAR TEMA
export function applyTheme(theme) {
  const root = document.documentElement

  if (theme === 'dark') {
    root.setAttribute('data-theme', 'dark')
  } else {
    root.removeAttribute('data-theme')
  }
}

applyTheme(getSavedTheme())
