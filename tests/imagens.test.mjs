import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import sharp from 'sharp'
import { DOCS } from '../docs/.vitepress/lib/conteudo.mjs'
import { imagensResponsivas, prepararImagens } from '../docs/.vitepress/lib/imagens.mjs'

const jpg = (width, height, cor) =>
  sharp({ create: { width, height, channels: 3, background: cor } }).jpeg().toBuffer()

async function livro(t) {
  const docs = mkdtempSync(path.join(tmpdir(), 'canto-'))
  t.after(() => rmSync(docs, { recursive: true, force: true }))
  mkdirSync(path.join(docs, 'static/midia'), { recursive: true })
  writeFileSync(path.join(docs, 'static/midia/elara.jpg'), await jpg(1024, 512, '#a33'))
  return { docs, destino: path.join(docs, 'web') }
}

test('prepararImagens gera as larguras que cabem e reaproveita as prontas', async (t) => {
  const { docs, destino } = await livro(t)
  const img = (await prepararImagens({ docs, destino })).get('static/midia/elara.jpg')
  assert.equal(img.width, 1024)
  assert.equal(img.height, 512)
  assert.match(img.srcset, /^\/midia\/web\/elara-\w{8}-480\.webp 480w, \/midia\/web\/elara-\w{8}-960\.webp 960w$/)
  assert.match(img.src, /-960\.webp$/)
  const [arq] = readdirSync(destino)
  const antes = statSync(path.join(destino, arq)).mtimeMs
  await prepararImagens({ docs, destino })
  assert.equal(statSync(path.join(destino, arq)).mtimeMs, antes)
})

test('arte trocada gera URL nova e apaga a versão velha; arte pequena não é ampliada', async (t) => {
  const { docs, destino } = await livro(t)
  const velha = (await prepararImagens({ docs, destino })).get('static/midia/elara.jpg').src
  writeFileSync(path.join(docs, 'static/midia/elara.jpg'), await jpg(300, 300, '#3a3'))
  const nova = (await prepararImagens({ docs, destino })).get('static/midia/elara.jpg')
  assert.notEqual(nova.src, velha)
  assert.match(nova.srcset, /-300\.webp 300w$/)
  assert.deepEqual(readdirSync(destino), [path.basename(nova.src)])
})

test('imagem do Markdown vira responsiva; endereço de fora fica como está', () => {
  const md = { renderer: { rules: { image: (tokens, idx) => tokens[idx].attrs } } }
  const img = { src: '/midia/web/e-960.webp', srcset: '/midia/web/e-960.webp 960w', width: 10, height: 5 }
  imagensResponsivas(md, new Map([['static/midia/e.jpg', img]]), '100vw')
  const token = (src) => ({
    attrs: { src },
    attrGet(k) { return this.attrs[k] },
    attrSet(k, v) { this.attrs[k] = v }
  })
  const dentro = md.renderer.rules.image([token('./static/midia/e.jpg')], 0)
  assert.equal(dentro.src, img.src)
  assert.equal(dentro.loading, 'lazy')
  assert.equal(dentro.width, '10')
  assert.deepEqual(md.renderer.rules.image([token('https://x.dev/e.jpg')], 0), { src: 'https://x.dev/e.jpg' })
})

test('toda arte citada pelos dossiês e pelo atlas existe em docs/public/midia', () => {
  for (const f of ['personagens.js', 'atlas.js']) {
    const src = readFileSync(path.join(DOCS, '.vitepress/theme/dados', f), 'utf8')
    const nomes = [...src.matchAll(/\bimg:\s*'([^']+)'/g)].map((m) => m[1])
    assert.ok(nomes.length > 0, f)
    for (const n of nomes) assert.ok(existsSync(path.join(DOCS, 'public/midia', `${n}.jpg`)), `${f}: ${n}`)
  }
})
