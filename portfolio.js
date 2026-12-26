// Main application controller for Sổ Kỷ Niệm (Linked Multi-Member Memory Book).
let allAlbums = structuredClone(seedAlbums)
let members = structuredClone(seedMembers)
let memberLinks = structuredClone(seedLinks)
let hiddenMap = {}
let themesMap = {}
let memberPrefsMap = {}
let activeMemberId = seedMembers[0].id
let activeBgDataUrl = null
let activeAudioRec = null
let activeAudioUrl = ''
let isAudioPlaying = false
let isTopMenuOpen = false
let openMenuSection = null
let editingTimerId = null
let timerNotice = ''
let timerTickHandle = 0
let guestbookNotes = structuredClone(seedGuestbook)

const bgAudioEl = document.getElementById('bg-audio')
const milestoneBarEl = document.querySelector('[data-milestone-bar]')
const topMenuDrawer = document.querySelector('[data-top-menu-drawer]')
const topMenuBackdrop = document.querySelector('[data-menu-backdrop]')
const caseFabEl = document.querySelector('[data-case-fab]')
let caseFabTouchTimer = 0

function getAlbumTimestamp(album) {
  if (album?.date) {
    const ms = new Date(album.date).getTime()
    if (!Number.isNaN(ms)) return ms
  }
  if (album?.year) {
    const ms = new Date(`${album.year}-01-01`).getTime()
    if (!Number.isNaN(ms)) return ms
  }
  return Number(album?.createdAt || 0)
}

function getActiveSortOrder() {
  return memberPrefsMap?.[activeMemberId]?.sortOrder === 'oldest' ? 'oldest' : 'newest'
}

function sortAlbumsByTime(list, order = 'newest') {
  const dir = order === 'oldest' ? 1 : -1
  return [...list].sort((a, b) => {
    const diff = getAlbumTimestamp(a) - getAlbumTimestamp(b)
    if (diff !== 0) return diff * dir
    return (Number(a.createdAt || 0) - Number(b.createdAt || 0)) * dir
  })
}

function getAccessibleAlbums() {
  return allAlbums.filter((a) => MemoryStore.canMemberAccessAlbum(a, activeMemberId, memberLinks))
}

function getVisibleAlbums() {
  const visible = getAccessibleAlbums().filter(
    (a) => !MemoryStore.isAlbumHiddenForMember(a.id, activeMemberId, hiddenMap),
  )
  return sortAlbumsByTime(visible, getActiveSortOrder())
}

// `projects` always represents the currently visible albums on the active member's page.
let projects = getVisibleAlbums()

function refreshProjects() {
  projects = getVisibleAlbums()
  if (current >= projects.length) current = 0
}

const main = document.querySelector('main')
const viewer = document.querySelector('dialog')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const num = (n) => String(n).padStart(2, '0')
const arr =
  '<svg class="arr" viewBox="0 0 42 27" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M0 13.5H39M26 1l13 12.5L26 26"/></svg>'
const grid =
  '<svg width="17" height="17" viewBox="0 0 17 17" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zM10 0h7v7h-7zM0 10h7v7H0zM10 10h7v7h-7z"/></svg>'
const footer = `<footer><a href="#index">${grid} Toàn bộ mục lục</a><a href="#post">+ Đăng kỷ niệm mới <span class="up"></span></a></footer>`

let current = 0
let homeFilter = 'all'
let indexFilter = 'all'
let indexQuery = ''
let circleScope = 'couple'
let showHiddenPanel = false
let page
let transition
let lastHash
let saving
let lastSaved = 0
let photos = []
let position = 0
let quote = 0
let sign = 0
let chapters = []

const headerEl = document.querySelector('header')
const brandLinkEl = document.querySelector('[data-brand]')
const brandMoonEl = document.querySelector('[data-brand-moon]')
const brandLabelEl = document.querySelector('[data-brand-label]')
const moonShadowEl = document.querySelector('[data-moon-shadow]')
const moonEngravingEl = document.querySelector('[data-moon-engraving]')

function updateBrandMetrics() {
  if (!headerEl || !brandLabelEl || !brandMoonEl) return
  const rootStyle = getComputedStyle(document.documentElement)
  const logoSz = parseFloat(rootStyle.getPropertyValue('--logo-sz')) || 36
  const gap = parseFloat(rootStyle.getPropertyValue('--brand-gap')) || 10
  const compactScale = parseFloat(rootStyle.getPropertyValue('--label-compact-scale')) || 0.56
  const labelW = brandLabelEl.scrollWidth || brandLabelEl.getBoundingClientRect().width || 96
  const compactLabelW = labelW * compactScale
  const stackCx = Math.max(logoSz / 2, compactLabelW / 2)
  headerEl.style.setProperty('--stack-shift-x', `${(stackCx - logoSz / 2).toFixed(2)}px`)
  headerEl.style.setProperty('--label-expanded-x', `${(logoSz + gap).toFixed(2)}px`)
  headerEl.style.setProperty('--label-compact-x', `${(stackCx - labelW / 2).toFixed(2)}px`)
}

let isHeaderCompact = false
function syncHeaderCompactState() {
  if (!headerEl) return
  const y = window.scrollY || document.documentElement.scrollTop || 0
  const next = isHeaderCompact ? y > 10 : y > 28
  if (next === isHeaderCompact) return
  isHeaderCompact = next
  headerEl.classList.toggle('is-compact', next)
}

window.addEventListener('scroll', syncHeaderCompactState, { passive: true })
window.addEventListener('resize', () => {
  updateBrandMetrics()
  syncHeaderCompactState()
})
if (document.fonts?.ready) {
  document.fonts.ready.then(updateBrandMetrics)
}

function updateBrandLabel() {
  if (!brandLabelEl) return
  brandLabelEl.textContent = 'Sổ Kỷ Niệm'
  updateBrandMetrics()
  syncHeaderCompactState()
}

// Hold-to-illuminate moon phase interaction (crescent -> full moon + radial page light)
let moonProgress = 0
let moonHolding = false
let moonRaf = 0
let moonLastTs = 0
let moonHoldStartTs = 0
let moonDidLongPress = false

function applyMoonPhase(p) {
  const clamped = Math.max(0, Math.min(1, p))
  const root = document.documentElement
  root.style.setProperty('--moon-p', clamped.toFixed(4))
  root.classList.toggle('is-moon-glowing', clamped > 0.005)
  if (moonShadowEl) {
    // At p=0: cx=72, r=33 gives exact slim C crescent; slide away cleanly to become full moon at p=1
    const eased = clamped * clamped * (3 - 2 * clamped)
    moonShadowEl.setAttribute('cx', (72 + eased * 68).toFixed(2))
    moonShadowEl.setAttribute('r', (33 - eased * 4).toFixed(2))
  }
  if (moonEngravingEl) {
    moonEngravingEl.style.opacity = String(Math.max(0, 1 - clamped * 1.45).toFixed(3))
  }
}

function updateMoonGlowOrigin() {
  if (!brandMoonEl) return
  const r = brandMoonEl.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const root = document.documentElement
  root.style.setProperty('--glow-x', `${cx.toFixed(1)}px`)
  root.style.setProperty('--glow-y', `${cy.toFixed(1)}px`)
}

function stepMoonAnimation(ts) {
  if (!moonLastTs) moonLastTs = ts
  const dt = Math.min(0.05, (ts - moonLastTs) / 1000)
  moonLastTs = ts

  if (moonHolding) {
    const heldMs = performance.now() - moonHoldStartTs
    if (heldMs > 220) {
      moonDidLongPress = true
      moonProgress = Math.min(1, moonProgress + dt / 1.9)
      updateMoonGlowOrigin()
    }
  } else {
    moonProgress = Math.max(0, moonProgress - dt / 0.5)
  }

  applyMoonPhase(moonProgress)
  if (moonHolding || moonProgress > 0.002) {
    moonRaf = requestAnimationFrame(stepMoonAnimation)
  } else {
    moonRaf = 0
    moonLastTs = 0
    applyMoonPhase(0)
  }
}

function startMoonHold(e) {
  if (e.button !== undefined && e.button !== 0) return
  moonHolding = true
  moonDidLongPress = false
  moonHoldStartTs = performance.now()
  moonLastTs = 0
  updateMoonGlowOrigin()
  if (!moonRaf) moonRaf = requestAnimationFrame(stepMoonAnimation)
}

function releaseMoonHold() {
  if (!moonHolding) return
  moonHolding = false
  moonLastTs = 0
  if (!moonRaf && moonProgress > 0) moonRaf = requestAnimationFrame(stepMoonAnimation)
}

let scrollAnimRaf = 0

function cancelSmoothScroll() {
  if (scrollAnimRaf) {
    cancelAnimationFrame(scrollAnimRaf)
    scrollAnimRaf = 0
  }
}

function smoothScrollToY(targetY, { onDone } = {}) {
  cancelSmoothScroll()
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const clampedTarget = Math.max(0, Math.min(maxY, targetY))
  const startY = window.scrollY || 0
  const distance = clampedTarget - startY
  if (Math.abs(distance) < 4 || reduced.matches) {
    window.scrollTo({ top: clampedTarget, behavior: 'instant' })
    syncHeaderCompactState()
    if (onDone) onDone()
    return
  }
  const duration = Math.min(680, Math.max(360, 260 + Math.sqrt(Math.abs(distance)) * 9))
  const startTime = performance.now()
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 3.8)

  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration)
    const y = startY + distance * easeOutQuart(progress)
    window.scrollTo({ top: y, behavior: 'instant' })
    syncHeaderCompactState()
    if (progress < 1) {
      scrollAnimRaf = requestAnimationFrame(step)
    } else {
      scrollAnimRaf = 0
      window.scrollTo({ top: clampedTarget, behavior: 'instant' })
      syncHeaderCompactState()
      if (onDone) onDone()
    }
  }
  scrollAnimRaf = requestAnimationFrame(step)
}

window.addEventListener('wheel', cancelSmoothScroll, { passive: true })
window.addEventListener('touchstart', cancelSmoothScroll, { passive: true })
window.addEventListener(
  'keydown',
  (e) => {
    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'PageUp' ||
      e.key === 'PageDown' ||
      e.key === 'Home' ||
      e.key === 'End' ||
      e.key === ' '
    ) {
      cancelSmoothScroll()
    }
  },
  { passive: true },
)

if (brandLinkEl) {
  brandLinkEl.addEventListener('pointerdown', startMoonHold)
  brandLinkEl.addEventListener('pointerup', releaseMoonHold)
  brandLinkEl.addEventListener('pointercancel', releaseMoonHold)
  brandLinkEl.addEventListener('pointerleave', releaseMoonHold)
  brandLinkEl.addEventListener('contextmenu', (e) => {
    if (moonHolding || moonDidLongPress) e.preventDefault()
  })
  brandLinkEl.addEventListener('click', (e) => {
    if (moonDidLongPress) {
      e.preventDefault()
      moonDidLongPress = false
      return
    }
    e.preventDefault()
    moonHolding = false
    moonProgress = 0
    applyMoonPhase(0)
    const currentRoute = location.hash.slice(1) || 'work'
    if (currentRoute === 'work') {
      smoothScrollToY(0)
    } else {
      const goHome = () => {
        history.pushState({}, '', '#work')
        changePage()
        syncHeaderCompactState()
      }
      if ((window.scrollY || 0) > 12) {
        smoothScrollToY(0, { onDone: goHome })
      } else {
        goHome()
      }
    }
  })
  window.addEventListener('pointerup', releaseMoonHold)
  window.addEventListener('blur', releaseMoonHold)
}

function work() {
  const total = projects.length
  if (!total) {
    return `${renderHiddenDrawer()}<section class="lost">
      <h1>Chưa có câu chuyện nào đang hiện</h1>
      <p class="copy">Bạn có thể đăng kỷ niệm mới, mở lại các câu chuyện đang ẩn hoặc kết nối thêm thành viên trong mục Liên kết.</p>
      <a href="#post" class="action">+ Đăng kỷ niệm ngay <span class="up"></span></a>
    </section>${homeSpreads()}`
  }
  return `<section class="gallery" aria-label="Album kỷ niệm nổi bật" aria-roledescription="carousel">
    <a class="slide"></a>
    <div class="controls">
      <div class="left-controls">
        <a class="index-link" href="#index">${grid} Mục lục</a>
        <button type="button" data-more>Khám phá ↓</button>
      </div>
      <div class="film">
        <button type="button" aria-label="Kỷ niệm trước" data-dir="-1">${arr}</button>
        ${projects
          .slice(0, 7)
          .map(
            (p, i) => `<button type="button" class="thumb" aria-label="Xem ${escapeHtml(p.title)}" data-pos="${i}"><img src="${escapeHtml(p.cover)}" alt=""></button>`,
          )
          .join('')}
        <button type="button" aria-label="Kỷ niệm tiếp theo" data-dir="1">${arr}</button>
      </div>
      <div class="count"><span></span><i></i>${num(total)}</div>
    </div>
    <span class="sr" role="status"></span>
  </section>${homeSpreads()}`
}

