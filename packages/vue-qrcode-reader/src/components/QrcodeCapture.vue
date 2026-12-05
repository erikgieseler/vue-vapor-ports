<template>
  <input
    @change="onChangeInput"
    type="file"
    name="image"
    accept="image/*"
    capture="environment"
    multiple
  />
</template>

<script setup vapor>
import { processFile } from '../misc/scanner'

const props = defineProps({
  formats: {
    default: () => ['qr_code'],
  },
})

const emit = defineEmits(['detect'])

const onChangeInput = (event) => {
  if (!(event.target instanceof HTMLInputElement) || !event.target.files) return

  for (const file of Array.from(event.target.files)) {
    processFile(file, props.formats).then((detectedCodes) => {
      emit('detect', detectedCodes)
    })
  }
}
</script>
