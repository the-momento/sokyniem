// Page spreads for the Vietnamese memory book preserving the editorial portfolio layout.
const markSvg = (fill) =>
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <mask id="m-cut">
        <rect x="0" y="0" width="100" height="100" fill="white"/>
        <g transform="rotate(-38 50 50) translate(11 0)">
          <path d="M36.5 26 Q19 50 36.5 74 Q24 50 36.5 26 Z" fill="black"/>
        </g>
      </mask>
    </defs>
    <g mask="url(#m-cut)">
      <g transform="rotate(-38 50 50) translate(11 0)">
        <path d="M 62 15.4 A 36 36 0 1 0 62 84.6 A 36 36 0 0 1 62 15.4 Z" fill="${fill}" stroke="${fill}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
      </g>
    </g></svg>`)

const smile = `<img class="flower" src="${markSvg('#ffffff', '#11110f')}" alt="">`
const jump = '<span class="up"></span>'
const aboutLink = '<a href="#about" class="action">Đọc câu chuyện ' + jump + '</a>'

function stampSvgData(index) {
  const configs = [
    {
      bg: '#ffd2e2',
      ink: '#7d112a',
      label: 'ĐÀ LẠT',
      art: '<path d="M20 74 L44 38 L62 62 L76 46 L94 74 Z" fill="#7d112a"/><circle cx="72" cy="28" r="9" fill="#ff5b36"/>',
    },
    {
      bg: '#ffda36',
      ink: '#14110f',
      label: 'HOA ĐÀO',
      art: '<g transform="translate(56 50)" fill="#e11d48"><circle cy="-14" r="9"/><circle cx="13" cy="-4" r="9"/><circle cx="8" cy="11" r="9"/><circle cx="-8" cy="11" r="9"/><circle cx="-13" cy="-4" r="9"/></g><circle cx="56" cy="50" r="6" fill="#fff2a9"/>',
    },
    {
      bg: '#1039a5',
      ink: '#e6ff7a',
      label: 'BIỂN XANH',
      art: '<circle cx="56" cy="36" r="14" fill="#ffda36"/><path d="M16 64 Q36 52 56 64 T96 64 V80 H16 Z" fill="#e6ff7a"/>',
    },
    {
      bg: '#114b3c',
      ink: '#fff0a3',
      label: 'CƠM NHÀ',
      art: '<path d="M28 52 H84 Q80 78 56 78 Q32 78 28 52 Z" fill="#fff0a3"/><path d="M44 42 Q40 32 46 24 M56 42 Q52 32 58 24 M68 42 Q64 32 70 24" stroke="#fff0a3" stroke-width="4" fill="none" stroke-linecap="round"/>',
    },
  ]
  const c = configs[index % configs.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 124">
    <rect x="2" y="2" width="108" height="120" rx="2" fill="#fffdf4" stroke="${c.ink}" stroke-width="2" stroke-dasharray="6 4"/>
    <rect x="10" y="10" width="92" height="104" fill="${c.bg}"/>
    ${c.art}
    <text x="56" y="104" font-family="Anton, Impact, sans-serif" font-size="14" fill="${c.ink}" text-anchor="middle">${c.label}</text>
  </svg>`
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}

const stamps = [
  [0, 'Tem Đà Lạt'],
  [1, 'Tem Hoa Đào'],
  [2, 'Tem Biển Xanh'],
  [3, 'Tem Cơm Nhà'],
]

const img = (src, alt, top = false) =>
  `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" ${top ? 'fetchpriority="high"' : 'loading="lazy"'}>`

const invitation = (bio = false) => `<section class="invite">
  <div class="edge"><span>Có một kỷ niệm mới muốn cất giữ?</span><span>Riêng tư · Liên kết · Dùng chung</span></div>
  <a class="hello" href="#post" aria-label="Mở trang đăng ảnh kỷ niệm">${bio ? 'Đăng ảnh ngay!' : lettering('Đăng ảnh ngay!')}</a>
  <div class="edge">
    <a class="action" href="#post">Tạo album mới ${jump}</a>
    <a class="action" href="#circle">Quản lý liên kết ${jump}</a>
    <button type="button" data-top>Về đầu trang ↑</button>
  </div>
</section>`

