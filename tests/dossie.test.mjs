import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const tema = (nome) => readFileSync(new URL(`../docs/.vitepress/theme/${nome}`, import.meta.url), 'utf8')
const dossie = tema('componentes/DossieGrid.vue')
const estilo = tema('estilo.css')

const cores = (seletor) => Object.fromEntries(
  [...estilo.split(`\n${seletor} {`)[1].split('\n}')[0].matchAll(/--cds-([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]),
)
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mistura = (a, b, parte) => a.map((v, i) => v * parte + b[i] * (1 - parte))
const luz = (cor) => cor
  .map((v) => v / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((soma, v, i) => soma + v * [0.2126, 0.7152, 0.0722][i], 0)
const contraste = (a, b) => {
  const [claro, escuro] = [luz(a), luz(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (escuro + 0.05)
}

test('selo de estado do dossiê tem contraste de 4,5:1 nos dois temas', () => {
  const claro = cores(':root')
  const [, texto, fundo] = dossie.match(/--tom-texto, var\(--tom\)\) (\d+)%[^;]*; background: color-mix\(in srgb, var\(--tom\) (\d+)%/)
  for (const [nome, cor] of Object.entries({ claro, escuro: { ...claro, ...cores('.dark') } })) {
    const estados = [...dossie.matchAll(/\.estado\.(\w+) \{ --tom: var\(--cds-([\w-]+)\);(?: --tom-texto: var\(--cds-([\w-]+)\);)? \}/g)]
    assert.equal(estados.length, 4)
    for (const [, estado, tom, tomTexto = tom] of estados) {
      const letra = mistura(rgb(cor[tomTexto]), rgb(cor.cinza), texto / 100)
      const chapa = mistura(rgb(cor[tom]), rgb(cor.escoria), fundo / 100)
      assert.ok(contraste(letra, chapa) >= 4.5, `${nome}/${estado}: ${contraste(letra, chapa).toFixed(2)}`)
    }
  }
})

test('o nome do botão do dossiê é o próprio texto visível', () => {
  const botao = dossie.match(/<button\s+v-for="p in PERSONAGENS"[\s\S]*?>/)[0]
  assert.ok(!botao.includes('aria-label'))
  assert.ok(botao.includes('aria-haspopup="dialog"'))
})