function select(pos, dir = 1) {
  const total = projects.length
  if (!total) return
  current = (pos + total) % total
  const p = projects[current]
  const slide = main.querySelector('.slide')
  if (!slide) return
  history.replaceState({ ...history.state, current }, '')
  const previous = slide.querySelector('.cover')
  slide.href = '#case/' + p.id
  slide.classList.toggle('reverse', dir < 0)
  const catText = p.categoryLabel || CATEGORY_MAP[p.category] || 'Kỷ niệm'
  const ownerNote =
    p.ownerId === activeMemberId
      ? `Của ${getMemberDisplay(p.ownerId)}`
      : `Từ ${getMemberDisplay(p.ownerId)}`
  slide.innerHTML = `<div class="frame"><img class="cover" src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.alt || p.title)}" fetchpriority="high"></div>
    <h1>${lettering(p.title)}</h1>
    <div class="meta">
      <span class="meta-left"><span>${escapeHtml(catText)} · ${escapeHtml(ownerNote)}</span><span>${escapeHtml(p.date ? MemoryStore.formatVietnameseDate(p.date) : p.year)} · ${escapeHtml(p.location || 'Việt Nam')}</span></span>
      <span class="action">Xem album <span class="up"></span></span>
    </div>`
  if (previous && !reduced.matches) {
    previous.removeAttribute('class')
    previous.alt = ''
    const frame = slide.querySelector('.frame')
    frame.prepend(previous)
    frame.classList.add('changing')
    frame
      .querySelector('.cover')
      .addEventListener('animationend', () => previous.remove(), { once: true })
  }
  main.querySelectorAll('.thumb').forEach((el, i) => el.setAttribute('aria-pressed', i === current))
  const countSpan = main.querySelector('.count span')
  const countBar = main.querySelector('.count i')
  const liveStatus = main.querySelector('.gallery [role=status]')
  if (countSpan) countSpan.textContent = num(current + 1)
  if (countBar) countBar.style.setProperty('--fill', (current + 1) / total)
  if (liveStatus) liveStatus.textContent = `${p.title} — ${current + 1} / ${total}`
}

function renderIndexRows() {
  const q = indexQuery.trim().toLowerCase()
  const list = filterAlbumsList(projects, indexFilter).filter((p) => {
    if (!q) return true
    return [
      p.title,
      p.location,
      p.people,
      String(p.year),
      p.categoryLabel,
      getMemberDisplay(p.ownerId),
    ]
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
  if (!list.length) {
    return `<div class="empty-filter">
      <p>Không tìm thấy album phù hợp trên trang của ${escapeHtml(getMemberById(activeMemberId).name)}.</p>
      <a href="#post" class="action-btn">+ Đăng kỷ niệm</a>
    </div>`
  }
  return list
    .map((p, i) => {
      const isMine = p.ownerId === activeMemberId
      return `<div class="row-wrap" style="--i:${i}">
        <a href="#case/${escapeHtml(p.id)}" class="row">
          <span>${num(i + 1)}</span>
          <img src="${escapeHtml(p.cover)}" alt="" loading="lazy">
          <h2>${escapeHtml(p.title)}</h2>
          <span class="role">${escapeHtml(isMine ? 'Của tôi' : `Từ ${getMemberDisplay(p.ownerId)}`)} · ${escapeHtml(p.categoryLabel || CATEGORY_MAP[p.category])}</span>
          <span>${escapeHtml(p.date ? MemoryStore.formatVietnameseDate(p.date) : p.year)}</span>
          <span class="up"></span>
        </a>
        ${
          !isMine
            ? `<button type="button" class="row-hide-btn" data-toggle-hide="${escapeHtml(p.id)}" data-hide-next="hide">Ẩn</button>`
            : ''
        }
      </div>`
    })
    .join('')
}

function indexPage() {
  const active = getMemberById(activeMemberId)
  return `<section class="archive">
    <div class="index-top">
      <h1>Kỷ niệm trên trang ${escapeHtml(active.name)} (${num(projects.length)})</h1>
      <a href="#work">Trang chủ ${arr}</a>
    </div>
    ${renderHiddenDrawer()}
    <div class="archive-tools">
      <div class="filter-tabs" role="group" aria-label="Lọc mục lục">
        <button type="button" data-index-filter="all" aria-pressed="${indexFilter === 'all'}">Tất cả</button>
        <button type="button" data-index-filter="mine" aria-pressed="${indexFilter === 'mine'}">Của ${escapeHtml(active.code)}</button>
        <button type="button" data-index-filter="shared" aria-pressed="${indexFilter === 'shared'}">Được chia sẻ</button>
        <button type="button" data-index-filter="solo" aria-pressed="${indexFilter === 'solo'}">Bản thân</button>
        <button type="button" data-index-filter="couple" aria-pressed="${indexFilter === 'couple'}">Cặp đôi</button>
        <button type="button" data-index-filter="family" aria-pressed="${indexFilter === 'family'}">Gia đình</button>
        <button type="button" data-index-filter="friends" aria-pressed="${indexFilter === 'friends'}">Bạn bè</button>
        <button type="button" data-index-filter="pets" aria-pressed="${indexFilter === 'pets'}">Thú cưng</button>
      </div>
      <div class="archive-search">
        <select class="sort-select" data-sort-order aria-label="Sắp xếp theo thời gian">
          <option value="newest" ${getActiveSortOrder() === 'newest' ? 'selected' : ''}>Mới → Cũ</option>
          <option value="oldest" ${getActiveSortOrder() === 'oldest' ? 'selected' : ''}>Cũ → Mới</option>
        </select>
        <input type="search" data-index-search value="${escapeHtml(indexQuery)}" placeholder="Tìm tên, người đăng, địa điểm…" aria-label="Tìm kiếm kỷ niệm" />
      </div>
    </div>
    <div data-index-rows>${renderIndexRows()}</div>
  </section>${footer}`
}

let touch
main.addEventListener(
  'touchstart',
  (e) => {
    touch = e.touches.length === 1 && e.target.closest('.slide') ? e.touches[0] : null
  },
  { passive: true },
)
main.addEventListener(
  'touchend',
  (e) => {
    if (!touch || page !== 'work') return
    const dx = touch.clientX - e.changedTouches[0].clientX
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(touch.clientY - e.changedTouches[0].clientY)) {
      if (e.cancelable) e.preventDefault()
      select(current + Math.sign(dx), Math.sign(dx))
    }
    touch = null
  },
  { passive: false },
)

// Inline swipeable carousel controls for collection cards
function syncPrintCarouselUI(carousel, forcedIndex) {
  const track = carousel.querySelector('[data-print-track]')
  if (!track) return
  const total = Math.max(1, Number(carousel.dataset.total) || track.children.length || 1)
  const w = track.clientWidth || 1
  const idx =
    forcedIndex !== undefined
      ? forcedIndex
      : Math.max(0, Math.min(total - 1, Math.round(track.scrollLeft / w)))
  const countEl = carousel.querySelector('[data-print-count]')
  if (countEl) countEl.textContent = `${idx + 1} / ${total}`
  const dots = carousel.querySelectorAll('[data-print-dots] span')
  dots.forEach((dot, i) => dot.classList.toggle('is-active', i === idx))
}

let printDrag = null
let printSuppressClick = false

main.addEventListener(
  'scroll',
  (e) => {
    const track = e.target
    if (!track || !track.matches || !track.matches('[data-print-track]')) return
    const carousel = track.closest('[data-print-carousel]')
    if (carousel) syncPrintCarouselUI(carousel)
  },
  { capture: true, passive: true },
)

main.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return
  const track = e.target.closest('[data-print-track]')
  if (!track) return
  const carousel = track.closest('[data-print-carousel]')
  if (!carousel || Number(carousel.dataset.total) <= 1) return
  printSuppressClick = false
  printDrag = {
    track,
    carousel,
    startX: e.clientX,
    startScroll: track.scrollLeft,
    moved: false,
  }
})

window.addEventListener('pointermove', (e) => {
  if (!printDrag) return
  const dx = e.clientX - printDrag.startX
  if (!printDrag.moved && Math.abs(dx) > 6) {
    printDrag.moved = true
    printDrag.track.classList.add('is-dragging')
  }
  if (printDrag.moved) {
    printDrag.track.scrollLeft = printDrag.startScroll - dx
  }
})

function endPrintDrag() {
  if (!printDrag) return
  const { track, carousel, moved, startScroll } = printDrag
  printDrag = null
  track.classList.remove('is-dragging')
  if (!moved) return
  printSuppressClick = true
  setTimeout(() => {
    printSuppressClick = false
  }, 60)
  const w = track.clientWidth || 1
  const delta = track.scrollLeft - startScroll
  let targetIdx = Math.round(startScroll / w)
  if (delta > w * 0.14) targetIdx += 1
  else if (delta < -w * 0.14) targetIdx -= 1
  else targetIdx = Math.round(track.scrollLeft / w)
  const total = Math.max(1, Number(carousel.dataset.total) || track.children.length || 1)
  targetIdx = Math.max(0, Math.min(total - 1, targetIdx))
  track.scrollTo({ left: targetIdx * w, behavior: 'smooth' })
  syncPrintCarouselUI(carousel, targetIdx)
}
window.addEventListener('pointerup', endPrintDrag)
window.addEventListener('pointercancel', endPrintDrag)

main.addEventListener(
  'click',
  (e) => {
    const stepBtn = e.target.closest('[data-print-step]')
    if (stepBtn) {
      e.preventDefault()
      e.stopPropagation()
      const carousel = stepBtn.closest('[data-print-carousel]')
      const track = carousel?.querySelector('[data-print-track]')
      if (!carousel || !track) return
      const total = Math.max(1, Number(carousel.dataset.total) || track.children.length || 1)
      if (total <= 1) return
      const w = track.clientWidth || 1
      const cur = Math.max(0, Math.min(total - 1, Math.round(track.scrollLeft / w)))
      const step = Number(stepBtn.dataset.printStep) || 1
      const next = (cur + step + total) % total
      track.scrollTo({ left: next * w, behavior: 'smooth' })
      syncPrintCarouselUI(carousel, next)
      return
    }
    if (printSuppressClick && e.target.closest('.print-slide')) {
      e.preventDefault()
      e.stopPropagation()
      printSuppressClick = false
    }
  },
  true,
)

let caseFabHoverTimer = 0
let caseFabPointerInside = false
let caseFabInitialized = false
const CASE_FAB_CLOSE_DELAY_MS = 1100

function scheduleCaseFabClose(delayMs = CASE_FAB_CLOSE_DELAY_MS) {
  if (caseFabHoverTimer) clearTimeout(caseFabHoverTimer)
  caseFabHoverTimer = setTimeout(() => {
    caseFabHoverTimer = 0
    if (caseFabPointerInside) return
    setCaseFabOpen(false)
  }, delayMs)
}

function setCaseFabOpen(open) {
  if (!caseFabEl) return
  if (caseFabHoverTimer) {
    clearTimeout(caseFabHoverTimer)
    caseFabHoverTimer = 0
  }
  const willOpen = Boolean(open)
  caseFabEl.classList.toggle('is-open', willOpen)
  if (!willOpen) {
    caseFabEl.querySelectorAll('.is-label-shown').forEach((el) => el.classList.remove('is-label-shown'))
  }
  const toggleBtn = caseFabEl.querySelector('[data-fab-toggle]')
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false')
    toggleBtn.setAttribute('aria-label', 'Mở nhanh 4 nút điều hướng')
  }
  const itemsWrap = caseFabEl.querySelector('[data-fab-items]')
  if (itemsWrap) {
    itemsWrap.setAttribute('aria-hidden', willOpen ? 'false' : 'true')
    itemsWrap.inert = !willOpen
  }
}

function ensureCaseFabDock() {
  if (!caseFabEl || caseFabInitialized) return
  const topSvg =
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>'
  const bottomSvg =
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="m6 13 6 6 6-6"/></svg>'
  const backSvg =
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 6-6 6 6 6"/></svg>'
  const nextSvg =
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>'

  // Order top-to-bottom: Lên đầu trang -> Xuống cuối -> Quay lại -> Kế tiếp
  const items = [
    `<button type="button" class="case-fab-item" data-fab-action="top" aria-label="Lên đầu trang" style="--fab-i:3"><span class="case-fab-item-label">Lên đầu trang</span><span class="case-fab-item-icon">${topSvg}</span></button>`,
    `<button type="button" class="case-fab-item" data-fab-action="bottom" aria-label="Xuống cuối trang" style="--fab-i:2"><span class="case-fab-item-label">Xuống cuối</span><span class="case-fab-item-icon">${bottomSvg}</span></button>`,
    `<a href="#work" class="case-fab-item" data-fab-action="back" aria-label="Quay lại trang chủ" style="--fab-i:1"><span class="case-fab-item-label">Quay lại</span><span class="case-fab-item-icon">${backSvg}</span></a>`,
    `<a href="#index" class="case-fab-item" data-fab-action="next" aria-label="Kỷ niệm kế tiếp" style="--fab-i:0"><span class="case-fab-item-label">Kế tiếp</span><span class="case-fab-item-icon">${nextSvg}</span></a>`,
  ]

  caseFabEl.innerHTML = `<div class="case-fab-items" data-fab-items aria-hidden="true" inert>${items.join('')}</div><button type="button" class="case-fab-toggle" data-fab-toggle aria-expanded="false" aria-label="Mở nhanh 4 nút điều hướng" title="Điều hướng nhanh"><span class="fab-grid-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>`
  caseFabInitialized = true
}

