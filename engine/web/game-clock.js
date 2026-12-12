// Only the engine's ESM bindings use this clock. Menus, audio gestures and
// browser rendering keep working even while a solo session is paused.
export class GameClock {
  constructor(readTime = () => performance.now()) {
    this.readTime = readTime;
    this.pausedAt = null;
    this.origin = 0;
    this.elapsed = 0;
    this.rate = 1;
    this.frames = new Map();
    this.nextId = 0;
  }

  get paused() { return this.pausedAt !== null; }

  now() { return this.elapsed + ((this.pausedAt ?? this.readTime()) - this.origin) * this.rate; }

  // Anchor a rate change on the current game time. Time spent paused and
  // time already skated at another rate must never get scaled retroactively.
  setRate(rate) {
    if (!Number.isFinite(rate) || rate < .25 || rate > 1.5 || rate === this.rate) return;
    const now = this.pausedAt ?? this.readTime();
    this.elapsed += (now - this.origin) * this.rate;
    this.origin = now;
    this.rate = rate;
  }

  schedule(id, entry) {
    const native = entry.host.requestAnimationFrame(() => {
      if (this.paused || entry.native !== native || !this.frames.delete(id)) return;
      entry.callback.call(entry.host, this.now());
    });
    entry.native = native;
  }

  request(host, callback) {
    const id = ++this.nextId;
    const entry = {host, callback, native:null};
    this.frames.set(id, entry);
    if (!this.paused) this.schedule(id, entry);
    return id;
  }

  cancel(id) {
    const entry = this.frames.get(id);
    if (!entry) return;
    this.frames.delete(id);
    if (entry.native !== null) entry.host.cancelAnimationFrame(entry.native);
  }

  setPaused(paused) {
    if (paused === this.paused) return;
    if (paused) {
      this.pausedAt = this.readTime();
      for (const entry of this.frames.values()) {
        entry.host.cancelAnimationFrame(entry.native);
        entry.native = null;
      }
    } else {
      this.origin += this.readTime() - this.pausedAt;
      this.pausedAt = null;
      for (const [id, entry] of this.frames) this.schedule(id, entry);
    }
  }
}

export const gameClock = new GameClock();
