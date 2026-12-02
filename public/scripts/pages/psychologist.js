import { createPsychologistCard } from '../components/psychologist-card.js'
import { formatPrice, formatTime12h, createIcon } from '../utils/format.js'
import { getCurrentUser } from '../utils/session.js'

const ROOT = '../'
const API_URL = `${ROOT}api/psychologists.php`

const status = document.querySelector('#status')
const profile = document.querySelector('#profile')
const bookButton = document.querySelector('#book-button')
const bookHelp = document.querySelector('#book-help')

// ESTADOS
function showError(text) {
  status.textContent = text
  status.classList.add('status-message--error')
}

// DATOS DEL PERFIL
function renderModalities(psychologist) {
  const list = document.querySelector('#profile-modalities')

  if (psychologist.offersOnline) {
    const item = document.createElement('li')
    item.append(createIcon('videocam', ROOT), document.createTextNode('En línea'))
    list.append(item)
  }

  if (psychologist.offersInPerson) {
    const item = document.createElement('li')
    item.append(createIcon('building', ROOT), document.createTextNode('Presencial'))
    list.append(item)
  }
}

function renderSchedule(schedule, sessionMinutes) {
  const list = document.querySelector('#profile-schedule')

  schedule.forEach((day) => {
    const item = document.createElement('li')

    const name = document.createElement('span')
    name.className = 'schedule__day'
    name.textContent = day.day

    const hours = document.createElement('span')
    hours.className = 'schedule__hours'

    if (day.open === null) {
      hours.textContent = 'Cerrado'
    } else {
      hours.textContent = `${formatTime12h(day.open)} a ${formatTime12h(day.close)}`
    }

    item.append(name, hours)
    list.append(item)
  })

  document.querySelector('#session-length').textContent =
    `Cada sesión dura ${sessionMinutes} minutos.`
}

function renderSessions(total) {
  const sessions = document.querySelector('#profile-sessions')

  if (total === 1) {
    sessions.textContent = '1 sesión atendida en Mente'
  } else {
    sessions.textContent = `${total} sesiones atendidas en Mente`
  }
}

function renderProfile(psychologist, schedule, sessionMinutes) {
  document.title = `Mente | ${psychologist.fullName}`

  document.querySelector('#profile-photo').alt = `Foto de perfil de ${psychologist.fullName}`
  document.querySelector('#profile-specialty').textContent = psychologist.specialty
  document.querySelector('#profile-name').textContent = psychologist.fullName
  document.querySelector('#profile-city').textContent = `${psychologist.city}, B.C.S.`
  document.querySelector('#profile-description').textContent = psychologist.description
  document.querySelector('#profile-price').textContent = formatPrice(psychologist.price)

  renderSessions(psychologist.completedAppointments)
  renderModalities(psychologist)
  renderSchedule(schedule, sessionMinutes)

  if (psychologist.offersInPerson) {
    document.querySelector('#profile-address').textContent = psychologist.officeAddress
    document.querySelector('#address-section').hidden = false
  }

  status.textContent = ''
  profile.hidden = false
}

// BOTON PARA AGENDAR
async function setupBookButton(id) {
  const bookUrl = `book.html?psychologist=${id}`
  const user = await getCurrentUser(ROOT)

  if (user === null) {
    bookButton.href = `login.html?return=${encodeURIComponent(bookUrl)}`
    bookHelp.textContent = 'Te pediremos iniciar sesión o crear tu cuenta para continuar.'
  } else if (user.role === 'patient') {
    bookButton.href = bookUrl
  } else {
    bookButton.hidden = true
    bookHelp.textContent = 'Para agendar una cita necesitas una cuenta de paciente.'
  }
}

// RECOMENDADOS
async function loadRecommended(id) {
  try {
    const response = await fetch(`${API_URL}?action=recommended&id=${id}`)

    if (!response.ok) {
      return
    }

    const body = await response.json()

    if (body.psychologists.length === 0) {
      return
    }

    document.querySelector('#recommended-list').replaceChildren(
      ...body.psychologists.map((psychologist) => createPsychologistCard(psychologist, ROOT)),
    )
    document.querySelector('#recommended').hidden = false
  } catch {
    return
  }
}

// INICIO
async function initProfilePage() {
  if (document.referrer.includes('/pages/psychologists.html')) {
    document.querySelector('#back-link').href = document.referrer
  }

  const id = new URLSearchParams(window.location.search).get('id')

  if (!/^\d+$/.test(id || '')) {
    showError('No encontramos a este especialista. Vuelve al buscador para elegir otro.')
    return
  }

  try {
    const response = await fetch(`${API_URL}?id=${id}`)
    const body = await response.json()

    if (!response.ok) {
      showError(`${body.error} Vuelve al buscador para elegir otro.`)
      return
    }

    renderProfile(body.psychologist, body.schedule, body.sessionMinutes)
  } catch {
    showError('No pudimos cargar el perfil. Revisa tu conexión y recarga la página.')
    return
  }

  setupBookButton(id)
  loadRecommended(id)
}

initProfilePage()