function updateCaseFabDock(album) {
  if (!caseFabEl) return
  ensureCaseFabDock()
  const topBtn = caseFabEl.querySelector('[data-fab-action="top"]')
  const bottomBtn = caseFabEl.querySelector('[data-fab-action="bottom"]')
  const backBtn = caseFabEl.querySelector('[data-fab-action="back"]')
  const nextBtn = caseFabEl.querySelector('[data-fab-action="next"]')
  const toggleBtn = caseFabEl.querySelector('[data-fab-toggle]')

  const navPool = projects.length ? projects : album ? [album] : []
  const isCaseView = page === 'case' && Boolean(album) && navPool.length > 1

  if (isCaseView) {
    const curIdx = Math.max(
      0,
      navPool.findIndex((item) => item.id === album.id),
    )
    const prevAlbum = navPool[(curIdx - 1 + navPool.length) % navPool.length]
    const nextAlbum = navPool[(curIdx + 1) % navPool.length]

    caseFabEl.style.setProperty('--fab-max', '3')
    if (topBtn) topBtn.style.setProperty('--fab-i', '3')
    if (bottomBtn) bottomBtn.style.setProperty('--fab-i', '2')
    if (backBtn) {
      backBtn.style.setProperty('--fab-i', '1')
      backBtn.setAttribute('href', `#case/${prevAlbum.id}`)
      backBtn.setAttribute('aria-label', `Quay lại kỷ niệm trước: ${prevAlbum.title}`)
      backBtn.hidden = false
      const labelEl = backBtn.querySelector('.case-fab-item-label')
      if (labelEl) labelEl.textContent = 'Quay lại'
    }
    if (nextBtn) {
      nextBtn.style.setProperty('--fab-i', '0')
      nextBtn.setAttribute('href', `#case/${nextAlbum.id}`)
      nextBtn.setAttribute('aria-label', `Kỷ niệm kế tiếp: ${nextAlbum.title}`)
      nextBtn.hidden = false
      const labelEl = nextBtn.querySelector('.case-fab-item-label')
      if (labelEl) labelEl.textContent = 'Kế tiếp'
    }
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', 'Mở nhanh 4 nút điều hướng')
    }
  } else {
    caseFabEl.style.setProperty('--fab-max', '1')
    if (topBtn) topBtn.style.setProperty('--fab-i', '1')
    if (bottomBtn) bottomBtn.style.setProperty('--fab-i', '0')
    if (backBtn) backBtn.hidden = true
    if (nextBtn) nextBtn.hidden = true
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', 'Mở nhanh nút lên đầu và xuống cuối')
    }
  }

  caseFabEl.hidden = false
}

if (caseFabEl) {
  caseFabEl.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return
    caseFabPointerInside = true
    setCaseFabOpen(true)
  })
  caseFabEl.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return
    caseFabPointerInside = false
    scheduleCaseFabClose(CASE_FAB_CLOSE_DELAY_MS)
  })
  caseFabEl.addEventListener('pointerover', (e) => {
    const item = e.target.closest('.case-fab-item')
    if (!item) return
    caseFabEl.querySelectorAll('.is-label-shown').forEach((el) => {
      if (el !== item) el.classList.remove('is-label-shown')
    })
    item.classList.add('is-label-shown')
  })
  caseFabEl.addEventListener('pointerout', (e) => {
    const item = e.target.closest('.case-fab-item')
    if (!item) return
    if (e.relatedTarget && item.contains(e.relatedTarget)) return
    item.classList.remove('is-label-shown')
  })
  caseFabEl.addEventListener('pointerdown', (e) => {
    caseFabPointerInside = true
    if (caseFabHoverTimer) {
      clearTimeout(caseFabHoverTimer)
      caseFabHoverTimer = 0
    }
    const item = e.target.closest('.case-fab-item')
    if (!item || e.pointerType === 'mouse') return
    caseFabEl.querySelectorAll('.is-label-shown').forEach((el) => {
      if (el !== item) el.classList.remove('is-label-shown')
    })
    item.classList.add('is-label-shown')
  })
  caseFabEl.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-fab-toggle]')
    if (toggle) {
      e.preventDefault()
      if (!caseFabEl.classList.contains('is-open')) {
        caseFabPointerInside = true
        setCaseFabOpen(true)
      }
      return
    }
    const actionEl = e.target.closest('[data-fab-action]')
    if (!actionEl) return
    const action = actionEl.dataset.fabAction
    if (action === 'top') {
      e.preventDefault()
      smoothScrollToY(0)
    } else if (action === 'bottom') {
      e.preventDefault()
      smoothScrollToY(document.documentElement.scrollHeight)
    }
    // Keep 4 buttons open on top, bottom, back, and next clicks until user leaves the dock area
  })
  document.addEventListener('pointerdown', (e) => {
    if (!caseFabEl.classList.contains('is-open')) return
    if (!e.target.closest('[data-case-fab]')) {
      caseFabPointerInside = false
      scheduleCaseFabClose(480)
    }
  })
}

const entrances = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue
    entrances.unobserve(target)
    if (reduced.matches) continue
    target.animate(
      target.matches('figure,.print')
        ? [{ clipPath: 'inset(0 0 18% 0)' }, { clipPath: 'inset(0)' }]
        : [
            { opacity: 0.3, transform: 'translateY(32px)' },
            { opacity: 1, transform: 'none' },
          ],
      { duration: 640, easing: 'cubic-bezier(.18,.78,.16,1)' },
    )
  }
})

function showPhoto(i) {
  if (!photos.length) return
  position = (i + photos.length) % photos.length
  const source = photos[position]
  const srcImg = source.querySelector('img')
  const image = viewer.querySelector('img')
  image.src = srcImg.src
  image.alt = srcImg.alt
  viewer.querySelector('[role=status]').textContent = source.dataset.photoName || ''
  viewer.querySelector('.zoom-count').textContent = `${num(position + 1)} / ${num(photos.length)}`
  if (!viewer.open) viewer.showModal()
  else if (!reduced.matches) image.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 240 })
}

function moveTo(target) {
  target?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' })
}

function updateChapters() {
  if (!chapters.length) return
  const active = Math.max(
    0,
    chapters.findLastIndex((el) => el.getBoundingClientRect().top <= innerHeight * 0.34),
  )
  main
    .querySelectorAll('[data-chapter]')
    .forEach((btn, i) => btn.setAttribute('aria-pressed', i === active))
}

window.addEventListener(
  'scroll',
  () => {
    if (saving || lastHash !== location.hash) return
    saving = requestAnimationFrame(() => {
      saving = 0
      if (lastHash !== location.hash) return
      updateChapters()
      if (history.state?.y !== scrollY && performance.now() - lastSaved > 500) {
        lastSaved = performance.now()
        history.replaceState({ ...history.state, y: scrollY }, '')
      }
    })
  },
  { passive: true },
)

function getActivePrefs() {
  return getMemberAppearance(activeMemberId, memberPrefsMap)
}

function getCurrentColorAlbum() {
  if (page !== 'case') return null
  const caseId = location.hash.startsWith('#case/') ? location.hash.slice(6) : null
  if (!caseId) return null
  const found = allAlbums.find((p) => p.id === caseId)
  return found && MemoryStore.canMemberAccessAlbum(found, activeMemberId, memberLinks)
    ? found
    : null
}

function saveMemberPrefPatch(patch) {
  const prev = memberPrefsMap[activeMemberId] || {}
  memberPrefsMap = { ...memberPrefsMap, [activeMemberId]: { ...prev, ...patch } }
  return MemoryStore.setMemberPrefs(activeMemberId, patch).catch((err) => {
    console.error('Lỗi lưu thiết lập giao diện:', err)
  })
}

function updateAudioQuickBtn() {
  const hasAudio = Boolean(activeAudioRec && (activeAudioRec.blob || activeAudioRec.dataUrl))
  const quickBtn = document.querySelector('header [data-audio-toggle]')
  const quickIcon = document.querySelector('[data-audio-quick-icon]')
  if (quickBtn) {
    quickBtn.hidden = !hasAudio
    quickBtn.classList.toggle('is-playing', isAudioPlaying)
    quickBtn.setAttribute(
      'aria-label',
      isAudioPlaying ? 'Tạm dừng nhạc nền' : 'Phát nhạc nền',
    )
    quickBtn.title = activeAudioRec?.name || 'Nhạc nền'
  }
  if (quickIcon) {
    quickIcon.textContent = isAudioPlaying ? '❚❚' : '♪'
  }
  const stateEl = topMenuDrawer?.querySelector('[data-menu-audio-state]')
  if (stateEl) {
    stateEl.textContent = isAudioPlaying ? 'Đang phát' : hasAudio ? 'Đã tạm dừng' : 'Chưa có nhạc'
  }
  const drawerToggle = topMenuDrawer?.querySelector('[data-audio-toggle]')
  if (drawerToggle) {
    drawerToggle.textContent = isAudioPlaying ? 'Tạm dừng' : 'Phát nhạc'
  }
}

function syncAudioElement(autoplay = false) {
  if (!bgAudioEl) return
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl)
    activeAudioUrl = ''
  }
  const prefs = getActivePrefs()
  bgAudioEl.volume = Math.max(0, Math.min(1, Number(prefs.audioVolume ?? 0.6)))
  bgAudioEl.loop = prefs.audioLoop !== false

  if (activeAudioRec?.blob instanceof Blob) {
    activeAudioUrl = URL.createObjectURL(activeAudioRec.blob)
    bgAudioEl.src = activeAudioUrl
  } else if (activeAudioRec?.dataUrl) {
    bgAudioEl.src = activeAudioRec.dataUrl
  } else {
    bgAudioEl.pause()
    bgAudioEl.removeAttribute('src')
    bgAudioEl.load()
    isAudioPlaying = false
    updateAudioQuickBtn()
    return
  }

  if (autoplay) {
    bgAudioEl
      .play()
      .then(() => {
        isAudioPlaying = true
        updateAudioQuickBtn()
      })
      .catch(() => {
        isAudioPlaying = false
        updateAudioQuickBtn()
      })
  } else {
    isAudioPlaying = !bgAudioEl.paused
    updateAudioQuickBtn()
  }
}

if (bgAudioEl) {
  bgAudioEl.addEventListener('play', () => {
    isAudioPlaying = true
    updateAudioQuickBtn()
  })
  bgAudioEl.addEventListener('pause', () => {
    isAudioPlaying = false
    updateAudioQuickBtn()
  })
  bgAudioEl.addEventListener('ended', () => {
    if (!bgAudioEl.loop) {
      isAudioPlaying = false
      updateAudioQuickBtn()
    }
  })
}

async function loadMemberMedia(memberId) {
  const [bg, audio] = await Promise.all([
    MemoryStore.getMemberBg(memberId),
    MemoryStore.getMemberAudio(memberId),
  ])
  if (memberId !== activeMemberId) return
  activeBgDataUrl = bg || null
  activeAudioRec = audio || null
  syncAudioElement(false)
}

function syncMilestoneHeight() {
  if (!milestoneBarEl || milestoneBarEl.hidden) {
    document.documentElement.style.removeProperty('--milestone-h')
    return
  }
  const h = Math.ceil(milestoneBarEl.getBoundingClientRect().height)
  if (h > 0) document.documentElement.style.setProperty('--milestone-h', `${h}px`)
}

function renderMilestoneBar() {
  if (!milestoneBarEl) return
  const prefs = getActivePrefs()
  const activeTimers = prefs.timers
    .filter((t) => t && t.enabled !== false)
    .slice(0, MAX_VISIBLE_TIMERS)
  const timerStyle = prefs.timerStyle || 'flip'
  if (!activeTimers.length) {
    milestoneBarEl.hidden = true
    milestoneBarEl.innerHTML = ''
    document.documentElement.classList.remove('has-milestone-bar')
    syncMilestoneHeight()
    return
  }
  const nowMs = Date.now()
  milestoneBarEl.innerHTML = activeTimers
    .map((t) => {
      const info = getTimerParts(t, nowMs)
      return `<button type="button" class="milestone-chip${info.reached ? ' is-reached' : ''}" data-open-timers title="Nhấn để chỉnh sửa đồng hồ hoặc đổi kiểu hiển thị">
        <span class="milestone-chip-info">
          <span class="milestone-chip-label">${escapeHtml(t.label)}</span>
          <span class="milestone-chip-sub" data-bar-sub="${escapeHtml(t.id)}">${escapeHtml(info.sub)}</span>
        </span>
        ${renderClockUnits(t.id, info, timerStyle, 'bar')}
      </button>`
    })
    .join('')
  milestoneBarEl.hidden = false
  document.documentElement.classList.add('has-milestone-bar')
  syncMilestoneHeight()
}

window.addEventListener('resize', () => {
  if (milestoneBarEl && !milestoneBarEl.hidden) syncMilestoneHeight()
})

function setFlipHalfText(digitEl, selector, text) {
  const span = digitEl.querySelector(`${selector} > span`)
  if (span) span.textContent = text
}

function createFlipDigitHtml(ch) {
  const safeCh = escapeHtml(ch)
  return `<span class="flip-digit" data-val="${safeCh}">
    <span class="flip-base flip-base-top" aria-hidden="true"><span>${safeCh}</span></span>
    <span class="flip-base flip-base-bottom" aria-hidden="true"><span>${safeCh}</span></span>
    <span class="flip-leaf flip-leaf-top" aria-hidden="true"><span>${safeCh}</span></span>
    <span class="flip-leaf flip-leaf-bottom" aria-hidden="true"><span>${safeCh}</span></span>
  </span>`
}

function animateFlipDigit(digitEl, nextCh, shouldAnimate) {
  const prevCh = digitEl.dataset.val ?? ''
  if (prevCh === nextCh) return
  digitEl.dataset.val = nextCh

  if (digitEl._flipTimer) {
    clearTimeout(digitEl._flipTimer)
    digitEl._flipTimer = 0
  }

  if (!shouldAnimate || reduced.matches || !prevCh) {
    digitEl.classList.remove('is-flipping')
    setFlipHalfText(digitEl, '.flip-base-top', nextCh)
    setFlipHalfText(digitEl, '.flip-base-bottom', nextCh)
    setFlipHalfText(digitEl, '.flip-leaf-top', nextCh)
    setFlipHalfText(digitEl, '.flip-leaf-bottom', nextCh)
    return
  }

  setFlipHalfText(digitEl, '.flip-base-top', nextCh)
  setFlipHalfText(digitEl, '.flip-base-bottom', prevCh)
  setFlipHalfText(digitEl, '.flip-leaf-top', prevCh)
  setFlipHalfText(digitEl, '.flip-leaf-bottom', nextCh)

  digitEl.classList.remove('is-flipping')
  void digitEl.offsetWidth
  digitEl.classList.add('is-flipping')

  digitEl._flipTimer = setTimeout(() => {
    digitEl._flipTimer = 0
    const settled = digitEl.dataset.val ?? nextCh
    setFlipHalfText(digitEl, '.flip-base-bottom', settled)
    setFlipHalfText(digitEl, '.flip-leaf-top', settled)
    digitEl.classList.remove('is-flipping')
  }, 540)
}

