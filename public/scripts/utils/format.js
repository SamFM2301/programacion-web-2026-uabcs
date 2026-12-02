// PRECIOS
export function formatPrice(price) {
  return `$${Number(price).toLocaleString('es-MX')} MXN`
}

// HORAS EN FORMATO DE 12 HORAS
export function formatTime12h(time) {
  const parts = String(time).split(':')
  const hours = Number(parts[0])
  const minutes = parts[1]
  let suffix = 'AM'
  let displayHours = hours

  if (hours >= 12) {
    suffix = 'PM'
  }

  if (hours > 12) {
    displayHours = hours - 12
  }

  if (hours === 0) {
    displayHours = 12
  }

  return `${displayHours}:${minutes} ${suffix}`
}

// MODALIDADES
export function getModalityText(psychologist) {
  if (psychologist.offersOnline && psychologist.offersInPerson) {
    return 'En línea y presencial'
  }

  if (psychologist.offersOnline) {
    return 'En línea'
  }

  return 'Presencial'
}

// ICONOS
export function createIcon(name, root) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'icon')
  svg.setAttribute('aria-hidden', 'true')

  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use')
  use.setAttribute('href', `${root}assets/icons/sprite.svg#${name}`)

  svg.append(use)
  return svg
}

// FECHAS
function toDate(dateText) {
  const parts = String(dateText).split('-')
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
}

export function formatLongDate(dateText) {
  return toDate(dateText).toLocaleDateString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatDayMonth(dateText) {
  return toDate(dateText).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })
}

export function getDayNumber(dateText) {
  return toDate(dateText).getDate()
}

// MODALIDAD DE UNA CITA
export function getAppointmentModalityText(modality) {
  if (modality === 'online') {
    return 'En línea'
  }

  return 'Presencial'
}

export function formatShortDate(dateText) {
  return toDate(dateText).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(dateTimeText) {
  const parts = String(dateTimeText).split(' ')
  return `${formatShortDate(parts[0])}, ${formatTime12h(parts[1].slice(0, 5))}`
}

// SALA EN LINEA
export function formatRoomLink(roomCode) {
  return `https://meet.google.com/${roomCode}`
}
