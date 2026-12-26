import { prepararImagens } from '../../lib/imagens.mjs'

// Versões responsivas da arte usada pelos componentes, por nome sem extensão.
export default {
  watch: ['../../../public/midia/*.{jpg,png}'],
  async load() {
    const mapa = await prepararImagens()
    return Object.fromEntries(
      [...mapa]
        .filter(([origem]) => origem.startsWith('public/midia/'))
        .map(([origem, img]) => [origem.replace(/^public\/midia\/|\.\w+$/g, ''), img])
    )
  }
}
