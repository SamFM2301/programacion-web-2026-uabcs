// ERRORES DE FORMULARIO
export function showError(form, name, message) {
  const span = form.querySelector(`[data-error-for="${name}"]`)
  if (span) {
    span.textContent = message
  }

  const field = form.elements[name]
  if (field) {
    field.classList.add('invalid')
    field.setAttribute('aria-invalid', 'true')
  }
}

export function showErrors(form, errors) {
  const names = Object.keys(errors)

  names.forEach((name) => {
    showError(form, name, errors[name])
  })

  if (names.length > 0 && form.elements[names[0]]) {
    form.elements[names[0]].focus()
  }
}

export function clearErrors(form) {
  form.querySelectorAll('[data-error-for]').forEach((span) => {
    span.textContent = ''
  })

  form.querySelectorAll('.invalid').forEach((field) => {
    field.classList.remove('invalid')
    field.removeAttribute('aria-invalid')
  })
}

// MENSAJES
export function showMessage(form, text, type) {
  const message = form.querySelector('.form-message')
  if (!message) {
    return
  }

  message.textContent = text
  message.classList.remove('form-message--error', 'form-message--success')

  if (type === 'error') {
    message.classList.add('form-message--error')
  } else if (type === 'success') {
    message.classList.add('form-message--success')
  }
}

// BOTONES
export function setButtonLoading(button, isLoading, loadingText) {
  if (isLoading) {
    button.dataset.originalText = button.textContent
    button.textContent = loadingText
    button.disabled = true
  } else {
    button.textContent = button.dataset.originalText
    button.disabled = false
  }
}

// LOGIN
export function toggleForm(infoSection, loginForm, registerForm) {
  infoSection.classList.toggle('inverted')

  loginForm.inert = !loginForm.inert
  registerForm.inert = !registerForm.inert
}

export function togglePassword(button, input) {
  const isHidden = input.type === 'password'

  if (isHidden) {
    input.type = 'text'
    button.setAttribute('aria-label', 'Ocultar contraseña')
  } else {
    input.type = 'password'
    button.setAttribute('aria-label', 'Mostrar contraseña')
  }

  button.setAttribute('aria-pressed', String(isHidden))
}
