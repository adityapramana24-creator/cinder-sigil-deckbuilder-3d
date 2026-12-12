// Pointer + keyboard input. Pointer moves are converted to NDC and handed to
// the renderer for raycasts (cards in combat, nodes on the map, enemies to
// select a target). Keyboard: 1-9 play a hand card, E/Space end turn, M mute,
// P purge a card, R restart instantly from a victory/defeat screen.
// Right-click on a card purges it (Vault-style Purge, once per turn).
export class Input {
  constructor(container, handlers) {
    this.container = container;
    this.h = handlers;
    this.ndc = { x: 0, y: 0 };
    this._onMove = (e) => {
      const r = container.getBoundingClientRect();
      this.ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      this.h.onHover?.(this.ndc.x, this.ndc.y);
    };
    this._onClick = (e) => {
      const r = container.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = -((e.clientY - r.top) / r.height) * 2 + 1;
      this.h.onClick?.(x, y);
    };
    this._onRight = (e) => {
      e.preventDefault();
      const r = container.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = -((e.clientY - r.top) / r.height) * 2 + 1;
      this.h.onRightClick?.(x, y);
    };
    this._onKey = (e) => {
      if (e.repeat) return;
      if (e.key >= '1' && e.key <= '9') this.h.onDigit?.(Number(e.key) - 1);
      else if (e.code === 'Space' || e.key === 'e' || e.key === 'E') { e.preventDefault(); this.h.onEndTurn?.(); }
      else if (e.key === 'm' || e.key === 'M') this.h.onMute?.();
      else if (e.key === 'p' || e.key === 'P') this.h.onPurge?.();
      else if (e.key === 'r' || e.key === 'R') this.h.onRestart?.();
    };
    container.addEventListener('pointermove', this._onMove);
    container.addEventListener('click', this._onClick);
    container.addEventListener('contextmenu', this._onRight);
    window.addEventListener('keydown', this._onKey);
  }
}
