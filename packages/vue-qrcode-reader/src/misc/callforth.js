export const eventOn = (eventTarget, successEvent, errorEvent = 'error') => {
  let resolve
  let reject

  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej

    eventTarget.addEventListener(successEvent, resolve)
    eventTarget.addEventListener(errorEvent, reject)
  })

  promise.finally(() => {
    eventTarget.removeEventListener(successEvent, resolve)
    eventTarget.removeEventListener(errorEvent, reject)
  })

  return promise
}

export const timeout = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds))

export const polling = async (predicate, options) => {
  const { maxTries = 10, interval = 10 } = options

  if (maxTries <= 0) {
    throw undefined
  } else if (predicate()) {
    return undefined
  } else {
    await timeout(interval)
    await polling(predicate, { maxTries: maxTries - 1, interval })
  }
}
