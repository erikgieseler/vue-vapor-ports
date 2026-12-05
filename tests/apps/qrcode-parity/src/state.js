import { reactive } from 'vue'

export const state = reactive({
  value: 'test',
  size: 100,
  margin: 0,
  level: 'L',
  background: '#fff',
  foreground: '#000',
  imageSettings: {},
  gradient: false,
  gradientType: 'linear',
  gradientStartColor: '#000',
  gradientEndColor: '#fff',
  radius: 0,
  id: undefined,
  renderAs: 'canvas',
  withAttrs: false,
  multi: false,
})

const keys = Object.keys(state)

export function setQrCase(props = {}) {
  for (const key of keys) {
    if (key === 'value' || key === 'size' || key === 'margin' || key === 'level' ||
        key === 'background' || key === 'foreground' || key === 'gradient' ||
        key === 'gradientType' || key === 'gradientStartColor' ||
        key === 'gradientEndColor' || key === 'radius' || key === 'id' ||
        key === 'renderAs') {
      delete state[key]
    }
  }
  Object.assign(state, {
    value: 'test',
    size: 100,
    margin: 0,
    level: 'L',
    background: '#fff',
    foreground: '#000',
    gradient: false,
    gradientType: 'linear',
    gradientStartColor: '#000',
    gradientEndColor: '#fff',
    radius: 0,
    id: undefined,
    renderAs: 'canvas',
    ...props,
  })
  if (!('imageSettings' in props)) state.imageSettings = {}
  window.__qrClicks = 0
}
