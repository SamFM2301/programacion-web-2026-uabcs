import {
  formatPrice,
  formatTime12h,
  formatLongDate,
  formatDayMonth,
  getDayNumber,
  getAppointmentModalityText,
  formatRoomLink,
} from '../utils/format.js'
import { getCurrentUser, getPanelUrl } from '../utils/session.js'
import { confirmAction } from '../utils/alerts.js'

const ROOT = '../'
const API_URL = `${ROOT}api/appointments.php`
const CONNECTION_ERROR =
  'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
const LAST_STEP = 4
const FIELD_STEPS = { modality: 1, slot: 2, externalName: 3, notes: 3 }

const psychologistId = new URLSearchParams(window.location.search).get('psychologist')
const storageKey = `mente-booking-${psychologistId}`

const status = document.querySelector('#status')
const booking = document.querySelector('#booking')
const form = document.querySelector('#booking-form')
const nextButton = document.querySelector('#next-button')
const prevButton = document.querySelector('#prev-button')
const bookingMessage = document.querySelector('#booking-message')
const dayList = document.querySelector('#day-list')
const timeGroups = document.querySelector('#time-groups')
const slotsStatus = document.querySelector('#slots-status')
const prevWeekButton = document.querySelector('#prev-week')
const nextWeekButton = document.querySelector('#next-week')
const notesInput = document.querySelector('#notes')
const externalInput = document.querySelector('#external-name')
const successSection = document.querySelector('#success')
const failureSection = document.querySelector('#failure')

let psychologist = null
let user = null
let sessionMinutes = 60
let days = []

const state = {
  step: 1,
  modality: '',
  week: 0,
  date: '',
  time: '',
  notes: '',
  externalName: '',
}

// PROGRESO GUARDADO
function loadState() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey))

    if (saved) {
      Object.assign(state, saved)
    }
  } catch {
    return
  }
}

function saveState() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    return
  }
}

function clearState() {
  try {
    sessionStorage.removeItem(storageKey)
  } catch {
    return
  }
}

// ERRORES
function showError(text) {
  status.textContent = text
  status.classList.add('status-message--error')
}

function showFieldError(name, text) {
  const error = form.querySelector(`[data-error-for="${name}"]`)

  if (error) {
    error.textContent = text
  }

  if (name === 'externalName') {
    externalInput.classList.add('invalid')
    externalInput.setAttribute('aria-invalid', 'true')
  }

  if (name === 'notes') {
    notesInput.classList.add('invalid')
    notesInput.setAttribute('aria-invalid', 'true')
  }
}

function clearFieldErrors() {
  form.querySelectorAll('.field-error').forEach((error) => {
    error.textContent = ''
  })

  externalInput.classList.remove('invalid')
  externalInput.removeAttribute('aria-invalid')
  notesInput.classList.remove('invalid')
  notesInput.removeAttribute('aria-invalid')

  bookingMessage.textContent = ''
  bookingMessage.classList.remove('status-message--error')
}

function showBookingMessage(text) {
  bookingMessage.textContent = text
  bookingMessage.classList.add('status-message--error')
}

// RESUMEN
function renderDetails(list, items) {
  list.replaceChildren()

  items.forEach((item) => {
    const row = document.createElement('div')
    const label = document.createElement('dt')
    const value = document.createElement('dd')

    label.textContent = item[0]
    value.textContent = item[1]

    row.append(label, value)
    list.append(row)
  })
}

function getChosenText(value, text) {
  if (value === '') {
    return 'Sin elegir'
  }

  return text
}

function renderSummary() {
  renderDetails(document.querySelector('#summary-details'), [
    ['Modalidad', getChosenText(state.modality, getAppointmentModalityText(state.modality))],
    ['Fecha', getChosenText(state.date, formatLongDate(state.date))],
    ['Hora', getChosenText(state.time, formatTime12h(state.time))],
    ['Duración', `${sessionMinutes} minutos`],
    ['Costo', formatPrice(psychologist.price)],
  ])

  updateNavButtons()
}

