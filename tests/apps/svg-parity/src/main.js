import { createApp, createVaporApp } from 'vue'
import RefHarness from './RefHarness.vue'
import CandHarness from './CandHarness.vue'
import { interaction } from './state'
import raw from './assets/simple.svg?raw'
import url from './assets/simple.svg?url'

const impl = __SVG_IMPL__
window.__svgImpl = impl
window.__svgRaw = raw
window.__svgUrl = url
window.__svgInteraction = interaction
window.__svgData = () => ({
  impl,
  clicks: interaction.clicks,
  raw: window.__svgRaw,
  url: window.__svgUrl,
})

if (impl === 'ref') createApp(RefHarness).mount('#app')
else createVaporApp(CandHarness).mount('#app')
