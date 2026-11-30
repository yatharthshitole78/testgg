import * as THREE from "three";

export class FollowCamera {
  constructor(camera, rendererElement) {
    this.camera = camera;
    this.target = new THREE.Vector3();
    this.cameraAngle = 0;
    this.distance = 8.6;
    this.height = 4.6;
    this.dragging = false;
    this.previousX = 0;
    this.pointerDown = (event) => {
      if (event.pointerType === "mouse" && event.button !== 2) return;
      this.dragging = true;
      this.previousX = event.clientX;
      rendererElement.setPointerCapture?.(event.pointerId);
    };
    this.pointerMove = (event) => {
      if (!this.dragging) return;
      this.cameraAngle -= (event.clientX - this.previousX) * 0.006;
      this.previousX = event.clientX;
    };
    this.pointerUp = () => { this.dragging = false; };
    this.wheel = (event) => {
      this.distance = THREE.MathUtils.clamp(this.distance + event.deltaY * 0.004, 6, 12);
    };
    rendererElement.addEventListener("pointerdown", this.pointerDown);
    rendererElement.addEventListener("pointermove", this.pointerMove);
    rendererElement.addEventListener("pointerup", this.pointerUp);
    rendererElement.addEventListener("pointercancel", this.pointerUp);
    rendererElement.addEventListener("lostpointercapture", this.pointerUp);
    rendererElement.addEventListener("wheel", this.wheel, { passive: true });
    rendererElement.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  update(delta, player) {
    const forward = new THREE.Vector3(Math.sin(this.cameraAngle), 0, Math.cos(this.cameraAngle));
    const target = player.group.position.clone()
      .add(new THREE.Vector3(0, 1.25, 0))
      .addScaledVector(forward, 2.4);
    const offset = new THREE.Vector3(
      -Math.sin(this.cameraAngle) * this.distance,
      this.height,
      -Math.cos(this.cameraAngle) * this.distance,
    );
    this.target.lerp(target, 1 - Math.exp(-delta * 8));
    const position = this.target.clone().add(offset);
    this.camera.position.lerp(position, 1 - Math.exp(-delta * 5));
    this.camera.lookAt(this.target);
    player.cameraQuaternion = this.camera.quaternion;
  }

  dispose() {}
}
