// Only the engine's ESM bindings use this clock. Menus, audio gestures and
// browser rendering keep working even while a solo session is paused.
export class GameClock {
  constructor(readTime = () => performance.now()) {
    this.readTime = readTime;
    this.pausedAt = null;
    this.skipped = 0;
    this.frames = new Map();
    this.nextId = 0;
  }

  get paused() { return this.pausedAt !== null; }

  now() { return (this.pausedAt ?? this.readTime()) - this.skipped; }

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
      this.skipped += this.readTime() - this.pausedAt;
      this.pausedAt = null;
      for (const [id, entry] of this.frames) this.schedule(id, entry);
    }
  }
}

export const gameClock = new GameClock();
