import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vitepress'
import { lerCapitulos, lerFrontmatter, DOCS, ARCOS, arcoDe } from './lib/conteudo.mjs'
import { ROMANOS } from './lib/arcos.mjs'
import { imagensResponsivas, prepararImagens } from './lib/imagens.mjs'

// URL pública de produção (project Pages). Canonical, og:url e sitemap usam
// sempre esta base + a forma ".html" das páginas, que é a dos arquivos
// gerados e dos links do tema.
const SITE = 'https://juninmd.github.io/o-canto-de-silicio/'
const OG_IMAGE = `${SITE}midia/nova_aether.jpg`
const DESCRICAO_SITE =
  'Um thriller sci-fi/fantasia pós-apocalíptico onde Elara busca reacender o mundo à sombra de deuses-máquina.'

// Sidebar, navegação e prev/next são gerados a partir do frontmatter dos
// capítulos: publicar o capítulo N+1 não exige mais editar este arquivo.
const capitulos = lerCapitulos()
const ultimo = capitulos[capitulos.length - 1]
const porLink = new Map()
capitulos.forEach((c) => {
  porLink.set(`public/capitulos/capitulo-${c.n}.md`, { tipo: 'cap', c })
  if (c.reflexao) porLink.set(`${c.reflexao.slice(1)}.md`, { tipo: 'ref', c })
})
const comReflexao = capitulos.filter((c) => c.reflexao)

// Páginas fora do índice: o relatório interno de revisão e reflexões órfãs
// (arquivos em docs/reflexoes/ que nenhum capítulo referencia, ex. as
// variantes duplicadas dos capítulos 48 e 49). Continuam acessíveis por URL
// direta, mas com noindex e fora do sitemap.
const semIndice = new Set(['REVISÃO.md'])
for (const f of fs.readdirSync(path.join(DOCS, 'reflexoes'))) {
  if (f.endsWith('.md') && !porLink.has(`reflexoes/${f}`)) semIndice.add(`reflexoes/${f}`)
}

const imagens = await prepararImagens()

const cortar = (texto, limite = 170) => {
  const t = texto.replace(/\s+/g, ' ').trim()
  return t.length > limite ? `${t.slice(0, t.lastIndexOf(' ', limite))}…` : t
}

// Primeira prosa útil do arquivo, para gerar description única no build sem
// editar centenas de arquivos de conteúdo.
function prosaDoArquivo(relativePath) {
  try {
    const { corpo } = lerFrontmatter(fs.readFileSync(path.join(DOCS, relativePath), 'utf8'))
    const linhas = corpo
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:[-*]\s+)?/, '').replace(/\*\*/g, '').trim())
      .filter((l) => l && !l.startsWith('#') && !l.startsWith('![') && !l.startsWith('<'))
    return cortar(linhas.join(' '), 240)
  } catch {
    return ''
  }
}

