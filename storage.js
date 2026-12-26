// Persistent browser storage using IndexedDB for:
// - albums (with ownership, strict category privacy, shareMode, allowedMembers, allowPhotoReuse)
// - members (A, B, C, D + user-created profiles)
// - links (two-way connections strictly SCOPED to 'couple' | 'family' | 'friends')
// - hiddenByMember (per-viewer hide/show curation without deleting owner's story)
// - guestbook notes

const MemoryStore = (() => {
  const DB_NAME = 'so_ky_niem_db'
  const DB_VERSION = 1
  const STORES = {
    albums: 'albums',
    guestbook: 'guestbook',
    meta: 'meta',
  }

  let dbPromise = null
  const memoryFallback = {
    albums: new Map(),
    guestbook: new Map(),
    meta: new Map(),
  }

  function openDB() {
    if (dbPromise) return dbPromise
    dbPromise = new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null)
        return
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION)
        req.onupgradeneeded = () => {
          const db = req.result
          if (!db.objectStoreNames.contains(STORES.albums)) {
            db.createObjectStore(STORES.albums, { keyPath: 'id' })
          }
          if (!db.objectStoreNames.contains(STORES.guestbook)) {
            db.createObjectStore(STORES.guestbook, { keyPath: 'id' })
          }
          if (!db.objectStoreNames.contains(STORES.meta)) {
            db.createObjectStore(STORES.meta, { keyPath: 'key' })
          }
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
      } catch {
        resolve(null)
      }
    })
    return dbPromise
  }

  async function idbGetAll(storeName) {
    const db = await openDB()
    if (!db) {
      if (storeName === STORES.albums) return [...memoryFallback.albums.values()]
      if (storeName === STORES.guestbook) return [...memoryFallback.guestbook.values()]
      return []
    }
    return new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readonly')
      const req = tx.objectStore(storeName).getAll()
      req.onsuccess = () => resolve(req.result || [])
      req.onerror = () => resolve([])
    })
  }

  async function idbGet(storeName, key) {
    const db = await openDB()
    if (!db) {
      if (storeName === STORES.meta) return memoryFallback.meta.get(key) || null
      return null
    }
    return new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readonly')
      const req = tx.objectStore(storeName).get(key)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => resolve(null)
    })
  }

  async function idbPut(storeName, value) {
    const db = await openDB()
    if (!db) {
      if (storeName === STORES.albums) memoryFallback.albums.set(value.id, value)
      if (storeName === STORES.guestbook) memoryFallback.guestbook.set(value.id, value)
      if (storeName === STORES.meta) memoryFallback.meta.set(value.key, value)
      return true
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite')
      tx.objectStore(storeName).put(value)
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => reject(tx.error || new Error('Không thể lưu dữ liệu.'))
    })
  }

  async function idbDelete(storeName, key) {
    const db = await openDB()
    if (!db) {
      if (storeName === STORES.albums) memoryFallback.albums.delete(key)
      if (storeName === STORES.guestbook) memoryFallback.guestbook.delete(key)
      if (storeName === STORES.meta) memoryFallback.meta.delete(key)
      return true
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite')
      tx.objectStore(storeName).delete(key)
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => reject(tx.error || new Error('Không thể xóa dữ liệu.'))
    })
  }

  async function getMeta(key, fallback) {
    const rec = await idbGet(STORES.meta, key)
    return rec && rec.value !== undefined ? rec.value : fallback
  }

  async function setMeta(key, value) {
    await idbPut(STORES.meta, { key, value })
    return value
  }

  const SCHEMA_VERSION = 3

  async function ensureSchemaV3() {
    const version = Number(await getMeta('schemaVersion', 0))
    if (version >= SCHEMA_VERSION) return

    // Ensure Dũng (D) exists alongside any custom members
    const savedMembers = await getMeta('members', null)
    if (Array.isArray(savedMembers) && savedMembers.length) {
      const hasD = savedMembers.some((m) => m.id === 'member-d')
      if (!hasD) {
        const seedD = seedMembers.find((m) => m.id === 'member-d')
        if (seedD) {
          savedMembers.push(structuredClone(seedD))
          await setMeta('members', savedMembers)
        }
      }
    }

    // Upgrade legacy unscoped Turn 2 links to strict per-category scoped seedLinks
    const savedLinks = await getMeta('links', null)
    const hasUnscoped =
      Array.isArray(savedLinks) &&
      savedLinks.some((l) => !l || !SHARED_SCOPES.includes(l.scope))
    if (hasUnscoped || !Array.isArray(savedLinks)) {
      await setMeta('links', structuredClone(seedLinks))
    }

    // Enforce locked privacy on any stored solo albums
    const savedAlbums = await idbGetAll(STORES.albums)
    for (const album of savedAlbums) {
      if (album && album.category === 'solo') {
        if (album.shareMode !== 'private' || album.allowPhotoReuse !== false) {
          await idbPut(STORES.albums, {
            ...album,
            shareMode: 'private',
            allowedMembers: [],
            allowPhotoReuse: false,
          })
        }
      }
    }

    await setMeta('schemaVersion', SCHEMA_VERSION)
  }

  // --- Members ---
  async function getMembers() {
    await ensureSchemaV3()
    const saved = await getMeta('members', null)
    return Array.isArray(saved) && saved.length ? saved : structuredClone(seedMembers)
  }

  async function saveMembers(members) {
    return setMeta('members', members)
  }

  async function addMember({ name, role = 'Gia đình', code }) {
    const list = await getMembers()
    const cleanName = String(name || '').trim().slice(0, 40)
    if (!cleanName) throw new Error('Vui lòng nhập tên thành viên.')
    const fallbackCode = cleanName.charAt(0).toUpperCase()
    const memberCode = String(code || fallbackCode).trim().toUpperCase().slice(0, 2) || fallbackCode
    const palette = ['#ff5b36', '#1039a5', '#114b3c', '#7d112a', '#8c5a00', '#3d348b']
    const member = {
      id: 'member-' + Date.now().toString(36),
      code: memberCode,
      name: cleanName,
      role: String(role || 'Gia đình').trim().slice(0, 32),
      accent: palette[list.length % palette.length],
    }
    list.push(member)
    await saveMembers(list)
    return { member, members: list }
  }

  async function getActiveMemberId() {
    const id = await getMeta('activeMemberId', seedMembers[0].id)
    const list = await getMembers()
    return list.some((m) => m.id === id) ? id : list[0].id
  }

  async function setActiveMemberId(id) {
    return setMeta('activeMemberId', id)
  }

  // --- Scoped Two-way Links ('couple' | 'family' | 'friends') ---
  async function getLinks() {
    await ensureSchemaV3()
    const saved = await getMeta('links', null)
    if (!Array.isArray(saved)) return structuredClone(seedLinks)
    return saved.filter((l) => l && SHARED_SCOPES.includes(l.scope))
  }

  async function saveLinks(links) {
    return setMeta('links', links)
  }

  function normalizeScope(scope) {
    return SHARED_SCOPES.includes(scope) ? scope : null
  }

  function linkKey(scope, id1, id2) {
    return `${scope}-${[id1, id2].sort().join('__')}`
  }

  function areLinked(links, scope, id1, id2) {
    const cleanScope = normalizeScope(scope)
    if (!cleanScope) return false
    if (id1 === id2) return true
    return links.some(
      (l) =>
        l.scope === cleanScope &&
        l.status === 'accepted' &&
        ((l.a === id1 && l.b === id2) || (l.a === id2 && l.b === id1)),
    )
  }

  function getLinkBetween(links, scope, id1, id2) {
    const cleanScope = normalizeScope(scope)
    if (!cleanScope) return null
    return (
      links.find(
        (l) =>
          l.scope === cleanScope &&
          ((l.a === id1 && l.b === id2) || (l.a === id2 && l.b === id1)),
      ) || null
    )
  }

  async function requestLink(scope, fromId, toId) {
    const cleanScope = normalizeScope(scope)
    if (!cleanScope) throw new Error('Không thể liên kết trong ngăn Bản thân.')
    const links = await getLinks()
    const existing = getLinkBetween(links, cleanScope, fromId, toId)
    if (existing) {
      if (existing.status === 'pending' && existing.requestedBy !== fromId) {
        existing.status = 'accepted'
        await saveLinks(links)
      }
      return links
    }
    const [a, b] = [fromId, toId].sort()
    links.push({
      id: 'link-' + linkKey(cleanScope, a, b),
      scope: cleanScope,
      a,
      b,
      status: 'pending',
      requestedBy: fromId,
    })
    await saveLinks(links)
    return links
  }

  async function acceptLink(linkId) {
    const links = await getLinks()
    const target = links.find((l) => l.id === linkId)
    if (target) target.status = 'accepted'
    await saveLinks(links)
    return links
  }

  async function removeLink(linkId) {
    const links = (await getLinks()).filter((l) => l.id !== linkId)
    await saveLinks(links)
    return links
  }

  // --- Per-viewer hidden stories ---
  async function getHiddenMap() {
    const saved = await getMeta('hiddenByMember', null)
    return saved && typeof saved === 'object' ? saved : {}
  }

  async function setAlbumHiddenForMember(memberId, albumId, hidden) {
    const map = await getHiddenMap()
    const set = new Set(Array.isArray(map[memberId]) ? map[memberId] : [])
    if (hidden) set.add(albumId)
    else set.delete(albumId)
    map[memberId] = [...set]
    await setMeta('hiddenByMember', map)
    return map
  }

  // --- Strict Per-Category Permission Helpers ---
  function canMemberAccessAlbum(album, viewerId, links) {
    if (!album) return false
    const ownerId = album.ownerId || seedMembers[0].id
    // 1. Owner always sees their own story
    if (ownerId === viewerId) return true
    // 2. 'solo' (Bản thân) is ALWAYS strictly private to owner only
    if (album.category === 'solo') return false
    // 3. Explicit owner privacy check
    const mode = album.shareMode || 'linked'
    if (mode === 'private') return false
    // 4. Must be linked strictly inside the EXACT SAME category/scope
    if (!SHARED_SCOPES.includes(album.category)) return false
    if (!areLinked(links, album.category, ownerId, viewerId)) return false
    // 5. Sharing mode check
    if (mode === 'linked') return true
    if (mode === 'selected') {
      const allowed = Array.isArray(album.allowedMembers) ? album.allowedMembers : []
      return allowed.includes(viewerId)
    }
    return false
  }

  function isAlbumHiddenForMember(albumId, viewerId, hiddenMap) {
    const list = hiddenMap?.[viewerId]
    return Array.isArray(list) && list.includes(albumId)
  }

  // --- Albums ---
  async function getDeletedSeedIds() {
    const rec = await getMeta('deletedSeeds', [])
    return Array.isArray(rec) ? rec : []
  }

  async function getAllAlbums() {
    await ensureSchemaV3()
    const saved = await idbGetAll(STORES.albums)
    const deleted = new Set(await getDeletedSeedIds())
    const savedMap = new Map(saved.map((item) => [item.id, item]))

    const mergedSeeds = seedAlbums
      .filter((s) => !deleted.has(s.id))
      .map((s) => {
        const override = savedMap.get(s.id)
        if (!override) return structuredClone(s)
        savedMap.delete(s.id)
        const category = override.category || s.category
        const isSolo = category === 'solo'
        return {
          ...structuredClone(s),
          ...override,
          category,
          ownerId: override.ownerId || s.ownerId,
          shareMode: isSolo ? 'private' : override.shareMode || s.shareMode || 'linked',
          allowedMembers: isSolo
            ? []
            : Array.isArray(override.allowedMembers)
              ? override.allowedMembers
              : s.allowedMembers || [],
          allowPhotoReuse: isSolo
            ? false
            : typeof override.allowPhotoReuse === 'boolean'
              ? override.allowPhotoReuse
              : s.allowPhotoReuse !== false,
          isSeed: true,
        }
      })

    const customAlbums = [...savedMap.values()]
      .map((a) => {
        const isSolo = a.category === 'solo'
        return {
          ...a,
          ownerId: a.ownerId || seedMembers[0].id,
          shareMode: isSolo ? 'private' : a.shareMode || 'linked',
          allowedMembers: isSolo
            ? []
            : Array.isArray(a.allowedMembers)
              ? a.allowedMembers
              : [],
          allowPhotoReuse: isSolo ? false : a.allowPhotoReuse !== false,
        }
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))

    return [...customAlbums, ...mergedSeeds]
  }

  async function saveAlbum(album) {
    const isSolo = album.category === 'solo'
    const clean = {
      ...album,
      ownerId: album.ownerId || seedMembers[0].id,
      shareMode: isSolo ? 'private' : album.shareMode || 'linked',
      allowedMembers: isSolo
        ? []
        : Array.isArray(album.allowedMembers)
          ? album.allowedMembers
          : [],
      allowPhotoReuse: isSolo ? false : album.allowPhotoReuse !== false,
      updatedAt: Date.now(),
      createdAt: album.createdAt || Date.now(),
    }
    await idbPut(STORES.albums, clean)
    return clean
  }

  async function deleteAlbum(id) {
    const isSeed = seedAlbums.some((s) => s.id === id)
    await idbDelete(STORES.albums, id)
    if (isSeed) {
      const deleted = await getDeletedSeedIds()
      if (!deleted.includes(id)) {
        deleted.push(id)
        await setMeta('deletedSeeds', deleted)
      }
    }
    return true
  }

  async function restoreSeedAlbums() {
    await setMeta('deletedSeeds', [])
  }

  async function addPhotosToAlbum(albumId, newPhotos) {
    const all = await getAllAlbums()
    const target = all.find((a) => a.id === albumId)
    if (!target) throw new Error('Không tìm thấy album.')
    const gallery = Array.isArray(target.gallery) ? [...target.gallery] : []
    gallery.push(...newPhotos)
    const updated = { ...target, gallery }
    if (!updated.cover && newPhotos[0]?.src) updated.cover = newPhotos[0].src
    return saveAlbum(updated)
  }

  async function removePhotoFromAlbum(albumId, photoIndex) {
    const all = await getAllAlbums()
    const target = all.find((a) => a.id === albumId)
    if (!target) throw new Error('Không tìm thấy album.')
    const gallery = Array.isArray(target.gallery) ? [...target.gallery] : []
    if (gallery.length <= 1) {
      throw new Error('Mỗi album cần giữ ít nhất 1 bức ảnh.')
    }
    const [removed] = gallery.splice(photoIndex, 1)
    let cover = target.cover
    if (removed && cover === removed.src) {
      cover = gallery[0].src
    }
    return saveAlbum({ ...target, gallery, cover })
  }

  // --- Guestbook ---
  async function getGuestbook() {
    const saved = await idbGetAll(STORES.guestbook)
    const all = saved.length ? saved : seedGuestbook.map((item) => ({ ...item }))
    return all.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  }

  async function ensureGuestbookSeeded() {
    const saved = await idbGetAll(STORES.guestbook)
    if (!saved.length) {
      for (const note of seedGuestbook) {
        await idbPut(STORES.guestbook, note)
      }
    }
  }

  async function addNote(note) {
    await ensureGuestbookSeeded()
    const entry = {
      id: 'note-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      sender: String(note.sender || 'Ẩn danh').trim().slice(0, 70),
      relation: String(note.relation || 'Gia đình').trim().slice(0, 50),
      message: String(note.message || '').trim().slice(0, 850),
      stamp: Number(note.stamp || 0),
      dateLabel: formatVietnameseDate(new Date()),
      createdAt: Date.now(),
    }
    await idbPut(STORES.guestbook, entry)
    return entry
  }

  async function deleteNote(id) {
    await ensureGuestbookSeeded()
    return idbDelete(STORES.guestbook, id)
  }

  // --- Per-member visual themes & custom appearance/media ---
  async function getThemesMap() {
    const saved = await getMeta('themesByMember', null)
    return saved && typeof saved === 'object' ? saved : {}
  }

  async function setMemberTheme(memberId, themeId) {
    const map = await getThemesMap()
    map[memberId] = String(themeId || 'poster')
    await setMeta('themesByMember', map)
    return map
  }

  async function getMemberPrefsMap() {
    const saved = await getMeta('memberPrefs', null)
    return saved && typeof saved === 'object' ? saved : {}
  }

  async function setMemberPrefs(memberId, patch) {
    const map = await getMemberPrefsMap()
    const current = map[memberId] && typeof map[memberId] === 'object' ? map[memberId] : {}
    map[memberId] = { ...current, ...patch }
    await setMeta('memberPrefs', map)
    return map
  }

  async function getMemberAudio(memberId) {
    return getMeta('audio_' + memberId, null)
  }

  async function setMemberAudio(memberId, audioRec) {
    await setMeta('audio_' + memberId, audioRec)
    return audioRec
  }

  async function clearMemberAudio(memberId) {
    return idbDelete(STORES.meta, 'audio_' + memberId)
  }

  async function getMemberBg(memberId) {
    return getMeta('bg_' + memberId, null)
  }

  async function setMemberBg(memberId, dataUrl) {
    await setMeta('bg_' + memberId, dataUrl)
    return dataUrl
  }

  async function clearMemberBg(memberId) {
    return idbDelete(STORES.meta, 'bg_' + memberId)
  }

  // --- Backup ---
  async function exportBackup() {
    const albums = await idbGetAll(STORES.albums)
    const guestbook = await idbGetAll(STORES.guestbook)
    const deletedSeeds = await getDeletedSeedIds()
    const members = await getMembers()
    const links = await getLinks()
    const hiddenByMember = await getHiddenMap()
    const themesByMember = await getThemesMap()
    const memberPrefs = await getMemberPrefsMap()
    return JSON.stringify(
      {
        version: 4,
        exportedAt: new Date().toISOString(),
        albums,
        guestbook,
        deletedSeeds,
        members,
        links,
        hiddenByMember,
        themesByMember,
        memberPrefs,
      },
      null,
      2,
    )
  }

  async function importBackup(jsonText) {
    const data = JSON.parse(jsonText)
    if (!data || typeof data !== 'object') {
      throw new Error('Tệp sao lưu không hợp lệ.')
    }
    if (Array.isArray(data.albums)) {
      for (const album of data.albums) {
        if (album?.id && album?.title) {
          const isSolo = album.category === 'solo'
          await idbPut(STORES.albums, {
            ...album,
            shareMode: isSolo ? 'private' : album.shareMode || 'linked',
            allowedMembers: isSolo ? [] : Array.isArray(album.allowedMembers) ? album.allowedMembers : [],
            allowPhotoReuse: isSolo ? false : album.allowPhotoReuse !== false,
          })
        }
      }
    }
    if (Array.isArray(data.guestbook)) {
      for (const note of data.guestbook) {
        if (note?.id && note?.message) await idbPut(STORES.guestbook, note)
      }
    }
    if (Array.isArray(data.deletedSeeds)) await setMeta('deletedSeeds', data.deletedSeeds)
    if (Array.isArray(data.members) && data.members.length) await saveMembers(data.members)
    if (Array.isArray(data.links)) {
      const validLinks = data.links.filter((l) => l && SHARED_SCOPES.includes(l.scope))
      await saveLinks(validLinks)
    }
    if (data.hiddenByMember && typeof data.hiddenByMember === 'object') {
      await setMeta('hiddenByMember', data.hiddenByMember)
    }
    if (data.themesByMember && typeof data.themesByMember === 'object') {
      await setMeta('themesByMember', data.themesByMember)
    }
    if (data.memberPrefs && typeof data.memberPrefs === 'object') {
      await setMeta('memberPrefs', data.memberPrefs)
    }
    await setMeta('schemaVersion', SCHEMA_VERSION)
    return true
  }

  function compressImage(file, maxWidth = 1440, quality = 0.84) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Vui lòng chọn tệp hình ảnh hợp lệ.'))
        return
      }
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'))
      reader.onload = () => {
        const image = new Image()
        image.onerror = () => reject(new Error('Ảnh bị lỗi hoặc không được hỗ trợ.'))
        image.onload = () => {
          const scale = image.width > maxWidth ? maxWidth / image.width : 1
          const width = Math.max(1, Math.round(image.width * scale))
          const height = Math.max(1, Math.round(image.height * scale))
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx.drawImage(image, 0, 0, width, height)
          const dataUrl = canvas.toDataURL('image/jpeg', quality)
          resolve({ src: dataUrl, width, height })
        }
        image.src = reader.result
      }
      reader.readAsDataURL(file)
    })
  }

  function slugify(text) {
    return (
      String(text || 'ky-niem')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'ky-niem'
    )
  }

  function formatVietnameseDate(input) {
    const d = input instanceof Date ? input : new Date(input)
    if (Number.isNaN(d.getTime())) return String(input || '')
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const yyyy = d.getFullYear()
    return `${dd}/${mm}/${yyyy}`
  }

  return {
    getMembers,
    saveMembers,
    addMember,
    getActiveMemberId,
    setActiveMemberId,
    getLinks,
    saveLinks,
    areLinked,
    getLinkBetween,
    requestLink,
    acceptLink,
    removeLink,
    getHiddenMap,
    setAlbumHiddenForMember,
    getThemesMap,
    setMemberTheme,
    getMemberPrefsMap,
    setMemberPrefs,
    getMemberAudio,
    setMemberAudio,
    clearMemberAudio,
    getMemberBg,
    setMemberBg,
    clearMemberBg,
    canMemberAccessAlbum,
    isAlbumHiddenForMember,
    getAllAlbums,
    saveAlbum,
    deleteAlbum,
    restoreSeedAlbums,
    addPhotosToAlbum,
    removePhotoFromAlbum,
    getGuestbook,
    addNote,
    deleteNote,
    exportBackup,
    importBackup,
    compressImage,
    slugify,
    formatVietnameseDate,
  }
})()