function updateClockUnitEl(el, nextText, isFlip) {
  if (!el) return
  if (el.classList.contains('flip-card')) {
    const prevText = el.dataset.val ?? ''
    if (prevText === nextText) return
    el.dataset.val = nextText
    const chars = String(nextText).split('')
    let digits = [...el.querySelectorAll('.flip-digit')]
    if (digits.length !== chars.length) {
      el.innerHTML = chars.map(createFlipDigitHtml).join('')
      return
    }
    chars.forEach((ch, idx) => {
      animateFlipDigit(digits[idx], ch, isFlip)
    })
    return
  }

  if (el.textContent === nextText) return
  el.textContent = nextText
}

function tickAllTimers() {
  const prefs = getActivePrefs()
  if (!prefs.timers.length) return
  const nowMs = Date.now()
  const isFlip = (prefs.timerStyle || 'flip') === 'flip'
  const keys = ['d', 'h', 'm', 's']
  for (const t of prefs.timers) {
    const info = getTimerParts(t, nowMs)
    const barSub = milestoneBarEl?.querySelector(`[data-bar-sub="${t.id}"]`)
    if (barSub) {
      barSub.textContent = info.sub
      barSub.closest('.milestone-chip')?.classList.toggle('is-reached', info.reached)
    }
    for (const k of keys) {
      const barUnit = milestoneBarEl?.querySelector(`[data-bar-unit="${t.id}:${k}"]`)
      if (barUnit) updateClockUnitEl(barUnit, info[k], isFlip)
      if (isTopMenuOpen && topMenuDrawer) {
        const menuUnit = topMenuDrawer.querySelector(`[data-menu-unit="${t.id}:${k}"]`)
        if (menuUnit) updateClockUnitEl(menuUnit, info[k], isFlip)
      }
    }
    if (isTopMenuOpen && topMenuDrawer) {
      const menuSub = topMenuDrawer.querySelector(`[data-timer-sub="${t.id}"]`)
      if (menuSub) menuSub.textContent = info.sub
    }
  }
}

function startTimerTicker() {
  if (timerTickHandle) return
  timerTickHandle = setInterval(tickAllTimers, 1000)
}
startTimerTicker()
window.addEventListener('pagehide', () => {
  if (timerTickHandle) clearInterval(timerTickHandle)
  timerTickHandle = 0
})

function syncTopMenuUI() {
  if (!topMenuDrawer) return
  if (isTopMenuOpen) {
    const prevBody = topMenuDrawer.querySelector('.top-menu-body')
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0
    topMenuDrawer.innerHTML = renderTopMenuDrawerContent()
    const nextBody = topMenuDrawer.querySelector('.top-menu-body')
    if (nextBody && savedScrollTop > 0) {
      nextBody.scrollTop = savedScrollTop
      requestAnimationFrame(() => {
        if (nextBody.isConnected) nextBody.scrollTop = savedScrollTop
      })
    }
  }
  const btn = document.querySelector('[data-toggle-top-menu]')
  if (btn) {
    btn.setAttribute('aria-expanded', String(isTopMenuOpen))
    btn.setAttribute('aria-label', isTopMenuOpen ? 'Đóng menu' : 'Mở menu')
  }
  updateAudioQuickBtn()
  renderMilestoneBar()
}

let topMenuCloseTimer = 0

function openTopMenu(scrollTargetSelector) {
  isTopMenuOpen = true
  if (scrollTargetSelector && scrollTargetSelector.includes('Đồng hồ')) {
    openMenuSection = 'timers'
  }
  if (topMenuCloseTimer) {
    clearTimeout(topMenuCloseTimer)
    topMenuCloseTimer = 0
  }
  if (topMenuDrawer) {
    topMenuDrawer.innerHTML = renderTopMenuDrawerContent()
    topMenuDrawer.hidden = false
  }
  if (topMenuBackdrop) topMenuBackdrop.hidden = false
  const btn = document.querySelector('[data-toggle-top-menu]')
  if (btn) {
    btn.setAttribute('aria-expanded', 'true')
    btn.setAttribute('aria-label', 'Đóng menu')
  }
  requestAnimationFrame(() => {
    if (!isTopMenuOpen) return
    topMenuDrawer?.classList.add('is-open')
    topMenuBackdrop?.classList.add('is-open')
  })
  if (scrollTargetSelector) {
    topMenuDrawer?.querySelector(scrollTargetSelector)?.scrollIntoView({ block: 'start' })
  } else {
    topMenuDrawer?.querySelector('[data-close-top-menu]')?.focus({ preventScroll: true })
  }
}

function closeTopMenu() {
  isTopMenuOpen = false
  editingTimerId = null
  timerNotice = ''
  topMenuDrawer?.classList.remove('is-open')
  topMenuBackdrop?.classList.remove('is-open')
  const btn = document.querySelector('[data-toggle-top-menu]')
  if (btn) {
    btn.setAttribute('aria-expanded', 'false')
    btn.setAttribute('aria-label', 'Mở menu')
  }
  if (topMenuCloseTimer) clearTimeout(topMenuCloseTimer)
  topMenuCloseTimer = setTimeout(() => {
    topMenuCloseTimer = 0
    if (isTopMenuOpen) return
    if (topMenuDrawer) topMenuDrawer.hidden = true
    if (topMenuBackdrop) topMenuBackdrop.hidden = true
  }, 340)
}

function suggestPaletteForBackground(src, overlayAlpha = 0.48) {
  return new Promise((resolve) => {
    const fallback = { color: '#ffffff', surface: '#141210' }
    if (!src) {
      resolve(fallback)
      return
    }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const timer = setTimeout(() => resolve(fallback), 2500)
    img.onload = () => {
      clearTimeout(timer)
      try {
        const size = 24
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) {
          resolve(fallback)
          return
        }
        ctx.drawImage(img, 0, 0, size, size)
        const data = ctx.getImageData(0, 0, size, size).data
        let rSum = 0
        let gSum = 0
        let bSum = 0
        let count = 0
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3] / 255
          if (a < 0.1) continue
          rSum += data[i]
          gSum += data[i + 1]
          bSum += data[i + 2]
          count++
        }
        if (!count) {
          resolve(fallback)
          return
        }
        const avgR = rSum / count
        const avgG = gSum / count
        const avgB = bSum / count
        const alpha = Math.max(0, Math.min(0.88, Number(overlayAlpha ?? 0.48)))
        // Effective RGB after the dark overlay scrim
        const effR = avgR * (1 - alpha)
        const effG = avgG * (1 - alpha)
        const effB = avgB * (1 - alpha)
        const effLum = (0.2126 * effR + 0.7152 * effG + 0.0722 * effB) / 255
        const warmth = avgR - avgB

        if (effLum >= 0.56) {
          // Bright background -> crisp dark ink & soft harmonized paper surface
          if (warmth > 18) resolve({ color: '#1b140f', surface: '#faf3e6' })
          else if (warmth < -18) resolve({ color: '#101824', surface: '#eef3fa' })
          else resolve({ color: '#141414', surface: '#f6f5f2' })
        } else {
          // Dark / medium scrimmed background -> luminous crisp text & deep harmonized surface
          if (warmth > 20) resolve({ color: '#fff8ea', surface: '#17120e' })
          else if (warmth < -20) resolve({ color: '#f2f7ff', surface: '#0f141e' })
          else resolve({ color: '#ffffff', surface: '#121212' })
        }
      } catch {
        resolve(fallback)
      }
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(fallback)
    }
    img.src = src
  })
}

function setPageColors(album) {
  const themeId = getActiveThemeId(activeMemberId, themesMap)
  const themeDef = applyThemeToDocument(themeId)
  const prefs = getActivePrefs()
  const root = document.documentElement
  const themeMeta = document.querySelector('meta[name="theme-color"]')
  const icon = document.querySelector('.brand img')
  const hasBg = Boolean(activeBgDataUrl)

  applyCustomAppearance(prefs, activeBgDataUrl, true)

  const hasCustomSurface = /^#[0-9a-fA-F]{6}$/.test(String(prefs.customSurface || '').trim())
  const hasCustomColor = /^#[0-9a-fA-F]{6}$/.test(String(prefs.customColor || '').trim())

  let surface = themeDef.surface || '#000000'
  let color = themeDef.color || '#ffffff'

  if (themeDef.keepDynamicAlbumColors && !hasBg) {
    if (album) {
      surface = album.surface
      color = album.color
    } else if (page === 'index') {
      surface = '#000000'
      color = '#fff2a9'
    } else if (page === 'about') {
      surface = '#b2f4ae'
      color = '#10100f'
    } else if (page === 'contact') {
      surface = '#fff2a9'
      color = '#10100f'
    } else if (page === 'post' || page === 'edit' || page === 'circle') {
      surface = '#f5efe2'
      color = '#141210'
    }
  } else if (hasBg) {
    // High-contrast safe defaults across all pages when a background image is active
    surface = '#141210'
    color = '#ffffff'
  }

  if (hasCustomSurface) surface = prefs.customSurface.trim()
  if (hasCustomColor) color = prefs.customColor.trim()

  root.style.setProperty('--surface', surface)
  root.style.setProperty('--color', color)
  if (themeMeta) themeMeta.content = surface
  if (icon && icon.tagName === 'IMG') {
    if (!album && !hasBg && page !== 'work' && !hasCustomSurface && !hasCustomColor) icon.src = 'mark.svg'
    else icon.src = markSvg(color, surface)
  }
  syncAmbientParticles()
}

function render(initial = false, keepScroll = false) {
  const savedY = window.scrollY || document.documentElement.scrollTop || 0
  entrances.disconnect()
  if (viewer.open) viewer.close()
  refreshProjects()
  updateBrandLabel()
  updateAudioQuickBtn()

  lastHash = location.hash
  const route = lastHash.slice(1) || 'work'
  const caseId = route.startsWith('case/') ? route.slice(5) : null
  const caseAlbum = caseId ? allAlbums.find((p) => p.id === caseId) : null
  const editId = route.startsWith('edit/') ? route.slice(5) : null
  const editAlbum = editId ? allAlbums.find((p) => p.id === editId) : null

  const from = page
  if (caseId) {
    page = 'case'
    const idx = projects.findIndex((p) => p.id === caseId)
    if (idx >= 0) current = idx
  } else if (editAlbum && editAlbum.ownerId === activeMemberId) {
    page = 'edit'
    if (studioState.mode !== 'edit' || studioState.editingId !== editAlbum.id) {
      loadAlbumIntoStudio(editAlbum)
    }
  } else if (editId) {
    page = 'denied'
  } else {
    page = route
    if (page === 'post' && studioState.mode === 'edit') {
      resetStudioCreate()
    }
  }

  sign = 0
  quote = 0
  if (page === 'case' && !history.state?.origin) {
    history.replaceState({ ...history.state, origin: from === 'index' ? 'index' : 'work' }, '')
  }

  let activeAlbum = null
  if (page === 'case') {
    if (caseAlbum && MemoryStore.canMemberAccessAlbum(caseAlbum, activeMemberId, memberLinks)) {
      activeAlbum = caseAlbum
    }
  }

  document.body.dataset.page = page
  setPageColors(activeAlbum)

  let name = 'Bản thân, Cặp đôi, Gia đình & Bạn thân'
  switch (page) {
    case 'work':
      main.innerHTML = work()
      if (projects.length) select(Math.min(current, projects.length - 1))
      name = getMemberDisplay(activeMemberId)
      break
    case 'index':
      main.innerHTML = indexPage()
      name = 'Mục lục kỷ niệm'
      break
    case 'circle':
      main.innerHTML = renderCirclePage()
      name = 'Liên kết & Chia sẻ'
      break
    case 'case':
      if (activeAlbum) {
        main.innerHTML = study(activeAlbum)
        name = activeAlbum.title
      } else {
        main.innerHTML = `<div class="lost">
          <h1>Câu chuyện này đang riêng tư</h1>
          <p class="copy">${escapeHtml(getMemberDisplay(activeMemberId))} chưa có quyền xem hoặc chưa liên kết với chủ sở hữu của câu chuyện này.</p>
          <a href="#circle" class="action">Kiểm tra liên kết &amp; quyền chia sẻ →</a>
        </div>`
        name = 'Chưa có quyền xem'
      }
      break
    case 'denied':
      main.innerHTML = `<div class="lost">
        <h1>Chỉ chủ sở hữu mới chỉnh sửa</h1>
        <p class="copy">Hãy chuyển sang tài khoản chủ sở hữu album để thay đổi nội dung hoặc quyền chia sẻ.</p>
        <a href="#work" class="action">Quay về trang chủ →</a>
      </div>`
      name = 'Không có quyền sửa'
      break
    case 'about':
      main.innerHTML = about()
      name = 'Câu chuyện'
      break
    case 'post':
    case 'edit':
      main.innerHTML = renderStudioPage()
      name = page === 'edit' ? 'Sửa album' : 'Đăng ảnh'
      break
    case 'contact':
      main.innerHTML = contact(guestbookNotes)
      name = 'Lưu bút'
      break
    default:
      main.innerHTML =
        '<div class="lost"><h1>Không tìm thấy trang</h1><a href="#work">Quay về trang chủ →</a></div>'
      name = 'Không tìm thấy trang'
  }

  document.title = `${name} — Sổ Kỷ Niệm`
  photos = [...main.querySelectorAll('.zoom')]
  chapters = [...main.querySelectorAll('.chapter')]

  const { y, focus, jump: jumpTarget } = history.state ?? {}
  const link = focus && main.querySelectorAll('a')[focus - 1]
  if (keepScroll) {
    window.scrollTo({ top: savedY, behavior: 'instant' })
  } else {
    window.scrollTo({ top: y ?? 0, behavior: 'instant' })
    if (jumpTarget && y == null) document.getElementById(jumpTarget)?.scrollIntoView()
  }

  if (!initial) {
    const target =
      link ||
      (from === 'case' && page === 'index'
        ? main.querySelectorAll('.row')[current]
        : from === 'case' && page === 'work'
          ? main.querySelector('.slide')
          : jumpTarget
            ? document.getElementById(jumpTarget)
            : main)
    target?.focus({ preventScroll: true })
  }

  main.querySelectorAll('[data-enter]').forEach((el) => entrances.observe(el))
  updateChapters()
  updateCaseFabDock(activeAlbum)
  if (isTopMenuOpen) syncTopMenuUI()
}