function renderConfirmation() {
  const items = [
    ['Especialista', `${psychologist.fullName}, ${psychologist.specialty}`],
    ['Modalidad', getAppointmentModalityText(state.modality)],
    ['Fecha', formatLongDate(state.date)],
    ['Hora', formatTime12h(state.time)],
    ['Duración', `${sessionMinutes} minutos`],
  ]

  if (user.role === 'psychologist') {
    items.push(['Paciente', state.externalName.trim()])
  } else {
    items.push(['Paciente', user.fullName])
    items.push(['Teléfono', user.phone])
  }

  if (state.modality === 'in_person') {
    items.push(['Dirección', psychologist.officeAddress])
  } else if (user.role === 'psychologist') {
    items.push(['Sala en línea', 'Comparte tu propio enlace de videollamada con el paciente.'])
  } else {
    items.push(['Sala en línea', 'Se genera tu enlace de Google Meet al confirmar.'])
  }

  if (state.notes.trim() !== '') {
    items.push(['Qué quieres trabajar', state.notes.trim()])
  }

  items.push(['Costo', formatPrice(psychologist.price)])

  renderDetails(document.querySelector('#confirm-details'), items)
}

// PASOS
const STEP_HINTS = {
  1: 'Elige una modalidad para continuar.',
  2: 'Elige un día y una hora para continuar.',
  3: 'Escribe el nombre del paciente para continuar.',
}

function isStepComplete(step) {
  if (step === 1) {
    return state.modality !== ''
  }

  if (step === 2) {
    return state.date !== '' && state.time !== ''
  }

  if (step === 3 && user.role === 'psychologist') {
    return state.externalName.trim().length >= 3
  }

  return true
}

function updateNavButtons() {
  const isComplete = isStepComplete(state.step)
  const hint = document.querySelector('#next-hint')

  prevButton.hidden = state.step === 1
  nextButton.disabled = !isComplete

  if (isComplete) {
    hint.textContent = ''
  } else {
    hint.textContent = STEP_HINTS[state.step]
  }

  if (state.step === LAST_STEP) {
    nextButton.textContent = 'Confirmar cita'
  } else {
    nextButton.textContent = 'Continuar'
  }
}

function showStep(step, moveFocus) {
  state.step = step
  saveState()

  form.querySelectorAll('.booking-step').forEach((section) => {
    section.hidden = Number(section.dataset.step) !== step
  })

  document.querySelectorAll('.steps__item').forEach((item) => {
    const itemStep = Number(item.dataset.stepItem)
    item.removeAttribute('aria-current')
    item.classList.remove('steps__item--done')

    if (itemStep === step) {
      item.setAttribute('aria-current', 'step')
    }

    if (itemStep < step) {
      item.classList.add('steps__item--done')
    }
  })

  if (step === 2) {
    loadWeek(state.week)
  }

  if (step === LAST_STEP) {
    renderConfirmation()
  }

  updateNavButtons()

  if (moveFocus) {
    const title = form.querySelector(`[data-step="${step}"] .booking-step__title`)
    title.setAttribute('tabindex', '-1')
    title.focus()
  }
}

function validateStep(step) {
  clearFieldErrors()

  if (step === 1 && state.modality === '') {
    showFieldError('modality', 'Elige cómo quieres tu sesión.')
    return false
  }

  if (step === 2 && (state.date === '' || state.time === '')) {
    showFieldError('slot', 'Elige un día y una hora para tu cita.')
    return false
  }

  if (step === 3) {
    let isValid = true
    const nameLength = state.externalName.trim().length

    if (user.role === 'psychologist' && (nameLength < 3 || nameLength > 100)) {
      showFieldError('externalName', 'Escribe el nombre del paciente (de 3 a 100 caracteres).')
      isValid = false
    }

    if (state.notes.length > 500) {
      showFieldError('notes', 'Escribe un motivo de máximo 500 caracteres.')
      isValid = false
    }

    return isValid
  }

  return true
}

