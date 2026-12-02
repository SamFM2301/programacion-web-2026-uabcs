import { createPsychologistCard } from '../components/psychologist-card.js'
import { showErrors, clearErrors } from '../utils/ui.js'

const ROOT = '../'
const API_URL = `${ROOT}api/psychologists.php`
const FILTER_NAMES = ['name', 'specialty', 'modality', 'city', 'minPrice', 'maxPrice']

const form = document.querySelector('#filters')
const status = document.querySelector('#status')
const list = document.querySelector('#psychologists')
const emptyState = document.querySelector('#empty-state')

let lastRequest = 0

// ESTADOS
function showStatus(text, isError) {
  status.textContent = text
  status.classList.toggle('status-message--error', isError)
}

// FILTROS
function addOptions(select, items) {
  items.forEach((item) => {
    const option = document.createElement('option')
    option.value = item.id
    option.textContent = item.name
    select.append(option)
  })
}

async function loadFilterOptions() {
  const response = await fetch(`${API_URL}?action=filters`)

  if (!response.ok) {
    throw new Error('Respuesta no válida')
  }

  const body = await response.json()
  addOptions(form.elements.specialty, body.specialties)
  addOptions(form.elements.city, body.cities)
}

function fillFormFromUrl() {
  const params = new URLSearchParams(window.location.search)

  FILTER_NAMES.forEach((name) => {
    const value = params.get(name)

    if (value !== null) {
      form.elements[name].value = value
    }
  })
}

function readFilters() {
  const filters = {}

  FILTER_NAMES.forEach((name) => {
    filters[name] = form.elements[name].value.trim()
  })

  return filters
}

function validateFilters(filters) {
  const errors = {}

  if (filters.name.length > 100) {
    errors.name = 'Escribe un nombre de máximo 100 caracteres.'
  }

  if (filters.minPrice !== '' && Number(filters.minPrice) < 0) {
    errors.minPrice = 'Escribe un precio mínimo de 0 o más.'
  }

  if (filters.maxPrice !== '' && Number(filters.maxPrice) < 0) {
    errors.maxPrice = 'Escribe un precio máximo de 0 o más.'
  }

  if (
    filters.minPrice !== '' &&
    filters.maxPrice !== '' &&
    Number(filters.minPrice) > Number(filters.maxPrice)
  ) {
    errors.maxPrice = 'El precio máximo debe ser mayor o igual al mínimo.'
  }

  return errors
}

// BUSQUEDA
async function search() {
  clearErrors(form)

  const filters = readFilters()
  const errors = validateFilters(filters)

  if (Object.keys(errors).length > 0) {
    showErrors(form, errors)
    return
  }

  const params = new URLSearchParams()
  FILTER_NAMES.forEach((name) => {
    if (filters[name] !== '') {
      params.set(name, filters[name])
    }
  })

  history.replaceState(null, '', `?${params.toString()}`)

  lastRequest = lastRequest + 1
  const requestNumber = lastRequest

  showStatus('Buscando especialistas...', false)
  list.setAttribute('aria-busy', 'true')
  emptyState.hidden = true

  try {
    const response = await fetch(`${API_URL}?${params.toString()}`)
    const body = await response.json()

    if (requestNumber !== lastRequest) {
      return
    }

    if (response.status === 422) {
      showErrors(form, body.fields)
      showStatus(body.error, true)
      return
    }

    if (!response.ok) {
      throw new Error('Respuesta no válida')
    }

    const psychologists = body.psychologists
    list.replaceChildren(
      ...psychologists.map((psychologist) => createPsychologistCard(psychologist, ROOT)),
    )

    if (psychologists.length === 0) {
      showStatus('', false)
      emptyState.hidden = false
    } else if (psychologists.length === 1) {
      showStatus('Encontramos 1 especialista.', false)
    } else {
      showStatus(`Encontramos ${psychologists.length} especialistas.`, false)
    }
  } catch {
    list.replaceChildren()
    showStatus(
      'No pudimos cargar los especialistas. Revisa tu conexión y vuelve a intentarlo.',
      true,
    )
  } finally {
    list.removeAttribute('aria-busy')
  }
}

function clearFilters() {
  form.reset()
  search()
}

// EVENTOS
form.addEventListener('submit', (event) => {
  event.preventDefault()
  search()
})

form.querySelectorAll('select').forEach((select) => {
  select.addEventListener('change', search)
})

document.querySelector('#clear-filters').addEventListener('click', clearFilters)
document.querySelector('#empty-clear').addEventListener('click', clearFilters)

// INICIO
async function initSearchPage() {
  showStatus('Cargando filtros...', false)

  try {
    await loadFilterOptions()
  } catch {
    showStatus(
      'No pudimos cargar las opciones de los filtros. Recarga la página para intentarlo de nuevo.',
      true,
    )
    return
  }

  fillFormFromUrl()
  search()
}

initSearchPage()
