import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no pointer capture. The timeline drags call it.
Element.prototype.setPointerCapture ??= () => {}

afterEach(() => {
  cleanup()
})
