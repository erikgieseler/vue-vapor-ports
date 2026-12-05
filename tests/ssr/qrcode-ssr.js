import { createSSRApp, createVaporSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import QrcodeRef from 'qrcode.vue'
import QrcodeCand from '@vue-vapor-ports/qrcode-vue'

export async function renderBoth(props) {
  const ref = await renderToString(createSSRApp(QrcodeRef, props))
  const cand = await renderToString(createVaporSSRApp(QrcodeCand, props))
  return { ref, cand }
}
