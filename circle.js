// Liên kết thành viên theo từng ngăn độc lập (Bản thân riêng tư · Cặp đôi · Gia đình · Bạn thân).

function getMemberById(id) {
  return (
    members.find((m) => m.id === id) ||
    members[0] || { id: 'member-a', code: 'A', name: 'An', role: 'Chủ trang' }
  )
}

function getMemberDisplay(id) {
  const m = getMemberById(id)
  return `${m.name} (${m.code})`
}

function getScopeMembersLinked(scope, memberId) {
  if (!SHARED_SCOPES.includes(scope)) return []
  return members.filter(
    (m) => m.id !== memberId && MemoryStore.areLinked(memberLinks, scope, memberId, m.id),
  )
}

function getScopeLabel(scope) {
  return CATEGORY_MAP[scope] || scope
}

function renderTopMenuDrawerContent() {
  const active = getMemberById(activeMemberId)
  const accessible = getAccessibleAlbums()
  const mineCount = accessible.filter((a) => a.ownerId === active.id).length
  const sharedCount = accessible.filter((a) => a.ownerId !== active.id).length
  const hiddenCount = accessible.filter((a) =>
    MemoryStore.isAlbumHiddenForMember(a.id, active.id, hiddenMap),
  ).length

  const themeId = getActiveThemeId(active.id, themesMap)
  const activeTheme = getThemeDef(themeId)
  const prefs = getActivePrefs()
  const hasAudio = Boolean(activeAudioRec && (activeAudioRec.blob || activeAudioRec.dataUrl))
  const trackName = activeAudioRec?.name || prefs.audioName || 'Nhạc nền đã chọn'
  const volumePct = Math.round(Math.max(0, Math.min(1, Number(prefs.audioVolume ?? 0.6))) * 100)
  const overlayPct = Math.round(Math.max(0, Math.min(0.85, Number(prefs.bgOverlay ?? 0.48))) * 100)
  const blurPx = Math.round(Math.max(0, Math.min(16, Number(prefs.bgBlur ?? 0))))
  const scalePct = Math.round(Math.max(85, Math.min(115, Number(prefs.titleScale ?? 100))))
  const particlesEnabled = prefs.particlesEnabled === true
  const particleType = prefs.particleType || 'petals'
  const activeParticle = getParticleTypeDef(particleType)
  const particleDensity = Math.round(Math.max(15, Math.min(100, Number(prefs.particleDensity ?? 45))))

  const normalizeHex = (val, fallback) =>
    /^#[0-9a-fA-F]{6}$/.test(String(val || '').trim()) ? String(val).trim() : fallback
  const surfacePicker = normalizeHex(prefs.customSurface, activeTheme.surface || '#000000')
  const colorPicker = normalizeHex(prefs.customColor, activeTheme.color || '#ffffff')

  const quickBgChoices = accessible.filter((a) => a.cover).slice(0, 4)
  const activeCat = page === 'index' ? indexFilter : homeFilter
  const catNames = {
    all: 'Tất cả',
    solo: 'Bản thân',
    family: 'Gia đình',
    friends: 'Bạn bè',
    couple: 'Cặp đôi',
    pets: 'Thú cưng',
  }
  const activeCatLabel = `${catNames[activeCat] || 'Tất cả'} · ${projects.length}`
  const timers = Array.isArray(prefs.timers) ? prefs.timers : []
  const activeTimerCount = timers.filter((t) => t && t.enabled !== false).length
  const audioSummary = isAudioPlaying ? 'Đang phát' : hasAudio ? 'Tạm dừng' : 'Chưa có'
  const particleSummary = particlesEnabled ? activeParticle.name : 'Đang tắt'
  const bgSummary = activeBgDataUrl ? 'Đang dùng ảnh riêng' : 'Mặc định'
  const hasCustomColor =
    /^#[0-9a-fA-F]{6}$/.test(String(prefs.customColor || '').trim()) ||
    /^#[0-9a-fA-F]{6}$/.test(String(prefs.customSurface || '').trim())
  const appearanceSummary = hasCustomColor ? 'Đã tùy chỉnh' : activeTheme.name
  const currentOpen = typeof openMenuSection === 'string' ? openMenuSection : null

  const accordion = (key, title, summary, ariaLabel, bodyHtml) => {
    const isOpen = currentOpen === key
    return `<section class="menu-acc${isOpen ? ' is-open' : ''}" aria-label="${escapeHtml(ariaLabel)}" data-menu-acc="${escapeHtml(key)}">
      <button type="button" class="menu-acc-trigger" data-menu-accordion="${escapeHtml(key)}" aria-expanded="${isOpen}" aria-controls="menu-panel-${escapeHtml(key)}">
        <span class="menu-acc-title">${escapeHtml(title)}</span>
        <span class="menu-acc-meta">
          <span class="menu-acc-summary">${escapeHtml(summary)}</span>
          <span class="menu-acc-chevron" aria-hidden="true"></span>
        </span>
      </button>
      <div class="menu-acc-panel" id="menu-panel-${escapeHtml(key)}" ${isOpen ? '' : 'inert'}>
        <div class="menu-acc-inner">
          ${bodyHtml}
        </div>
      </div>
    </section>`
  }

  const categoriesBody = `<div class="menu-member-grid" role="group" aria-label="Chọn mục kỷ niệm">
      ${[
        ['all', 'Tất cả'],
        ['solo', 'Bản thân'],
        ['family', 'Gia đình'],
        ['friends', 'Bạn bè'],
        ['couple', 'Cặp đôi'],
        ['pets', 'Thú cưng'],
      ]
        .map(([catKey, catLabel]) => {
          const cnt =
            catKey === 'all'
              ? projects.length
              : projects.filter((p) => p.category === catKey).length
          const isSelected = activeCat === catKey
          return `<button type="button" class="menu-member-btn" data-menu-cat="${catKey}" aria-pressed="${isSelected}">
            <span>${catLabel}</span>
            <span class="menu-cat-count">${cnt}</span>
          </button>`
        })
        .join('')}
    </div>
    <div class="menu-sort-row" role="group" aria-label="Sắp xếp theo thời gian">
      <span>Sắp xếp:</span>
      <div class="menu-sort-btns">
        <button type="button" data-set-sort="newest" aria-pressed="${getActiveSortOrder() === 'newest'}">Mới → Cũ</button>
        <button type="button" data-set-sort="oldest" aria-pressed="${getActiveSortOrder() === 'oldest'}">Cũ → Mới</button>
      </div>
    </div>
    ${
      hiddenCount > 0
        ? `<div class="menu-member-stats">
            <button type="button" class="menu-link-btn" data-toggle-hidden-panel>${hiddenCount} bài đang ẩn</button>
          </div>`
        : ''
    }
    <a href="#circle" class="menu-link-btn">Quản lý liên kết &amp; quyền chia sẻ →</a>`

  const timerStyle = prefs.timerStyle || 'flip'
  const editingTimer = editingTimerId
    ? timers.find((t) => t.id === editingTimerId) || null
    : null
  const defaultTarget = editingTimer?.targetAt || toLocalDatetimeInput(Date.now() + 5 * 86400000)
  const nowMs = Date.now()
  const timersBody = `<div class="menu-timer-quota">
      <span>Ngoài trang: <strong>${activeTimerCount > 0 ? '1 ngày đã chọn' : 'Chưa chọn'}</strong></span>
    </div>
    <div class="menu-style-grid" role="group" aria-label="Chọn kiểu hiển thị đồng hồ">
      ${TIMER_STYLES.map(
        (s) => `<button type="button" class="menu-style-btn" data-pick-timer-style="${escapeHtml(s.id)}" aria-pressed="${s.id === timerStyle}">
          <strong>${escapeHtml(s.name)}</strong>
          <small>${escapeHtml(s.desc)}</small>
        </button>`,
      ).join('')}
    </div>
    ${
      timers.length
        ? `<div class="menu-timer-list">
            ${timers
              .map((t) => {
                const info = getTimerParts(t, nowMs)
                const isOn = t.enabled !== false
                return `<div class="menu-timer-card${isOn ? '' : ' is-off'}">
                  <div class="menu-timer-top">
                    <div class="menu-timer-title">
                      <span class="menu-timer-mode${t.mode === 'up' ? ' is-up' : ''}">${info.modeLabel}</span>
                      <strong title="${escapeHtml(t.label)}">${escapeHtml(t.label)}</strong>
                    </div>
                    <label class="menu-switch" title="Chọn hiển thị ngày này ngoài trang">
                      <input type="checkbox" data-timer-toggle="${escapeHtml(t.id)}" ${isOn ? 'checked' : ''} />
                      <span>${isOn ? 'Đang chọn' : 'Chọn hiện'}</span>
                    </label>
                  </div>
                  <div class="menu-timer-readout">
                    ${renderClockUnits(t.id, info, timerStyle, 'menu')}
                    <span data-timer-sub="${escapeHtml(t.id)}">${escapeHtml(info.sub)}</span>
                  </div>
                  <div class="menu-timer-meta">Mốc: ${escapeHtml(formatTimerTargetDate(t.targetAt))}</div>
                  <div class="menu-timer-actions">
                    <div class="menu-btn-row">
                      <button type="button" class="menu-timer-mini" data-timer-edit="${escapeHtml(t.id)}">Sửa</button>
                      <button type="button" class="menu-timer-mini" data-timer-delete="${escapeHtml(t.id)}">Xóa</button>
                    </div>
                  </div>
                </div>`
              })
              .join('')}
          </div>`
        : `<p class="menu-hint">Chưa có đồng hồ nào. Lưu nhiều mốc tại đây và chọn 1 mốc hiện ngoài trang.</p>`
    }
    <p class="menu-timer-status" role="status" data-timer-list-status>${escapeHtml(timerNotice)}</p>
    <div class="menu-timer-presets">
      <button type="button" class="menu-timer-mini" data-timer-preset="love">+ Mẫu: Ngày quen nhau</button>
      <button type="button" class="menu-timer-mini" data-timer-preset="meet">+ Mẫu: 5 ngày nữa gặp nhau</button>
    </div>
    <form class="menu-timer-form" data-timer-form>
      <label>
        <span>Tên mốc thời gian</span>
        <input name="label" required maxlength="50" value="${escapeHtml(editingTimer?.label || '')}" placeholder="Ví dụ: Ngày quen nhau, Hẹn gặp lại..." />
      </label>
      <label>
        <span>Chế độ đồng hồ</span>
        <select name="mode">
          <option value="up" ${editingTimer?.mode === 'up' ? 'selected' : ''}>Đếm tới (từ mốc đã qua)</option>
          <option value="down" ${!editingTimer || editingTimer.mode === 'down' ? 'selected' : ''}>Đếm ngược (đến mốc sắp tới)</option>
        </select>
      </label>
      <label>
        <span>Ngày &amp; giờ mốc</span>
        <input type="datetime-local" name="targetAt" required value="${escapeHtml(defaultTarget)}" />
      </label>
      <div class="menu-btn-row">
        <button type="submit" class="menu-btn-solid">${editingTimer ? 'Lưu thay đổi' : 'Thêm đồng hồ'}</button>
        ${editingTimer ? `<button type="button" class="menu-btn-outline" data-timer-cancel-edit>Hủy</button>` : ''}
      </div>
      <p class="menu-timer-status" role="status" data-timer-status></p>
    </form>`

  const audioBody = `<div class="menu-btn-row">
      <label class="menu-file-label">
        ${hasAudio ? 'Đổi tệp nhạc' : 'Chọn tệp nhạc'}
        <input type="file" accept="audio/*" data-audio-upload hidden />
      </label>
    </div>
    ${
      hasAudio
        ? `<div class="menu-track-box">
            <div class="menu-track-name" title="${escapeHtml(trackName)}">♪ ${escapeHtml(trackName)}</div>
            <div class="menu-btn-row">
              <button type="button" class="menu-btn-solid" data-audio-toggle>${isAudioPlaying ? 'Tạm dừng' : 'Phát nhạc'}</button>
              <button type="button" class="menu-btn-outline" data-audio-clear>Xóa nhạc</button>
            </div>
            <label class="menu-slider-row">
              <span>Âm lượng</span>
              <input type="range" min="0" max="100" value="${volumePct}" data-pref-range="audioVolume" />
              <span data-pref-val="audioVolume">${volumePct}%</span>
            </label>
            <label class="menu-check-row">
              <input type="checkbox" data-audio-loop ${prefs.audioLoop !== false ? 'checked' : ''} />
              <span>Tự động lặp lại bài nhạc</span>
            </label>
          </div>`
        : `<p class="menu-hint">Chọn tệp MP3, WAV, M4A hoặc OGG lưu riêng cho trang ${escapeHtml(active.name)}.</p>`
    }`

  const particlesBody = `<div class="menu-btn-row">
      <button
        type="button"
        class="${particlesEnabled ? 'menu-btn-solid' : 'menu-btn-outline'}"
        data-toggle-particles
        aria-pressed="${particlesEnabled}"
      >${particlesEnabled ? 'Tắt hiệu ứng' : 'Bật hiệu ứng'}</button>
    </div>
    <div class="menu-particle-grid" role="group" aria-label="Chọn loại hạt bay">
      ${PARTICLE_TYPES.map((p) => {
        const selected = p.id === particleType && particlesEnabled
        return `<button type="button" class="menu-particle-btn${selected ? ' is-active' : ''}" data-pick-particle="${escapeHtml(p.id)}" aria-pressed="${selected}">
          <strong>${escapeHtml(p.name)}</strong>
          <small>${escapeHtml(p.desc)}</small>
        </button>`
      }).join('')}
    </div>
    ${
      particlesEnabled
        ? `<label class="menu-slider-row">
             <span>Mật độ hạt</span>
             <input type="range" min="15" max="100" value="${particleDensity}" data-pref-range="particleDensity" />
             <span data-pref-val="particleDensity">${particleDensity}%</span>
           </label>`
        : `<p class="menu-hint">Chọn một kiểu hạt bay để tạo không khí nhẹ nhàng trên trang của ${escapeHtml(active.name)}.</p>`
    }`

  const bgBody = `<div class="menu-btn-row">
      <label class="menu-file-label">
        ${activeBgDataUrl ? 'Đổi ảnh nền' : 'Tải ảnh nền'}
        <input type="file" accept="image/*" data-bg-upload hidden />
      </label>
      ${activeBgDataUrl ? `<button type="button" class="menu-btn-outline" data-bg-clear>Gỡ ảnh nền</button>` : ''}
    </div>
    ${
      activeBgDataUrl
        ? `<img class="menu-bg-preview" src="${escapeHtml(activeBgDataUrl)}" alt="Xem trước ảnh nền" />
           <label class="menu-slider-row">
             <span>Độ tối phủ nền</span>
             <input type="range" min="0" max="85" value="${overlayPct}" data-pref-range="bgOverlay" />
             <span data-pref-val="bgOverlay">${overlayPct}%</span>
           </label>
           <label class="menu-slider-row">
             <span>Độ mờ ảnh nền</span>
             <input type="range" min="0" max="16" value="${blurPx}" data-pref-range="bgBlur" />
             <span data-pref-val="bgBlur">${blurPx}px</span>
           </label>`
        : ''
    }
    ${
      quickBgChoices.length
        ? `<p class="menu-hint">Hoặc chọn nhanh từ ảnh kỷ niệm:</p>
           <div class="menu-bg-strip">
             ${quickBgChoices
               .map(
                 (a) => `<button type="button" data-pick-bg-src="${escapeHtml(a.cover)}" title="Dùng ảnh bìa ${escapeHtml(a.title)}" aria-label="Dùng ảnh ${escapeHtml(a.title)} làm nền">
                   <img src="${escapeHtml(a.cover)}" alt="" />
                 </button>`,
               )
               .join('')}
           </div>`
        : ''
    }
    <p class="menu-hint">Khi đổi ảnh nền, màu chữ sẽ tự chọn mặc định hài hòa để dễ đọc; bạn vẫn chỉnh lại tùy thích ở mục Màu sắc &amp; Giao diện.</p>`

  const appearanceBody = `<div class="menu-color-grid">
      <label class="menu-color-field">
        <span>Màu nền tùy chỉnh</span>
        <input type="color" value="${escapeHtml(surfacePicker)}" data-pref-color="customSurface" />
      </label>
      <label class="menu-color-field">
        <span>Màu chữ tùy chỉnh</span>
        <input type="color" value="${escapeHtml(colorPicker)}" data-pref-color="customColor" />
      </label>
    </div>
    <label class="menu-slider-row">
      <span>Cỡ tiêu đề</span>
      <input type="range" min="85" max="115" value="${scalePct}" data-pref-range="titleScale" />
      <span data-pref-val="titleScale">${scalePct}%</span>
    </label>
    <div class="menu-btn-row">
      <button type="button" class="menu-btn-outline" data-reset-appearance>Đặt lại mặc định</button>
    </div>
    <p class="menu-hint">Thiết lập được lưu riêng cho trang ${escapeHtml(active.name)}.</p>`

  return `<div class="top-menu-head">
      <h2>Menu</h2>
      <button type="button" class="top-menu-close" data-close-top-menu aria-label="Đóng menu" title="Đóng"><span class="menu-close-x" aria-hidden="true"><i></i><i></i></span></button>
    </div>
    <div class="top-menu-body">
      <section class="menu-section menu-section-nav" aria-label="Điều hướng chính">
        <div class="menu-section-head">
          <h3>Điều hướng</h3>
          <span>${escapeHtml(active.name)}</span>
        </div>
        <div class="menu-nav-grid" role="navigation" aria-label="Trang chính">
          ${[
            ['#work', 'Kỷ niệm', !['circle', 'post', 'edit', 'contact'].includes(page)],
            ['#circle', 'Liên kết', page === 'circle'],
            ['#post', 'Đăng ảnh', page === 'post' || page === 'edit'],
            ['#contact', 'Lưu bút', page === 'contact'],
          ]
            .map(
              ([href, label, isCur]) => `<a href="${href}" class="menu-nav-link"${isCur ? ' aria-current="page"' : ''}>${label}</a>`,
            )
            .join('')}
        </div>
      </section>

      <div class="menu-acc-group">
        ${accordion('categories', 'Mục kỷ niệm', activeCatLabel, 'Các mục kỷ niệm', categoriesBody)}
        ${accordion('timers', 'Đồng hồ mốc', activeTimerCount > 0 ? 'Đang hiện 1 mốc' : 'Chưa chọn', 'Đồng hồ mốc thời gian', timersBody)}
        ${accordion('audio', 'Nhạc nền', audioSummary, 'Nhạc nền', audioBody)}
        ${accordion('particles', 'Hiệu ứng hạt bay', particleSummary, 'Hiệu ứng hạt bay', particlesBody)}
        ${accordion('background', 'Ảnh nền', bgSummary, 'Thay ảnh nền', bgBody)}
        ${accordion('appearance', 'Màu sắc & Giao diện', appearanceSummary, 'Sửa giao diện', appearanceBody)}
      </div>
    </div>`
}