// FECHA Y HORA
function hasAvailableSlot(day) {
  return day.slots.some((slot) => slot.available)
}

function showSlotsError(text) {
  slotsStatus.textContent = text
  slotsStatus.classList.add('status-message--error')
}

async function loadWeek(week) {
  state.week = week
  saveState()

  dayList.replaceChildren()
  timeGroups.replaceChildren()
  slotsStatus.textContent = 'Cargando horarios...'
  slotsStatus.classList.remove('status-message--error')
  prevWeekButton.disabled = true
  nextWeekButton.disabled = true

  try {
    const response = await fetch(
      `${API_URL}?action=availability&psychologist=${psychologistId}&week=${week}`,
    )
    const body = await response.json()

    if (!response.ok) {
      showSlotsError(body.error)
      prevWeekButton.disabled = week === 0
      return
    }

    days = body.days
    prevWeekButton.disabled = week === 0
    nextWeekButton.disabled = week >= body.lastWeek
    document.querySelector('#week-label').textContent =
      `Del ${formatDayMonth(days[0].date)} al ${formatDayMonth(days[6].date)}`

    renderDays()
  } catch {
    showSlotsError(CONNECTION_ERROR)
  }
}

function createDayButton(day) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'day-button'
  button.setAttribute('aria-pressed', String(day.date === state.date))
  button.setAttribute('aria-label', formatLongDate(day.date))

  const name = document.createElement('span')
  name.className = 'day-button__name'
  name.textContent = day.dayName.slice(0, 3)

  const number = document.createElement('span')
  number.className = 'day-button__number'
  number.textContent = getDayNumber(day.date)

  button.append(name, number)

  if (!hasAvailableSlot(day)) {
    const note = document.createElement('span')
    note.className = 'day-button__note'

    if (day.slots.length === 0) {
      note.textContent = 'Cerrado'
    } else {
      note.textContent = 'Sin horarios'
    }

    button.append(note)
    button.disabled = true
  }

  button.addEventListener('click', () => {
    selectDay(day.date)
  })

  return button
}

function renderDays() {
  dayList.replaceChildren(...days.map(createDayButton))
  timeGroups.replaceChildren()
  slotsStatus.classList.remove('status-message--error')

  const selectedDay = days.find((day) => day.date === state.date)

  if (selectedDay && hasAvailableSlot(selectedDay)) {
    renderTimes(selectedDay)
  } else if (days.some(hasAvailableSlot)) {
    slotsStatus.textContent = 'Elige un día para ver los horarios.'
  } else {
    slotsStatus.textContent = 'No hay horarios disponibles esta semana. Prueba con la siguiente.'
  }

  renderSummary()
}

function selectDay(date) {
  if (state.date !== date) {
    state.date = date
    state.time = ''
  }

  saveState()
  renderDays()
  renderSummary()
}

function createTimeGroup(title, slots, day) {
  const group = document.createElement('div')
  group.className = 'time-group'

  const heading = document.createElement('h3')
  heading.className = 'time-group__title'
  heading.textContent = title

  const list = document.createElement('div')
  list.className = 'time-list'
  list.setAttribute('role', 'group')
  list.setAttribute('aria-label', `Horarios de la ${title.toLowerCase()}`)

  slots.forEach((slot) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'time-button'
    button.textContent = formatTime12h(slot.time)
    button.setAttribute('aria-pressed', String(slot.time === state.time))

    if (!slot.available) {
      button.disabled = true
      button.setAttribute('aria-label', `${formatTime12h(slot.time)}, no disponible`)
    }

    button.addEventListener('click', () => {
      state.time = slot.time
      saveState()
      clearFieldErrors()
      renderTimes(day)
      renderSummary()
    })

    list.append(button)
  })

  group.append(heading, list)
  return group
}

