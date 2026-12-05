<template>
  <div
    @drop.prevent.stop="onDrop"
    @dragenter.prevent.stop="onDragOver(true)"
    @dragleave.prevent.stop="onDragOver(false)"
    @dragover.prevent.stop
  >
    <slot></slot>
  </div>
</template>

<script setup vapor>
import { processFile, processUrl } from '../misc/scanner'

const props = defineProps({
  formats: {
    default: () => ['qr_code'],
  },
})

const emit = defineEmits(['detect', 'dragover', 'error'])

const onDetect = async (promise) => {
  try {
    const detectedCodes = await promise
    emit('detect', detectedCodes)
  } catch (error) {
    emit('error', error)
  }
}

const onDragOver = (isDraggingOver) => {
  emit('dragover', isDraggingOver)
}

const onDrop = ({ dataTransfer }) => {
  if (!dataTransfer) return

  onDragOver(false)

  const droppedFiles = [...Array.from(dataTransfer.files)]
  const droppedUrl = dataTransfer.getData('text/uri-list')

  droppedFiles.forEach((file) => {
    onDetect(processFile(file, props.formats))
  })

  if (droppedUrl !== '') {
    onDetect(processUrl(droppedUrl, props.formats))
  }
}
</script>