function renderCirclePage() {
  const active = getMemberById(activeMemberId)
  const others = members.filter((m) => m.id !== active.id)
  const scope = SHARED_SCOPES.includes(circleScope) ? circleScope : 'couple'
  const scopeLabel = getScopeLabel(scope)
  const myAlbums = allAlbums.filter((a) => a.ownerId === active.id)
  const sharedToMe = allAlbums.filter(
    (a) => a.ownerId !== active.id && MemoryStore.canMemberAccessAlbum(a, active.id, memberLinks),
  )
  const pendingIncoming = memberLinks.filter(
    (l) =>
      l.status === 'pending' &&
      l.requestedBy !== active.id &&
      (l.a === active.id || l.b === active.id),
  )

  return `<section class="circle-page">
    <div class="circle-head">
      <h1>${lettering('Liên kết')}</h1>
      <p class="copy">Mỗi ngăn kỷ niệm được liên kết <strong>độc lập hoàn toàn</strong>. Khi bạn và người yêu liên kết ở mục <strong>Cặp đôi</strong>, hai người chỉ thấy bài đăng của nhau trong mục Cặp đôi — mục Gia đình và Bạn thân vẫn ẩn nếu chưa liên kết riêng. Mục <strong>Bản thân</strong> luôn riêng tư, chỉ mình bạn xem được.</p>
    </div>

    <div class="circle-section">
      <div class="circle-section-head">
        <h2>Trang thành viên (${num(members.length)})</h2>
        <span class="folio">Đang xem trang của ${escapeHtml(active.name)} (${escapeHtml(active.code)})</span>
      </div>
      <div class="member-grid">
        ${members
          .map((m) => {
            const isActive = m.id === active.id
            const owned = allAlbums.filter((a) => a.ownerId === m.id).length
            const shared = allAlbums.filter(
              (a) => a.ownerId !== m.id && MemoryStore.canMemberAccessAlbum(a, m.id, memberLinks),
            ).length
            const scopeBadges = SHARED_SCOPES.map((sc) => {
              const cnt = members.filter(
                (o) => o.id !== m.id && MemoryStore.areLinked(memberLinks, sc, m.id, o.id),
              ).length
              return cnt > 0 ? `${getScopeLabel(sc)}: ${cnt}` : null
            })
              .filter(Boolean)
              .join(' · ')
            const memberTheme = getThemeDef(getActiveThemeId(m.id, themesMap))
            return `<div class="member-card${isActive ? ' is-active' : ''}">
              <div class="member-card-top">
                <span class="member-code" style="background:${escapeHtml(m.accent || '#141210')};">${escapeHtml(m.code)}</span>
                <span class="folio">${escapeHtml(m.role)}</span>
              </div>
              <h3>${escapeHtml(m.name)}</h3>
              <p class="member-counts">${owned} câu chuyện riêng · ${shared} được chia sẻ</p>
              <p class="member-counts">${escapeHtml(scopeBadges || 'Chưa liên kết ngăn nào')}</p>
              <p class="member-theme-badge">Giao diện: ${escapeHtml(memberTheme.name)}</p>
              <button type="button" class="member-switch-btn" data-switch-member="${escapeHtml(m.id)}" ${isActive ? 'aria-pressed="true"' : ''}>
                ${isActive ? 'Đang xem trang này' : `Chuyển sang trang ${escapeHtml(m.name)}`}
              </button>
            </div>`
          })
          .join('')}
      </div>

      <form class="add-member-form" data-add-member-form>
        <input name="name" required maxlength="40" placeholder="Tên thành viên mới (ví dụ: Lan, Mẹ, Minh)" aria-label="Tên thành viên mới" />
        <input name="code" maxlength="2" placeholder="Ký hiệu (L)" aria-label="Ký hiệu viết tắt" />
        <select name="role" aria-label="Vai trò">
          <option>Người yêu</option>
          <option>Gia đình</option>
          <option>Bạn thân</option>
          <option>Chủ trang</option>
        </select>
        <button type="submit">+ Thêm thành viên</button>
        <span class="studio-status" role="status" data-member-status></span>
      </form>
    </div>

    ${
      pendingIncoming.length
        ? `<div class="circle-section">
            <div class="circle-section-head">
              <h2>Lời mời liên kết chờ ${escapeHtml(active.name)} đồng ý</h2>
            </div>
            <div class="circle-rows">
              ${pendingIncoming
                .map((l) => {
                  const sender = getMemberById(l.requestedBy)
                  return `<div class="circle-row">
                    <div>
                      <strong>${escapeHtml(sender.name)} (${escapeHtml(sender.code)}) · Ngăn ${escapeHtml(getScopeLabel(l.scope))}</strong>
                      <span class="circle-sub">muốn liên kết riêng trong mục <strong>${escapeHtml(getScopeLabel(l.scope))}</strong> cùng ${escapeHtml(active.name)} (các mục khác vẫn giữ kín)</span>
                    </div>
                    <div class="circle-row-btns">
                      <button type="button" class="action-solid" data-accept-link="${escapeHtml(l.id)}">Đồng ý</button>
                      <button type="button" class="action-outline" data-remove-link="${escapeHtml(l.id)}">Từ chối</button>
                    </div>
                  </div>`
                })
                .join('')}
            </div>
          </div>`
        : ''
    }

    <div class="circle-section">
      <div class="circle-section-head">
        <h2>Liên kết theo từng ngăn của ${escapeHtml(active.name)}</h2>
        <span class="folio">Liên kết hai chiều độc lập</span>
      </div>

      <div class="circle-scope-tabs" role="group" aria-label="Chọn ngăn muốn quản lý liên kết">
        ${SHARED_SCOPES.map((sc) => {
          const cnt = getScopeMembersLinked(sc, active.id).length
          return `<button type="button" data-circle-scope="${sc}" aria-pressed="${scope === sc}">
            ${escapeHtml(getScopeLabel(sc))} (${cnt})
          </button>`
        }).join('')}
      </div>

      <p class="solo-lock-note">Ngăn <strong>Bản thân</strong> luôn cố định riêng tư — chỉ một mình ${escapeHtml(active.name)} xem được, không liên kết với bất kỳ ai.</p>

      <div class="circle-rows">
        ${others
          .map((other) => {
            const link = MemoryStore.getLinkBetween(memberLinks, scope, active.id, other.id)
            const theirSharedInScope = allAlbums.filter(
              (a) =>
                a.ownerId === other.id &&
                a.category === scope &&
                MemoryStore.canMemberAccessAlbum(a, active.id, memberLinks),
            ).length
            let stateText = `Chưa liên kết trong ngăn ${scopeLabel}`
            let actions = `<button type="button" class="action-solid" data-request-link="${escapeHtml(other.id)}" data-scope="${escapeHtml(scope)}">Mời vào ${escapeHtml(scopeLabel)}</button>`
            if (link?.status === 'accepted') {
              stateText = `Đã liên kết ${scopeLabel} · thấy ${theirSharedInScope} câu chuyện trong ngăn này`
              actions = `<button type="button" class="action-outline" data-remove-link="${escapeHtml(link.id)}">Hủy liên kết ${escapeHtml(scopeLabel)}</button>`
            } else if (link?.status === 'pending' && link.requestedBy === active.id) {
              stateText = `Đã gửi lời mời ngăn ${scopeLabel} · đang chờ đồng ý`
              actions = `<button type="button" class="action-outline" data-remove-link="${escapeHtml(link.id)}">Thu hồi</button>`
            } else if (link?.status === 'pending') {
              stateText = `Đang mời bạn liên kết trong ngăn ${scopeLabel}`
              actions = `<button type="button" class="action-solid" data-accept-link="${escapeHtml(link.id)}">Đồng ý</button><button type="button" class="action-outline" data-remove-link="${escapeHtml(link.id)}">Từ chối</button>`
            }
            return `<div class="circle-row">
              <div>
                <strong>${escapeHtml(other.name)} (${escapeHtml(other.code)})</strong>
                <span class="circle-sub">${escapeHtml(other.role)} · ${escapeHtml(stateText)}</span>
              </div>
              <div class="circle-row-btns">${actions}</div>
            </div>`
          })
          .join('')}
      </div>
    </div>

    <div class="circle-section">
      <div class="circle-section-head">
        <h2>Quyền chia sẻ bài đăng của ${escapeHtml(active.name)}</h2>
        <span class="folio">${myAlbums.length} câu chuyện sở hữu</span>
      </div>
      ${
        myAlbums.length
          ? `<div class="circle-rows">
              ${myAlbums
                .map((a) => {
                  const isSolo = a.category === 'solo'
                  const catName = getScopeLabel(a.category)
                  const allowed = Array.isArray(a.allowedMembers) ? a.allowedMembers : []
                  const linkedInScope = getScopeMembersLinked(a.category, active.id)
                  return `<div class="perm-row">
                    <div class="perm-row-head">
                      <a href="#case/${escapeHtml(a.id)}" class="perm-title">
                        <img src="${escapeHtml(a.cover)}" alt="" />
                        <div>
                          <strong>${escapeHtml(a.title)}</strong>
                          <span class="circle-sub">Ngăn ${escapeHtml(catName)} · ${escapeHtml(a.year)}</span>
                        </div>
                      </a>
                      <div class="perm-controls">
                        ${
                          isSolo
                            ? `<span class="scope-lock-tag">Luôn riêng tư (chỉ mình ${escapeHtml(active.code)})</span>`
                            : `<select data-quick-share="${escapeHtml(a.id)}" aria-label="Quyền chia sẻ cho ${escapeHtml(a.title)}">
                                <option value="private" ${a.shareMode === 'private' ? 'selected' : ''}>Riêng tư (chỉ mình tôi)</option>
                                <option value="linked" ${a.shareMode === 'linked' ? 'selected' : ''}>Chia sẻ ngăn ${escapeHtml(catName)}</option>
                                <option value="selected" ${a.shareMode === 'selected' ? 'selected' : ''}>Chọn người trong ngăn ${escapeHtml(catName)}</option>
                              </select>
                              <label class="reuse-check">
                                <input type="checkbox" data-quick-reuse="${escapeHtml(a.id)}" ${a.allowPhotoReuse !== false ? 'checked' : ''} />
                                <span>Cho dùng lại ảnh</span>
                              </label>`
                        }
                      </div>
                    </div>
                    ${
                      !isSolo && a.shareMode === 'selected'
                        ? linkedInScope.length
                          ? `<div class="perm-people">
                              <span>Được phép xem (đã liên kết ngăn ${escapeHtml(catName)}):</span>
                              ${linkedInScope
                                .map(
                                  (o) => `<label class="person-check">
                                    <input type="checkbox" data-quick-allow="${escapeHtml(a.id)}" value="${escapeHtml(o.id)}" ${allowed.includes(o.id) ? 'checked' : ''} />
                                    <span>${escapeHtml(o.name)} (${escapeHtml(o.code)})</span>
                                  </label>`,
                                )
                                .join('')}
                            </div>`
                          : `<div class="perm-people">
                              <span>Chưa có ai liên kết với ${escapeHtml(active.name)} trong ngăn ${escapeHtml(catName)}. Hãy mời liên kết ở phần trên.</span>
                            </div>`
                        : ''
                    }
                  </div>`
                })
                .join('')}
            </div>`
          : `<p class="copy">${escapeHtml(active.name)} chưa đăng câu chuyện nào. <a href="#post" class="action">Đăng kỷ niệm đầu tiên ${jump}</a></p>`
      }
    </div>

    <div class="circle-section" id="shared-visibility">
      <div class="circle-section-head">
        <h2>Câu chuyện được chia sẻ với ${escapeHtml(active.name)}</h2>
        <span class="folio">Chủ động ẩn/hiện trên trang của bạn</span>
      </div>
      ${
        sharedToMe.length
          ? `<div class="circle-rows">
              ${sharedToMe
                .map((a) => {
                  const isHidden = MemoryStore.isAlbumHiddenForMember(a.id, active.id, hiddenMap)
                  return `<div class="circle-row${isHidden ? ' is-muted' : ''}">
                    <a href="#case/${escapeHtml(a.id)}" class="perm-title">
                      <img src="${escapeHtml(a.cover)}" alt="" />
                      <div>
                        <strong>${escapeHtml(a.title)}</strong>
                        <span class="circle-sub">Ngăn ${escapeHtml(getScopeLabel(a.category))} · Từ ${escapeHtml(getMemberDisplay(a.ownerId))} · ${isHidden ? 'Đang ẩn trên trang bạn' : 'Đang hiện trên trang bạn'}</span>
                      </div>
                    </a>
                    <div class="circle-row-btns">
                      <button type="button" class="${isHidden ? 'action-solid' : 'action-outline'}" data-toggle-hide="${escapeHtml(a.id)}" data-hide-next="${isHidden ? 'show' : 'hide'}">
                        ${isHidden ? 'Hiện lại trên trang' : 'Ẩn khỏi trang tôi'}
                      </button>
                    </div>
                  </div>`
                })
                .join('')}
            </div>`
          : `<p class="copy">Hiện chưa có câu chuyện nào được chia sẻ cho ${escapeHtml(active.name)}. Hãy kiểm tra lại liên kết từng ngăn phía trên.</p>`
      }
    </div>
  </section><footer><a href="#work">${grid} Về trang chủ ${escapeHtml(active.name)}</a><a href="#about">Câu chuyện chung ${jump}</a></footer>`
}
