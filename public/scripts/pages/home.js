const specialtySelect = document.querySelector('#home-specialty')
const chipList = document.querySelector('#specialty-chips')

// ESPECIALIDADES
function addSpecialty(specialty) {
  const option = document.createElement('option')
  option.value = specialty.id
  option.textContent = specialty.name
  specialtySelect.append(option)

  const item = document.createElement('li')
  const chip = document.createElement('a')
  chip.className = 'chip'
  chip.href = `pages/psychologists.html?specialty=${specialty.id}`
  chip.textContent = specialty.name
  item.append(chip)
  chipList.append(item)
}

async function loadSpecialties() {
  try {
    const response = await fetch('api/psychologists.php?action=filters')

    if (!response.ok) {
      return
    }

    const body = await response.json()
    body.specialties.forEach(addSpecialty)
  } catch {
    return
  }
}

loadSpecialties()
