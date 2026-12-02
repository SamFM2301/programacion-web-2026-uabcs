import { formatPrice, getModalityText, createIcon } from '../utils/format.js'

// TARJETA
function createDetail(iconName, text, root) {
  const item = document.createElement('li')
  item.append(createIcon(iconName, root), document.createTextNode(text))
  return item
}

export function createPsychologistCard(psychologist, root) {
  const card = document.createElement('li')
  card.className = 'psychologist-card'

  const header = document.createElement('div')
  header.className = 'psychologist-card__header'

  const photo = document.createElement('img')
  photo.className = 'psychologist-card__photo'
  photo.src = `${root}assets/img/psychologist-profile.webp`
  photo.alt = ''
  photo.width = 64
  photo.height = 64

  const titles = document.createElement('div')

  const name = document.createElement('h3')
  name.className = 'psychologist-card__name'
  name.textContent = psychologist.fullName

  const specialty = document.createElement('p')
  specialty.className = 'psychologist-card__specialty'
  specialty.textContent = psychologist.specialty

  titles.append(name, specialty)
  header.append(photo, titles)

  let modalityIcon = 'building'
  if (psychologist.offersOnline) {
    modalityIcon = 'videocam'
  }

  const details = document.createElement('ul')
  details.className = 'psychologist-card__details'
  details.append(
    createDetail('map-pin', `${psychologist.city}, B.C.S.`, root),
    createDetail(modalityIcon, getModalityText(psychologist), root),
  )

  const price = document.createElement('p')
  price.className = 'psychologist-card__price'
  const priceValue = document.createElement('strong')
  priceValue.textContent = formatPrice(psychologist.price)
  price.append(priceValue, document.createTextNode(' por sesión'))

  const link = document.createElement('a')
  link.className = 'btn btn--primary'
  link.href = `${root}pages/psychologist.html?id=${psychologist.id}`
  link.textContent = 'Ver perfil'
  link.setAttribute('aria-label', `Ver perfil de ${psychologist.fullName}`)

  card.append(header, details, price, link)
  return card
}