const urlCanonica = (relativePath) =>
  SITE + encodeURI(relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html'))

const nomeArco = (a) => `Arco ${ROMANOS[a.id] || a.id} · ${a.nome}`
const arcosUsados = ARCOS.filter((a) => capitulos.some((c) => c.arco === a.id))

const sidebar = [
  {
    text: 'Leitura',
    items: [
      { text: 'Início', link: '/' },
      { text: 'Índice de Capítulos', link: '/capitulos' },
      { text: 'Mapa da Descida', link: '/#mapa' },
      { text: `Último lançado · Cap. ${ultimo.n}`, link: ultimo.link }
    ]
  },
  ...arcosUsados.map((a) => ({
    text: nomeArco(a),
    collapsed: a.id !== arcoDe(ultimo.n).id,
    items: capitulos
      .filter((c) => c.arco === a.id)
      .map((c) => ({ text: `${c.n}. ${c.titulo}`, link: c.link }))
  })),
  {
    text: 'Reflexões',
    collapsed: true,
    items: arcosUsados.map((a) => ({
      text: nomeArco(a),
      collapsed: true,
      items: comReflexao
        .filter((c) => c.arco === a.id)
        .map((c) => ({ text: `Reflexão: Capítulo ${c.n}`, link: c.reflexao }))
    }))
  },
  {
    text: 'Universo',
    items: [
      { text: 'Dossiês · Personagens', link: '/personagens' },
      { text: 'Atlas · Sobre o Universo', link: '/sobre' }
    ]
  }
]

const vizinho = (c, txt) => (c ? { text: txt(c), link: c.link } : false)

export default defineConfig({
  // No GitHub Pages o site vive num subcaminho; a imagem Docker serve na raiz e define SITE_BASE=/.
  base: process.env.SITE_BASE || '/o-canto-de-silicio/',
  lang: 'pt-BR',
  title: 'O Canto de Silício',
  description: DESCRICAO_SITE,
  // Sem publicDir customizado: o VitePress copia docs/public/ para a raiz do
  // dist (midia/ usada pelo tema e robots.txt). docs/static/ só entra via
  // import relativo nos .md. As cópias cruas dos capítulos que essa cópia
  // gera em dist/capitulos/*.md são removidas no buildEnd abaixo.
  appearance: 'dark',

  markdown: {
    config: (md) => imagensResponsivas(md, imagens, '(min-width: 768px) 688px, calc(100vw - 48px)')
  },

  sitemap: {
    hostname: SITE,
    transformItems(items) {
      const excluidas = new Set(
        [...semIndice].map((p) => p.replace(/\.md$/, '.html'))
      )
      return items
        .filter((item) => !excluidas.has(decodeURI(item.url)))
        .map((item) => ({
          ...item,
          priority:
            item.url === ''
              ? 1.0
              : item.url === 'capitulos.html'
                ? 0.9
                : item.url.startsWith('public/capitulos/')
                  ? 0.8
                  : item.url.startsWith('reflexoes/')
                    ? 0.5
                    : 0.7
        }))
    }
  },
  head: [
    ['meta', { name: 'theme-color', content: '#0c0b10' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@500;700;900&family=Big+Shoulders+Stencil+Display:wght@800;900&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&family=IBM+Plex+Mono:wght@400;500&display=swap'
    }]
  ],

  // Description única por página, gerada do conteúdo quando o frontmatter
  // não traz uma (capítulos e reflexões não trazem), para não editar
  // centenas de arquivos nem repetir a description do site em tudo.
  // prev/next explícitos: capítulo ↔ capítulo e reflexão ↔ reflexão.
  transformPageData(pageData) {
    const alvo = porLink.get(pageData.relativePath)
    if (!pageData.frontmatter.description) {
      if (alvo?.tipo === 'cap') {
        pageData.description = cortar(
          `Capítulo ${alvo.c.n}: ${alvo.c.titulo} — ${alvo.c.trecho}`
        )
      } else if (alvo?.tipo === 'ref') {
        pageData.description = cortar(
          `Reflexão do Capítulo ${alvo.c.n}: ${alvo.c.titulo} — ${prosaDoArquivo(pageData.relativePath)}`
        )
      } else if (pageData.relativePath === 'personagens.md') {
        pageData.description =
          'Dossiês dos personagens de O Canto de Silício: Elara, Jaxon, Dr. Vex, Malakar e as demais fichas de campo de Nova Aether.'
      } else if (pageData.relativePath === 'sobre.md') {
        pageData.description =
          'Atlas de Nova Aether, o universo de O Canto de Silício: a Estação Orbital Éden, a IA Mãe, os implantes NeuroLink e os Fantasmas.'
      } else if (pageData.relativePath !== 'index.md') {
        pageData.description = prosaDoArquivo(pageData.relativePath) || DESCRICAO_SITE
      }
    }
    if (!alvo) return
    const { tipo, c } = alvo
    if (tipo === 'cap') {
      const i = capitulos.indexOf(c)
      pageData.frontmatter.prev ??= vizinho(capitulos[i - 1], (x) => `Cap. ${x.n} · ${x.titulo}`)
      pageData.frontmatter.next ??= vizinho(capitulos[i + 1], (x) => `Cap. ${x.n} · ${x.titulo}`)
    } else {
      const i = comReflexao.indexOf(c)
      const ref = (x) => x && { text: `Reflexão: Capítulo ${x.n}`, link: x.reflexao }
      pageData.frontmatter.prev ??= ref(comReflexao[i - 1]) || false
      pageData.frontmatter.next ??= ref(comReflexao[i + 1]) || false
    }
  },

  // Canonical + Open Graph/Twitter + structured data por página, sempre na
  // mesma forma de URL do sitemap.
  transformHead({ pageData, siteData }) {
    const canonical = urlCanonica(pageData.relativePath)
    const alvo = porLink.get(pageData.relativePath)
    const descricao = pageData.description || DESCRICAO_SITE
    const titulo =
      alvo?.tipo === 'cap'
        ? `Capítulo ${alvo.c.n}: ${alvo.c.titulo} | O Canto de Silício`
        : alvo?.tipo === 'ref'
          ? `Reflexão do Capítulo ${alvo.c.n}: ${alvo.c.titulo} | O Canto de Silício`
          : pageData.relativePath === 'index.md'
            ? 'O Canto de Silício'
            : `${pageData.title} | O Canto de Silício`
    const head = [
      ['link', { rel: 'icon', type: 'image/svg+xml', href: `${siteData.base}logo.svg` }],
      ['link', { rel: 'canonical', href: canonical }],
      ['meta', { property: 'og:site_name', content: 'O Canto de Silício' }],
      ['meta', { property: 'og:locale', content: 'pt_BR' }],
      [
        'meta',
        {
          property: 'og:type',
          content:
            pageData.relativePath === 'index.md' ? 'book' : alvo ? 'article' : 'website'
        }
      ],
      ['meta', { property: 'og:title', content: titulo }],
      ['meta', { property: 'og:description', content: descricao }],
      ['meta', { property: 'og:url', content: canonical }],
      ['meta', { property: 'og:image', content: OG_IMAGE }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
      ['meta', { name: 'twitter:title', content: titulo }],
      ['meta', { name: 'twitter:description', content: descricao }],
      ['meta', { name: 'twitter:image', content: OG_IMAGE }]
    ]
    if (semIndice.has(pageData.relativePath)) {
      head.push(['meta', { name: 'robots', content: 'noindex, follow' }])
    }
    if (pageData.relativePath === 'index.md') {
      head.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Book',
          name: 'O Canto de Silício',
          url: SITE,
          image: OG_IMAGE,
          inLanguage: 'pt-BR',
          genre: ['Ficção científica', 'Fantasia pós-apocalíptica'],
          description: DESCRICAO_SITE
        })
      ])
    } else if (alvo?.tipo === 'cap') {
      head.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Chapter',
          name: `Capítulo ${alvo.c.n}: ${alvo.c.titulo}`,
          position: alvo.c.n,
          url: canonical,
          inLanguage: 'pt-BR',
          description: descricao,
          isPartOf: { '@type': 'Book', name: 'O Canto de Silício', url: SITE }
        })
      ])
    }
    return head
  },

  // Os capítulos vivem em docs/public/capitulos/ (páginas do VitePress), mas
  // docs/public/ também é copiado cru para o dist, o que publicava os .md em
  // /capitulos/capitulo-N.md ao lado do HTML. Nenhum consumidor em runtime
  // lê essas cópias (tema, busca e testes usam as páginas .html), então elas
  // saem do artefato; midia/ e robots.txt da mesma cópia ficam.
  buildEnd(siteConfig) {
    fs.rmSync(path.join(siteConfig.outDir, 'capitulos'), {
      recursive: true,
      force: true
    })
  },

  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: 'Início', link: '/' },
      {
        text: 'Capítulos',
        items: [
          { text: 'Índice de Capítulos', link: '/capitulos' },
          { text: 'Mapa da Descida', link: '/#mapa' },
          { text: 'Capítulo 1 (O Início)', link: '/public/capitulos/capitulo-1' },
          { text: `Capítulo ${ultimo.n} (Último Lançado)`, link: ultimo.link }
        ]
      },
      { text: 'Dossiês', link: '/personagens' },
      { text: 'Atlas', link: '/sobre' }
    ],
    sidebar,
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Texto integral', buttonAriaLabel: 'Buscar no texto integral' },
          modal: {
            noResultsText: 'Nada encontrado no poço para',
            resetButtonTitle: 'Limpar busca',
            displayDetails: 'Mostrar detalhes',
            footer: { selectText: 'abrir', navigateText: 'navegar', closeText: 'fechar' }
          }
        }
      }
    },
    outline: { label: 'Nesta página' },
    docFooter: { prev: 'Anterior', next: 'Próximo' },
    darkModeSwitchLabel: 'Aparência',
    lightModeSwitchTitle: 'Mudar para o tema claro',
    darkModeSwitchTitle: 'Mudar para o tema escuro',
    sidebarMenuLabel: 'Menu',
    returnToTopLabel: 'Voltar ao topo',
    socialLinks: [
      { icon: 'github', link: 'https://github.com/juninmd/o-canto-de-silicio' }
    ]
  }
})
