// Upload & Manage Studio (#post and #edit/<id>) with ownership, sharing consent, and shared photo reuse.

let studioState = {
  mode: 'create', // 'create' | 'append' | 'edit'
  editingId: null,
  photos: [], // [{ src, caption, alt, credit }]
  coverIndex: 0,
  category: 'couple',
  paletteIndex: 1,
  shareMode: 'linked',
  allowedMembers: [],
  allowPhotoReuse: true,
  showSharedPicker: false,
  title: '',
  date: new Date().toISOString().slice(0, 10),
  location: '',
  people: '',
  lead: '',
  story: '',
  quote: '',
  targetAlbumId: '',
  status: '',
}

function resetStudioCreate(defaultCat = 'couple') {
  const myOwned = allAlbums.filter((a) => a.ownerId === activeMemberId)
  const isSolo = defaultCat === 'solo'
  studioState = {
    mode: 'create',
    editingId: null,
    photos: [],
    coverIndex: 0,
    category: defaultCat,
    paletteIndex: defaultCat === 'friends' ? 6 : 1,
    shareMode: isSolo ? 'private' : 'linked',
    allowedMembers: [],
    allowPhotoReuse: !isSolo,
    showSharedPicker: false,
    title: '',
    date: new Date().toISOString().slice(0, 10),
    location: '',
    people: '',
    lead: '',
    story: '',
    quote: '',
    targetAlbumId: myOwned[0]?.id || '',
    status: '',
  }
}

function loadAlbumIntoStudio(album) {
  const paletteIdx = Math.max(
    0,
    PALETTES.findIndex((pl) => pl.surface.toLowerCase() === String(album.surface || '').toLowerCase()),
  )
  const gallery =
    Array.isArray(album.gallery) && album.gallery.length
      ? album.gallery.map((g) => ({
          src: g.src,
          caption: g.caption || '',
          alt: g.alt || g.caption || '',
          credit: g.credit || '',
        }))
      : [{ src: album.cover, caption: album.title, alt: album.alt || album.title, credit: '' }]
  const coverIdx = Math.max(0, gallery.findIndex((g) => g.src === album.cover))

  studioState = {
    mode: 'edit',
    editingId: album.id,
    photos: gallery,
    coverIndex: coverIdx,
    category: album.category || 'family',
    paletteIndex: paletteIdx,
    shareMode: album.shareMode || 'linked',
    allowedMembers: Array.isArray(album.allowedMembers) ? [...album.allowedMembers] : [],
    allowPhotoReuse: album.allowPhotoReuse !== false,
    showSharedPicker: false,
    title: album.title || '',
    date: album.date || new Date().toISOString().slice(0, 10),
    location: album.location || '',
    people: album.people || '',
    lead: album.lead || '',
    story: album.story || '',
    quote: album.quote || '',
    targetAlbumId: album.id,
    status: '',
  }
}

function getReusableSharedPhotos() {
  const items = []
  for (const album of allAlbums) {
    if (album.ownerId === activeMemberId) continue
    if (album.allowPhotoReuse === false) continue
    if (!MemoryStore.canMemberAccessAlbum(album, activeMemberId, memberLinks)) continue
    const ownerName = getMemberDisplay(album.ownerId)
    const gallery =
      Array.isArray(album.gallery) && album.gallery.length
        ? album.gallery
        : [{ src: album.cover, caption: album.title }]
    for (const ph of gallery) {
      items.push({
        src: ph.src,
        caption: ph.caption || album.title,
        albumTitle: album.title,
        ownerName,
      })
    }
  }
  return items
}

function renderSharedPicker() {
  if (!studioState.showSharedPicker) return ''
  const sharedPhotos = getReusableSharedPhotos()
  if (!sharedPhotos.length) {
    return `<div class="shared-picker">
      <p class="studio-status">Chưa có ảnh nào từ người liên kết cho phép dùng lại.</p>
    </div>`
  }
  return `<div class="shared-picker">
    <div class="shared-picker-head">
      <span>Chọn ảnh được chủ sở hữu cho phép dùng chung</span>
      <button type="button" data-toggle-shared-picker>Đóng ×</button>
    </div>
    <div class="shared-picker-grid">
      ${sharedPhotos
        .map(
          (item, i) => `<button type="button" class="shared-pick-card" data-pick-shared="${i}">
            <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" />
            <span>${escapeHtml(item.ownerName)} · ${escapeHtml(item.albumTitle)}</span>
          </button>`,
        )
        .join('')}
    </div>
  </div>`
}

