import {
  formatPrice,
  formatTime12h,
  formatShortDate,
  formatDateTime,
  getAppointmentModalityText,
} from '../utils/format.js'
import { getCurrentUser, getPanelUrl } from '../utils/session.js'
import { showErrors, clearErrors } from '../utils/ui.js'
import { askPassword, showAlert } from '../utils/alerts.js'

const ROOT = '../'
const API_URL = `${ROOT}api/admin.php`
const CONNECTION_ERROR =
  'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'

const STATUS_TEXT = {
  scheduled: 'Agendada',
  completed: 'Completada',
  cancelled: 'Cancelada',
}

const status = document.querySelector('#status')
const detailSection = document.querySelector('#detail-section')
const editSection = document.querySelector('#edit-section')
const editForm = document.querySelector('#edit-form')
const editMessage = document.querySelector('#edit-message')

let psychologists = []
let editingPsychologist = null

// AYUDAS
function showError(text) {
  status.textContent = text
  status.classList.add('status-message--error')
}

async function getJson(action) {
  let response = null

  try {
    response = await fetch(`${API_URL}?action=${action}`)
  } catch {
    throw new Error(CONNECTION_ERROR)
  }

  const body = await response.json()

  if (!response.ok) {
    throw new Error(body.error)
  }

  return body
}

