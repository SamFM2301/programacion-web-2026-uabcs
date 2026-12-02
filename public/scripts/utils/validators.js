// REGLAS
export function isRequired(value) {
  if (value === undefined || value === null) {
    return false
  }
  return String(value).trim() !== ''
}

export function isValidEmail(value) {
  return /^\S+@\S+\.\S+$/.test(value)
}

export function cleanPhone(value) {
  return String(value).replace(/\s/g, '')
}

export function isValidPhone(value) {
  return /^\d{10}$/.test(cleanPhone(value))
}

export function isStrongPassword(value) {
  return (
    value.length >= 8 &&
    value.length <= 72 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value)
  )
}

// FORMULARIOS
export function validateLogin(data) {
  const errors = {}

  if (!isRequired(data.email)) {
    errors.email = 'Escribe tu correo electrónico.'
  } else if (!isValidEmail(data.email)) {
    errors.email = 'Escribe un correo válido, por ejemplo ejemplo@correo.com.'
  }

  if (!isRequired(data.password)) {
    errors.password = 'Escribe tu contraseña.'
  }

  return errors
}

export function validateRegister(data) {
  const errors = {}
  const fullName = String(data.fullName || '').trim()

  if (!isRequired(fullName)) {
    errors.fullName = 'Escribe tu nombre completo.'
  } else if (fullName.length < 3 || fullName.length > 100) {
    errors.fullName = 'El nombre debe tener entre 3 y 100 caracteres.'
  }

  if (!isRequired(data.email)) {
    errors.email = 'Escribe tu correo electrónico.'
  } else if (!isValidEmail(data.email)) {
    errors.email = 'Escribe un correo válido, por ejemplo ejemplo@correo.com.'
  }

  if (!isRequired(data.phone)) {
    errors.phone = 'Escribe tu teléfono.'
  } else if (!isValidPhone(data.phone)) {
    errors.phone = 'El teléfono debe tener 10 dígitos, sin letras ni símbolos.'
  }

  if (!isRequired(data.password)) {
    errors.password = 'Escribe una contraseña.'
  } else if (!isStrongPassword(data.password)) {
    errors.password =
      'Usa de 8 a 72 caracteres, con una mayúscula, una minúscula y un número.'
  }

  if (!isRequired(data.passwordConfirm)) {
    errors.passwordConfirm = 'Confirma tu contraseña.'
  } else if (data.passwordConfirm !== data.password) {
    errors.passwordConfirm = 'Las contraseñas no coinciden.'
  }

  if (data.acceptPrivacy !== 'yes') {
    errors.acceptPrivacy =
      'Debes aceptar el tratamiento de tus datos para continuar.'
  }

  return errors
}
