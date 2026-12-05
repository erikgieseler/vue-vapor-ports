import {
  StreamApiNotSupportedError,
  InsecureContextError,
  StreamLoadTimeoutError,
} from './errors'
import { eventOn, timeout } from './callforth'
import shimGetUserMedia from './shimGetUserMedia'
import { assertNever } from './util'

let taskQueue = Promise.resolve({ type: 'stop', data: {} })

async function runStartTask(videoEl, constraints, torch) {
  console.debug(
    '[vue-qrcode-reader] starting camera with constraints: ',
    JSON.stringify(constraints),
  )

  if (window.isSecureContext !== true) {
    throw new InsecureContextError()
  }

  if (navigator?.mediaDevices?.getUserMedia === undefined) {
    throw new StreamApiNotSupportedError()
  }

  shimGetUserMedia()

  console.debug('[vue-qrcode-reader] calling getUserMedia')
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: constraints,
  })

  if (videoEl.srcObject !== undefined) {
    videoEl.srcObject = stream
  } else if (videoEl.mozSrcObject !== undefined) {
    videoEl.mozSrcObject = stream
  } else if (window.URL.createObjectURL) {
    videoEl.src = window.URL.createObjectURL(stream)
  } else if (window.webkitURL) {
    videoEl.src = window.webkitURL.createObjectURL(stream)
  } else {
    videoEl.src = stream.id
  }

  videoEl.play()

  console.debug('[vue-qrcode-reader] waiting for video element to load')
  await Promise.race([
    eventOn(videoEl, 'loadeddata'),
    timeout(6_000).then(() => {
      throw new StreamLoadTimeoutError()
    }),
  ])
  console.debug('[vue-qrcode-reader] video element loaded')

  await timeout(500)

  const [track] = stream.getVideoTracks()

  const capabilities = track?.getCapabilities?.() ?? {}

  let isTorchOn = false
  if (torch && capabilities.torch) {
    await track.applyConstraints({ advanced: [{ torch: true }] })
    isTorchOn = true
  }

  console.debug('[vue-qrcode-reader] camera ready')
  return {
    type: 'start',
    data: {
      videoEl,
      stream,
      capabilities,
      constraints,
      isTorchOn,
    },
  }
}

export async function start(videoEl, { constraints, torch, restart = false }) {
  taskQueue = taskQueue
    .then((prevTaskResult) => {
      if (prevTaskResult.type === 'start') {
        const {
          data: {
            videoEl: prevVideoEl,
            stream: prevStream,
            constraints: prevConstraints,
            isTorchOn: prevIsTorchOn,
          },
        } = prevTaskResult

        if (
          !restart &&
          videoEl === prevVideoEl &&
          constraints === prevConstraints &&
          torch === prevIsTorchOn
        ) {
          return prevTaskResult
        }

        return runStopTask(prevVideoEl, prevStream, prevIsTorchOn).then(() =>
          runStartTask(videoEl, constraints, torch),
        )
      } else if (
        prevTaskResult.type === 'stop' ||
        prevTaskResult.type === 'failed'
      ) {
        return runStartTask(videoEl, constraints, torch)
      }

      assertNever(prevTaskResult)
    })
    .catch((error) => {
      console.debug(
        `[vue-qrcode-reader] starting camera failed with "${error}"`,
      )
      return { type: 'failed', error }
    })

  const taskResult = await taskQueue

  if (taskResult.type === 'stop') {
    throw new Error(
      'Something went wrong with the camera task queue (start task).',
    )
  } else if (taskResult.type === 'failed') {
    throw taskResult.error
  } else if (taskResult.type === 'start') {
    return taskResult.data.capabilities
  }

  assertNever(taskResult)
}

async function runStopTask(videoEl, stream, isTorchOn) {
  console.debug('[vue-qrcode-reader] stopping camera')

  videoEl.src = ''
  videoEl.srcObject = null
  videoEl.load()

  await eventOn(videoEl, 'error')

  for (const track of stream.getTracks()) {
    isTorchOn ??
      (await track.applyConstraints({ advanced: [{ torch: false }] }))
    stream.removeTrack(track)
    track.stop()
  }

  return {
    type: 'stop',
    data: {},
  }
}

export async function stop() {
  taskQueue = taskQueue.then((prevTaskResult) => {
    if (
      prevTaskResult.type === 'stop' ||
      prevTaskResult.type === 'failed'
    ) {
      return prevTaskResult
    }
    const {
      data: { videoEl, stream, isTorchOn },
    } = prevTaskResult
    return runStopTask(videoEl, stream, isTorchOn)
  })

  const taskResult = await taskQueue
  if (taskResult.type === 'start') {
    throw new Error(
      'Something went wrong with the camera task queue (stop task).',
    )
  }
}