async function postJson(action, data) {
  const response = await fetch(`${API_URL}?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const body = await response.json()

  return { ok: response.ok, body }
}

function createCell(text) {
  const cell = document.createElement('td')
  cell.textContent = text
  return cell
}

function createBadge(text, type) {
  const badge = document.createElement('span')
  badge.className = `badge badge--${type}`
  badge.textContent = text
  return badge
}

function createActionButton(text, className, onClick) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = `btn ${className}`
  button.textContent = text
  button.addEventListener('click', () => {
    onClick(button)
  })
  return button
}

function closePanels() {
  detailSection.hidden = true
  editSection.hidden = true
  editingPsychologist = null
}

// CONTADORES
async function loadSummary() {
  const body = await getJson('summary')

  document.querySelector('#count-psychologists').textContent = body.summary.activePsychologists
  document.querySelector('#count-upcoming').textContent = body.summary.upcomingAppointments
  document.querySelector('#count-cancelled').textContent = body.summary.cancelledAppointments
  document.querySelector('#counters').hidden = false
}

// TABLA DE PSICOLOGOS
function createPsychologistRow(psychologist) {
  const row = document.createElement('tr')

  const nameCell = document.createElement('td')
  const name = document.createElement('strong')
  name.textContent = psychologist.fullName
  const email = document.createElement('span')
  email.className = 'data-table__sub'
  email.textContent = psychologist.email
  nameCell.append(name, email)

  const statusCell = document.createElement('td')

  if (psychologist.isActive) {
    statusCell.append(createBadge('Activo', 'completed'))
  } else {
    statusCell.append(createBadge('Inactivo', 'cancelled'))
  }

  const actionsCell = document.createElement('td')
  const actions = document.createElement('div')
  actions.className = 'data-table__actions'

  actions.append(
    createActionButton('Ver citas', 'btn--secondary', () => {
      showAppointments(psychologist)
    }),
  )

  if (psychologist.isActive) {
    actions.append(
      createActionButton('Editar', 'btn--secondary', () => {
        openEditForm(psychologist)
      }),
      createActionButton('Desactivar', 'btn--secondary btn--danger', (button) => {
        requestDeactivate(psychologist, button)
      }),
    )
  }

  actionsCell.append(actions)

  row.append(
    nameCell,
    createCell(psychologist.specialty),
    createCell(psychologist.city),
    createCell(formatPrice(psychologist.price)),
    createCell(psychologist.totalAppointments),
    statusCell,
    actionsCell,
  )

  return row
}

function fillSelect(select, items) {
  select.replaceChildren(
    ...items.map((item) => {
      const option = document.createElement('option')
      option.value = item.id
      option.textContent = item.name
      return option
    }),
  )
}

async function loadPsychologists() {
  const body = await getJson('psychologists')
  psychologists = body.psychologists

  fillSelect(document.querySelector('#edit-specialty'), body.specialties)
  fillSelect(document.querySelector('#edit-city'), body.cities)

  document.querySelector('#psychologists-body').replaceChildren(
    ...psychologists.map(createPsychologistRow),
  )
  document.querySelector('#psychologists-section').hidden = false
}

// CITAS DE UN PSICOLOGO
function createAppointmentRow(appointment) {
  const row = document.createElement('tr')

  const patientCell = createCell(appointment.patientName)

  if (appointment.isExternal) {
    patientCell.append(' ', createBadge('Externo', 'external'))
  }

  const statusCell = document.createElement('td')
  statusCell.append(createBadge(STATUS_TEXT[appointment.status], appointment.status))

  row.append(
    createCell(formatShortDate(appointment.date)),
    createCell(formatTime12h(appointment.time)),
    patientCell,
    createCell(getAppointmentModalityText(appointment.modality)),
    statusCell,
    createCell(appointment.cancellationReason || '—'),
  )

  return row
}

async function showAppointments(psychologist) {
  closePanels()

  const title = document.querySelector('#detail-title')
  title.textContent = `Citas de ${psychologist.fullName}`
  document.querySelector('#detail-body').replaceChildren()
  document.querySelector('#detail-empty').hidden = true
  detailSection.hidden = false
  title.focus()

  try {
    const body = await getJson(`appointments&psychologist=${psychologist.id}`)

    document.querySelector('#detail-body').replaceChildren(
      ...body.appointments.map(createAppointmentRow),
    )
    document.querySelector('#detail-table').hidden = body.appointments.length === 0
    document.querySelector('#detail-empty').hidden = body.appointments.length > 0
  } catch (error) {
    showAlert('No pudimos cargar las citas', error.message, 'error')
  }
}

// EDITAR
function openEditForm(psychologist) {
  closePanels()
  editingPsychologist = psychologist
  clearErrors(editForm)
  editMessage.textContent = ''
  editMessage.classList.remove('status-message--error')

  editForm.elements.fullName.value = psychologist.fullName
  editForm.elements.price.value = psychologist.price
  editForm.elements.specialtyId.value = psychologist.specialtyId
  editForm.elements.cityId.value = psychologist.cityId
  editForm.elements.offersOnline.checked = psychologist.offersOnline
  editForm.elements.offersInPerson.checked = psychologist.offersInPerson
  editForm.elements.officeAddress.value = psychologist.officeAddress
  editForm.elements.description.value = psychologist.description

  const title = document.querySelector('#edit-title')
  title.textContent = `Editar a ${psychologist.fullName}`
  editSection.hidden = false
  title.focus()
}

function readEditForm() {
  return {
    psychologistId: String(editingPsychologist.id),
    fullName: editForm.elements.fullName.value.trim(),
    price: editForm.elements.price.value.trim(),
    specialtyId: editForm.elements.specialtyId.value,
    cityId: editForm.elements.cityId.value,
    offersOnline: editForm.elements.offersOnline.checked,
    offersInPerson: editForm.elements.offersInPerson.checked,
    officeAddress: editForm.elements.officeAddress.value.trim(),
    description: editForm.elements.description.value.trim(),
  }
}

function validateEditForm(data) {
  const errors = {}
  const price = Number(data.price)

  if (data.fullName.length < 3 || data.fullName.length > 100) {
    errors.fullName = 'Escribe un nombre de 3 a 100 caracteres.'
  }

  if (data.price === '' || Number.isNaN(price) || price < 100 || price > 5000) {
    errors.price = 'Escribe un costo entre $100 y $5,000 MXN.'
  }

  if (!data.offersOnline && !data.offersInPerson) {
    errors.offersOnline = 'Elige al menos una modalidad.'
  }

  if (data.officeAddress.length < 5 || data.officeAddress.length > 255) {
    errors.officeAddress = 'Escribe una dirección de 5 a 255 caracteres.'
  }

  if (data.description.length < 20 || data.description.length > 1000) {
    errors.description = 'Escribe una descripción de 20 a 1000 caracteres.'
  }

  return errors
}

editForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  clearErrors(editForm)
  editMessage.textContent = ''
  editMessage.classList.remove('status-message--error')

  const data = readEditForm()
  const errors = validateEditForm(data)

  if (Object.keys(errors).length > 0) {
    showErrors(editForm, errors)
    return
  }

  const saveButton = document.querySelector('#save-button')
  saveButton.disabled = true
  saveButton.textContent = 'Guardando...'

  try {
    const result = await postJson('update', data)

    if (result.ok) {
      const name = data.fullName
      closePanels()
      await showAlert('Cambios guardados', `Los datos de ${name} se actualizaron.`, 'success')
      loadPsychologists()
    } else {
      if (result.body.fields) {
        showErrors(editForm, result.body.fields)
      }
      editMessage.textContent = result.body.error
      editMessage.classList.add('status-message--error')
    }
  } catch {
    editMessage.textContent = CONNECTION_ERROR
    editMessage.classList.add('status-message--error')
  }

  saveButton.disabled = false
  saveButton.textContent = 'Guardar cambios'
})

document.querySelector('#cancel-edit').addEventListener('click', closePanels)
document.querySelector('#close-detail').addEventListener('click', closePanels)

// DESACTIVAR
function getCancelledText(total) {
  if (total === 0) {
    return 'No tenía citas futuras.'
  }

  if (total === 1) {
    return 'Se canceló 1 cita futura.'
  }

  return `Se cancelaron ${total} citas futuras.`
}

async function requestDeactivate(psychologist, button) {
  const password = await askPassword(
    `¿Desactivar a ${psychologist.fullName}?`,
    'Dejará de aparecer en el buscador, no podrá iniciar sesión y sus citas futuras se cancelarán. Escribe tu contraseña para confirmar.',
    'Sí, desactivar',
  )

  if (password === null) {
    button.focus()
    return
  }

  button.disabled = true
  button.textContent = 'Desactivando...'

  try {
    const result = await postJson('deactivate', {
      psychologistId: String(psychologist.id),
      password,
    })

    if (result.ok) {
      closePanels()
      await showAlert(
        'Especialista desactivado',
        `${psychologist.fullName} fue desactivado. ${getCancelledText(result.body.cancelledAppointments)}`,
        'success',
      )
      loadPanel()
      return
    }

    await showAlert('No se desactivó al especialista', result.body.error, 'error')
  } catch {
    await showAlert('No se desactivó al especialista', CONNECTION_ERROR, 'error')
  }

  button.disabled = false
  button.textContent = 'Desactivar'
}

// BITACORA
function createLogRow(log) {
  const row = document.createElement('tr')

  row.append(
    createCell(formatDateTime(log.changedAt)),
    createCell(`${formatShortDate(log.date)}, ${formatTime12h(log.time)}`),
    createCell(log.psychologistName),
    createCell(log.patientName),
    createCell(log.reason || '—'),
  )

  return row
}

async function loadLogs() {
  const body = await getJson('logs')

  document.querySelector('#logs-body').replaceChildren(...body.logs.map(createLogRow))
  document.querySelector('#logs-table').hidden = body.logs.length === 0
  document.querySelector('#logs-empty').hidden = body.logs.length > 0
  document.querySelector('#logs-section').hidden = false
}

// INICIO
async function loadPanel() {
  try {
    await loadSummary()
    await loadPsychologists()
    await loadLogs()
    status.textContent = ''
  } catch (error) {
    showError(error.message)
  }
}

async function initAdminPanel() {
  const user = await getCurrentUser(ROOT)

  if (user === null) {
    window.location.href = `login.html?return=${encodeURIComponent('admin-panel.html')}`
    return
  }

  if (user.role !== 'admin') {
    window.location.href = getPanelUrl(user.role, ROOT)
    return
  }

  loadPanel()
}

initAdminPanel()
