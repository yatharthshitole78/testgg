import * as THREE from "three";

const chairMaterial = new THREE.MeshStandardMaterial({ color: 0x78523e, roughness: 0.88 });
const seatMaterial = new THREE.MeshStandardMaterial({ color: 0xad7752, roughness: 0.86 });
const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0xfff0c4, roughness: 0.4 });
const pupilMaterial = new THREE.MeshStandardMaterial({ color: 0x201c1a, roughness: 0.5 });
const legMaterial = new THREE.MeshStandardMaterial({ color: 0x5b3b2e, roughness: 0.9 });
const scarfMaterial = new THREE.MeshStandardMaterial({ color: 0xd5a943, roughness: 0.86 });

export class ChairSideCharacters {
  constructor(scene, positions) {
    this.scene = scene;
    this.items = positions.map((position, index) => this.create(position, index));
  }

  create(position, index) {
    const group = new THREE.Group();
    group.position.set(position[0], 0, position[1]);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 0.2), chairMaterial);
    back.position.set(0, 1.25, -0.37);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.18, 0.95), seatMaterial);
    seat.position.set(0, 0.76, 0);
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.08), scarfMaterial);
    scarf.position.set(0, 1.08, -0.245);
    const arms = [];
    for (const x of [-0.62, 0.62]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.8), seatMaterial);
      arm.position.set(x, 0.99, 0);
      arms.push(arm);
    }
    group.add(back, seat, scarf, ...arms);
    for (const x of [-0.4, 0.4]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), eyeMaterial);
      eye.position.set(x, 1.35, -0.245);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), pupilMaterial);
      pupil.position.set(x + (index % 2 ? 0.02 : -0.02), 1.34, -0.13);
      group.add(eye, pupil);
    }
    const legs = [];
    for (const x of [-0.39, 0.39]) {
      for (const z of [-0.35, 0.35]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.72, 0.13), legMaterial);
        leg.position.set(x, 0.36, z);
        group.add(leg);
        legs.push(leg);
      }
    }
    group.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    this.scene.add(group);
    return {
      group, legs, arms, back, seat, alive: true, phase: index * 2.4,
      home: group.position.clone(), panicTimer: 0, cheerTimer: 0,
    };
  }

  reactToBossAttack() {
    for (const chair of this.items) {
      chair.panicTimer = 1.8;
      chair.cheerTimer = 0;
    }
  }

  reactToBossDown() {
    for (const chair of this.items) {
      chair.panicTimer = 0;
      chair.cheerTimer = 2.4;
    }
  }

  update(delta) {
    for (const chair of this.items) {
      if (!chair.alive) continue;
      chair.phase += delta * 2;
      chair.panicTimer = Math.max(0, chair.panicTimer - delta);
      chair.cheerTimer = Math.max(0, chair.cheerTimer - delta);
      const panic = chair.panicTimer > 0;
      const cheer = chair.cheerTimer > 0;
      const reactionBounce = panic
        ? Math.abs(Math.sin(chair.phase * 6)) * 0.13
        : cheer ? Math.abs(Math.sin(chair.phase * 5)) * 0.17 : 0;
      const bounce = Math.sin(chair.phase) * 0.035 + reactionBounce;
      chair.group.position.y = bounce;
      chair.back.rotation.x = Math.sin(chair.phase * 0.7) * (panic ? 0.2 : cheer ? 0.12 : 0.035);
      chair.seat.rotation.z = Math.sin(chair.phase * (panic ? 5 : 0.55)) * (panic ? 0.16 : cheer ? 0.1 : 0.025);
      const legSwing = Math.sin(chair.phase * (panic ? 6 : 1)) * (panic ? 0.34 : cheer ? 0.22 : 0.12);
      chair.legs[0].rotation.x = legSwing;
      chair.legs[3].rotation.x = legSwing;
      chair.legs[1].rotation.x = -legSwing;
      chair.legs[2].rotation.x = -legSwing;
      const armWave = Math.sin(chair.phase * (panic ? 8 : 2)) * (panic ? 0.3 : cheer ? 0.25 : 0.08);
      chair.arms[0].rotation.z = armWave;
      chair.arms[1].rotation.z = -armWave;
      if (panic) chair.group.rotation.y = Math.sin(chair.phase * 4) * 0.18;
      else chair.group.rotation.y = THREE.MathUtils.damp(chair.group.rotation.y, 0, 4, delta);
    }
  }

  dispose() {
    for (const item of this.items) this.scene.remove(item.group);
  }
}
