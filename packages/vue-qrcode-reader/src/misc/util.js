export const idempotent = (action) => {
  let called = false
  let result

  return (...args) => {
    if (called) {
      return result
    } else {
      result = action(args)
      called = true
      return result
    }
  }
}

export function assert(condition, failureMessage) {
  if (condition === false) {
    throw new Error(failureMessage ?? 'assertion failure')
  }
}

export function assertNever(_witness) {
  throw new Error('this code should be unreachable')
}
