// Tabbed memory notes panel displayed inside each album detail page.
function memoryNotes(p, metadata) {
  const notes = Array.isArray(p.notes) && p.notes.length ? p.notes : null
  if (!notes) {
    return `<section class="notebook rail" aria-label="Thông tin kỷ niệm">${metadata}</section>`
  }
  return `<section class="notebook rail" data-notes aria-label="Ghi chú kỷ niệm ${escapeHtml(p.title)}">
    ${metadata}
    <div class="note-layout">
      <div class="note-margin">
        <h2 class="folio">Ghi chú</h2>
        <div class="note-tabs" role="tablist" aria-label="Chọn mục ghi chú" aria-orientation="${compactNotes.matches ? 'horizontal' : 'vertical'}">
          ${notes
            .map(
              ([name], i) => `<button type="button" id="tab-${i}" role="tab" data-note="${i}" aria-selected="${!i}" aria-controls="note-${i}" tabindex="${i ? -1 : 0}">
                <span>${escapeHtml(name)}</span>${arr}
              </button>`,
            )
            .join('')}
        </div>
      </div>
      <div class="note-pages">
        ${notes
          .map(
            ([, line, title, body, sub, detail], i) => `<div class="note-page" role="tabpanel" id="note-${i}" aria-labelledby="tab-${i}" tabindex="0" ${i ? 'inert' : ''}>
              <h3>${escapeHtml(line)}</h3>
              <div class="note-copy">
                <div><h4 class="folio">${escapeHtml(title)}</h4><p>${escapeHtml(body)}</p></div>
                <div><h4 class="folio">${escapeHtml(sub)}</h4><p>${escapeHtml(detail)}</p></div>
              </div>
            </div>`,
          )
          .join('')}
      </div>
    </div>
  </section>`
}

function chooseNote(button) {
  const area = button.closest('[data-notes]')
  if (!area) return
  const index = Number(button.dataset.note)
  if (button.matches('[aria-pressed="true"],[aria-selected="true"]')) return
  for (const control of area.querySelectorAll('[data-note]')) {
    const active = Number(control.dataset.note) === index
    const tab = control.getAttribute('role') === 'tab'
    control.setAttribute(tab ? 'aria-selected' : 'aria-pressed', active)
    if (tab) control.tabIndex = active ? 0 : -1
  }
  const pages = area.querySelectorAll('.note-page')
  pages.forEach((p, i) => (p.inert = i !== index))
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const active = pages[index]
    active.getAnimations().forEach((anim) => anim.cancel())
    active.animate(
      [
        { opacity: 0.25, translate: '0 8px' },
        { opacity: 1, translate: 'none' },
      ],
      { duration: 300, easing: 'cubic-bezier(.18,.78,.16,1)' },
    )
  }
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-note]')
  if (button) chooseNote(button)
})

document.addEventListener('keydown', (event) => {
  const button = event.target.closest('button[data-note]')
  if (!button || event.altKey || event.metaKey || event.ctrlKey) return
  const group = button.parentElement
  const buttons = Array.from(group.querySelectorAll('button'))
  const idx = buttons.indexOf(button)
  const keys = {
    Home: 0,
    End: buttons.length - 1,
    ArrowRight: idx + 1,
    ArrowLeft: idx - 1,
    ArrowUp: idx - 1,
    ArrowDown: idx + 1,
  }
  if (!Object.hasOwn(keys, event.key)) return
  event.preventDefault()
  const next = buttons[(keys[event.key] + buttons.length) % buttons.length]
  next.focus({ preventScroll: true })
  chooseNote(next)
})

const compactNotes = matchMedia('(max-width:700px)')
compactNotes.addEventListener('change', (e) =>
  document
    .querySelector('.note-tabs')
    ?.setAttribute('aria-orientation', e.matches ? 'horizontal' : 'vertical'),
)
