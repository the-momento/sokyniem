// Display lettering optimized for Vietnamese diacritics while keeping the bold poster look.
function escapeHtml(text) {
  const el = document.createElement('span')
  el.textContent = String(text ?? '')
  return el.innerHTML
}

function lettering(title) {
  const safe = String(title ?? '').trim() || 'Kỷ niệm'
  const words = safe.split(/\s+/)
  const chars = Array.from(safe)
  const isCompact = chars.length <= 10
  const spans = words
    .map((word, wi) => {
      const letters = Array.from(word)
        .map((ch, ci) => `<span class="l-ch" style="--i:${wi * 3 + ci}">${escapeHtml(ch)}</span>`)
        .join('')
      return `<span class="l-word">${letters}</span>`
    })
    .join(' ')
  return `<span class="lettering poster-word${isCompact ? ' is-compact' : ''}" aria-hidden="true">${spans}</span><span class="sr">${escapeHtml(safe)}</span>`
}
