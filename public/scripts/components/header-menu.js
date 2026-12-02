const menuButton = document.querySelector('.header__menu-btn')
const nav = document.getElementById('header-nav')

// MENU MOVIL
if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('header__nav--open')

    menuButton.setAttribute('aria-expanded', String(isOpen))

    if (isOpen) {
      menuButton.setAttribute('aria-label', 'Cerrar menú')
    } else {
      menuButton.setAttribute('aria-label', 'Abrir menú')
    }
  })
}
