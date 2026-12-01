const KEY_MAP = {
  KeyW: "forward", ArrowUp: "forward",
  KeyS: "back", ArrowDown: "back",
  KeyA: "left", ArrowLeft: "left",
  KeyD: "right", ArrowRight: "right",
  ShiftLeft: "sprint", ShiftRight: "sprint",
};
const ACTION_MAP = {
  Space: "punch",
  KeyF: "kick",
  KeyQ: "dodge",
  KeyJ: "jump",
  KeyE: "special",
  KeyC: "dance",
  KeyR: "cycleWeapon",
};

export class Controls {
  constructor(onAction) {
    this.keys = new Set();
    this.touch = new Set();
    this.onAction = onAction;
    this.onKeyDown = (event) => {
      const action = ACTION_MAP[event.code];
      if (action) {
        event.preventDefault();
        if (!event.repeat) this.onAction(action);
        return;
      }
      const control = KEY_MAP[event.code];
      if (control) {
        event.preventDefault();
        this.keys.add(control);
      }
    };
    this.onKeyUp = (event) => {
      const control = KEY_MAP[event.code];
      if (control) this.keys.delete(control);
    };
    this.onBlur = () => this.keys.clear();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    document.querySelectorAll("[data-control]").forEach((button) => {
      const control = button.dataset.control;
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        this.touch.add(control);
      });
      const release = () => this.touch.delete(control);
      button.addEventListener("pointerup", release);
      button.addEventListener("pointercancel", release);
      button.addEventListener("lostpointercapture", release);
    });
    document.querySelectorAll("[data-action]").forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        this.onAction(button.dataset.action);
      });
    });
  }

  get movement() {
    const down = (key) => this.keys.has(key) || this.touch.has(key);
    const x = Number(down("right")) - Number(down("left"));
    const z = Number(down("forward")) - Number(down("back"));
    const length = Math.hypot(x, z) || 1;
    return {
      x: x / length,
      z: z / length,
      moving: Boolean(x || z),
      sprint: down("sprint"),
    };
  }

  dispose() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
  }
}
