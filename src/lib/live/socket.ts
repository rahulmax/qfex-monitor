/**
 * A websocket that looks after itself: it reconnects with backoff when it drops or goes quiet, closes
 * while the tab is hidden and reopens when it is shown, and can ping a server that wants it. The
 * all-markets feed in `feed.ts` predates it and keeps its own copy of this logic.
 */

export type SocketStatus = 'connecting' | 'live' | 'reconnecting' | 'paused'

const BACKOFF_MS = [1_000, 2_000, 5_000, 10_000, 30_000]

type Options = {
  url: string
  /** Sends the subscriptions; called on every (re)connect. */
  onOpen: (send: (msg: unknown) => void) => void
  onMessage: (msg: Record<string, unknown>) => void
  onStatus: (status: SocketStatus) => void
  /** No message for this long means the connection is stuck. */
  staleMs: number
  /** A message to send every `pingMs`, for servers that close idle connections. */
  ping?: { msg: unknown; everyMs: number }
}

export class LiveSocket {
  private ws: WebSocket | null = null
  private attempt = 0
  private retry: ReturnType<typeof setTimeout> | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private lastMessage = 0
  private lastPing = 0
  private running = false
  private status: SocketStatus = 'connecting'

  constructor(private readonly opts: Options) {}

  private onVisibility = () => (document.hidden ? this.pause() : this.open())

  start() {
    if (this.running) return
    this.running = true
    document.addEventListener('visibilitychange', this.onVisibility)
    if (document.hidden) this.setStatus('paused')
    else this.open()
  }

  stop() {
    this.running = false
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.close()
  }

  private setStatus(next: SocketStatus) {
    if (next === this.status) return
    this.status = next
    this.opts.onStatus(next)
  }

  private send = (msg: unknown) => {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg))
  }

  private open() {
    if (!this.running || this.ws) return
    if (this.retry) clearTimeout(this.retry)
    this.retry = null
    this.setStatus(this.attempt === 0 ? 'connecting' : 'reconnecting')
    const ws = new WebSocket(this.opts.url)
    this.ws = ws
    // The clock starts now, so a slow handshake gets the full staleMs.
    this.lastMessage = Date.now()
    ws.onopen = () => {
      this.lastMessage = Date.now()
      this.lastPing = this.lastMessage
      this.opts.onOpen(this.send)
    }
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') return
      let msg: unknown
      try {
        msg = JSON.parse(e.data)
      } catch {
        return
      }
      this.lastMessage = Date.now()
      if (msg && typeof msg === 'object') this.opts.onMessage(msg as Record<string, unknown>)
      if (this.status !== 'live') {
        this.attempt = 0
        this.setStatus('live')
      }
    }
    ws.onclose = () => {
      if (this.ws !== ws) return
      this.ws = null
      this.stopTimer()
      if (this.running && !document.hidden) this.later()
    }
    ws.onerror = () => ws.close()
    this.startTimer()
  }

  private later() {
    this.setStatus('reconnecting')
    const wait = BACKOFF_MS[Math.min(this.attempt, BACKOFF_MS.length - 1)]
    this.attempt += 1
    this.retry = setTimeout(() => this.open(), wait)
  }

  private pause() {
    this.close()
    this.setStatus('paused')
  }

  private close() {
    if (this.retry) clearTimeout(this.retry)
    this.retry = null
    this.stopTimer()
    const ws = this.ws
    this.ws = null
    if (ws) {
      ws.onclose = null
      ws.close()
    }
  }

  private startTimer() {
    this.stopTimer()
    this.timer = setInterval(() => {
      const now = Date.now()
      if (this.ws && now - this.lastMessage > this.opts.staleMs) {
        this.close()
        this.later()
        return
      }
      const ping = this.opts.ping
      if (ping && now - this.lastPing >= ping.everyMs) {
        this.lastPing = now
        this.send(ping.msg)
      }
    }, 5_000)
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }
}
