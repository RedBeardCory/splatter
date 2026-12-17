/** A two-way connection to one peer that carries JSON messages. */
export interface MessageLink {
  send(message: unknown): void
  onMessage(handler: (message: unknown) => void): void
  onClose(handler: () => void): void
  close(): void
}
