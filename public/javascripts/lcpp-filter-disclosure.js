(() => {
  const toggle = document.querySelector('#filter-options-toggle')
  const panel = document.querySelector('#filter-options-panel')
  if (!toggle || !panel) return

  const label = toggle.querySelector('[data-filter-toggle-label]')
  const icon = toggle.querySelector('.govuk-accordion-nav__chevron')

  function setExpanded(expanded) {
    toggle.setAttribute('aria-expanded', String(expanded))
    panel.hidden = !expanded
    label.textContent = expanded ? 'Hide' : 'Show'
    icon.classList.toggle('govuk-accordion-nav__chevron--down', !expanded)
  }

  setExpanded(toggle.dataset.initialExpanded === 'true')
  toggle.classList.remove('govuk-!-display-none')
  toggle.addEventListener('click', () => {
    setExpanded(toggle.getAttribute('aria-expanded') !== 'true')
  })
})()
