import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import {
  ARCOS,
  DOCS,
  lerCapitulos,
  lerFrontmatter,
  reflexoesPorCapitulo
} from '../docs/.vitepress/lib/conteudo.mjs'

async function carregarModulo(rel) {
  const src = readFileSync(new URL(rel, import.meta.url), 'utf8')
  return import(`data:text/javascript,${encodeURIComponent(src)}`)
}

test('lerFrontmatter separa metadados e corpo, inclusive com CRLF', () => {
  assert.deepEqual(lerFrontmatter('# Título\n\nCorpo'), {
    fm: {},
    corpo: '# Título\n\nCorpo'
  })
  const { fm, corpo } = lerFrontmatter(
    '---\r\ntitle: O Canto\r\npersonagens: Elara, Jaxon\r\n---\r\n\r\nTexto.\r\n'
  )
  assert.equal(fm.title, 'O Canto')
  assert.equal(fm.personagens, 'Elara, Jaxon')
  assert.equal(corpo, '\r\nTexto.\r\n')
})

test('reflexões duplicadas usam sempre a variante canônica', () => {
  const mapa = reflexoesPorCapitulo()
  for (const n of [48, 49]) {
    const arquivo = mapa.get(n)
    assert.ok(arquivo, `capítulo ${n} sem reflexão`)
    assert.equal(path.basename(arquivo), `reflexao-capitulo-${n}.md`)
    assert.ok(existsSync(arquivo))
  }
})

test('capítulos têm metadados consistentes e reflexão existente', () => {
  const capitulos = lerCapitulos()
  assert.ok(capitulos.length > 0)
  const links = new Set()
  const arcosValidos = new Set(ARCOS.map((a) => a.id))
  for (let i = 0; i < capitulos.length; i++) {
    const c = capitulos[i]
    assert.ok(Number.isInteger(c.n) && c.n > 0)
    if (i > 0) assert.ok(c.n > capitulos[i - 1].n, `ordem quebrada em ${c.n}`)
    assert.ok(c.titulo && !/^Cap[íi]tulo\s+\d+$/i.test(c.titulo))
    assert.match(c.link, /^\/public\/capitulos\/capitulo-\d+$/)
    assert.ok(links.add(c.link), `link duplicado: ${c.link}`)
    assert.ok(c.palavras > 0)
    assert.ok(c.trecho.length > 0)
    assert.ok(arcosValidos.has(c.arco), `arco inválido no capítulo ${c.n}`)
    assert.ok(c.reflexao, `capítulo ${c.n} sem reflexão`)
    const arquivo = path.join(DOCS, c.reflexao.slice(1) + '.md')
    assert.ok(existsSync(arquivo), `reflexão ausente: ${arquivo}`)
  }
})

test('todo capítulo cai em exatamente uma camada do Atlas', async () => {
  const { CAMADAS, ORDEM_MATCH, capitulosPorCamada } = await carregarModulo(
    '../docs/.vitepress/theme/dados/atlas.js'
  )
  const capitulos = lerCapitulos()
  const ids = new Set(CAMADAS.map((c) => c.id))
  for (const id of ORDEM_MATCH) assert.ok(ids.has(id), `camada desconhecida: ${id}`)
  const porCamada = capitulosPorCamada(capitulos)
  const numeros = Object.values(porCamada).flat()
  assert.equal(numeros.length, capitulos.length, 'há capítulo fora de todas as camadas')
  assert.equal(new Set(numeros).size, capitulos.length, 'capítulo em mais de uma camada')
})