function studioPreviewHtml() {
  const palette = PALETTES[studioState.paletteIndex] || PALETTES[0]
  const coverSrc = studioState.photos[studioState.coverIndex]?.src || IMAGES.coupleDalat
  const titleText = studioState.title.trim() || 'Tên kỷ niệm'
  const catLabel = CATEGORY_MAP[studioState.category] || 'Cặp đôi'
  const isSolo = studioState.category === 'solo'
  const shareLabel = isSolo
    ? 'Chỉ mình bạn'
    : studioState.shareMode === 'private'
      ? 'Riêng tư'
      : studioState.shareMode === 'selected'
        ? `Chọn người (${catLabel})`
        : `Liên kết ${catLabel}`
  const active = getMemberById(activeMemberId)
  return `<div class="preview-label"><span>Xem trước bìa album của ${escapeHtml(active.name)}</span><span>${escapeHtml(shareLabel)}</span></div>
    <div class="live-preview" style="background:${palette.surface};color:${palette.color};">
      <div class="preview-img-wrap">
        <img src="${escapeHtml(coverSrc)}" alt="Xem trước ảnh bìa" />
      </div>
      <div class="preview-title">${escapeHtml(titleText)}</div>
      <div class="preview-meta">
        <span>${escapeHtml(catLabel)} · ${escapeHtml(active.code)}</span>
        <span>Xem album ↗</span>
      </div>
    </div>`
}

function renderUploadPhotosGrid() {
  if (!studioState.photos.length) return ''
  return `<div class="upload-grid">
    ${studioState.photos
      .map(
        (ph, idx) => `<div class="upload-item${idx === studioState.coverIndex ? ' is-cover' : ''}">
          <img src="${escapeHtml(ph.src)}" alt="${escapeHtml(ph.caption || `Ảnh ${idx + 1}`)}" />
          <input type="text" data-photo-cap="${idx}" value="${escapeHtml(ph.caption)}" placeholder="Chú thích ảnh…" maxlength="140" />
          ${ph.credit ? `<small class="photo-credit">Từ ${escapeHtml(ph.credit)}</small>` : ''}
          <div class="upload-item-btns">
            <button type="button" data-set-cover="${idx}">${idx === studioState.coverIndex ? 'Đang là bìa' : 'Đặt làm bìa'}</button>
            <button type="button" data-del-upload="${idx}">Bỏ ảnh</button>
          </div>
        </div>`,
      )
      .join('')}
  </div>`
}

