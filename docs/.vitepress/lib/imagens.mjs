// Versões WebP responsivas da arte do livro, geradas no build e no dev a partir
// dos .jpg/.png originais. Ninguém precisa rodar comando nem versionar as cópias:
// arte nova em docs/static/midia ou docs/public/midia entra sozinha.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { DOCS } from './conteudo.mjs'

export const LARGURAS = [480, 960]
export const DESTINO = path.join(DOCS, 'public/midia/web')
const ORIGENS = ['static/midia', 'public/midia']
const RECEITA = 'webp-q78' // muda o hash quando a qualidade mudar

/**
 * Gera o que falta em `destino` e devolve um Map: caminho do original relativo a
 * docs/ -> { src, srcset, width, height }, com URLs absolutas sem o `base`.
 */
export async function prepararImagens({ docs = DOCS, destino = DESTINO, larguras = LARGURAS } = {}) {
  fs.mkdirSync(destino, { recursive: true })
  const mapa = new Map()
  const atuais = new Set()

  for (const dir of ORIGENS) {
    const pasta = path.join(docs, dir)
    if (!fs.existsSync(pasta)) continue
    for (const arq of fs.readdirSync(pasta).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()) {
      const bytes = fs.readFileSync(path.join(pasta, arq))
      const hash = createHash('sha256').update(RECEITA).update(bytes).digest('hex').slice(0, 8)
      const { width, height } = await sharp(bytes).metadata()
      // Arte menor que a menor largura sai no tamanho original, sem ampliar.
      const cabem = larguras.filter((l) => l <= width)
      const versoes = []
      for (const l of cabem.length ? cabem : [width]) {
        const nome = `${path.parse(arq).name}-${hash}-${l}.webp`
        const alvo = path.join(destino, nome)
        atuais.add(nome)
        if (!fs.existsSync(alvo)) {
          // Grava ao lado e renomeia: um build interrompido não deixa imagem pela metade.
          const tmp = `${alvo}.${process.pid}.tmp`
          await sharp(bytes).resize({ width: l }).webp({ quality: 78 }).toFile(tmp)
          fs.renameSync(tmp, alvo)
        }
        versoes.push({ url: `/midia/web/${nome}`, l })
      }
      mapa.set(`${dir}/${arq}`, {
        src: versoes[versoes.length - 1].url,
        srcset: versoes.map((v) => `${v.url} ${v.l}w`).join(', '),
        width,
        height
      })
    }
  }

  for (const f of fs.readdirSync(destino)) {
    if (f.endsWith('.webp') && !atuais.has(f)) fs.rmSync(path.join(destino, f), { force: true })
  }
  return mapa
}

/** Troca `![alt](./static/midia/x.jpg)` pela versão responsiva com carregamento tardio. */
export function imagensResponsivas(md, mapa, sizes) {
  const padrao = md.renderer.rules.image
  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const img = mapa.get(path.posix.normalize(decodeURI(token.attrGet('src') || '')))
    if (img) {
      for (const [k, v] of Object.entries({ ...img, sizes, loading: 'lazy', decoding: 'async' })) {
        token.attrSet(k, String(v))
      }
    }
    return padrao(tokens, idx, options, env, self)
  }
}
