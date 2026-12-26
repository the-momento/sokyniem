// Shared SVG utilities + Interactive Film Frame Lab for memory albums.
const drawing = (w, h, content) =>
  `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${content}</svg>`
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`

const FILM_MODES = [
  { id: 'original', label: 'Màu gốc', filter: 'none' },
  { id: 'warm', label: 'Phim ấm', filter: 'sepia(0.24) saturate(1.12) contrast(1.04) brightness(1.02)' },
  { id: 'mono', label: 'Đen trắng', filter: 'grayscale(1) contrast(1.14) brightness(1.03)' },
  { id: 'soft', label: 'Hoài niệm', filter: 'sepia(0.14) contrast(0.92) brightness(1.07) saturate(0.88)' },
]

function frameLabSection(p) {
  const safeSrc = escapeHtml(p.cover)
  const safeTitle = escapeHtml(p.title)
  const safeLoc = escapeHtml(p.location || 'Việt Nam')
  const safeDate = escapeHtml(MemoryStore.formatVietnameseDate(p.date || `${p.year}-01-01`))
  return `<section class="lab bleed chapter">
    <div class="lab-note">
      <span>Phòng tối kỷ niệm</span>
      <h2>Chỉnh sắc phim</h2>
      <p>Thử xem bức ảnh bìa của album "${safeTitle}" trong từng sắc độ phim cổ điển hoặc kiểu bưu thiếp in giấy.</p>
      <div class="choices" role="group" aria-label="Chọn màu phim">
        ${FILM_MODES.map((m, i) => `<button type="button" data-film="${m.id}" aria-pressed="${i === 0}">${m.label}</button>`).join('')}
      </div>
      <div class="choices" role="group" aria-label="Kiểu khung ảnh">
        <button type="button" data-frame="clean" aria-pressed="true">Tràn viền</button>
        <button type="button" data-frame="postcard" aria-pressed="false">Bưu thiếp</button>
      </div>
      <label class="fader">Độ lề khung ảnh
        <input type="range" data-pad min="0" max="36" value="0" aria-label="Điều chỉnh lề khung ảnh" />
      </label>
    </div>
    <div class="stage">
      <div class="frame-stage" data-frame-stage style="padding: 0px;">
        <img src="${safeSrc}" alt="${escapeHtml(p.alt || p.title)}" data-frame-img style="filter: none;" />
        <div class="frame-caption-bar" data-frame-cap hidden>
          <span>${safeTitle} · ${safeLoc}</span>
          <span>${safeDate}</span>
        </div>
      </div>
    </div>
  </section>`
}

function updateFrameLab(el) {
  const lab = el.closest('.lab')
  if (!lab) return
  if (el.dataset.film) {
    lab.querySelectorAll('[data-film]').forEach((btn) =>
      btn.setAttribute('aria-pressed', btn === el),
    )
  }
  if (el.dataset.frame) {
    lab.querySelectorAll('[data-frame]').forEach((btn) =>
      btn.setAttribute('aria-pressed', btn === el),
    )
  }
  const activeFilmId = lab.querySelector('[data-film][aria-pressed="true"]')?.dataset.film || 'original'
  const film = FILM_MODES.find((m) => m.id === activeFilmId) || FILM_MODES[0]
  const frameMode = lab.querySelector('[data-frame][aria-pressed="true"]')?.dataset.frame || 'clean'
  const padInput = lab.querySelector('[data-pad]')
  const pad = frameMode === 'postcard' ? Math.max(18, Number(padInput?.value || 22)) : Number(padInput?.value || 0)

  const stage = lab.querySelector('[data-frame-stage]')
  const imgEl = lab.querySelector('[data-frame-img]')
  const capEl = lab.querySelector('[data-frame-cap]')

  imgEl.style.filter = film.filter
  stage.classList.toggle('is-postcard', frameMode === 'postcard')
  stage.style.padding = `${pad}px`
  capEl.hidden = frameMode !== 'postcard'
}