function filterAlbumsList(list, filter) {
  if (filter === 'mine') return list.filter((p) => p.ownerId === activeMemberId)
  if (filter === 'shared') return list.filter((p) => p.ownerId !== activeMemberId)
  if (['solo', 'couple', 'family', 'friends', 'pets'].includes(filter)) {
    return list.filter((p) => p.category === filter)
  }
  return list
}

function renderHiddenDrawer() {
  if (!showHiddenPanel) return ''
  const active = getMemberById(activeMemberId)
  const hiddenList = getAccessibleAlbums().filter((a) =>
    MemoryStore.isAlbumHiddenForMember(a.id, active.id, hiddenMap),
  )
  if (!hiddenList.length) return ''
  return `<div class="hidden-drawer">
    <div class="hidden-drawer-head">
      <strong>Đang ẩn trên trang của ${escapeHtml(active.name)} (${hiddenList.length})</strong>
      <button type="button" data-toggle-hidden-panel>Đóng ×</button>
    </div>
    <div class="hidden-drawer-list">
      ${hiddenList
        .map(
          (a) => `<div class="hidden-drawer-item">
            <span>${escapeHtml(a.title)} (${escapeHtml(getMemberDisplay(a.ownerId))})</span>
            <button type="button" data-toggle-hide="${escapeHtml(a.id)}" data-hide-next="show">Hiện lại</button>
          </div>`,
        )
        .join('')}
    </div>
  </div>`
}

function formatCardDateTime(p) {
  if (!p) return ''
  const rawDate = String(p.date || '').trim()
  const baseDate = rawDate
    ? MemoryStore.formatVietnameseDate(rawDate)
    : p.year
      ? String(p.year)
      : ''
  let timePart = ''
  if (rawDate.includes('T')) {
    const dt = new Date(rawDate)
    if (!Number.isNaN(dt.getTime())) {
      timePart = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
    }
  } else if (p.time && typeof p.time === 'string') {
    timePart = p.time.trim()
  }
  return timePart ? `${baseDate} · ${timePart}` : baseDate
}

function getAlbumSlides(p) {
  const slides = []
  const seen = new Set()
  const pushSlide = (src, alt, caption) => {
    const clean = String(src || '').trim()
    if (!clean || seen.has(clean)) return
    seen.add(clean)
    slides.push({
      src: clean,
      alt: alt || p.alt || p.title || '',
      caption: caption || '',
    })
  }
  if (p.cover) {
    const matched = Array.isArray(p.gallery)
      ? p.gallery.find((g) => g && g.src === p.cover)
      : null
    pushSlide(p.cover, matched?.alt || p.alt || p.title, matched?.caption || '')
  }
  if (Array.isArray(p.gallery)) {
    for (const g of p.gallery) {
      if (g && g.src) pushSlide(g.src, g.alt || p.alt || p.title, g.caption || '')
    }
  }
  return slides
}