function renderTimes(day) {
  const chosen = day.slots.find((slot) => slot.time === state.time)

  if (!chosen || !chosen.available) {
    state.time = ''
    saveState()
  }

  const morning = day.slots.filter((slot) => Number(slot.time.slice(0, 2)) < 12)
  const afternoon = day.slots.filter((slot) => Number(slot.time.slice(0, 2)) >= 12)
  const groups = []

  if (morning.length > 0) {
    groups.push(createTimeGroup('Mañana', morning, day))
  }

  if (afternoon.length > 0) {
    groups.push(createTimeGroup('Tarde', afternoon, day))
  }

  slotsStatus.textContent = `Horarios del ${formatLongDate(day.date)}:`
  timeGroups.replaceChildren(...groups)
}

// ENVIO DE LA CITA
function handleFieldErrors(fields, message) {
  let firstStep = LAST_STEP

  Object.keys(fields).forEach((name) => {
    if (FIELD_STEPS[name] < firstStep) {
      firstStep = FIELD_STEPS[name]
    }
  })

  if (fields.slot) {
    state.time = ''
    renderSummary()
  }

  showStep(firstStep, true)

  Object.keys(fields).forEach((name) => {
    showFieldError(name, fields[name])
  })

  showBookingMessage(message)
}

function showSuccess(appointment) {
  clearState()
  booking.hidden = true
  document.querySelector('#back-link').hidden = true

  const items = [
    ['Especialista', `${appointment.psychologistName}, ${appointment.specialty}`],
    ['Paciente', appointment.patientName],
    ['Fecha', formatLongDate(appointment.date)],
    ['Hora', formatTime12h(appointment.time)],
    ['Modalidad', getAppointmentModalityText(appointment.modality)],
  ]

  if (appointment.modality === 'in_person') {
    items.push(['Dirección', appointment.officeAddress])
  }

  if (appointment.roomCode) {
    items.push(['Sala en línea', formatRoomLink(appointment.roomCode)])
  } else if (appointment.modality === 'online') {
    items.push(['Sala en línea', 'Comparte tu propio enlace de videollamada con el paciente.'])
  }

  items.push(['Costo', `${formatPrice(appointment.price)}. Se paga directamente con el profesional.`])

  renderDetails(document.querySelector('#success-details'), items)

  const successLink = document.querySelector('#success-link')
  successLink.href = getPanelUrl(user.role, ROOT)

  if (user.role === 'psychologist') {
    document.querySelector('#success-text').textContent =
      `La cita de ${appointment.patientName} quedó registrada en tu agenda.`
    successLink.textContent = 'Ir a mi panel'
  } else {
    document.querySelector('#success-text').textContent =
      'Te esperamos. Puedes consultar o cancelar tu cita desde Mis citas.'
  }

  successSection.hidden = false
  document.querySelector('#success-title').focus()
}

function showFailure(text) {
  booking.hidden = true
  failureSection.hidden = false
  document.querySelector('#failure-text').textContent = text
  document.querySelector('#failure-title').focus()
}

async function confirmBooking() {
  const confirmed = await confirmAction(
    '¿Estás seguro de agendar esta cita?',
    `Con ${psychologist.fullName} el ${formatLongDate(state.date)} a las ${formatTime12h(state.time)}.`,
    'Sí, agendar cita',
  )

  if (confirmed) {
    sendBooking()
  } else {
    nextButton.focus()
  }
}

