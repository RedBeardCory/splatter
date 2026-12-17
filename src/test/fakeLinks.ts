import type { MessageLink } from '../collaboration/MessageLink'

class FakeLink implements MessageLink {
  other: FakeLink | null = null
  private messageHandler: (message: unknown) => void = () => {}
  private closeHandler: () => void = () => {}

  send(message: unknown) {
    // Copy through JSON, like a real connection, so the two sides never share objects.
    this.other?.deliver(JSON.parse(JSON.stringify(message)))
  }
  deliver(message: unknown) {
    this.messageHandler(message)
  }
  onMessage(handler: (message: unknown) => void) {
    this.messageHandler = handler
  }
  onClose(handler: () => void) {
    this.closeHandler = handler
  }
  close() {
    const other = this.other
    this.other = null
    this.closeHandler()
    if (other) other.close()
  }
}

/** Two connected in-memory links, standing in for a WebRTC connection in tests. */
export function createLinkPair(): [MessageLink, MessageLink] {
  const a = new FakeLink()
  const b = new FakeLink()
  a.other = b
  b.other = a
  return [a, b]
}