function renderPrintsGrid(filter = 'all') {
  const visible = projects
  const list = filterAlbumsList(visible, filter)
  if (!list.length) {
    return `<div class="empty-filter">
      <p>Chưa có câu chuyện nào hiển thị trong mục này.</p>
      <a href="#post" class="action-btn">+ Đăng kỷ niệm</a>
    </div>`
  }
  return list
    .map((p, i) => {
      const isMine = p.ownerId === activeMemberId
      const isSolo = p.category === 'solo'
      const catText = p.categoryLabel || CATEGORY_MAP[p.category]
      const dateTimeText = formatCardDateTime(p)
      const slides = getAlbumSlides(p)
      const multi = slides.length > 1
      const ownerTag = isMine
        ? `Của ${getMemberDisplay(p.ownerId)}`
        : `${catText} · từ ${getMemberDisplay(p.ownerId)}`
      const privacyNote = isMine
        ? isSolo
          ? ' · Chỉ mình bạn'
          : ` · ${p.shareMode === 'private' ? 'Riêng tư' : p.shareMode === 'selected' ? `Chọn người (${catText})` : `Liên kết ${catText}`}`
        : ''
      const caseHref = `#case/${escapeHtml(p.id)}`
      const slidesHtml = slides
        .map(
          (s, si) => `<a href="${caseHref}" class="print-slide" draggable="false" aria-label="${escapeHtml(p.title)} — Ảnh ${si + 1}/${slides.length}">
            <img src="${escapeHtml(s.src)}" alt="${escapeHtml(s.alt)}" loading="${i < 2 && si === 0 ? 'eager' : 'lazy'}" draggable="false">
          </a>`,
        )
        .join('')
      const dotsHtml = multi
        ? `<div class="print-dots" data-print-dots aria-hidden="true">${slides
            .map((_, di) => `<span class="${di === 0 ? 'is-active' : ''}"></span>`)
            .join('')}</div>`
        : ''
      const controlsHtml = multi
        ? `<span class="print-count" data-print-count aria-live="polite">1 / ${slides.length}</span>
          <button type="button" class="print-nav print-nav-prev" data-print-step="-1" aria-label="Xem ảnh trước của ${escapeHtml(p.title)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
          <button type="button" class="print-nav print-nav-next" data-print-step="1" aria-label="Xem ảnh tiếp theo của ${escapeHtml(p.title)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
          ${dotsHtml}`
        : ''

      return `<div data-enter class="print">
        <div class="print-media${multi ? ' is-multi' : ''}" data-print-carousel data-total="${slides.length}">
          <div class="print-track" data-print-track role="region" aria-label="Lướt xem bộ ảnh ${escapeHtml(p.title)}">${slidesHtml}</div>
          <span class="print-index" aria-label="Mục số ${i + 1}">${num(i + 1)}</span>
          ${controlsHtml}
        </div>
        <a href="${caseHref}" class="print-caption">
          <div class="print-title-row">
            <span class="print-title">${escapeHtml(p.title)}</span>
            ${jump}
          </div>
          <div class="print-meta-row">
            <span class="print-cat">${escapeHtml(catText)}</span>
            <span class="print-date">${escapeHtml(dateTimeText)}</span>
          </div>
        </a>
        <div class="print-owner-bar">
          <span>${escapeHtml(ownerTag)}${escapeHtml(privacyNote)}</span>
          ${
            !isMine
              ? `<button type="button" class="print-hide-btn" data-toggle-hide="${escapeHtml(p.id)}" data-hide-next="hide">Ẩn khỏi trang tôi</button>`
              : isSolo
                ? `<span class="print-lock-note">Riêng tư cố định</span>`
                : `<a href="#edit/${escapeHtml(p.id)}" class="print-edit-link">Quyền chia sẻ</a>`
          }
        </div>
      </div>`
    })
    .join('')
}

