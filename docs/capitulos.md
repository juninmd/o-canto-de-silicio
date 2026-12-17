---
title: Índice de Capítulos
description: Todos os capítulos de O Canto de Silício, por arco narrativo, com link para a reflexão de cada capítulo.
---

<script setup>
import { withBase } from 'vitepress'
import { data as capitulos } from './.vitepress/theme/dados/capitulos.data.mjs'
import { ARCOS, ROMANOS } from './.vitepress/lib/arcos.mjs'

const arcos = ARCOS
  .map((a) => ({ ...a, caps: capitulos.filter((c) => c.arco === a.id) }))
  .filter((a) => a.caps.length)
</script>

# Índice de Capítulos

Todos os {{ capitulos.length }} capítulos de **O Canto de Silício**, na ordem de leitura e agrupados por arco. Prefere explorar pelo mapa? Veja o [Mapa da Descida](/#mapa).

<div v-for="a in arcos" :key="a.id">

## Arco {{ ROMANOS[a.id] || a.id }} · {{ a.nome }}

<ul>
  <li v-for="c in a.caps" :key="c.n">
    <a :href="withBase(`${c.link}.html`)">Capítulo {{ c.n }}: {{ c.titulo }}</a><span v-if="c.local"> — {{ c.local }}</span><span v-if="c.reflexao"> · <a :href="withBase(`${c.reflexao}.html`)">Reflexão do capítulo {{ c.n }}</a></span>
  </li>
</ul>

</div>
