import type { MessageLink } from './MessageLink'
import { decodeSignal, encodeSignal } from './signalling'

const ICE_GATHERING_TIMEOUT_MS = 5000
const CONNECTION_TIMEOUT_MS = 60_000
/** Data channels cannot carry very large messages, so long messages are sent in pieces. */
const MAX_FRAME_LENGTH = 16_000
const MORE_FRAMES = 'c'
const LAST_FRAME = 'e'

/**
 * A direct browser-to-browser connection using WebRTC.
 * There is no signalling server: the offer and answer are exchanged by hand as connection codes.
 */
export class PeerLink implements MessageLink {
  private connection: RTCPeerConnection
  private channel: RTCDataChannel | null = null
  private receivedFrames: string[] = []
  private messageHandler: (message: unknown) => void = () => {}
  private closeHandler: () => void = () => {}
  private opened: Promise<void>
  private markOpened: () => void = () => {}

  private constructor(iceServers: RTCIceServer[]) {
    this.connection = new RTCPeerConnection({ iceServers })
    this.opened = new Promise((resolve) => {
      this.markOpened = resolve
    })
    this.connection.addEventListener('connectionstatechange', () => {
      if (['failed', 'closed', 'disconnected'].includes(this.connection.connectionState)) this.closeHandler()
    })
  }

  /** Host side: creates the link and the invite code to give to a guest. */
  static async createInvite(iceServers: RTCIceServer[]): Promise<{ link: PeerLink; inviteCode: string }> {
    const link = new PeerLink(iceServers)
    link.useChannel(link.connection.createDataChannel('splatter', { ordered: true }))

    await link.connection.setLocalDescription(await link.connection.createOffer())
    await link.waitForIceGathering()
    return { link, inviteCode: await encodeSignal(link.connection.localDescription!) }
  }

  /** Guest side: accepts an invite code and creates the reply code to send back to the host. */
  static async acceptInvite(inviteCode: string, iceServers: RTCIceServer[]): Promise<{ link: PeerLink; replyCode: string }> {
    const link = new PeerLink(iceServers)
    link.connection.addEventListener('datachannel', (event) => link.useChannel(event.channel))

    await link.connection.setRemoteDescription(await decodeSignal(inviteCode, 'offer'))
    await link.connection.setLocalDescription(await link.connection.createAnswer())
    await link.waitForIceGathering()
    return { link, replyCode: await encodeSignal(link.connection.localDescription!) }
  }

  /** Host side: completes the connection with the guest's reply code. */
  async acceptReply(replyCode: string): Promise<void> {
    await this.connection.setRemoteDescription(await decodeSignal(replyCode, 'answer'))
  }

  /** Resolves once messages can be sent; rejects if that takes too long. */
  waitUntilOpen(): Promise<void> {
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Timed out waiting for the other person to connect.')), CONNECTION_TIMEOUT_MS),
    )
    return Promise.race([this.opened, timeout])
  }

  send(message: unknown): void {
    if (this.channel?.readyState !== 'open') return
    const text = JSON.stringify(message)
    for (let start = 0; start < text.length; start += MAX_FRAME_LENGTH) {
      const isLast = start + MAX_FRAME_LENGTH >= text.length
      this.channel.send((isLast ? LAST_FRAME : MORE_FRAMES) + text.slice(start, start + MAX_FRAME_LENGTH))
    }
  }

  onMessage(handler: (message: unknown) => void): void {
    this.messageHandler = handler
  }

  onClose(handler: () => void): void {
    this.closeHandler = handler
  }

  close(): void {
    this.channel?.close()
    this.connection.close()
  }

  private useChannel(channel: RTCDataChannel) {
    this.channel = channel
    channel.addEventListener('open', () => this.markOpened())
    channel.addEventListener('close', () => this.closeHandler())
    channel.addEventListener('message', (event) => this.receiveFrame(String(event.data)))
  }

  private receiveFrame(frame: string) {
    this.receivedFrames.push(frame.slice(1))
    if (frame[0] !== LAST_FRAME) return

    const text = this.receivedFrames.join('')
    this.receivedFrames = []
    try {
      this.messageHandler(JSON.parse(text))
    } catch {
      // Ignore anything that isn't valid JSON; the sessions also ignore messages they don't understand.
    }
  }

  /** Waits until all network addresses are known, so a single code holds everything the peer needs. */
  private waitForIceGathering(): Promise<void> {
    if (this.connection.iceGatheringState === 'complete') return Promise.resolve()
    return new Promise((resolve) => {
      const finish = () => {
        this.connection.removeEventListener('icegatheringstatechange', check)
        resolve()
      }
      const check = () => {
        if (this.connection.iceGatheringState === 'complete') finish()
      }
      this.connection.addEventListener('icegatheringstatechange', check)
      setTimeout(finish, ICE_GATHERING_TIMEOUT_MS)
    })
  }
}