history.scrollRestoration = 'manual'
let navigation = 0
function changePage() {
  const id = ++navigation
  document.querySelector('#intro')?.remove()
  transition?.skipTransition()
  if (!reduced.matches && document.startViewTransition) {
    transition = document.startViewTransition(() => {
      if (id === navigation) render()
    })
    transition.ready.catch((error) => {
      if (error.name !== 'AbortError') console.error(error)
    })
  } else {
    render()
  }
}
window.addEventListener('hashchange', changePage)

function turnSign() {
  sign = (sign + 1) % quickCards.length
  const buttons = [...main.querySelectorAll('.stack button')]
  buttons.forEach((b, i) => {
    const card = (i - sign + buttons.length) % buttons.length
    b.style.setProperty('--card', card)
    b.inert = i !== sign
  })
  const label = main.querySelector('.flip span')
  if (label) label.textContent = `${num(sign + 1)} / ${quickCards[sign][1]}`
}

// Form submissions
main.addEventListener('submit', async (e) => {
  e.preventDefault()

  if (e.target.matches('[data-add-member-form]')) {
    const form = e.target
    const status = form.querySelector('[data-member-status]')
    const data = new FormData(form)
    try {
      const res = await MemoryStore.addMember({
        name: data.get('name'),
        code: data.get('code'),
        role: data.get('role'),
      })
      members = res.members
      form.reset()
      render(true)
      const st = main.querySelector('[data-member-status]')
      if (st) st.textContent = `Đã thêm thành viên ${res.member.name} (${res.member.code}).`
    } catch (err) {
      if (status) status.textContent = err.message || 'Không thể thêm thành viên.'
    }
    return
  }

  if (e.target.matches('[data-guestbook-form]')) {
    const form = e.target
    const status = form.querySelector('[role=status]')
    const data = new FormData(form)
    try {
      const entry = await MemoryStore.addNote({
        sender: data.get('sender'),
        relation: data.get('relation'),
        message: data.get('note'),
        stamp: sign,
      })
      guestbookNotes = await MemoryStore.getGuestbook()
      const gridEl = main.querySelector('[data-notes-grid]')
      if (gridEl) gridEl.innerHTML = renderGuestbookCards(guestbookNotes)
      const headEl = main.querySelector('.saved-notes-head h2')
      if (headEl) headEl.textContent = `Những dòng đã lưu (${num(guestbookNotes.length)})`
      form.reset()
      if (status) status.textContent = `Đã ghim lời nhắn của ${entry.sender} lên sổ lưu bút!`
    } catch (err) {
      if (status) status.textContent = err.message || 'Không thể lưu lời nhắn.'
    }
    return
  }

  if (e.target.matches('[data-append-form]')) {
    const status = e.target.querySelector('[data-studio-status]')
    const targetId = e.target.elements.namedItem('targetAlbumId').value
    if (!studioState.photos.length) {
      if (status) status.textContent = 'Vui lòng chọn ít nhất 1 bức ảnh để thêm.'
      return
    }
    try {
      await MemoryStore.addPhotosToAlbum(targetId, studioState.photos)
      allAlbums = await MemoryStore.getAllAlbums()
      refreshProjects()
      studioState.photos = []
      studioState.status = ''
      history.pushState({}, '', '#case/' + targetId)
      changePage()
    } catch (err) {
      if (status) status.textContent = err.message || 'Không thể thêm ảnh.'
    }
    return
  }

  if (e.target.matches('[data-studio-form]')) {
    const form = e.target
    const status = form.querySelector('[data-studio-status]')
    const data = new FormData(form)
    const title = String(data.get('title') || '').trim()
    if (!title) {
      if (status) status.textContent = 'Vui lòng nhập tiêu đề cho album.'
      return
    }
    if (!studioState.photos.length) {
      if (status) status.textContent = 'Vui lòng tải lên hoặc chọn ít nhất 1 bức ảnh.'
      return
    }
    const palette = PALETTES[studioState.paletteIndex] || PALETTES[0]
    const dateVal = String(data.get('date') || new Date().toISOString().slice(0, 10))
    const year = Number(dateVal.slice(0, 4)) || new Date().getFullYear()
    const isEdit = studioState.mode === 'edit' && studioState.editingId
    const existing = isEdit ? allAlbums.find((p) => p.id === studioState.editingId) : null
    const id = isEdit
      ? studioState.editingId
      : `${MemoryStore.slugify(title)}-${Date.now().toString(36).slice(-4)}`
    const nextStoryNo =
      existing?.storyNo ||
      allAlbums.reduce((max, a) => Math.max(max, Number(a.storyNo || 0)), 0) + 1

    const isSolo = studioState.category === 'solo'
    const coverPhoto = studioState.photos[studioState.coverIndex] || studioState.photos[0]
    const album = {
      ...(existing || {}),
      id,
      storyNo: nextStoryNo,
      ownerId: existing?.ownerId || activeMemberId,
      shareMode: isSolo ? 'private' : studioState.shareMode,
      allowedMembers:
        !isSolo && studioState.shareMode === 'selected' ? [...studioState.allowedMembers] : [],
      allowPhotoReuse: isSolo ? false : Boolean(studioState.allowPhotoReuse),
      title,
      category: studioState.category,
      categoryLabel: CATEGORY_MAP[studioState.category] || 'Kỷ niệm',
      year,
      date: dateVal,
      location: String(data.get('location') || 'Việt Nam').trim(),
      people: String(data.get('people') || getMemberDisplay(activeMemberId)).trim(),
      surface: palette.surface,
      color: palette.color,
      cover: coverPhoto.src,
      alt: coverPhoto.caption || title,
      lead: String(data.get('lead') || title).trim(),
      story: String(data.get('story') || '').trim(),
      quote: String(data.get('quote') || '').trim(),
      gallery: studioState.photos.map((ph) => ({
        src: ph.src,
        caption: ph.credit ? `${ph.caption || title} (từ ${ph.credit})` : ph.caption || title,
        alt: ph.caption || title,
        credit: ph.credit || '',
      })),
    }

    try {
      await MemoryStore.saveAlbum(album)
      allAlbums = await MemoryStore.getAllAlbums()
      refreshProjects()
      resetStudioCreate(studioState.category)
      history.pushState({}, '', '#case/' + id)
      changePage()
    } catch (err) {
      if (status) status.textContent = err.message || 'Không thể lưu album. Hãy thử giảm số ảnh.'
    }
  }
})