function homeSpreads() {
  const activeFilter = homeFilter || 'all'
  const active = getMemberById(activeMemberId)
  const mineCount = projects.filter((p) => p.ownerId === active.id).length
  const sharedCount = projects.filter((p) => p.ownerId !== active.id).length

  return `<section class="start spread">
    <div data-enter>
      <span>Đang xem trang của ${escapeHtml(active.name)} (${escapeHtml(active.code)})</span>
      <h2 class="big">Lưu lại kỷ niệm riêng và kết nối đúng ngăn với đúng người.</h2>
      <p class="copy">Mỗi ngăn hoạt động độc lập: <strong>Bản thân</strong> luôn chỉ mình bạn thấy. Liên kết ở <strong>Cặp đôi</strong> chỉ chia sẻ bài Cặp đôi; <strong>Gia đình</strong> và <strong>Bạn thân</strong> tách biệt hoàn toàn cho tới khi bạn chủ động liên kết riêng.</p>
      <div class="start-actions">
        ${aboutLink}
        <a href="#circle" class="action">Quản lý liên kết từng ngăn ${jump}</a>
      </div>
    </div>
    <a href="#circle" class="snapshot" aria-label="Quản lý liên kết thành viên">
      ${img(IMAGES.coupleDalat, 'Hai đứa nắm tay đi giữa rừng thông Đà Lạt.')}
      ${smile}
    </a>
  </section>
  <section class="shelf spread" id="collection">
    <h2 class="wide" data-enter>${lettering('Bộ sưu tập')}</h2>
    <div class="shelf-bar">
      <div class="filter-tabs" role="group" aria-label="Lọc album theo chủ đề hoặc nguồn">
        <button type="button" data-filter="all" aria-pressed="${activeFilter === 'all'}">Tất cả (${projects.length})</button>
        <button type="button" data-filter="mine" aria-pressed="${activeFilter === 'mine'}">Của ${escapeHtml(active.code)} (${mineCount})</button>
        <button type="button" data-filter="shared" aria-pressed="${activeFilter === 'shared'}">Được chia sẻ (${sharedCount})</button>
        <button type="button" data-filter="solo" aria-pressed="${activeFilter === 'solo'}">Bản thân</button>
        <button type="button" data-filter="couple" aria-pressed="${activeFilter === 'couple'}">Cặp đôi</button>
        <button type="button" data-filter="family" aria-pressed="${activeFilter === 'family'}">Gia đình</button>
        <button type="button" data-filter="friends" aria-pressed="${activeFilter === 'friends'}">Bạn bè</button>
        <button type="button" data-filter="pets" aria-pressed="${activeFilter === 'pets'}">Thú cưng</button>
      </div>
      <div class="shelf-actions">
        <select class="sort-select" data-sort-order aria-label="Sắp xếp theo thời gian">
          <option value="newest" ${getActiveSortOrder() === 'newest' ? 'selected' : ''}>Mới → Cũ</option>
          <option value="oldest" ${getActiveSortOrder() === 'oldest' ? 'selected' : ''}>Cũ → Mới</option>
        </select>
        <a href="#index">${grid} Mục lục</a>
        <a href="#post" class="action-btn">+ Đăng kỷ niệm</a>
      </div>
    </div>
    ${renderHiddenDrawer()}
    <div class="prints" data-prints>${renderPrintsGrid(activeFilter)}</div>
  </section>
  <section class="folder spread">
    <div class="stack">
      ${quickCards.map(([src, , alt], i) => `<button type="button" aria-label="Xem tấm ảnh tiếp theo" data-turn ${i ? 'inert' : ''} style="--card:${i}">${img(src, alt)}</button>`).join('')}
    </div>
    <div>
      <span>Lấy từ cuộn phim điện thoại</span>
      <h2 class="big">Khoảnh khắc nhỏ</h2>
      <p class="copy">Những tấm ảnh chụp vội nhưng luôn khiến lòng mình ấm lại mỗi khi tình cờ lướt qua. Chạm vào để lật từng tấm nhé.</p>
      <div class="flip">
        <button type="button" data-turn aria-label="Xem ảnh tiếp theo">${arr}</button>
        <span role="status">01 / ${escapeHtml(quickCards[0][1])}</span>
      </div>
      <a class="action" href="#about" data-jump="signs">Xem thêm góc nhỏ ${jump}</a>
    </div>
  </section>${invitation()}`
}

function photo(src, alt, caption, cls = '', top = false) {
  return `<figure class="${cls}" ${top ? '' : 'data-enter'}>
    <button type="button" class="zoom" aria-label="Phóng to ảnh, ${escapeHtml(caption)}" data-photo-name="${escapeHtml(caption)}">
      ${img(src, alt, top)}<span aria-hidden="true">+</span>
    </button>
    <figcaption>${escapeHtml(caption)}</figcaption>
  </figure>`
}

