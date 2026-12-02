// USUARIO ACTUAL
export async function getCurrentUser(root) {
  try {
    const response = await fetch(`${root}api/auth.php?action=me`)

    if (!response.ok) {
      return null
    }

    const body = await response.json()
    return body.user
  } catch {
    return null
  }
}

export async function logout(root) {
  await fetch(`${root}api/auth.php?action=logout`, { method: 'POST' })
}

// PANEL SEGUN EL ROL
export function getPanelUrl(role, root) {
  if (role === 'admin') {
    return `${root}pages/admin-panel.html`
  }

  if (role === 'psychologist') {
    return `${root}pages/psychologist-panel.html`
  }

  return `${root}pages/my-appointments.html`
}

export function getPanelLabel(role) {
  if (role === 'admin') {
    return 'Panel de administración'
  }

  if (role === 'psychologist') {
    return 'Mi panel'
  }

  return 'Mis citas'
}
