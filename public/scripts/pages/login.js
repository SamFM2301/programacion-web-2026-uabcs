import { validateLogin, validateRegister, cleanPhone } from '../utils/validators.js'
import {
  showErrors,
  clearErrors,
  showMessage,
  setButtonLoading,
  toggleForm,
  togglePassword,
} from '../utils/ui.js'
import { getCurrentUser, getPanelUrl } from '../utils/session.js'

const ROOT = '../'
const AUTH_URL = `${ROOT}api/auth.php`
const CONNECTION_ERROR =
  'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'

const infoSection = document.querySelector('.info-section')
const loginForm = document.querySelector('#login')
const registerForm = document.querySelector('#register')
const returnPage = new URLSearchParams(window.location.search).get('return')

// DESTINO DESPUES DE ENTRAR
function getRedirectUrl(role) {
  const isSafePage = /^[a-z-]+\.html(\?[a-z]+=\d+)?$/.test(returnPage || '')

  if (isSafePage && role === 'patient') {
    return returnPage
  }

  return getPanelUrl(role, ROOT)
}

// INTERACCION
document.querySelectorAll('.btn-toggle').forEach((button) => {
  button.addEventListener('click', () => {
    toggleForm(infoSection, loginForm, registerForm)
  })
})

document.querySelectorAll('.btn-password').forEach((button) => {
  const input = document.getElementById(button.getAttribute('aria-controls'))

  button.addEventListener('click', () => {
    togglePassword(button, input)
  })
})

// PETICIONES
async function sendForm(form, action, payload, loadingText) {
  const button = form.querySelector('[type="submit"]')
  setButtonLoading(button, true, loadingText)

  try {
    const response = await fetch(`${AUTH_URL}?action=${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const body = await response.json()

    if (!response.ok) {
      if (body.fields) {
        showErrors(form, body.fields)
      }
      showMessage(form, body.error, 'error')
      return
    }

    showMessage(form, 'Listo, te estamos llevando a tu cuenta...', 'success')
    window.location.href = getRedirectUrl(body.user.role)
  } catch {
    showMessage(form, CONNECTION_ERROR, 'error')
  } finally {
    setButtonLoading(button, false)
  }
}

// INICIO DE SESION
loginForm.addEventListener('submit', (event) => {
  event.preventDefault()
  clearErrors(loginForm)
  showMessage(loginForm, '')

  const data = Object.fromEntries(new FormData(loginForm))
  const errors = validateLogin(data)

  if (Object.keys(errors).length > 0) {
    showErrors(loginForm, errors)
    return
  }

  sendForm(
    loginForm,
    'login',
    { email: data.email.trim(), password: data.password },
    'Iniciando sesión...',
  )
})

// REGISTRO
registerForm.addEventListener('submit', (event) => {
  event.preventDefault()
  clearErrors(registerForm)
  showMessage(registerForm, '')

  const data = Object.fromEntries(new FormData(registerForm))
  const errors = validateRegister(data)

  if (Object.keys(errors).length > 0) {
    showErrors(registerForm, errors)
    return
  }

  sendForm(
    registerForm,
    'register',
    {
      fullName: data.fullName.trim(),
      email: data.email.trim(),
      phone: cleanPhone(data.phone),
      password: data.password,
      passwordConfirm: data.passwordConfirm,
      acceptPrivacy: true,
    },
    'Creando cuenta...',
  )
})

// INICIO
async function initLoginPage() {
  const user = await getCurrentUser(ROOT)

  if (user) {
    window.location.href = getRedirectUrl(user.role)
    return
  }

  const params = new URLSearchParams(window.location.search)

  if (params.get('mode') === 'register') {
    toggleForm(infoSection, loginForm, registerForm)
  }

  if (returnPage && returnPage.startsWith('book.html')) {
    showMessage(loginForm, 'Inicia sesión o crea tu cuenta para agendar tu cita.', 'info')
    showMessage(registerForm, 'Crea tu cuenta para agendar tu cita.', 'info')
  } else if (returnPage) {
    showMessage(loginForm, 'Tu sesión no está iniciada. Inicia sesión para ver esta página.', 'info')
  }
}

initLoginPage()
