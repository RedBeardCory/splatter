import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no pointer capture. The timeline drags call it.
Element.prototype.setPointerCapture ??= () => {}

// jsdom has no modal dialogs. Opening one as a plain open dialog is enough for tests.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}

afterEach(() => {
  cleanup()
})