function study(p) {
  const isOwner = p.ownerId === activeMemberId
  const isSolo = p.category === 'solo'
  const catText = p.categoryLabel || CATEGORY_MAP[p.category]
  const isHidden = MemoryStore.isAlbumHiddenForMember(p.id, activeMemberId, hiddenMap)
  const navPool = projects.length ? projects : [p]
  const curIdx = navPool.findIndex((item) => item.id === p.id)
  const next = navPool[(curIdx + 1) % navPool.length]
  const ownerLabel = isOwner
    ? `Chủ sở hữu: ${getMemberDisplay(p.ownerId)} (Bạn)`
    : `Ngăn ${catText} · từ ${getMemberDisplay(p.ownerId)}`
  const shareLabel = isSolo
    ? 'Chỉ mình bạn'
    : p.shareMode === 'private'
      ? 'Riêng tư'
      : p.shareMode === 'selected'
        ? `Chọn người (${catText})`
        : `Liên kết ngăn ${catText}`

  return `<article class="study ${escapeHtml(p.id)}">
    <div class="case-owner-strip">
      <span>${escapeHtml(ownerLabel)} · ${escapeHtml(shareLabel)}</span>
      <div class="case-meta-bar">
        ${
          isOwner
            ? `<a href="#edit/${escapeHtml(p.id)}">${isSolo ? 'Sửa album' : 'Sửa &amp; chia sẻ'}</a>`
            : `<button type="button" data-toggle-hide="${escapeHtml(p.id)}" data-hide-next="${isHidden ? 'show' : 'hide'}">
                 ${isHidden ? 'Hiện lại trên trang tôi' : 'Ẩn khỏi trang tôi'}
               </button>`
        }
      </div>
    </div>
    ${
      !isOwner
        ? `<div class="shared-notice">
            <span>Ngăn <strong>${escapeHtml(catText)}</strong> · chia sẻ bởi <strong>${escapeHtml(getMemberDisplay(p.ownerId))}</strong>. ${p.allowPhotoReuse !== false ? 'Chủ sở hữu cho phép dùng lại ảnh này trong album mới của bạn.' : 'Chỉ xem (chủ sở hữu tắt dùng lại ảnh).'}</span>
            ${isHidden ? '<span>(Hiện đang ẩn khỏi trang chủ của bạn)</span>' : ''}
          </div>`
        : isSolo
          ? `<div class="shared-notice">
              <span>Đây là kỷ niệm thuộc ngăn <strong>Bản thân</strong> — luôn riêng tư, chỉ một mình bạn xem được.</span>
            </div>`
          : ''
    }
    <h1>${lettering(p.title)}</h1>
    ${photo(p.cover, p.alt || p.title, `${p.location || 'Việt Nam'} · ${MemoryStore.formatVietnameseDate(p.date || `${p.year}-01-01`)}`, 'outcome', true)}
    <div class="chapters" aria-label="Di chuyển nhanh trong album">
      ${['Câu chuyện', 'Ghi chú', 'Màu phim', 'Bộ ảnh'].map((n, i) => `<button type="button" data-chapter="${i}">${n}</button>`).join('')}
      <button type="button" data-top aria-label="Về đầu trang">↑</button>
    </div>
    ${albumStoryBody(p, isOwner)}
    ${next.id !== p.id ? `<a class="next" href="#case/${escapeHtml(next.id)}"><span>Kỷ niệm tiếp theo ${arr}</span>${lettering(next.title)}</a>` : ''}
    ${
      isOwner
        ? `<section class="case-danger-zone" aria-label="Khu vực xóa album">
            <button type="button" class="case-danger-trigger" data-ask-delete="${escapeHtml(p.id)}" aria-expanded="false" aria-controls="case-delete-confirm">Xóa album</button>
            <div class="case-confirm-wrap" id="case-delete-confirm" data-delete-confirm data-open="false" aria-hidden="true" inert>
              <div class="case-confirm-inner">
                <div class="inline-confirm">
                  <span class="case-confirm-text">Xóa vĩnh viễn album “${escapeHtml(p.title)}”? Không thể hoàn tác nếu chưa sao lưu.</span>
                  <div class="inline-confirm-btns">
                    <button type="button" data-cancel-delete>Hủy</button>
                    <button type="button" class="danger-btn" data-confirm-delete="${escapeHtml(p.id)}">Xác nhận xóa</button>
                  </div>
                </div>
              </div>
            </div>
          </section>`
        : ''
    }
  </article>${footer}`
}

const timeline = [
  [
    '2024',
    'Ngăn riêng tư Bản thân',
    'An (A) bắt đầu lưu lại những buổi sáng bình yên và chuyến đi riêng lẻ — các bài trong ngăn Bản thân luôn chỉ một mình chủ sở hữu nhìn thấy.',
    'som-mai',
    'chieu-bien',
  ],
  [
    '2025',
    'Tách biệt từng ngăn liên kết',
    'An liên kết với Bình (B) trong ngăn Cặp đôi, với Chi (C) trong ngăn Gia đình. Hai ngăn độc lập hoàn toàn để không lẫn chuyện riêng.',
    'hai-nam',
    'com-nha',
  ],
  [
    '2026',
    'Mở rộng vòng Bạn thân',
    'An và Dũng (D) liên kết riêng trong ngăn Bạn thân. Ai liên kết ngăn nào chỉ xem được đúng ngăn đó và có thể tự ẩn bài mình không muốn hiện.',
    'da-lat',
    'tet-ve',
    'cuoi-tuan',
  ],
]

const testimonials = [
  [
    '“Mỗi lần mở ngăn Gia đình lên là cả nhà lại ngồi kể chuyện tới tận khuya, chẳng bị lẫn với album riêng khác.”',
    'Chi (C) / Gia đình',
  ],
  [
    '“Thích nhất là ngăn Cặp đôi chỉ hai đứa thấy nhau, còn chuyện riêng của mỗi người vẫn được tôn trọng tuyệt đối.”',
    'Bình (B) / Người yêu',
  ],
  [
    '“Ngăn Bạn thân tách riêng hẳn, tụi mình tha hồ gom ảnh cà phê cuối tuần mà không làm loãng trang gia đình.”',
    'Dũng (D) / Bạn thân',
  ],
]