function renderStudioPage() {
  const isEdit = studioState.mode === 'edit'
  const isAppend = studioState.mode === 'append'
  const active = getMemberById(activeMemberId)
  const isSolo = studioState.category === 'solo'
  const catLabel = CATEGORY_MAP[studioState.category] || 'Kỷ niệm'
  const scopedLinkedMembers = isSolo ? [] : getScopeMembersLinked(studioState.category, active.id)
  const myOwned = allAlbums.filter((a) => a.ownerId === active.id)
  const heading = isEdit ? 'Sửa album' : isAppend ? 'Thêm ảnh' : 'Đăng kỷ niệm'

  const formBody = isAppend
    ? myOwned.length
      ? `<form class="studio-form" data-append-form>
          <label class="studio-field">
            <span>Chọn album của ${escapeHtml(active.name)} muốn thêm ảnh</span>
            <select name="targetAlbumId">
              ${myOwned
                .map(
                  (p) => `<option value="${escapeHtml(p.id)}" ${p.id === studioState.targetAlbumId ? 'selected' : ''}>${escapeHtml(p.title)} (${p.date ? MemoryStore.formatVietnameseDate(p.date) : p.year})</option>`,
                )
                .join('')}
            </select>
          </label>
          <label class="dropzone" data-dropzone>
            <strong>Chọn hoặc kéo thả ảnh vào đây</strong>
            <small>Hỗ trợ chọn nhiều ảnh JPG, PNG, WebP cùng lúc.</small>
            <input type="file" accept="image/*" multiple data-studio-files hidden />
          </label>
          <div>
            <button type="button" class="action-outline" data-toggle-shared-picker>+ Dùng lại ảnh từ kỷ niệm được chia sẻ</button>
          </div>
          <div data-shared-picker-box>${renderSharedPicker()}</div>
          <div data-upload-list>${renderUploadPhotosGrid()}</div>
          <div class="studio-submit-bar">
            <button type="submit" class="studio-submit">Thêm vào album đã chọn</button>
            <span class="studio-status" role="status" data-studio-status>${escapeHtml(studioState.status)}</span>
          </div>
        </form>`
      : `<p class="copy">${escapeHtml(active.name)} chưa sở hữu album nào. Hãy chuyển sang mục "Tạo album mới" nhé.</p>`
    : `<form class="studio-form" data-studio-form>
        <div class="studio-owner-note">
          Chủ sở hữu album: <strong>${escapeHtml(active.name)} (${escapeHtml(active.code)})</strong> · <a href="#circle">Đổi người đăng</a>
        </div>

        <label class="dropzone" data-dropzone>
          <strong>Chọn ảnh từ máy hoặc kéo thả vào đây</strong>
          <small>Tự động nén sắc nét để lưu bền vững trên trình duyệt</small>
          <input type="file" accept="image/*" multiple data-studio-files hidden />
        </label>
        <div>
          <button type="button" class="action-outline" data-toggle-shared-picker>+ Dùng lại ảnh từ kỷ niệm được chia sẻ</button>
        </div>
        <div data-shared-picker-box>${renderSharedPicker()}</div>
        <div data-upload-list>${renderUploadPhotosGrid()}</div>

        <div class="studio-field">
          <span>Chọn ngăn kỷ niệm</span>
          <div class="cat-picker" role="group" aria-label="Chủ đề kỷ niệm">
            ${['solo', 'couple', 'family', 'friends', 'pets']
              .map(
                (key) => `<button type="button" data-studio-cat="${key}" aria-pressed="${studioState.category === key}">${CATEGORY_MAP[key]}</button>`,
              )
              .join('')}
          </div>
        </div>

        <div class="studio-field">
          <span>Quyền chia sẻ trong ngăn ${escapeHtml(catLabel)}</span>
          ${
            isSolo
              ? `<p class="solo-lock-note">Ngăn <strong>Bản thân</strong> luôn riêng tư — chỉ một mình ${escapeHtml(active.name)} xem được, không chia sẻ hay dùng lại ảnh cho người khác.</p>`
              : `<div class="cat-picker" role="group" aria-label="Chọn quyền chia sẻ">
                  <button type="button" data-studio-share="private" aria-pressed="${studioState.shareMode === 'private'}">Riêng tư</button>
                  <button type="button" data-studio-share="linked" aria-pressed="${studioState.shareMode === 'linked'}">Liên kết ngăn ${escapeHtml(catLabel)}</button>
                  <button type="button" data-studio-share="selected" aria-pressed="${studioState.shareMode === 'selected'}">Chọn người trong ${escapeHtml(catLabel)}</button>
                </div>
                ${
                  studioState.shareMode === 'selected'
                    ? scopedLinkedMembers.length
                      ? `<div class="perm-people">
                          <span>Cho phép ai trong ngăn ${escapeHtml(catLabel)} xem:</span>
                          ${scopedLinkedMembers
                            .map(
                              (o) => `<label class="person-check">
                                <input type="checkbox" data-studio-allow="${escapeHtml(o.id)}" ${studioState.allowedMembers.includes(o.id) ? 'checked' : ''} />
                                <span>${escapeHtml(o.name)} (${escapeHtml(o.code)})</span>
                              </label>`,
                            )
                            .join('')}
                        </div>`
                      : `<p class="solo-lock-note">Chưa có ai liên kết với ${escapeHtml(active.name)} trong ngăn ${escapeHtml(catLabel)}. <a href="#circle">Mở trang Liên kết</a> để mời trước.</p>`
                    : `<p class="circle-sub">Chỉ những người đã đồng ý liên kết trong ngăn <strong>${escapeHtml(catLabel)}</strong> (${scopedLinkedMembers.length} người) mới xem được bài này. Các ngăn khác hoàn toàn độc lập.</p>`
                }
                <label class="reuse-check studio-reuse">
                  <input type="checkbox" data-studio-reuse ${studioState.allowPhotoReuse ? 'checked' : ''} />
                  <span>Cho phép người được chia sẻ trong ngăn ${escapeHtml(catLabel)} dùng lại ảnh này</span>
                </label>`
          }
        </div>

        <div class="field-row">
          <label class="studio-field">
            <span>Tiêu đề album *</span>
            <input name="title" required maxlength="60" value="${escapeHtml(studioState.title)}" placeholder="Ví dụ: Phú Quốc 2026" />
          </label>
          <label class="studio-field">
            <span>Ngày kỷ niệm</span>
            <input name="date" type="date" value="${escapeHtml(studioState.date)}" />
          </label>
        </div>

        <div class="field-row">
          <label class="studio-field">
            <span>Địa điểm</span>
            <input name="location" maxlength="80" value="${escapeHtml(studioState.location)}" placeholder="Ví dụ: Bãi Sao, Phú Quốc" />
          </label>
          <label class="studio-field">
            <span>Những người trong ảnh</span>
            <input name="people" maxlength="80" value="${escapeHtml(studioState.people)}" placeholder="Ví dụ: An (A) &amp; Bình (B)" />
          </label>
        </div>

        <div class="studio-field">
          <span>Chọn màu nền tạp chí cho trang album</span>
          <div class="swatch-row" role="group" aria-label="Màu nền album">
            ${PALETTES.map(
              (pl, idx) => `<button type="button" class="swatch-btn" data-palette="${idx}" aria-label="${pl.name}" title="${pl.name}" aria-pressed="${studioState.paletteIndex === idx}" style="background:${pl.surface};">
                <span class="swatch-dot" style="background:${pl.color};"></span>
              </button>`,
            ).join('')}
          </div>
        </div>

        <label class="studio-field">
          <span>Câu dẫn ngắn</span>
          <input name="lead" maxlength="160" value="${escapeHtml(studioState.lead)}" placeholder="Ví dụ: Ba ngày nắng vàng và những buổi chiều lặng gió bên nhau." />
        </label>

        <label class="studio-field">
          <span>Câu chuyện / Ghi chép</span>
          <textarea name="story" rows="4" maxlength="1800" placeholder="Kể lại đôi điều bạn muốn nhớ mãi về ngày hôm ấy…">${escapeHtml(studioState.story)}</textarea>
        </label>

        <label class="studio-field">
          <span>Một câu trích dẫn ngắn (không bắt buộc)</span>
          <input name="quote" maxlength="200" value="${escapeHtml(studioState.quote)}" placeholder="Ví dụ: Đi đâu cũng được, miễn là đi cùng nhau." />
        </label>

        <div class="studio-submit-bar">
          <button type="submit" class="studio-submit">${isEdit ? 'Lưu thay đổi album' : 'Đăng album kỷ niệm'}</button>
          ${isEdit ? `<a href="#case/${escapeHtml(studioState.editingId)}" class="action">Hủy chỉnh sửa</a>` : ''}
          <span class="studio-status" role="status" data-studio-status>${escapeHtml(studioState.status)}</span>
        </div>
      </form>`

  return `<section class="studio">
    <div class="studio-head">
      <h1>${lettering(heading)}</h1>
    </div>
    <div class="studio-mode-bar">
      <div class="studio-tabs" role="group" aria-label="Chế độ đăng ảnh">
        <button type="button" data-studio-mode="create" aria-pressed="${studioState.mode === 'create'}">Tạo album mới</button>
        <button type="button" data-studio-mode="append" aria-pressed="${studioState.mode === 'append'}">Thêm ảnh vào album của ${escapeHtml(active.code)}</button>
      </div>
      <a href="#work" class="action">Xem trang chủ ${jump}</a>
    </div>
    <div class="studio-grid">
      <div>${formBody}</div>
      <aside class="preview-sticky" data-studio-preview>${studioPreviewHtml()}</aside>
    </div>
    <div class="backup-box">
      <div>
        <h3>Sao lưu &amp; Khôi phục</h3>
        <p>Tải toàn bộ album, thành viên, liên kết hai chiều, danh sách ẩn/hiện và lời lưu bút dưới dạng tệp JSON.</p>
      </div>
      <div class="backup-actions">
        <button type="button" data-export-backup>Tải bản sao lưu (.json)</button>
        <label>
          Khôi phục từ tệp
          <input type="file" accept="application/json,.json" data-import-backup hidden />
        </label>
        <button type="button" data-restore-seeds>Khôi phục album mẫu</button>
      </div>
    </div>
    <p class="studio-status" role="status" data-backup-status></p>
  </section><footer><a href="#index">${grid} Toàn bộ mục lục</a><a href="#circle">Quản lý liên kết ${jump}</a></footer>`
}