// Click handlers
document.addEventListener('click', async (e) => {
  if (e.target === viewer) {
    viewer.close()
    return
  }
  const link = e.target.closest('a[href^="#"]')
  if (link && !e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
    e.preventDefault()
    if (isTopMenuOpen) closeTopMenu()
    const focus = [...main.querySelectorAll('a')].indexOf(link) + 1
    if (link.hash === location.hash || (!location.hash && link.hash === '#work')) {
      if (page === 'work' && current !== 0) select(0, -1)
      moveTo(document.querySelector('header'))
      return
    }
    history.replaceState({ ...history.state, y: scrollY, focus }, '')
    const origin = link.matches('.next') ? history.state?.origin : undefined
    history.pushState({ jump: link.dataset.jump, origin }, '', link.hash)
    changePage()
    return
  }

  // Top-corner Menu Drawer open/close
  if (e.target.closest('[data-toggle-top-menu]')) {
    if (isTopMenuOpen) closeTopMenu()
    else openTopMenu()
    return
  }
  if (e.target.closest('[data-open-timers]')) {
    openTopMenu('[aria-label="Đồng hồ mốc thời gian"]')
    return
  }
  if (e.target.closest('[data-close-top-menu]') || e.target.closest('[data-menu-backdrop]')) {
    closeTopMenu()
    return
  }

  // Smooth in-place accordion toggle inside Menu drawer (zero scroll jump, single open group)
  const accBtn = e.target.closest('[data-menu-accordion]')
  if (accBtn && topMenuDrawer) {
    const key = accBtn.dataset.menuAccordion
    openMenuSection = openMenuSection === key ? null : key
    topMenuDrawer.querySelectorAll('[data-menu-acc]').forEach((sec) => {
      const isNowOpen = sec.dataset.menuAcc === openMenuSection
      sec.classList.toggle('is-open', isNowOpen)
      const trig = sec.querySelector('[data-menu-accordion]')
      if (trig) trig.setAttribute('aria-expanded', String(isNowOpen))
      const panel = sec.querySelector('.menu-acc-panel')
      if (panel) {
        if (isNowOpen) panel.removeAttribute('inert')
        else panel.setAttribute('inert', '')
      }
    })
    return
  }

  // Category section navigation inside Menu drawer
  const menuCatBtn = e.target.closest('[data-menu-cat]')
  if (menuCatBtn) {
    const cat = menuCatBtn.dataset.menuCat
    homeFilter = cat
    indexFilter = cat
    syncTopMenuUI()
    if (page === 'index') {
      main.querySelectorAll('[data-index-filter]').forEach((btn) =>
        btn.setAttribute('aria-pressed', btn.dataset.indexFilter === indexFilter),
      )
      const rows = main.querySelector('[data-index-rows]')
      if (rows) rows.innerHTML = renderIndexRows()
      moveTo(main.querySelector('.archive-tools') || main)
    } else if (page === 'work') {
      main.querySelectorAll('[data-filter]').forEach((btn) =>
        btn.setAttribute('aria-pressed', btn.dataset.filter === homeFilter),
      )
      const prints = main.querySelector('[data-prints]')
      if (prints) {
        prints.innerHTML = renderPrintsGrid(homeFilter)
        prints.querySelectorAll('[data-enter]').forEach((el) => entrances.observe(el))
      }
      moveTo(main.querySelector('#collection') || main)
    } else {
      history.pushState({ jump: 'collection' }, '', '#work')
      changePage()
    }
    return
  }

  // Chronological sort toggle inside Menu drawer
  const sortBtn = e.target.closest('[data-set-sort]')
  if (sortBtn) {
    const nextOrder = sortBtn.dataset.setSort === 'oldest' ? 'oldest' : 'newest'
    await saveMemberPrefPatch({ sortOrder: nextOrder })
    current = 0
    refreshProjects()
    if (page === 'work') {
      if (projects.length) select(0)
      const prints = main.querySelector('[data-prints]')
      if (prints) {
        prints.innerHTML = renderPrintsGrid(homeFilter)
        prints.querySelectorAll('[data-enter]').forEach((el) => entrances.observe(el))
      }
      main.querySelectorAll('[data-sort-order]').forEach((sel) => (sel.value = nextOrder))
    } else if (page === 'index') {
      const rows = main.querySelector('[data-index-rows]')
      if (rows) rows.innerHTML = renderIndexRows()
      main.querySelectorAll('[data-sort-order]').forEach((sel) => (sel.value = nextOrder))
    }
    syncTopMenuUI()
    return
  }

  // Clock face style selector
  const pickTimerStyleBtn = e.target.closest('[data-pick-timer-style]')
  if (pickTimerStyleBtn) {
    const styleId = pickTimerStyleBtn.dataset.pickTimerStyle
    if (TIMER_STYLES.some((s) => s.id === styleId)) {
      timerNotice = ''
      await saveMemberPrefPatch({ timerStyle: styleId })
      syncTopMenuUI()
    }
    return
  }

  // Milestone timer presets, edit, cancel, delete
  const presetBtn = e.target.closest('[data-timer-preset]')
  if (presetBtn) {
    const form = topMenuDrawer?.querySelector('[data-timer-form]')
    if (form) {
      editingTimerId = null
      timerNotice = ''
      if (presetBtn.dataset.timerPreset === 'love') {
        form.elements.namedItem('label').value = 'Ngày quen nhau'
        form.elements.namedItem('mode').value = 'up'
        form.elements.namedItem('targetAt').value = toLocalDatetimeInput(Date.now() - 100 * 86400000)
      } else {
        form.elements.namedItem('label').value = 'Còn mấy ngày gặp nhau'
        form.elements.namedItem('mode').value = 'down'
        form.elements.namedItem('targetAt').value = toLocalDatetimeInput(Date.now() + 5 * 86400000)
      }
      const st = form.querySelector('[data-timer-status]')
      if (st) st.textContent = 'Đã điền mẫu — hãy chỉnh lại ngày giờ rồi nhấn Thêm đồng hồ.'
      form.elements.namedItem('targetAt').focus()
    }
    return
  }

  const editTimerBtn = e.target.closest('[data-timer-edit]')
  if (editTimerBtn) {
    editingTimerId = editTimerBtn.dataset.timerEdit
    timerNotice = ''
    syncTopMenuUI()
    topMenuDrawer?.querySelector('[data-timer-form] input[name="label"]')?.focus({ preventScroll: true })
    return
  }

  if (e.target.closest('[data-timer-cancel-edit]')) {
    editingTimerId = null
    timerNotice = ''
    syncTopMenuUI()
    return
  }

  const delTimerBtn = e.target.closest('[data-timer-delete]')
  if (delTimerBtn) {
    const delId = delTimerBtn.dataset.timerDelete
    const nextTimers = getActivePrefs().timers.filter((t) => t.id !== delId)
    if (editingTimerId === delId) editingTimerId = null
    timerNotice = ''
    await saveMemberPrefPatch({ timers: nextTimers })
    syncTopMenuUI()
    return
  }

  // Theme selection (stored per member)
  const themePickBtn = e.target.closest('[data-pick-theme]')
  if (themePickBtn) {
    const chosen = themePickBtn.dataset.pickTheme
    themesMap = await MemoryStore.setMemberTheme(activeMemberId, chosen)
    setPageColors(getCurrentColorAlbum())
    syncTopMenuUI()
    return
  }

  // Background music play/pause & clear
  if (e.target.closest('[data-audio-toggle]')) {
    if (!bgAudioEl || (!bgAudioEl.src && !activeAudioRec)) return
    if (!bgAudioEl.src) syncAudioElement(false)
    if (bgAudioEl.paused) {
      bgAudioEl.play().catch(() => {})
    } else {
      bgAudioEl.pause()
    }
    return
  }

  if (e.target.closest('[data-audio-clear]')) {
    await MemoryStore.clearMemberAudio(activeMemberId)
    await saveMemberPrefPatch({ audioName: '' })
    activeAudioRec = null
    syncAudioElement(false)
    syncTopMenuUI()
    return
  }

  // Custom background remove & quick pick from album covers (with smart default contrast palette)
  if (e.target.closest('[data-bg-clear]')) {
    await MemoryStore.clearMemberBg(activeMemberId)
    activeBgDataUrl = null
    await saveMemberPrefPatch({ customSurface: '', customColor: '' })
    setPageColors(getCurrentColorAlbum())
    syncTopMenuUI()
    return
  }

  const pickBgBtn = e.target.closest('[data-pick-bg-src]')
  if (pickBgBtn) {
    const src = pickBgBtn.dataset.pickBgSrc
    if (src) {
      await MemoryStore.setMemberBg(activeMemberId, src)
      activeBgDataUrl = src
      const overlay = getActivePrefs().bgOverlay ?? 0.48
      const suggested = await suggestPaletteForBackground(src, overlay)
      await saveMemberPrefPatch({
        customColor: suggested.color,
        customSurface: suggested.surface,
      })
      setPageColors(getCurrentColorAlbum())
      syncTopMenuUI()
    }
    return
  }

  // Ambient floating particle toggle & preset selection
  if (e.target.closest('[data-toggle-particles]')) {
    const nextEnabled = !getActivePrefs().particlesEnabled
    await saveMemberPrefPatch({ particlesEnabled: nextEnabled })
    syncAmbientParticles()
    syncTopMenuUI()
    return
  }

  const pickParticleBtn = e.target.closest('[data-pick-particle]')
  if (pickParticleBtn) {
    const chosen = pickParticleBtn.dataset.pickParticle
    if (PARTICLE_TYPES.some((p) => p.id === chosen)) {
      await saveMemberPrefPatch({ particlesEnabled: true, particleType: chosen })
      syncAmbientParticles()
      syncTopMenuUI()
    }
    return
  }

  // Reset custom appearance for active member
  if (e.target.closest('[data-reset-appearance]')) {
    themesMap = await MemoryStore.setMemberTheme(activeMemberId, 'poster')
    await saveMemberPrefPatch({
      customSurface: '',
      customColor: '',
      titleScale: 100,
      bgOverlay: 0.48,
      bgBlur: 0,
      particlesEnabled: false,
      particleType: 'petals',
      particleDensity: 45,
    })
    setPageColors(getCurrentColorAlbum())
    syncTopMenuUI()
    return
  }

  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset

  // Switch active member perspective (A / B / C / ...)
  if (d.switchMember) {
    const anchorMemberId = !b.closest('[data-top-menu-drawer]') ? d.switchMember : null
    const anchorTop = anchorMemberId ? b.getBoundingClientRect().top : null
    activeMemberId = d.switchMember
    editingTimerId = null
    timerNotice = ''
    await MemoryStore.setActiveMemberId(activeMemberId)
    await loadMemberMedia(activeMemberId)
    showHiddenPanel = false
    current = 0
    if (studioState.mode === 'edit') resetStudioCreate()
    refreshProjects()
    const kickedFromCase =
      page === 'case' && !projects.some((a) => a.id === location.hash.slice(6))
    renderMilestoneBar()
    render(true, !kickedFromCase)
    if (anchorMemberId && anchorTop !== null && !kickedFromCase) {
      const nextBtn = main.querySelector(`[data-switch-member="${anchorMemberId.replace(/"/g, '\\"')}"]`)
      if (nextBtn) {
        const delta = nextBtn.getBoundingClientRect().top - anchorTop
        if (Math.abs(delta) > 1) {
          window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: 'instant' })
        }
      }
    }
    return
  }

  if ('toggleHiddenPanel' in d) {
    if (b.closest('[data-top-menu-drawer]')) {
      closeTopMenu()
      showHiddenPanel = true
      history.pushState({ jump: 'shared-visibility' }, '', '#circle')
      changePage()
      return
    }
    showHiddenPanel = !showHiddenPanel
    render(true, true)
    return
  }

  // Per-viewer hide / show toggle
  if (d.toggleHide) {
    const willHide = d.hideNext !== 'show'
    hiddenMap = await MemoryStore.setAlbumHiddenForMember(activeMemberId, d.toggleHide, willHide)
    refreshProjects()
    const kickedFromCase = page === 'case' && willHide && !projects.some((a) => a.id === d.toggleHide)
    render(true, !kickedFromCase)
    return
  }

  // Circle scope tab switcher
  if (d.circleScope && SHARED_SCOPES.includes(d.circleScope)) {
    circleScope = d.circleScope
    render(true, true)
    return
  }

  // Scoped link request / accept / remove
  if (d.requestLink) {
    const scope = SHARED_SCOPES.includes(d.scope) ? d.scope : circleScope
    memberLinks = await MemoryStore.requestLink(scope, activeMemberId, d.requestLink)
    refreshProjects()
    render(true, true)
    return
  }
  if (d.acceptLink) {
    memberLinks = await MemoryStore.acceptLink(d.acceptLink)
    refreshProjects()
    render(true, true)
    return
  }
  if (d.removeLink) {
    memberLinks = await MemoryStore.removeLink(d.removeLink)
    refreshProjects()
    render(true, true)
    return
  }

  if (d.dir) select(current + Number(d.dir), Number(d.dir))
  if (d.pos !== undefined && +d.pos !== current) select(+d.pos, +d.pos - current)
  if (b.matches('.zoom')) showPhoto(photos.indexOf(b))
  if (d.photo) showPhoto(position + Number(d.photo))
  if ('close' in d) viewer.close()
  if ('top' in d) {
    moveTo(document.querySelector('header'))
    document.querySelector('.brand')?.focus({ preventScroll: true })
  }
  if ('chapter' in d) moveTo(chapters[d.chapter])
  if ('turn' in d) {
    turnSign()
    if (b.closest('.stack')) {
      main.querySelector('.stack button:not([inert])')?.focus({ preventScroll: true })
    }
  }
  if ('more' in d) moveTo(main.querySelector('.start'))

  // Home filter
  if (d.filter) {
    homeFilter = d.filter
    main.querySelectorAll('[data-filter]').forEach((btn) =>
      btn.setAttribute('aria-pressed', btn.dataset.filter === homeFilter),
    )
    const prints = main.querySelector('[data-prints]')
    if (prints) {
      prints.innerHTML = renderPrintsGrid(homeFilter)
      prints.querySelectorAll('[data-enter]').forEach((el) => entrances.observe(el))
    }
  }

  // Archive filter
  if (d.indexFilter) {
    indexFilter = d.indexFilter
    main.querySelectorAll('[data-index-filter]').forEach((btn) =>
      btn.setAttribute('aria-pressed', btn.dataset.indexFilter === indexFilter),
    )
    const rows = main.querySelector('[data-index-rows]')
    if (rows) rows.innerHTML = renderIndexRows()
  }

  // About quotes
  if ('quote' in d) {
    quote = (quote + Number(d.quote) + testimonials.length) % testimonials.length
    const block = main.querySelector('blockquote')
    if (block) block.textContent = testimonials[quote][0]
    const source = main.querySelector('.source')
    if (source) source.textContent = testimonials[quote][1]
    const label = main.querySelector('.turns span')
    if (label) label.textContent = `${num(quote + 1)} / 0${testimonials.length}`
  }

  // Stamp cycle
  if ('stamp' in d) {
    sign = (sign + 1) % stamps.length
    b.innerHTML = `<img src="${stampSvgData(stamps[sign][0])}" alt="${stamps[sign][1]}" />`
    b.setAttribute('aria-label', `${stamps[sign][1]}. Nhấn để đổi tem`)
  }

  // Delete guestbook note
  if (d.delNote) {
    await MemoryStore.deleteNote(d.delNote)
    guestbookNotes = await MemoryStore.getGuestbook()
    const gridEl = main.querySelector('[data-notes-grid]')
    if (gridEl) gridEl.innerHTML = renderGuestbookCards(guestbookNotes)
    const headEl = main.querySelector('.saved-notes-head h2')
    if (headEl) headEl.textContent = `Những dòng đã lưu (${num(guestbookNotes.length)})`
  }

  // Album delete confirmation
  if (d.askDelete) {
    const bar = main.querySelector('[data-delete-confirm]')
    const trigger = main.querySelector('[data-ask-delete]')
    if (bar) {
      const willOpen = bar.dataset.open !== 'true'
      bar.dataset.open = willOpen ? 'true' : 'false'
      bar.setAttribute('aria-hidden', willOpen ? 'false' : 'true')
      bar.inert = !willOpen
      if (trigger) trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false')
    }
  }
  if ('cancelDelete' in d) {
    const bar = main.querySelector('[data-delete-confirm]')
    const trigger = main.querySelector('[data-ask-delete]')
    if (bar) {
      bar.dataset.open = 'false'
      bar.setAttribute('aria-hidden', 'true')
      bar.inert = true
      if (trigger) trigger.setAttribute('aria-expanded', 'false')
    }
  }
  if (d.confirmDelete) {
    await MemoryStore.deleteAlbum(d.confirmDelete)
    allAlbums = await MemoryStore.getAllAlbums()
    refreshProjects()
    current = 0
    history.pushState({}, '', '#work')
    changePage()
  }

  // Remove photo from owner album
  if (d.removePhoto !== undefined && d.albumId) {
    try {
      await MemoryStore.removePhotoFromAlbum(d.albumId, Number(d.removePhoto))
      allAlbums = await MemoryStore.getAllAlbums()
      refreshProjects()
      render(true, true)
    } catch (err) {
      console.error(err)
    }
  }

  // Film frame lab
  if (d.film || d.frame) updateFrameLab(b)

  // Studio controls
  if (d.studioMode) {
    studioState.mode = d.studioMode
    const myOwned = allAlbums.filter((a) => a.ownerId === activeMemberId)
    studioState.targetAlbumId = myOwned[0]?.id || ''
    studioState.status = ''
    render(true, true)
  }
  if (d.studioCat) {
    studioState.category = d.studioCat
    if (studioState.category === 'solo') {
      studioState.shareMode = 'private'
      studioState.allowedMembers = []
      studioState.allowPhotoReuse = false
    } else if (studioState.shareMode === 'private' && studioState.mode === 'create') {
      studioState.shareMode = 'linked'
      studioState.allowPhotoReuse = true
    }
    render(true, true)
    return
  }
  if (d.studioShare) {
    studioState.shareMode = d.studioShare
    render(true, true)
  }
  if ('toggleSharedPicker' in d) {
    studioState.showSharedPicker = !studioState.showSharedPicker
    syncSharedPicker()
  }
  if (d.pickShared !== undefined) {
    const list = getReusableSharedPhotos()
    const picked = list[Number(d.pickShared)]
    if (picked) {
      studioState.photos.push({
        src: picked.src,
        caption: picked.caption,
        alt: picked.caption,
        credit: `${picked.ownerName}`,
      })
      studioState.status = `Đã thêm ảnh dùng chung từ ${picked.ownerName}.`
      syncStudioUploadList()
      const statusEl = main.querySelector('[data-studio-status]')
      if (statusEl) statusEl.textContent = studioState.status
    }
  }
  if (d.palette !== undefined) {
    studioState.paletteIndex = Number(d.palette)
    main.querySelectorAll('[data-palette]').forEach((btn) =>
      btn.setAttribute('aria-pressed', btn === b),
    )
    syncStudioPreview()
  }
  if (d.setCover !== undefined) {
    studioState.coverIndex = Number(d.setCover)
    syncStudioUploadList()
  }
  if (d.delUpload !== undefined) {
    const idx = Number(d.delUpload)
    studioState.photos.splice(idx, 1)
    if (studioState.coverIndex >= studioState.photos.length) {
      studioState.coverIndex = Math.max(0, studioState.photos.length - 1)
    }
    syncStudioUploadList()
  }

  // Backup export & restore seeds
  if ('exportBackup' in d) {
    const status = main.querySelector('[data-backup-status]')
    try {
      const json = await MemoryStore.exportBackup()
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `so-ky-niem-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      if (status) status.textContent = 'Đã tải xuống tệp sao lưu JSON thành công.'
    } catch (err) {
      if (status) status.textContent = err.message || 'Không thể tạo bản sao lưu.'
    }
  }
  if ('restoreSeeds' in d) {
    await MemoryStore.restoreSeedAlbums()
    allAlbums = await MemoryStore.getAllAlbums()
    refreshProjects()
    const status = main.querySelector('[data-backup-status]')
    if (status) status.textContent = 'Đã khôi phục đầy đủ 7 album mẫu.'
  }
})

// Live input handlers
main.addEventListener('input', (e) => {
  if (e.target.matches('[data-pad]')) updateFrameLab(e.target)

  if (e.target.matches('[data-index-search]')) {
    indexQuery = e.target.value
    const rows = main.querySelector('[data-index-rows]')
    if (rows) rows.innerHTML = renderIndexRows()
  }

  if (e.target.matches('[data-studio-form] input, [data-studio-form] textarea')) {
    const name = e.target.name
    if (name && name in studioState) {
      studioState[name] = e.target.value
      syncStudioPreview()
    }
  }

  if (e.target.matches('[data-photo-cap]')) {
    const idx = Number(e.target.dataset.photoCap)
    if (studioState.photos[idx]) {
      studioState.photos[idx].caption = e.target.value
      studioState.photos[idx].alt = e.target.value
    }
  }
})

// Change handlers (file uploads + inline sharing permissions)
main.addEventListener('change', async (e) => {
  if (e.target.matches('[data-sort-order]')) {
    const nextOrder = e.target.value === 'oldest' ? 'oldest' : 'newest'
    await saveMemberPrefPatch({ sortOrder: nextOrder })
    current = 0
    refreshProjects()
    if (page === 'work') {
      if (projects.length) select(0)
      const prints = main.querySelector('[data-prints]')
      if (prints) {
        prints.innerHTML = renderPrintsGrid(homeFilter)
        prints.querySelectorAll('[data-enter]').forEach((el) => entrances.observe(el))
      }
    } else if (page === 'index') {
      const rows = main.querySelector('[data-index-rows]')
      if (rows) rows.innerHTML = renderIndexRows()
    }
    syncTopMenuUI()
    return
  }

  if (e.target.matches('[data-studio-files]')) {
    await handleStudioFiles(e.target.files)
    e.target.value = ''
    return
  }

  if (e.target.matches('[data-studio-allow]')) {
    const id = e.target.dataset.studioAllow
    const set = new Set(studioState.allowedMembers)
    if (e.target.checked) set.add(id)
    else set.delete(id)
    studioState.allowedMembers = [...set]
    return
  }

  if (e.target.matches('[data-studio-reuse]')) {
    studioState.allowPhotoReuse = e.target.checked
    return
  }

  // Quick share mode updates inside #circle
  if (e.target.matches('[data-quick-share]')) {
    const albumId = e.target.dataset.quickShare
    const target = allAlbums.find((a) => a.id === albumId)
    if (target && target.ownerId === activeMemberId && target.category !== 'solo') {
      const nextMode = e.target.value
      const linkedInScope = getScopeMembersLinked(target.category, activeMemberId)
      const allowed =
        nextMode === 'selected' && (!target.allowedMembers || !target.allowedMembers.length)
          ? linkedInScope.slice(0, 1).map((m) => m.id)
          : target.allowedMembers || []
      await MemoryStore.saveAlbum({ ...target, shareMode: nextMode, allowedMembers: allowed })
      allAlbums = await MemoryStore.getAllAlbums()
      refreshProjects()
      render(true, true)
    }
    return
  }

  if (e.target.matches('[data-quick-reuse]')) {
    const albumId = e.target.dataset.quickReuse
    const target = allAlbums.find((a) => a.id === albumId)
    if (target && target.ownerId === activeMemberId) {
      await MemoryStore.saveAlbum({ ...target, allowPhotoReuse: e.target.checked })
      allAlbums = await MemoryStore.getAllAlbums()
      refreshProjects()
    }
    return
  }

  if (e.target.matches('[data-quick-allow]')) {
    const albumId = e.target.dataset.quickAllow
    const memberId = e.target.value
    const target = allAlbums.find((a) => a.id === albumId)
    if (target && target.ownerId === activeMemberId) {
      const set = new Set(Array.isArray(target.allowedMembers) ? target.allowedMembers : [])
      if (e.target.checked) set.add(memberId)
      else set.delete(memberId)
      await MemoryStore.saveAlbum({ ...target, allowedMembers: [...set] })
      allAlbums = await MemoryStore.getAllAlbums()
      refreshProjects()
    }
    return
  }

  if (e.target.matches('[data-add-to-album]')) {
    const albumId = e.target.dataset.addToAlbum
    const files = [...(e.target.files || [])].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    const newPhotos = []
    for (const file of files) {
      try {
        const { src } = await MemoryStore.compressImage(file, 1440, 0.84)
        const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
        newPhotos.push({ src, caption: baseName || 'Khoảnh khắc mới', alt: baseName || 'Ảnh kỷ niệm' })
      } catch (err) {
        console.error(err)
      }
    }
    if (newPhotos.length) {
      await MemoryStore.addPhotosToAlbum(albumId, newPhotos)
      allAlbums = await MemoryStore.getAllAlbums()
      refreshProjects()
      render(true, true)
    }
    e.target.value = ''
    return
  }

  if (e.target.matches('[data-import-backup]')) {
    const file = e.target.files?.[0]
    const status = main.querySelector('[data-backup-status]')
    if (!file) return
    try {
      const text = await file.text()
      await MemoryStore.importBackup(text)
      allAlbums = await MemoryStore.getAllAlbums()
      members = await MemoryStore.getMembers()
      memberLinks = await MemoryStore.getLinks()
      hiddenMap = await MemoryStore.getHiddenMap()
      themesMap = await MemoryStore.getThemesMap()
      memberPrefsMap = await MemoryStore.getMemberPrefsMap()
      guestbookNotes = await MemoryStore.getGuestbook()
      await loadMemberMedia(activeMemberId)
      refreshProjects()
      setPageColors(getCurrentColorAlbum())
      syncTopMenuUI()
      if (status) status.textContent = 'Khôi phục bản sao lưu thành công!'
    } catch (err) {
      if (status) status.textContent = err.message || 'Tệp sao lưu không hợp lệ.'
    }
    e.target.value = ''
  }
})

// Top-corner Menu Drawer live inputs (ranges & color pickers)
document.addEventListener('input', (e) => {
  if (!e.target.closest('[data-top-menu-drawer]')) return

  if (e.target.matches('[data-pref-range]')) {
    const key = e.target.dataset.prefRange
    const raw = Number(e.target.value)
    const valEl = topMenuDrawer?.querySelector(`[data-pref-val="${key}"]`)
    if (key === 'audioVolume') {
      const vol = Math.max(0, Math.min(1, raw / 100))
      if (valEl) valEl.textContent = `${Math.round(vol * 100)}%`
      if (bgAudioEl) bgAudioEl.volume = vol
      saveMemberPrefPatch({ audioVolume: vol })
    } else if (key === 'bgOverlay') {
      const alpha = Math.max(0, Math.min(0.85, raw / 100))
      if (valEl) valEl.textContent = `${Math.round(alpha * 100)}%`
      saveMemberPrefPatch({ bgOverlay: alpha })
      applyCustomAppearance(getActivePrefs(), activeBgDataUrl, true)
    } else if (key === 'bgBlur') {
      const blur = Math.max(0, Math.min(16, raw))
      if (valEl) valEl.textContent = `${blur}px`
      saveMemberPrefPatch({ bgBlur: blur })
      applyCustomAppearance(getActivePrefs(), activeBgDataUrl, true)
    } else if (key === 'titleScale') {
      const scale = Math.max(85, Math.min(115, raw))
      if (valEl) valEl.textContent = `${scale}%`
      saveMemberPrefPatch({ titleScale: scale })
      applyCustomAppearance(getActivePrefs(), activeBgDataUrl, true)
    } else if (key === 'particleDensity') {
      const density = Math.max(15, Math.min(100, Math.round(raw)))
      if (valEl) valEl.textContent = `${density}%`
      saveMemberPrefPatch({ particleDensity: density })
      syncAmbientParticles()
    }
    return
  }

  if (e.target.matches('[data-pref-color]')) {
    const key = e.target.dataset.prefColor
    if (key === 'customSurface' || key === 'customColor') {
      saveMemberPrefPatch({ [key]: e.target.value })
      setPageColors(getCurrentColorAlbum())
    }
  }
})

// Top-corner Menu Drawer form submits (milestone timer create/update)
document.addEventListener('submit', async (e) => {
  if (!e.target.matches('[data-timer-form]')) return
  e.preventDefault()
  const form = e.target
  const status = form.querySelector('[data-timer-status]')
  const data = new FormData(form)
  const label = String(data.get('label') || '').trim().slice(0, 50)
  const mode = data.get('mode') === 'up' ? 'up' : 'down'
  const targetAt = String(data.get('targetAt') || '').trim()
  if (!label) {
    if (status) status.textContent = 'Vui lòng nhập tên mốc thời gian.'
    return
  }
  if (!targetAt || Number.isNaN(new Date(targetAt).getTime())) {
    if (status) status.textContent = 'Vui lòng chọn ngày giờ hợp lệ.'
    return
  }
  const currentTimers = [...getActivePrefs().timers]
  if (editingTimerId) {
    const idx = currentTimers.findIndex((t) => t.id === editingTimerId)
    if (idx >= 0) {
      currentTimers[idx] = { ...currentTimers[idx], label, mode, targetAt }
    }
    editingTimerId = null
    timerNotice = ''
  } else {
    const activeCount = currentTimers.filter((t) => t && t.enabled !== false).length
    const autoEnable = activeCount < MAX_VISIBLE_TIMERS
    currentTimers.push({
      id: 'tmr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      label,
      mode,
      targetAt,
      enabled: autoEnable,
    })
    timerNotice = autoEnable
      ? ''
      : 'Đã thêm vào Menu — nhấn "Chọn hiện" nếu muốn hiển thị mốc này ra ngoài.'
  }
  await saveMemberPrefPatch({ timers: currentTimers, timersVisible: true })
  syncTopMenuUI()
})

// Top-corner Menu Drawer uploads & checkboxes
document.addEventListener('change', async (e) => {
  if (!e.target.closest('[data-top-menu-drawer]')) return

  if (e.target.matches('[data-timers-visible-toggle]')) {
    await saveMemberPrefPatch({ timersVisible: e.target.checked })
    renderMilestoneBar()
    return
  }

  if (e.target.matches('[data-timer-toggle]')) {
    const id = e.target.dataset.timerToggle
    const wantOn = e.target.checked
    const currentTimers = getActivePrefs().timers
    timerNotice = ''
    const nextTimers = currentTimers.map((t) => {
      if (t.id === id) return { ...t, enabled: wantOn }
      return wantOn ? { ...t, enabled: false } : t
    })
    await saveMemberPrefPatch({ timers: nextTimers })
    syncTopMenuUI()
    return
  }

  if (e.target.matches('[data-audio-upload]')) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const rec = {
        name: file.name,
        type: file.type || 'audio/mpeg',
        blob: file,
      }
      await MemoryStore.setMemberAudio(activeMemberId, rec)
      await saveMemberPrefPatch({ audioName: file.name })
      activeAudioRec = rec
      syncAudioElement(true)
      syncTopMenuUI()
    } catch (err) {
      console.error('Lỗi lưu nhạc nền:', err)
    }
    return
  }

  if (e.target.matches('[data-audio-loop]')) {
    const loop = e.target.checked
    if (bgAudioEl) bgAudioEl.loop = loop
    await saveMemberPrefPatch({ audioLoop: loop })
    return
  }

  if (e.target.matches('[data-bg-upload]')) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const { src } = await MemoryStore.compressImage(file, 1600, 0.82)
      await MemoryStore.setMemberBg(activeMemberId, src)
      activeBgDataUrl = src
      const overlay = getActivePrefs().bgOverlay ?? 0.48
      const suggested = await suggestPaletteForBackground(src, overlay)
      await saveMemberPrefPatch({
        customColor: suggested.color,
        customSurface: suggested.surface,
      })
      setPageColors(getCurrentColorAlbum())
      syncTopMenuUI()
    } catch (err) {
      console.error('Lỗi tải ảnh nền:', err)
    }
  }
})

// Drag & Drop for Studio
main.addEventListener('dragover', (e) => {
  const zone = e.target.closest('[data-dropzone]')
  if (zone) {
    e.preventDefault()
    zone.classList.add('dragover')
  }
})
main.addEventListener('dragleave', (e) => {
  const zone = e.target.closest('[data-dropzone]')
  if (zone) zone.classList.remove('dragover')
})
main.addEventListener('drop', async (e) => {
  const zone = e.target.closest('[data-dropzone]')
  if (!zone) return
  e.preventDefault()
  zone.classList.remove('dragover')
  await handleStudioFiles(e.dataTransfer?.files)
})

document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input,select,textarea')) return
  if (e.key === 'Escape' && isTopMenuOpen) {
    closeTopMenu()
    return
  }
  const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (viewer.open) {
    if (dir) showPhoto(position + dir)
    return
  }
  if (dir && page === 'work' && scrollY < innerHeight * 0.75) select(current + dir, dir)
  else if (e.key === 'Escape' && page !== 'work') location.hash = 'work'
})

function introduce() {
  const intro = document.querySelector('#intro')
  if (!intro || page !== 'work' || reduced.matches) {
    intro?.remove()
    return
  }
  intro.innerHTML = `<div class="loader">
    <div class="piles">
      ${projects
        .slice(0, 5)
        .map((p) => `<img src="${escapeHtml(p.cover)}" alt="" fetchpriority="high" />`)
        .join('')}
      ${smile}
    </div>
    <div class="loader-label">Đang mở cuốn sổ kỷ niệm…</div>
    <div class="loadbar"><i></i></div>
  </div>`
  intro.hidden = false
  const ready = [
    document.fonts.ready,
    main.querySelector('img')?.decode(),
    ...[...intro.querySelectorAll('img')].map((image) => image.decode()),
  ]
  let count = 0
  const advance = () => intro.style.setProperty('--loaded', ++count / ready.length)
  const done = Promise.all(ready.map((task) => Promise.resolve(task).then(advance, advance)))
  const finish = () => intro.remove()
  const exit = () => {
    if (!intro.isConnected) return
    intro.classList.add('leave')
    setTimeout(() => {
      if (intro.isConnected)
        intro.querySelector('.loader-label').textContent = 'Sẵn sàng xem ảnh!'
    }, 360)
    intro.addEventListener('animationend', (e) => {
      if (e.target === intro) finish()
    })
  }
  Promise.race([done, new Promise((resolve) => setTimeout(resolve, 1600))]).then(exit)
  setTimeout(finish, 2900)
  window.addEventListener('keydown', finish, { once: true })
  window.addEventListener('pointerdown', finish, { once: true })
}

// Ambient Floating Particles Engine (5 poetic presets: petals, snow, leaves, dust, fireflies)
const particleCanvasEl = document.getElementById('ambient-particles')
const particleCtx = particleCanvasEl ? particleCanvasEl.getContext('2d') : null
const particleState = {
  raf: 0,
  lastTs: 0,
  width: 0,
  height: 0,
  dpr: 1,
  type: '',
  targetCount: 0,
  enabled: false,
  items: [],
}

const LEAF_PALETTE = ['#e07b39', '#d99228', '#c64e2e', '#e9b44c', '#b8532a']

function getParticleTargetCount(type, density, w, h) {
  const areaFactor = Math.max(0.65, Math.min(1.6, (w * h) / (1280 * 760)))
  const baseByType = {
    petals: 34,
    snow: 62,
    leaves: 24,
    dust: 48,
    fireflies: 28,
  }
  const base = baseByType[type] || 36
  return Math.max(8, Math.round(base * (density / 50) * areaFactor))
}

function makeAmbientParticle(type, w, h, scatterY = true) {
  const rand = (min, max) => min + Math.random() * (max - min)
  if (type === 'petals') {
    return {
      x: rand(-20, w + 20),
      y: scatterY ? rand(-20, h + 20) : rand(-40, -10),
      size: rand(5.5, 11),
      vy: rand(22, 48),
      vx: rand(-12, 18),
      swayAmp: rand(14, 34),
      swaySpeed: rand(0.7, 1.45),
      phase: rand(0, Math.PI * 2),
      rot: rand(0, Math.PI * 2),
      rotSpeed: rand(-0.9, 0.9),
      flip: rand(0, Math.PI * 2),
      flipSpeed: rand(1.1, 2.4),
      alpha: rand(0.55, 0.9),
      tint: Math.random() < 0.5 ? '#ffc4d6' : '#ffa7c0',
    }
  }
  if (type === 'snow') {
    const size = rand(1.6, 5.2)
    return {
      x: rand(-10, w + 10),
      y: scatterY ? rand(-10, h + 10) : rand(-20, -4),
      size,
      vy: 16 + size * 7.2 + rand(-4, 6),
      vx: rand(-8, 12),
      swayAmp: rand(8, 22),
      swaySpeed: rand(0.5, 1.2),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.45, 0.92),
    }
  }
  if (type === 'leaves') {
    return {
      x: rand(-24, w + 24),
      y: scatterY ? rand(-24, h + 24) : rand(-48, -14),
      size: rand(8, 15.5),
      vy: rand(18, 38),
      vx: rand(-8, 22),
      swayAmp: rand(24, 52),
      swaySpeed: rand(0.55, 1.15),
      phase: rand(0, Math.PI * 2),
      rot: rand(0, Math.PI * 2),
      rotSpeed: rand(-0.85, 0.85),
      flip: rand(0, Math.PI * 2),
      flipSpeed: rand(0.8, 1.7),
      alpha: rand(0.62, 0.92),
      color: LEAF_PALETTE[Math.floor(Math.random() * LEAF_PALETTE.length)],
    }
  }
  if (type === 'dust') {
    return {
      x: rand(0, w),
      y: scatterY ? rand(0, h) : h + rand(4, 24),
      size: rand(1.4, 4.4),
      vy: -rand(8, 24),
      vx: rand(-10, 12),
      phase: rand(0, Math.PI * 2),
      pulseSpeed: rand(0.9, 2.2),
      alpha: rand(0.32, 0.82),
    }
  }
  // fireflies
  return {
    x: rand(0, w),
    y: rand(0, h),
    size: rand(2.2, 4.8),
    vx: rand(-16, 16),
    vy: rand(-14, 14),
    phase: rand(0, Math.PI * 2),
    pulseSpeed: rand(0.8, 1.9),
    wanderSpeed: rand(0.35, 0.85),
    alpha: rand(0.55, 1),
  }
}

function resizeParticleCanvas() {
  if (!particleCanvasEl || !particleCtx) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = window.innerWidth
  const h = window.innerHeight
  if (w === particleState.width && h === particleState.height && dpr === particleState.dpr) return
  particleState.width = w
  particleState.height = h
  particleState.dpr = dpr
  particleCanvasEl.width = Math.round(w * dpr)
  particleCanvasEl.height = Math.round(h * dpr)
  particleCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function drawAmbientParticle(ctx, p, type, timeSec) {
  ctx.save()
  if (type === 'petals') {
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    const squashY = 0.42 + Math.abs(Math.cos(p.flip)) * 0.58
    ctx.scale(1, squashY)
    ctx.globalAlpha = p.alpha
    const s = p.size
    ctx.beginPath()
    ctx.moveTo(0, -s)
    ctx.bezierCurveTo(s * 0.95, -s * 0.65, s * 0.9, s * 0.6, 0, s)
    ctx.bezierCurveTo(-s * 0.9, s * 0.6, -s * 0.95, -s * 0.65, 0, -s)
    ctx.closePath()
    ctx.fillStyle = p.tint
    ctx.fill()
    ctx.lineWidth = 0.6
    ctx.strokeStyle = 'rgba(180, 92, 120, 0.25)'
    ctx.stroke()
  } else if (type === 'snow') {
    ctx.translate(p.x, p.y)
    ctx.globalAlpha = p.alpha
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 1.4)
    g.addColorStop(0, 'rgba(255, 255, 255, 0.98)')
    g.addColorStop(0.55, 'rgba(242, 248, 255, 0.72)')
    g.addColorStop(1, 'rgba(242, 248, 255, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, p.size * 1.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 0.45
    ctx.strokeStyle = 'rgba(120, 140, 165, 0.22)'
    ctx.beginPath()
    ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2)
    ctx.stroke()
  } else if (type === 'leaves') {
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    const squashX = 0.45 + Math.abs(Math.cos(p.flip)) * 0.55
    ctx.scale(squashX, 1)
    ctx.globalAlpha = p.alpha
    const s = p.size
    ctx.beginPath()
    ctx.moveTo(0, -s)
    ctx.quadraticCurveTo(s * 0.85, -s * 0.2, 0, s)
    ctx.quadraticCurveTo(-s * 0.85, -s * 0.2, 0, -s)
    ctx.closePath()
    ctx.fillStyle = p.color
    ctx.fill()
    ctx.strokeStyle = 'rgba(70, 32, 12, 0.28)'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(0, -s * 0.75)
    ctx.lineTo(0, s * 0.88)
    ctx.stroke()
  } else if (type === 'dust') {
    const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * p.pulseSpeed + p.phase))
    ctx.globalAlpha = p.alpha * twinkle
    const r = p.size * 2.1
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
    g.addColorStop(0, 'rgba(255, 246, 204, 0.96)')
    g.addColorStop(0.45, 'rgba(255, 214, 122, 0.52)')
    g.addColorStop(1, 'rgba(255, 214, 122, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // fireflies
    const pulse = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * p.pulseSpeed + p.phase), 1.7)
    ctx.globalAlpha = p.alpha * pulse
    const r = p.size * 3.8
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
    g.addColorStop(0, 'rgba(255, 252, 208, 1)')
    g.addColorStop(0.28, 'rgba(255, 224, 102, 0.78)')
    g.addColorStop(0.65, 'rgba(255, 194, 48, 0.22)')
    g.addColorStop(1, 'rgba(255, 194, 48, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function stepAmbientParticles(ts) {
  particleState.raf = 0
  if (!particleState.enabled || document.hidden || reduced.matches || !particleCtx) return

  const dt = particleState.lastTs ? Math.min(0.05, (ts - particleState.lastTs) / 1000) : 0.016
  particleState.lastTs = ts
  const timeSec = ts / 1000
  const { width: w, height: h, type } = particleState

  particleCtx.clearRect(0, 0, w, h)

  for (let i = 0; i < particleState.items.length; i++) {
    const p = particleState.items[i]
    if (type === 'petals' || type === 'leaves') {
      p.y += p.vy * dt
      p.x += (p.vx + Math.sin(timeSec * p.swaySpeed + p.phase) * p.swayAmp) * dt
      p.rot += p.rotSpeed * dt
      p.flip += p.flipSpeed * dt
      if (p.y > h + 30 || p.x < -60 || p.x > w + 60) {
        particleState.items[i] = makeAmbientParticle(type, w, h, false)
      }
    } else if (type === 'snow') {
      p.y += p.vy * dt
      p.x += (p.vx + Math.sin(timeSec * p.swaySpeed + p.phase) * p.swayAmp) * dt
      if (p.y > h + 16 || p.x < -30 || p.x > w + 30) {
        particleState.items[i] = makeAmbientParticle(type, w, h, false)
      }
    } else if (type === 'dust') {
      p.y += p.vy * dt
      p.x += (p.vx + Math.sin(timeSec * 0.6 + p.phase) * 10) * dt
      if (p.y < -20 || p.x < -20 || p.x > w + 20) {
        particleState.items[i] = makeAmbientParticle(type, w, h, false)
      }
    } else {
      // fireflies
      p.x += (p.vx + Math.sin(timeSec * p.wanderSpeed + p.phase) * 18) * dt
      p.y += (p.vy + Math.cos(timeSec * p.wanderSpeed * 0.85 + p.phase) * 15) * dt
      if (p.x < -24) p.x = w + 18
      if (p.x > w + 24) p.x = -18
      if (p.y < -24) p.y = h + 18
      if (p.y > h + 24) p.y = -18
    }
    drawAmbientParticle(particleCtx, particleState.items[i], type, timeSec)
  }

  particleState.raf = requestAnimationFrame(stepAmbientParticles)
}

function stopAmbientParticlesLoop() {
  if (particleState.raf) {
    cancelAnimationFrame(particleState.raf)
    particleState.raf = 0
  }
  particleState.lastTs = 0
}

function syncAmbientParticles() {
  if (!particleCanvasEl || !particleCtx) return
  const prefs = getActivePrefs()
  const shouldRun = prefs.particlesEnabled === true && !reduced.matches
  particleState.enabled = shouldRun
  particleCanvasEl.classList.toggle('is-active', shouldRun)

  if (!shouldRun) {
    stopAmbientParticlesLoop()
    particleCtx.clearRect(0, 0, particleState.width, particleState.height)
    return
  }

  resizeParticleCanvas()
  const nextType = prefs.particleType || 'petals'
  const nextDensity = Math.round(Math.max(15, Math.min(100, Number(prefs.particleDensity ?? 45))))
  const target = getParticleTargetCount(nextType, nextDensity, particleState.width, particleState.height)
  particleState.targetCount = target

  if (particleState.type !== nextType) {
    particleState.type = nextType
    particleState.items = Array.from({ length: target }, () =>
      makeAmbientParticle(nextType, particleState.width, particleState.height, true),
    )
  } else {
    while (particleState.items.length < target) {
      particleState.items.push(makeAmbientParticle(nextType, particleState.width, particleState.height, true))
    }
    if (particleState.items.length > target) {
      particleState.items.length = target
    }
  }

  if (!particleState.raf && !document.hidden) {
    particleState.raf = requestAnimationFrame(stepAmbientParticles)
  }
}

window.addEventListener('resize', () => {
  if (!particleState.enabled) return
  resizeParticleCanvas()
  syncAmbientParticles()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAmbientParticlesLoop()
  else if (particleState.enabled && !particleState.raf) {
    particleState.raf = requestAnimationFrame(stepAmbientParticles)
  }
})

async function bootstrap() {
  render(true)
  introduce()
  try {
    const [
      loadedAlbums,
      loadedMembers,
      loadedLinks,
      loadedHidden,
      loadedThemes,
      loadedPrefs,
      loadedActiveId,
      loadedNotes,
    ] = await Promise.all([
      MemoryStore.getAllAlbums(),
      MemoryStore.getMembers(),
      MemoryStore.getLinks(),
      MemoryStore.getHiddenMap(),
      MemoryStore.getThemesMap(),
      MemoryStore.getMemberPrefsMap(),
      MemoryStore.getActiveMemberId(),
      MemoryStore.getGuestbook(),
    ])

    const changed =
      loadedAlbums.length !== allAlbums.length ||
      loadedMembers.length !== members.length ||
      JSON.stringify(loadedLinks) !== JSON.stringify(memberLinks) ||
      JSON.stringify(loadedThemes) !== JSON.stringify(themesMap) ||
      JSON.stringify(loadedPrefs) !== JSON.stringify(memberPrefsMap) ||
      loadedActiveId !== activeMemberId ||
      Object.keys(loadedHidden).length > 0 ||
      loadedAlbums.some(
        (a, i) =>
          a.id !== allAlbums[i]?.id ||
          a.updatedAt !== allAlbums[i]?.updatedAt ||
          a.shareMode !== allAlbums[i]?.shareMode,
      )

    allAlbums = loadedAlbums
    members = loadedMembers
    memberLinks = loadedLinks
    hiddenMap = loadedHidden
    themesMap = loadedThemes
    memberPrefsMap = loadedPrefs
    activeMemberId = loadedActiveId
    guestbookNotes = loadedNotes
    refreshProjects()

    await loadMemberMedia(activeMemberId)
    setPageColors(getCurrentColorAlbum())
    renderMilestoneBar()

    if (changed || page === 'contact' || page === 'circle') {
      render(true)
    } else if (isTopMenuOpen) {
      syncTopMenuUI()
    }
  } catch (err) {
    console.error('Lỗi tải dữ liệu lưu trữ:', err)
  }
}

bootstrap()