const cornerNotes = [
  [
    IMAGES.soloQuiet,
    'Góc yên một mình',
    'Ngồi trên ghềnh đá nhìn hoàng hôn xuống biển.',
    'Có những ngày chỉ cần im lặng nghe gió biển và ngắm mặt trời chậm rãi chìm xuống đường chân trời là đủ thấy nhẹ lòng.',
  ],
  [
    IMAGES.coupleAnniv,
    'Đèn vàng sân thượng',
    'Buổi tối kỷ niệm hai năm bên nhau.',
    'Hai ly trà nóng, vài câu chuyện cũ nhắc đi nhắc lại, và ánh đèn thành phố lấp lánh làm nền cho một buổi tối khó quên.',
  ],
  [
    IMAGES.familyTet,
    'Bình đào cuối năm',
    'Cả nhà xúm xít cắm hoa đón Tết.',
    'Niềm vui giản dị khi con nhỏ được phụ ba mẹ chọn từng cành hoa đào đặt cạnh ô cửa sổ tràn ngập nắng chiều.',
  ],
]

function about() {
  return `<article class="about">
    <h1>${lettering('Sổ Kỷ Niệm')}</h1>
    <div class="portrait">
      ${img(IMAGES.soloMorning, 'Nụ cười nhẹ buổi sáng bên ly cà phê sữa đá.', true)}
      <img class="sticker" src="mark.svg" alt="">
    </div>
    <div class="bio">
      <h2>Mỗi ngăn một vòng liên kết riêng, Bản thân luôn giữ kín.</h2>
      <p>Bạn vẫn có trang kỷ niệm riêng của mình. Nếu vào mục Cặp đôi và liên kết với người yêu, hai đứa chỉ nhìn thấy bài đăng của nhau trong mục Cặp đôi — mục Gia đình và Bạn thân vẫn ẩn nếu chưa liên kết riêng.</p>
      <p>Riêng mục Bản thân luôn cố định riêng tư, chỉ một mình chủ sở hữu xem được. Với các câu chuyện được chia sẻ đúng ngăn, bạn luôn có thể chủ động ẩn khỏi trang riêng mà không ảnh hưởng người khác.</p>
      <a class="action" href="#circle">Quản lý liên kết từng ngăn ${jump}</a>
    </div>
  </article>
  <section class="life spread">
    <div class="life-intro" data-enter><span>Lý do bắt đầu</span><h2>Giữ lại những ngày bình thường nhất.</h2></div>
    <div class="reel">
      <p class="copy">Chúng ta thường chỉ in ảnh vào những dịp thật lớn, rồi quên mất rằng những khoảnh khắc làm nên hạnh phúc lại chính là bữa cơm nhà, ly cà phê sáng hay cái nắm tay giữa trời se lạnh.</p>
      <p class="copy">Cơ chế đồng thuận giúp gia đình và bạn bè thoải mái chia sẻ mà không lo xâm phạm sự riêng tư: ai đăng người ấy giữ quyền chia sẻ, ai xem người ấy giữ quyền hiển thị trên trang mình.</p>
      <p class="copy">Khi muốn cất giữ lâu dài, bạn có thể xuất tệp sao lưu JSON gồm đầy đủ album, thành viên, liên kết và danh sách ẩn/hiện ngay trong mục Đăng ảnh.</p>
    </div>
    ${photo(IMAGES.familyDinner, 'Mâm cơm gia đình ấm áp ba thế hệ.', 'Nơi mọi câu chuyện luôn bắt đầu / Gia đình')}
  </section>
  <section class="life resume spread">
    <h2 class="big">Hành trình lưu giữ</h2>
    <span>Ba cột mốc gần nhất trong cuốn sổ ảnh</span>
    ${timeline
      .map(
        ([year, place, copy, ...items]) => `<div class="career" data-enter>
          <span>${year}</span>
          <h3>${place}</h3>
          <div>
            <p class="copy">${copy}</p>
            ${items
              .filter((id) => projects.some((p) => p.id === id))
              .map((id) => {
                const target = projects.find((p) => p.id === id)
                return `<a class="action" href="#case/${escapeHtml(id)}">${escapeHtml(target.title)} ${jump}</a>`
              })
              .join('')}
          </div>
        </div>`,
      )
      .join('')}
  </section>
  ${interview()}
  <section class="signs spread" id="signs" tabindex="-1">
    <h2 class="wide" data-enter>Góc nhỏ đời thường</h2>
    <div class="edge"><span>Ba ngăn ký ức</span><span>01 – 03</span></div>
    <div class="lineup">
      ${cornerNotes.map(([src, title, alt, note], i) => `<div>${photo(src, alt, num(i + 1) + ' / ' + title)}<p class="copy">${note}</p></div>`).join('')}
    </div>
  </section>
  ${sunday()}
  <section class="voices spread">
    <div class="edge"><h2>Những lời thương</h2><span>Từ những người thân quanh mình</span></div>
    <div aria-live="polite">
      <blockquote>${testimonials[0][0]}</blockquote>
      <span class="source">${testimonials[0][1]}</span>
    </div>
    <div class="turns">
      <button type="button" data-quote="-1" aria-label="Lời nhắn trước">${arr}</button>
      <span>01 / 0${testimonials.length}</span>
      <button type="button" data-quote="1" aria-label="Lời nhắn tiếp theo">${arr}</button>
    </div>
  </section>${invitation(true)}`
}

