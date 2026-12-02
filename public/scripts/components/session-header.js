import { getCurrentUser, getPanelUrl, getPanelLabel, logout } from '../utils/session.js'

const session = document.querySelector('.header__session')

// SESION INICIADA
function renderUser(user, root) {
  const name = document.createElement('span')
  name.className = 'header__user'
  name.textContent = user.fullName

  const panelLink = document.createElement('a')
  panelLink.className = 'btn btn--ghost'
  panelLink.href = getPanelUrl(user.role, root)
  panelLink.textContent = getPanelLabel(user.role)

  const logoutButton = document.createElement('button')
  logoutButton.type = 'button'
  logoutButton.className = 'btn btn--primary'
  logoutButton.textContent = 'Cerrar sesión'

  logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true
    logoutButton.textContent = 'Cerrando sesión...'

    try {
      await logout(root)
    } finally {
      window.location.href = `${root}index.html`
    }
  })

  session.replaceChildren(name, panelLink, logoutButton)
}

// INICIO
async function initSessionHeader() {
  if (!session) {
    return
  }

  const root = session.dataset.root
  const user = await getCurrentUser(root)

  if (user) {
    renderUser(user, root)
  }
}

initSessionHeader()