function syncStudioPreview() {
  const box = main.querySelector('[data-studio-preview]')
  if (box) box.innerHTML = studioPreviewHtml()
}

function syncStudioUploadList() {
  const list = main.querySelector('[data-upload-list]')
  if (list) list.innerHTML = renderUploadPhotosGrid()
  syncStudioPreview()
}

function syncSharedPicker() {
  const box = main.querySelector('[data-shared-picker-box]')
  if (box) box.innerHTML = renderSharedPicker()
}

async function handleStudioFiles(fileList) {
  const files = [...(fileList || [])].filter((f) => f.type.startsWith('image/'))
  if (!files.length) return
  const statusEl = main.querySelector('[data-studio-status]')
  if (statusEl) statusEl.textContent = `Đang xử lý và nén ${files.length} ảnh…`

  let added = 0
  for (const file of files) {
    try {
      const { src } = await MemoryStore.compressImage(file, 1440, 0.84)
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
      studioState.photos.push({
        src,
        caption: baseName || `Ảnh ${studioState.photos.length + 1}`,
        alt: baseName || 'Ảnh kỷ niệm',
        credit: '',
      })
      added++
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message || 'Không thể đọc một số ảnh.'
    }
  }
  studioState.status = added ? `Đã thêm ${added} ảnh sẵn sàng đăng.` : 'Không có ảnh hợp lệ.'
  syncStudioUploadList()
  if (statusEl) statusEl.textContent = studioState.status
}