function renderGuestbookCards(notes) {
  if (!notes.length) {
    return '<p class="copy">Chưa có lời lưu bút nào. Hãy là người đầu tiên viết vài dòng yêu thương nhé!</p>'
  }
  return notes
    .map(
      (n) => `<article class="note-card">
        <div>
          <div class="note-card-top">
            <span>${escapeHtml(n.relation)}</span>
            <span>${escapeHtml(n.dateLabel || '')}</span>
          </div>
          <p>${escapeHtml(n.message)}</p>
        </div>
        <div class="note-card-foot">
          <strong>${escapeHtml(n.sender)}</strong>
          <button type="button" class="note-del-btn" data-del-note="${escapeHtml(n.id)}">Xóa</button>
        </div>
      </article>`,
    )
    .join('')
}

function contact(notes = []) {
  return `<article class="contact">
    <h1>${lettering('Lưu bút!')}</h1>
    <div class="mail">
      <div>
        <h2>Gửi vài dòng cho tụi mình</h2>
        <p>Viết một lời chúc, một kỷ niệm đáng nhớ hay lời nhắn gửi đến bản thân tương lai, người thương và gia đình. Mỗi tấm bưu thiếp đều được lưu lại ngay bên dưới.</p>
        <p class="sample">Mẹo nhỏ: Nhấn vào con tem trên bưu thiếp để đổi sang hình tem Đà Lạt, Hoa Đào, Biển Xanh hoặc Cơm Nhà.</p>
      </div>
      <form class="postcard" data-guestbook-form>
        <div class="edge">
          <h2>Bưu thiếp kỷ niệm</h2>
          <button type="button" class="stamp" data-stamp aria-label="${stamps[0][1]}. Nhấn để đổi tem">
            <img src="${stampSvgData(0)}" alt="${stamps[0][1]}" />
          </button>
        </div>
        <label>Tên người gửi
          <input required name="sender" maxlength="70" autocomplete="name" value="${escapeHtml(getMemberById(activeMemberId).name)}" placeholder="Ví dụ: An, Bình, Chi…" />
        </label>
        <label>Mối quan hệ / Ngăn lưu bút
          <select name="relation">
            <option>Gia đình</option>
            <option>Người thương</option>
            <option>Gửi tương lai</option>
            <option>Bạn thân</option>
          </select>
        </label>
        <label>Lời nhắn
          <textarea name="note" rows="4" maxlength="850" required placeholder="Viết vài dòng kỷ niệm thật ấm áp…"></textarea>
        </label>
        <div class="edge">
          <button type="submit" class="action">Ghim lên sổ lưu bút ${jump}</button>
        </div>
        <span role="status"></span>
      </form>
    </div>
    <section class="saved-notes">
      <div class="saved-notes-head">
        <h2>Những dòng đã lưu (${num(notes.length)})</h2>
      </div>
      <div class="notes-grid" data-notes-grid>${renderGuestbookCards(notes)}</div>
    </section>
  </article><footer><a href="#index">${grid} Toàn bộ mục lục</a><a href="#post">Đăng kỷ niệm mới ${jump}</a></footer>`
}
