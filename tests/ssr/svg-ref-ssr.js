import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './SvgRef.vue'
export const render = () => renderToString(createSSRApp(App))
