// Shared editorial sections for album detail pages and the about/story page.

function albumLegend(p) {
  const dateText = MemoryStore.formatVietnameseDate(p.date || `${p.year}-01-01`)
  return memoryNotes(
    p,
    `<dl class="legend folio">
      <div><dt>Ngày chụp</dt><dd>${escapeHtml(dateText)}</dd></div>
      <div><dt>Chủ sở hữu</dt><dd>${escapeHtml(getMemberDisplay(p.ownerId))}</dd></div>
      <div><dt>Quyền chia sẻ</dt><dd>${escapeHtml(SHARE_MODES[p.shareMode] || 'Người liên kết')}</dd></div>
      <div><dt>Chủ đề</dt><dd>${escapeHtml(p.categoryLabel || CATEGORY_MAP[p.category] || 'Kỷ niệm')}</dd></div>
    </dl>`,
  )
}

function albumStoryBody(p, isOwner = true) {
  const gallery = Array.isArray(p.gallery) && p.gallery.length
    ? p.gallery
    : [{ src: p.cover, caption: p.title, alt: p.alt || p.title }]

  return `
    <section class="chapter album-hero-story">
      <div class="album-lead" data-enter>${escapeHtml(p.lead || p.title)}</div>
      <div class="album-story-col" data-enter>
        <p>${escapeHtml(p.story || '')}</p>
        ${p.detail ? `<p>${escapeHtml(p.detail)}</p>` : ''}
      </div>
    </section>

    <section class="chapter">
      ${albumLegend(p)}
    </section>

    ${p.quote ? `<blockquote class="album-quote" data-enter>“${escapeHtml(p.quote)}”</blockquote>` : ''}

    ${frameLabSection(p)}

    <section class="memory-gallery-section chapter" id="album-photos">
      <div class="memory-gallery-head">
        <div>
          <span class="folio">Bộ ảnh · ${String(gallery.length).padStart(2, '0')} tấm</span>
          <h2>Khoảnh khắc trong album</h2>
        </div>
        ${
          isOwner
            ? `<label class="add-inline-btn">
                + Thêm ảnh vào album
                <input type="file" accept="image/*" multiple data-add-to-album="${escapeHtml(p.id)}" hidden />
              </label>`
            : p.allowPhotoReuse !== false
              ? `<a href="#post" class="add-inline-btn">+ Dùng lại ảnh ở trang đăng bài</a>`
              : ''
        }
      </div>
      <div class="memory-grid">
        ${gallery
          .map(
            (item, idx) => `<figure class="memory-card" data-enter>
              <button type="button" class="zoom" aria-label="Phóng to ảnh ${escapeHtml(item.caption || p.title)}" data-photo-name="${escapeHtml(item.caption || p.title)}">
                <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt || item.caption || p.title)}" loading="lazy" />
                <span aria-hidden="true">+</span>
              </button>
              <div class="memory-card-foot">
                <figcaption>${escapeHtml(item.caption || `Khoảnh khắc ${idx + 1}`)}</figcaption>
                ${
                  isOwner && gallery.length > 1
                    ? `<button type="button" class="photo-remove-btn" data-remove-photo="${idx}" data-album-id="${escapeHtml(p.id)}">Xóa ảnh</button>`
                    : ''
                }
              </div>
            </figure>`,
          )
          .join('')}
      </div>
    </section>
  `
}

function interview() {
  return `<section class="conversation">
    <div class="running folio"><span>Tản mạn nhỏ</span><span>Ba điều muốn giữ</span><span>Sổ Kỷ Niệm</span></div>
    <h2 data-enter>Điều gì xứng đáng được lưu lại?</h2>
    <div class="answers">
      <h3>Một bức ảnh đẹp với tụi mình là gì?</h3>
      <p class="copy">Không nhất thiết phải nét căng hay tạo dáng hoàn hảo. Chỉ cần khi mở lại sau vài năm, mình vẫn nhớ ngay mùi cà phê buổi sáng hôm đó, làn gió se lạnh, hoặc tiếng cười giòn tan của cả nhà.</p>
      <h3>Vì sao lại chia thành ba ngăn: Bản thân, Cặp đôi và Gia đình?</h3>
      <p class="copy">Vì cuộc sống đẹp nhất khi có đủ cả ba nhịp điệu ấy: có những khoảng lặng cho riêng mình, có hành trình ấm áp cùng người thương, và luôn có mái nhà đầy ắp yêu thương để quay về.</p>
    </div>
    <blockquote data-enter>“Mỗi bức ảnh là một cách nói rằng khoảnh khắc này đã từng thật đẹp.”</blockquote>
    <div class="answers">
      <h3>Cuốn sổ này lưu ảnh như thế nào?</h3>
      <p class="copy">Tất cả ảnh bạn đăng đều được nén gọn và lưu trực tiếp trong trình duyệt này để xem lại nhanh chóng mọi lúc. Bạn cũng có thể tải tệp sao lưu JSON trong trang Đăng ảnh để cất giữ lâu dài.</p>
    </div>
  </section>`
}

function sunday() {
  return `<section class="sunday">
    <div class="running folio"><span>Cuộn phim</span><span>Một ngày nghỉ</span><span>Việt Nam</span></div>
    <h2 class="steps" data-enter><span>Một ngày</span> <span>chậm rãi</span> <span>và ấm áp</span></h2>
    <div class="diary">
      ${photo(IMAGES.soloMorning, 'Cà phê sáng trên ban công gỗ.', '07:15 / Cà phê sớm', 'breakfast')}
      <p class="copy">Sáng mở cửa đón nắng, uống chậm ly cà phê sữa đá, không vội vàng kiểm tra đồng hồ. Những buổi sáng dịu dàng luôn khiến cả tuần trở nên nhẹ nhàng hơn.</p>
      ${photo(IMAGES.coupleDalat, 'Đi dạo giữa rừng thông Đà Lạt.', '10:20 / Nắm tay đi xa', 'outside')}
      ${photo(IMAGES.familyDinner, 'Mâm cơm nóng cùng đại gia đình.', '19:00 / Về ăn cơm nhà', 'vinyl')}
      <div>
        <p class="copy">Tối về nhà quây quần bên mâm cơm nóng hổi, nghe ông bà kể chuyện xưa và ngắm lũ trẻ cười đùa. Chẳng có nơi nào bình yên hơn ngôi nhà của mình.</p>
        <a href="#post" class="action">Đăng thêm kỷ niệm mới ${jump}</a>
      </div>
    </div>
  </section>`
}
