// Draws the app icons from src/app/icon.svg's artwork. Run after changing the emblem: node scripts/make-icons.mjs
import sharp from 'sharp'
const art = scale => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#334239"/><g transform="translate(32 33) scale(${scale}) translate(-32 -33)"><path d="M32 8L44 26H38L50 42H40L48 52H16L24 42H14L26 26H20Z" fill="#a4c2a3"/><rect x="29" y="50" width="6" height="8" fill="#ddcfbf"/></g></svg>`
const draw = (file, size, scale) => sharp(Buffer.from(art(scale)), { density: 1200 }).resize(size, size).png().toFile(file)
await Promise.all([
  draw('public/icons/icon-192.png', 192, .95), draw('public/icons/icon-512.png', 512, .95),
  draw('public/icons/maskable-512.png', 512, .72), // Android trims these to a shape, so the tree keeps clear of the edge
  draw('src/app/apple-icon.png', 180, .85)])
