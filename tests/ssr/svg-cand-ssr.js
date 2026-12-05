import { createVaporSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './SvgCand.vue'
export const render = () => renderToString(createVaporSSRApp(App))
