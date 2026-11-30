import * as THREE from "three";

const MATERIALS = {
  hit: new THREE.MeshBasicMaterial({ color: 0xff755e }),
  pickup: new THREE.MeshBasicMaterial({ color: 0xd5fa4e }),
  bonk: new THREE.MeshBasicMaterial({ color: 0xf2d18a }),
};

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.geometry = new THREE.IcosahedronGeometry(0.09, 0);
    this.particles = Array.from({ length: 36 }, () => {
      const mesh = new THREE.Mesh(this.geometry, MATERIALS.bonk);
      mesh.visible = false;
      this.scene.add(mesh);
      return { mesh, velocity: new THREE.Vector3(), life: 0, duration: 0 };
    });
  }

  burst(position, kind, count = 8) {
    const material = MATERIALS[kind] || MATERIALS.bonk;
    let emitted = 0;
    for (const particle of this.particles) {
      if (particle.life > 0) continue;
      particle.mesh.material = material;
      particle.mesh.position.copy(position);
      particle.mesh.scale.setScalar(0.65 + Math.random() * 0.65);
      particle.mesh.visible = true;
      particle.velocity.set((Math.random() - 0.5) * 3, 0.8 + Math.random() * 2.4, (Math.random() - 0.5) * 3);
      particle.duration = 0.42 + Math.random() * 0.25;
      particle.life = particle.duration;
      emitted += 1;
      if (emitted === count) break;
    }
  }

  update(delta) {
    for (const particle of this.particles) {
      if (particle.life <= 0) continue;
      particle.life -= delta;
      particle.velocity.y -= 4.2 * delta;
      particle.mesh.position.addScaledVector(particle.velocity, delta);
      const scale = Math.max(0, particle.life / particle.duration);
      particle.mesh.scale.setScalar(scale * 0.7);
      if (particle.life <= 0) particle.mesh.visible = false;
    }
  }

  dispose() {
    for (const particle of this.particles) this.scene.remove(particle.mesh);
    this.geometry.dispose();
  }
}
