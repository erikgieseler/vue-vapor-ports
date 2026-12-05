import { shimGetUserMedia as chromeShim } from 'webrtc-adapter/dist/chrome/getusermedia.js'
import { shimGetUserMedia as firefoxShim } from 'webrtc-adapter/dist/firefox/getusermedia.js'
import { shimGetUserMedia as safariShim } from 'webrtc-adapter/dist/safari/safari_shim.js'
import { detectBrowser } from 'webrtc-adapter/dist/utils.js'

import { StreamApiNotSupportedError } from './errors'
import { idempotent } from './util'

export default idempotent(() => {
  const browserDetails = detectBrowser(window)

  switch (browserDetails.browser) {
    case 'chrome':
      chromeShim(window, browserDetails)
      break
    case 'firefox':
      firefoxShim(window, browserDetails)
      break
    case 'safari':
      safariShim(window, browserDetails)
      break
    default:
      throw new StreamApiNotSupportedError()
  }
})
