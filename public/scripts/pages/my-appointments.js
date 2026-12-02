import {
  formatPrice,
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
function createActions(appointment, cancelLimitHours) {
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
    hint.textContent = `Ya no puedes cancelar en línea porque faltan menos de ${cancelLimitHours} horas. Comunícate con tu especialista.`
    actions.append(hint)
  }

  return actions
}

function createPatientCard(appointment, cancelLimitHours) {
  const card = createAppointmentCard(appointment)

  const name = document.createElement('h3')
  name.className = 'appointment-card__name'

  const profileLink = document.createElement('a')
  profileLink.href = `psychologist.html?id=${appointment.psychologistId}`
  profileLink.textContent = appointment.psychologistName
  name.append(profileLink)

  const specialty = document.createElement('p')
  specialty.className = 'appointment-card__specialty'
  specialty.textContent = appointment.specialty

  const details = document.createElement('ul')
  details.className = 'appointment-card__details'

  if (appointment.modality === 'online') {
    details.append(createDetail('videocam', getAppointmentModalityText(appointment.modality), ROOT))

    if (appointment.roomCode && appointment.status === 'scheduled') {
      details.append(createDetail('lock', `Sala: ${formatRoomLink(appointment.roomCode)}`, ROOT))
    }
  } else {
    details.append(createDetail('building', getAppointmentModalityText(appointment.modality), ROOT))
    details.append(createDetail('map-pin', appointment.officeAddress, ROOT))
  }

  const price = createParagraph(
    'appointment-card__price',
    'Costo',
    `${formatPrice(appointment.price)}, se paga directamente con el profesional`,
  )

  card.append(name, specialty, details, price)

  if (appointment.notes) {
    card.append(createParagraph('appointment-card__note', 'Motivo de consulta', appointment.notes))
  }

  if (appointment.status === 'cancelled' && appointment.cancellationReason) {
    card.append(
      createParagraph('appointment-card__reason', 'Motivo de cancelación', appointment.cancellationReason),
    )
  }

  if (appointment.status === 'scheduled') {
    card.append(createActions(appointment, cancelLimitHours))
  }

  return card
}

// LISTAS
function renderAppointments(appointments, cancelLimitHours) {
  const lists = splitAppointments(appointments)
  const upcoming = lists.upcoming
  const history = lists.history

  document.querySelector('#cancel-rule').textContent =
    `Puedes cancelar una cita hasta ${cancelLimitHours} horas antes de que empiece.`

  document.querySelector('#upcoming-list').replaceChildren(
    ...upcoming.map((appointment) => createPatientCard(appointment, cancelLimitHours)),
  )
  document.querySelector('#history-list').replaceChildren(
    ...history.map((appointment) => createPatientCard(appointment, cancelLimitHours)),
  )

  document.querySelector('#upcoming-empty').hidden = upcoming.length > 0
  document.querySelector('#cancel-rule').hidden = upcoming.length === 0
  document.querySelector('#history-empty').hidden = history.length > 0

  status.textContent = ''
  document.querySelector('#upcoming-section').hidden = false
  document.querySelector('#history-section').hidden = false
}

async function loadAppointments() {
  try {
    const response = await fetch(`${API_URL}?action=mine`)
    const body = await response.json()

    if (!response.ok) {
      showError(body.error)
      return
    }

    renderAppointments(body.appointments, body.cancelLimitHours)
  } catch {
    showError('No pudimos cargar tus citas. Revisa tu conexión y recarga la página.')
  }
}

// CANCELAR
async function requestCancel(appointment, button) {
  const confirmed = await confirmAction(
    '¿Cancelar esta cita?',
    `Tu cita con ${appointment.psychologistName} del ${formatLongDate(appointment.date)} a las ${formatTime12h(appointment.time)} se cancelará. Esta acción no se puede deshacer.`,
    'Sí, cancelar cita',
  )

  if (!confirmed) {
    button.focus()
    return
  }

  button.disabled = true
  button.textContent = 'Cancelando...'

  try {
    const response = await fetch(`${API_URL}?action=cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointmentId: String(appointment.id) }),
    })
    const body = await response.json()

    if (response.ok) {
      await showAlert('Cita cancelada', 'Tu cita fue cancelada. Puedes agendar otra cuando quieras.', 'success')
    } else {
      await showAlert('No pudimos cancelar tu cita', body.error, 'error')
    }
  } catch {
    await showAlert('No pudimos cancelar tu cita', CONNECTION_ERROR, 'error')
  }

  loadAppointments()
}

// INICIO
async function initMyAppointmentsPage() {
  const user = await getCurrentUser(ROOT)

  if (user === null) {
    window.location.href = `login.html?return=${encodeURIComponent('my-appointments.html')}`
    return
  }

  if (user.role !== 'patient') {
    window.location.href = getPanelUrl(user.role, ROOT)
    return
  }

  loadAppointments()
}

initMyAppointmentsPage()
