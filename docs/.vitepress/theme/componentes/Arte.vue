<script setup>
// Arte de docs/public/midia pelo nome, na menor versão WebP que serve à tela.
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { data as imagens } from '../dados/imagens.data.mjs'

const props = defineProps({
  nome: { type: String, required: true },
  alt: { type: String, default: '' },
  sizes: { type: String, default: '100vw' }
})
const img = computed(() => imagens[props.nome])
const srcset = computed(() =>
  img.value?.srcset.split(', ').map((v) => withBase(v)).join(', ')
)
</script>

<template>
  <img
    v-if="img" :src="withBase(img.src)" :srcset="srcset" :sizes="sizes"
    :width="img.width" :height="img.height" :alt="alt" loading="lazy" decoding="async"
  >
</template>
