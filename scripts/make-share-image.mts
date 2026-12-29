// Draws the picture shown when a link to the site is shared, from the site's own woodland scene and logo.
// Run after changing either: npx tsx scripts/make-share-image.mts
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import { LogoMark, Woodland } from '../src/components/brand'
const font = (name: string, f: string) => `@font-face{font-family:${name};font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${f}`).toString('base64')})}`
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } })
await p.setContent(`<style>${font('Bitter', 'bitter/files/bitter-latin-wght-normal.woff2')}${font('Nunito', 'nunito-sans/files/nunito-sans-latin-wght-normal.woff2')}
body{margin:0;color:#334239}body>svg{position:absolute;inset:0;width:1200px;height:630px}main{position:absolute;left:72px;top:56px}h1{font:800 88px/1 Bitter;margin:20px 0 16px}p{font:500 38px/1.2 Bitter;margin:0}p+p{font:700 28px/1.3 Nunito;margin-top:14px}</style>
${html(h(Woodland))}<main>${html(h(LogoMark, { size: 104 }))}<h1>Forest Wildlings</h1><p>Explore. Learn. Serve. Grow.</p><p>Outdoor groups for children ages 2 to 18</p></main>`)
await p.evaluate(() => document.fonts.ready)
await p.screenshot({ path: 'src/app/opengraph-image.png' }); await b.close()