async function sendBooking() {
  nextButton.disabled = true
  prevButton.disabled = true
  nextButton.textContent = 'Agendando cita...'

  let response = null
  let body = null

  try {
    response = await fetch(`${API_URL}?action=book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        psychologistId,
        modality: state.modality,
        date: state.date,
        time: state.time,
        notes: state.notes.trim(),
        externalName: state.externalName.trim(),
      }),
    })
    body = await response.json()
  } catch {
    body = { error: CONNECTION_ERROR }
  }

  nextButton.disabled = false
  prevButton.disabled = false
  updateNavButtons()

  if (response && response.ok) {
    showSuccess(body.appointment)
  } else if (body.fields) {
    handleFieldErrors(body.fields, body.error)
  } else {
    showFailure(body.error)
  }
}

// EVENTOS
form.addEventListener('submit', (event) => {
  event.preventDefault()

  if (!validateStep(state.step)) {
    return
  }

  if (state.step < LAST_STEP) {
    showStep(state.step + 1, true)
  } else {
    confirmBooking()
  }
})

prevButton.addEventListener('click', () => {
  clearFieldErrors()
  showStep(state.step - 1, true)
})

form.querySelectorAll('[name="modality"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    state.modality = radio.value
    saveState()
    clearFieldErrors()
    renderSummary()
  })
})

prevWeekButton.addEventListener('click', () => {
  loadWeek(state.week - 1)
})

nextWeekButton.addEventListener('click', () => {
  loadWeek(state.week + 1)
})

notesInput.addEventListener('input', () => {
  state.notes = notesInput.value
  saveState()
})

externalInput.addEventListener('input', () => {
  state.externalName = externalInput.value
  saveState()
  updateNavButtons()
})

document.querySelector('#retry-button').addEventListener('click', () => {
  failureSection.hidden = true
  booking.hidden = false
  showStep(LAST_STEP, true)
})

// INICIO
function setupForm() {
  document.querySelector('#booking-subtitle').textContent =
    `Con ${psychologist.fullName}, ${psychologist.specialty}`
  document.querySelector('#summary-name').textContent = psychologist.fullName
  document.querySelector('#summary-specialty').textContent = psychologist.specialty
  document.querySelector('#option-address').textContent = psychologist.officeAddress

  document.querySelector('#option-online').hidden = !psychologist.offersOnline
  document.querySelector('#option-in-person').hidden = !psychologist.offersInPerson

  if (!psychologist.offersOnline) {
    state.modality = 'in_person'
  }

  if (!psychologist.offersInPerson) {
    state.modality = 'online'
  }

  form.querySelectorAll('[name="modality"]').forEach((radio) => {
    radio.checked = radio.value === state.modality
  })

  if (user.role === 'psychologist') {
    document.querySelector('#patient-fields').hidden = true
    document.querySelector('#external-fields').hidden = false
    document.querySelector('#step-3-title').textContent = 'Datos del paciente'
    document.querySelector('#booking-title').textContent = 'Agenda una cita externa'
  } else {
    document.querySelector('#patient-name').value = user.fullName
    document.querySelector('#patient-phone').value = user.phone
  }

  notesInput.value = state.notes
  externalInput.value = state.externalName

  if (state.modality === '') {
    state.step = 1
  } else if (state.step > 2 && state.time === '') {
    state.step = 2
  }

  renderSummary()
}

async function initBookingPage() {
  if (!/^\d+$/.test(psychologistId || '')) {
    showError('No encontramos a este especialista. Vuelve al buscador para elegir otro.')
    return
  }

  document.querySelector('#back-link').href = `psychologist.html?id=${psychologistId}`

  const currentUser = await getCurrentUser(ROOT)

  if (currentUser === null) {
    const returnPage = `book.html?psychologist=${psychologistId}`
    window.location.href = `login.html?return=${encodeURIComponent(returnPage)}`
    return
  }

  if (currentUser.role === 'admin') {
    showError('Para agendar una cita necesitas una cuenta de paciente.')
    return
  }

  if (currentUser.role === 'psychologist') {
    const backLink = document.querySelector('#back-link')
    backLink.href = getPanelUrl('psychologist', ROOT)
    backLink.textContent = '← Volver a mi panel'
  }

  try {
    const response = await fetch(`${API_URL}?action=booking-data&psychologist=${psychologistId}`)
    const body = await response.json()

    if (!response.ok) {
      showError(body.error)
      return
    }

    psychologist = body.psychologist
    user = body.user
    sessionMinutes = body.sessionMinutes
  } catch {
    showError('No pudimos cargar la información. Revisa tu conexión y recarga la página.')
    return
  }

  loadState()
  setupForm()

  status.textContent = ''
  booking.hidden = false
  showStep(state.step, false)
}

initBookingPage()
