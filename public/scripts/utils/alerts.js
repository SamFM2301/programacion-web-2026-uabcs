import Swal from '../../vendor/sweetalert2/sweetalert2.esm.all.min.js'

// TEMA DE LAS ALERTAS
function getAlertTheme() {
  if (document.documentElement.dataset.theme === 'dark') {
    return 'dark'
  }

  return 'light'
}

const BUTTON_CLASSES = {
  confirmButton: 'btn btn--primary',
  cancelButton: 'btn btn--secondary',
  actions: 'alert-actions',
}

// CONFIRMACIONES
export async function confirmAction(title, text, confirmText) {
  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    theme: getAlertTheme(),
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'No, regresar',
    reverseButtons: true,
    focusCancel: true,
    buttonsStyling: false,
    customClass: BUTTON_CLASSES,
  })

  return result.isConfirmed
}

// AVISOS
export function showAlert(title, text, icon) {
  return Swal.fire({
    title,
    text,
    icon,
    theme: getAlertTheme(),
    confirmButtonText: 'Entendido',
    buttonsStyling: false,
    customClass: BUTTON_CLASSES,
  })
}

// CONFIRMACION CON CONTRASENA
export async function askPassword(title, text, confirmText) {
  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    theme: getAlertTheme(),
    input: 'password',
    inputLabel: 'Tu contraseña de administrador',
    inputAttributes: { autocomplete: 'current-password', maxlength: '72' },
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'No, regresar',
    reverseButtons: true,
    buttonsStyling: false,
    customClass: BUTTON_CLASSES,
    inputValidator: (value) => {
      if (!value) {
        return 'Escribe tu contraseña para confirmar.'
      }

      return null
    },
  })

  if (!result.isConfirmed) {
    return null
  }

  return result.value
}
