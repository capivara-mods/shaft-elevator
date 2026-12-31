export class Cooldowns {
  #until = new Map();

  isBusy(key, now) {
    const t = this.#until.get(key);
    return t !== undefined && now < t;
  }

  mark(key, now, ticks) {
    for (const [k, t] of this.#until) if (t <= now) this.#until.delete(k);
    this.#until.set(key, now + ticks);
  }

  get size() {
    return this.#until.size;
  }
}

export const panelKey = (dimId, loc) => `p:${dimId}:${loc.x},${loc.y},${loc.z}`;
export const playerKey = (id) => `u:${id}`;
