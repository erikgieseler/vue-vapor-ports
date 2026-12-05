import { reactive } from 'vue'

export const state = reactive({
  stream: false,
  paused: false,
  torch: false,
  track: false,
  constraints: { facingMode: 'environment' },
  formats: ['qr_code'],
})

export function setReaderState(next = {}) {
  Object.assign(state, next)
}

export const track = (detectedCodes, ctx) => {
  window.__trackCalls = (window.__trackCalls || 0) + 1
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 0, 0, 0.9)'
  ctx.lineWidth = 2
  for (const code of detectedCodes) {
    const box = code.boundingBox
    if (box) ctx.strokeRect(box.x, box.y, box.width, box.height)
  }
  ctx.restore()
}
