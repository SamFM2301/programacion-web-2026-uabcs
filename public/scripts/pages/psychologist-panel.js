import {
  formatTime12h,
  formatLongDate,
  getAppointmentModalityText,
  formatRoomLink,
} from '../utils/format.js'
import { getCurrentUser, getPanelUrl } from '../utils/session.js'
import { confirmAction, showAlert } from '../utils/alerts.js'
import {
  createAppointmentCard,
  createDetail,
  createParagraph,
  createCancelButton,
  splitAppointments,
} from '../components/appointment-card.js'

const ROOT = '../'
const API_URL = `${ROOT}api/appointments.php`
const CONNECTION_ERROR =
  'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'

const status = document.querySelector('#status')

// ESTADOS
function showError(text) {
  status.textContent = text
  status.classList.add('status-message--error')
}

// TARJETA DE CITA
function createTags(appointment) {
  const tags = document.createElement('div')
  tags.className = 'appointment-card__tags'

  const name = document.createElement('h3')
  name.className = 'appointment-card__name'
  name.textContent = appointment.patientName
  tags.append(name)

  if (appointment.isExternal) {
    const badge = document.createElement('span')
    badge.className = 'badge badge--external'
    badge.textContent = 'Paciente externo'
    tags.append(badge)
  }

  return tags
}

function createActions(appointment) {
  const actions = document.createElement('div')
  actions.className = 'appointment-card__actions'

  if (appointment.canCancel) {
    actions.append(
      createCancelButton((button) => {
        requestCancel(appointment, button)
      }),
    )
  } else {
    const hint = document.createElement('p')
    hint.className = 'form-hint'
    hint.textContent = 'Solo el paciente puede cancelar esta cita desde su cuenta.'
    actions.append(hint)
  }

  return actions
}

function createAgendaCard(appointment) {
  const card = createAppointmentCard(appointment)

  const details = document.createElement('ul')
  details.className = 'appointment-card__details'

  if (appointment.modality === 'online') {
    details.append(createDetail('videocam', getAppointmentModalityText(appointment.modality), ROOT))

    if (appointment.roomCode && appointment.status === 'scheduled') {
      details.append(createDetail('lock', `Sala: ${formatRoomLink(appointment.roomCode)}`, ROOT))
    } else if (appointment.isExternal && appointment.status === 'scheduled') {
      details.append(createDetail('lock', 'Comparte tu propio enlace de videollamada', ROOT))
    }
  } else {
    details.append(createDetail('building', 'Presencial, en tu consultorio', ROOT))
  }

  if (appointment.phone) {
    details.append(createDetail('phone', appointment.phone, ROOT))
  }

  card.append(createTags(appointment), details)

  if (appointment.notes) {
    card.append(createParagraph('appointment-card__note', 'Motivo de consulta', appointment.notes))
  } else {
    card.append(createParagraph('appointment-card__note', 'Motivo de consulta', 'Sin comentarios'))
  }

  if (appointment.status === 'cancelled' && appointment.cancellationReason) {
    card.append(
      createParagraph('appointment-card__reason', 'Motivo de cancelación', appointment.cancellationReason),
    )
  }

  if (appointment.status === 'scheduled' && (appointment.canCancel || !appointment.isExternal)) {
    card.append(createActions(appointment))
  }

  return card
}

// LISTAS Y CONTADORES
function countByStatus(appointments, statusName) {
  return appointments.filter((appointment) => appointment.status === statusName).length
}

function renderAgenda(appointments) {
  const lists = splitAppointments(appointments)
  const upcoming = lists.upcoming
  const history = lists.history

  document.querySelector('#count-upcoming').textContent = upcoming.length
  document.querySelector('#count-completed').textContent = countByStatus(appointments, 'completed')
  document.querySelector('#count-cancelled').textContent = countByStatus(appointments, 'cancelled')

  document.querySelector('#upcoming-list').replaceChildren(...upcoming.map(createAgendaCard))
  document.querySelector('#history-list').replaceChildren(...history.map(createAgendaCard))

  document.querySelector('#upcoming-empty').hidden = upcoming.length > 0
  document.querySelector('#history-empty').hidden = history.length > 0

  status.textContent = ''
  document.querySelector('#counters').hidden = false
  document.querySelector('#upcoming-section').hidden = false
  document.querySelector('#history-section').hidden = false
}

async function loadAgenda() {
  try {
    const response = await fetch(`${API_URL}?action=agenda`)
    const body = await response.json()

    if (!response.ok) {
      showError(body.error)
      return
    }

    const externalButton = document.querySelector('#external-button')
    externalButton.href = `book.html?psychologist=${body.psychologistId}`
    externalButton.hidden = false

    renderAgenda(body.appointments)
  } catch {
    showError('No pudimos cargar tu agenda. Revisa tu conexión y recarga la página.')
  }
}

// CANCELAR
async function requestCancel(appointment, button) {
  const confirmed = await confirmAction(
    '¿Cancelar esta cita externa?',
    `La cita de ${appointment.patientName} del ${formatLongDate(appointment.date)} a las ${formatTime12h(appointment.time)} se cancelará. Esta acción no se puede deshacer.`,
    'Sí, cancelar cita',
  )

  if (!confirmed) {
    button.focus()
    return
  }

  button.disabled = true
  button.textContent = 'Cancelando...'

  try {
    const response = await fetch(`${API_URL}?action=cancel-external`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointmentId: String(appointment.id) }),
    })
    const body = await response.json()

    if (response.ok) {
      await showAlert('Cita cancelada', 'La cita externa fue cancelada y el horario quedó libre.', 'success')
    } else {
      await showAlert('No pudimos cancelar la cita', body.error, 'error')
    }
  } catch {
    await showAlert('No pudimos cancelar la cita', CONNECTION_ERROR, 'error')
  }

  loadAgenda()
}

// INICIO
async function initPanelPage() {
  const user = await getCurrentUser(ROOT)

  if (user === null) {
    window.location.href = `login.html?return=${encodeURIComponent('psychologist-panel.html')}`
    return
  }

  if (user.role !== 'psychologist') {
    window.location.href = getPanelUrl(user.role, ROOT)
    return
  }

  document.querySelector('.page-title').textContent = `Agenda de ${user.fullName}`
  loadAgenda()
}

initPanelPage()
