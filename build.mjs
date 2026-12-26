import { copyFile, mkdir, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'

const root = process.cwd()
const distDir = join(root, 'dist')

await rm(distDir, { recursive: true, force: true })
await mkdir(distDir, { recursive: true })

const entries = await readdir(root)
const staticFiles = entries.filter((name) =>
  /^(?:index\.html|mark\.svg|[\w-]+\.(?:css|js))$/.test(name),
)

await Promise.all(staticFiles.map((file) => copyFile(join(root, file), join(distDir, file))))

const srcImgDir = join(root, 'src', 'assets', 'images')
let copiedImages = 0
try {
  const images = await readdir(srcImgDir)
  const validImages = images.filter((name) => /^[\w-]+\.(?:webp|jpg|jpeg|png)$/i.test(name))
  if (validImages.length) {
    const destImgDir = join(distDir, 'src', 'assets', 'images')
    await mkdir(destImgDir, { recursive: true })
    await Promise.all(validImages.map((img) => copyFile(join(srcImgDir, img), join(destImgDir, img))))
    copiedImages = validImages.length
  }
} catch {
  // No local generated images directory
}

console.log(`Built static site to dist/ (${staticFiles.length} root files, ${copiedImages} images)`)
