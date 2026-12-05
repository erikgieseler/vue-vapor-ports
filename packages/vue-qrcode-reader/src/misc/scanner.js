import { BarcodeDetector } from 'barcode-detector/pure'
import { eventOn } from './callforth'
import { DropImageFetchError } from './errors'

let barcodeDetector

export function setScanningFormats(formats) {
  barcodeDetector = new BarcodeDetector({ formats })
}

export const keepScanning = async (
  videoElement,
  { detectHandler, locateHandler, minDelay, formats },
) => {
  console.debug('[vue-qrcode-reader] start scanning')
  setScanningFormats(formats)

  const processFrame =
    (state) =>
    async (timeNow) => {
      if (videoElement.readyState === 0) {
        console.debug(
          '[vue-qrcode-reader] stop scanning: video element readyState is 0',
        )
      } else {
        const { lastScanned, contentBefore, lastScanHadContent } = state

        if (timeNow - lastScanned < minDelay) {
          window.requestAnimationFrame(processFrame(state))
        } else {
          const detectedCodes = await barcodeDetector.detect(videoElement)

          const anyNewCodesDetected = detectedCodes.some((code) => {
            return !contentBefore.includes(code.rawValue)
          })

          if (anyNewCodesDetected) {
            detectHandler(detectedCodes)
          }

          const currentScanHasContent = detectedCodes.length > 0

          if (currentScanHasContent) {
            locateHandler(detectedCodes)
          }

          if (!currentScanHasContent && lastScanHadContent) {
            locateHandler(detectedCodes)
          }

          const newState = {
            lastScanned: timeNow,
            lastScanHadContent: currentScanHasContent,
            contentBefore: anyNewCodesDetected
              ? detectedCodes.map((code) => code.rawValue)
              : contentBefore,
          }

          window.requestAnimationFrame(processFrame(newState))
        }
      }
    }

  processFrame({
    lastScanned: performance.now(),
    contentBefore: [],
    lastScanHadContent: false,
  })(performance.now())
}

const imageElementFromUrl = async (url) => {
  if (url.startsWith('http') && url.includes(location.host) === false) {
    throw new DropImageFetchError()
  }

  const image = document.createElement('img')
  image.src = url

  await eventOn(image, 'load')

  return image
}

export const processFile = async (file, formats = ['qr_code']) => {
  const barcodeDetector = new BarcodeDetector({ formats })

  return await barcodeDetector.detect(file)
}

export const processUrl = async (url, formats = ['qr_code']) => {
  const barcodeDetector = new BarcodeDetector({ formats })

  const image = await imageElementFromUrl(url)

  return await barcodeDetector.detect(image)
}
