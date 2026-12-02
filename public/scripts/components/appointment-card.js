import { formatTime12h, formatLongDate, createIcon } from '../utils/format.js'

const STATUS_TEXT = {
  scheduled: 'Agendada',
  completed: 'Completada',
  cancelled: 'Cancelada',
}

// PARTES DE LA TARJETA
export function createDetail(iconName, text, root) {
  const item = document.createElement('li')
  item.append(createIcon(iconName, root), document.createTextNode(text))
  return item
}

export function createParagraph(className, label, text) {
  const paragraph = document.createElement('p')
  paragraph.className = className

  const strong = document.createElement('strong')
  strong.textContent = `${label}: `

  paragraph.append(strong, document.createTextNode(text))
  return paragraph
}

export function createCancelButton(onClick) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'btn btn--secondary btn--danger'
  button.textContent = 'Cancelar cita'
  button.addEventListener('click', () => {
    onClick(button)
  })
  return button
}

// TARJETA BASE
export function createAppointmentCard(appointment) {
  const card = document.createElement('li')
  card.className = `appointment-card appointment-card--${appointment.status}`

  const header = document.createElement('div')
  header.className = 'appointment-card__header'

  const when = document.createElement('p')
  when.className = 'appointment-card__when'
  when.textContent = `${formatLongDate(appointment.date)}, ${formatTime12h(appointment.time)}`

  const badge = document.createElement('span')
  badge.className = `badge badge--${appointment.status}`
  badge.textContent = STATUS_TEXT[appointment.status]

  header.append(when, badge)
  card.append(header)

  return card
}

// LISTAS
export function splitAppointments(appointments) {
  return {
    upcoming: appointments.filter((appointment) => appointment.status === 'scheduled'),
    history: appointments.filter((appointment) => appointment.status !== 'scheduled').reverse(),
  }
}
