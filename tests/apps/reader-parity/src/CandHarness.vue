<template>
  <div>
    <QrcodeCapture :formats="state.formats" @detect="onDetect('capture', $event)" />
    <QrcodeDropZone
      :formats="state.formats"
      @detect="onDetect('dropzone', $event)"
      @dragover="onDragover"
      @error="onError('dropzone', $event)"
    >
      <div class="drop-surface">Drop here</div>
    </QrcodeDropZone>
    <QrcodeStream
      v-if="state.stream"
      class="stream"
      :constraints="state.constraints"
      :formats="state.formats"
      :paused="state.paused"
      :torch="state.torch"
      :track="state.track ? track : undefined"
      @detect="onDetect('stream', $event)"
      @camera-on="onCameraOn"
      @camera-off="onCameraOff"
      @error="onError('stream', $event)"
    >
      <span class="stream-slot">slot-content</span>
    </QrcodeStream>
  </div>
</template>

<script setup vapor>
import { QrcodeCapture, QrcodeDropZone, QrcodeStream } from '@vue-vapor-ports/vue-qrcode-reader'
import { state, track } from './state'

const emitEvent = (event) => {
  window.__events.push(event)
}

const serializeCodes = (codes) => codes.map((code) => ({
  rawValue: code.rawValue,
  format: code.format,
  boundingBox: code.boundingBox
    ? {
        x: code.boundingBox.x,
        y: code.boundingBox.y,
        width: code.boundingBox.width,
        height: code.boundingBox.height,
      }
    : null,
}))

const onDetect = (source, codes) => emitEvent({ type: 'detect', source, codes: serializeCodes(codes) })
const onError = (source, error) => emitEvent({ type: 'error', source, name: error?.name, message: error?.message })
const onDragover = (isDraggingOver) => emitEvent({ type: 'dragover', isDraggingOver })
const onCameraOn = (capabilities) => emitEvent({ type: 'camera-on', capabilities })
const onCameraOff = () => emitEvent({ type: 'camera-off' })
</script>
