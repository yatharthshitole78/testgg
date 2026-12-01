import * as THREE from "three";
import { createJuteBagMaterial, createMarketBagLabelMaterial } from "./materials.js";

const bodyMaterial = createJuteBagMaterial();
const marketBagLabel = createMarketBagLabelMaterial();
const threadMaterial = new THREE.MeshStandardMaterial({ color: 0xd7bc8d, roughness: 1 });
const printRed = new THREE.MeshStandardMaterial({ color: 0xa74936, roughness: 1 });
const printGreen = new THREE.MeshStandardMaterial({ color: 0x50704a, roughness: 1 });
const ink = new THREE.MeshStandardMaterial({ color: 0x33231f, roughness: 0.9 });
const white = new THREE.MeshStandardMaterial({ color: 0xfff0d7, roughness: 0.48 });
const geometry = new THREE.SphereGeometry(1, 20, 16);
const gold = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.25, roughness: 0.48 });
const chilliRed = new THREE.MeshStandardMaterial({ color: 0xe45232, roughness: 0.55 });
const leafGreen = new THREE.MeshStandardMaterial({ color: 0x63a443, roughness: 0.72 });
const BOSS_STYLES = [
  { name: "ALOO TOPI", tint: 0xe3d3a9, health: 72, scale: 1.28, cooldown: 1.65, speed: 1.65, shape: "round" },
  { name: "MIRCHI ROCKET", tint: 0xefb3a0, health: 108, scale: 1.48, cooldown: 1.25, speed: 2.45, shape: "rocket" },
  { name: "MAHARAJA JHOLA", tint: 0xffd887, health: 150, scale: 1.7, cooldown: 1.05, speed: 2.8, shape: "royal" },
  { name: "DHOL JHOLA", tint: 0xa6c6df, health: 172, scale: 1.78, cooldown: 0.96, speed: 3, shape: "dhol" },
  { name: "KARELA NINJA", tint: 0x9ac77b, health: 195, scale: 1.82, cooldown: 0.82, speed: 3.35, shape: "ninja" },
];
const dholRed = new THREE.MeshStandardMaterial({ color: 0xb83f34, roughness: 0.68 });
const ninjaInk = new THREE.MeshStandardMaterial({ color: 0x263933, roughness: 0.86 });
const projectileGeometry = new THREE.SphereGeometry(0.34, 12, 10);
const projectileMaterial = new THREE.MeshStandardMaterial({
  color: 0xf05a36, emissive: 0x9c260e, emissiveIntensity: 0.75, roughness: 0.38,
});
const projectileLeafMaterial = new THREE.MeshStandardMaterial({ color: 0x8dbd4a, roughness: 0.72 });
const projectileGlowMaterial = new THREE.MeshBasicMaterial({ color: 0xffc64a, transparent: true, opacity: 0.72 });
const projectileTrailMaterial = new THREE.MeshBasicMaterial({ color: 0xff8751, transparent: true, opacity: 0.56 });
const projectileLeafGeometry = new THREE.ConeGeometry(0.11, 0.23, 5);
const projectileGlowGeometry = new THREE.TorusGeometry(0.39, 0.035, 6, 18);
const projectileTrailGeometry = new THREE.SphereGeometry(0.105, 7, 6);

function oval(parent, material, position, scale) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cord(parent, points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, radius, 7, false), material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeBagLabelGeometry(style) {
  const geometry = new THREE.PlaneGeometry(1.44, 1.18, 12, 8);
  const positions = geometry.attributes.position;
  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = 1.29 + positions.getY(index);
    let frontZ;
    if (style.shape === "round") {
      frontZ = 0.745;
    } else if (style.shape === "rocket") {
      const radius = THREE.MathUtils.clamp((3.795 - y) / 3.35 * 1.48, 0.1, 1.48);
      frontZ = -0.02 + 0.78 * radius * Math.sqrt(Math.max(0.02, 1 - (x / radius) ** 2));
    } else if (style.shape === "royal") {
      frontZ = 0.71;
    } else if (style.shape === "dhol") {
      frontZ = 0.72 * 1.38 * Math.sqrt(Math.max(0.02, 1 - (x / 1.38) ** 2));
    } else {
      const depth = Math.sqrt(Math.max(0.02, 1 - (x / 1.48) ** 2 - ((y - 2.12) / 1.776) ** 2));
      frontZ = -0.02 + 1.124 * depth;
    }
    positions.setZ(index, frontZ + 0.025);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export class BagBoss {
  constructor(scene, quality) {
    this.scene = scene;
    this.quality = quality;
    this.group = new THREE.Group();
    this.group.name = "Jhola Manav (Enemy)";
    this.level = 1;
    this.style = BOSS_STYLES[0];
    this.bodyMaterial = bodyMaterial.clone();
    this.phase = 1;
    this.animationTime = 0;
    this.active = false;
    this.health = 80;
    this.maxHealth = 80;
    this.attackCooldown = 1.5;
    this.windup = 0;
    this.currentAttack = "";
    this.chargeTime = 0;
    this.chargeHitDone = false;
    this.projectiles = [];
    this.veggiePool = [];
    this.feedCount = 0;
    this.feedCooldown = 4;
    this.eating = 0;
    this.feedingItem = null;
    this.downed = false;
    this.fallTimer = 0;
    this.fallDuration = 1.25;
    this.fallDirection = new THREE.Vector3();
    this.baseScale = 1.45;
    this.tauntTimer = 0;
    this.tauntCooldown = 7;
    this.build();
    this.baseScale = this.style.scale;
    this.group.scale.setScalar(this.baseScale);
    this.group.visible = false;
    this.scene.add(this.group);
  }

  build() {
    const sack = new THREE.Group();
    this.sack = sack;
    this.bodyVariants = BOSS_STYLES.map((style) => {
      let geometry;
      let bodyZ = -0.02;
      const mesh = new THREE.Mesh(undefined, this.bodyMaterial);
      if (style.shape === "round") {
        const toteShape = new THREE.Shape();
        toteShape.moveTo(-1.16, -1.58);
        toteShape.quadraticCurveTo(-1.25, -1.58, -1.25, -1.46);
        toteShape.lineTo(-1.4, 1.38);
        toteShape.quadraticCurveTo(-1.42, 1.58, -1.22, 1.58);
        toteShape.lineTo(1.22, 1.58);
        toteShape.quadraticCurveTo(1.42, 1.58, 1.4, 1.38);
        toteShape.lineTo(1.25, -1.46);
        toteShape.quadraticCurveTo(1.25, -1.58, 1.16, -1.58);
        toteShape.closePath();
        geometry = new THREE.ExtrudeGeometry(toteShape, {
          depth: 1.4,
          bevelEnabled: true,
          bevelSegments: 2,
          steps: 1,
          bevelSize: 0.045,
          bevelThickness: 0.045,
        });
        bodyZ = -0.7;
      } else if (style.shape === "rocket") {
        geometry = new THREE.ConeGeometry(1.48, 3.35, 8);
        mesh.scale.z = 0.78;
      } else if (style.shape === "royal") {
        geometry = new THREE.BoxGeometry(2.95, 3.35, 1.42);
      } else if (style.shape === "dhol") {
        geometry = new THREE.CylinderGeometry(1.38, 1.25, 3.35, 12);
        mesh.scale.z = 0.72;
      } else {
        geometry = new THREE.DodecahedronGeometry(1.48, 0);
        mesh.scale.set(1, 1.2, 0.76);
      }
      mesh.geometry = geometry;
      mesh.position.set(0, 2.12, bodyZ);
      mesh.visible = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      sack.add(mesh);
      return mesh;
    });

    this.bodyLabels = BOSS_STYLES.map((style) => {
      const label = new THREE.Mesh(makeBagLabelGeometry(style), marketBagLabel);
      label.position.y = 1.29;
      label.castShadow = false;
      label.receiveShadow = true;
      label.visible = false;
      sack.add(label);
      return label;
    });

    const lip = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.105, 7, 24), printRed);
    lip.rotation.x = Math.PI / 2;
    lip.scale.z = 0.57;
    lip.position.set(0, 3.79, -0.02);
    lip.castShadow = true;
    sack.add(lip);
    cord(sack, [[-0.62, 3.72, -0.12], [-0.82, 4.28, -0.12], [-0.45, 4.61, -0.12], [0, 4.68, -0.12], [0.45, 4.61, -0.12], [0.82, 4.28, -0.12], [0.62, 3.72, -0.12]], 0.12, printGreen);
    cord(sack, [[-0.61, 3.72, 0.28], [-0.78, 4.1, 0.28], [-0.42, 4.36, 0.28], [0, 4.4, 0.28], [0.42, 4.36, 0.28], [0.78, 4.1, 0.28], [0.61, 3.72, 0.28]], 0.065, printGreen);
    cord(sack, [[-1.28, 0.52, 0.62], [-0.7, 0.43, 0.71], [0, 0.4, 0.73], [0.7, 0.43, 0.71], [1.28, 0.52, 0.62]], 0.055, printRed);
    for (const side of [-1, 1]) {
      cord(sack, [
        [side * 0.94, 3.7, 0.58],
        [side * 1.03, 4.04, 0.67],
        [side * 0.84, 4.3, 0.73],
        [side * 0.56, 4.3, 0.73],
        [side * 0.4, 4.02, 0.68],
        [side * 0.46, 3.72, 0.58],
      ], 0.085, printGreen);
    }

    for (const side of [-1, 1]) {
      cord(sack, [[side * 1.34, 0.49, 0.7], [side * 1.43, 0.9, 0.72], [side * 1.43, 2, 0.72], [side * 1.34, 3.72, 0.7]], 0.045, printRed);
      for (let y = 0.7; y < 3.6; y += 0.2) {
        const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.026, 0.025), threadMaterial);
        stitch.position.set(side * 1.4, y, 0.737);
        stitch.rotation.z = side * 0.48;
        stitch.castShadow = true;
        sack.add(stitch);
      }
    }

    for (const side of [-1, 1]) {
      oval(sack, ink, [side * 0.66, 2.85, 0.76], [0.25, 0.32, 0.13]);
      oval(sack, white, [side * 0.66, 2.86, 0.86], [0.18, 0.23, 0.105]);
      oval(sack, ink, [side * 0.61, 2.83, 0.96], [0.082, 0.13, 0.065]);
      cord(sack, [[side * 0.94, 3.24, 0.76], [side * 0.72, 3.34, 0.86], [side * 0.48, 3.25, 0.9]], 0.09, ink);
    }
    oval(sack, ink, [0, 2.2, 0.84], [0.45, 0.28, 0.13]);
    for (let i = -2; i <= 2; i += 1) {
      const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.035), white);
      stitch.position.set(i * 0.13, 2.18, 0.95);
      sack.add(stitch);
    }

    this.arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 1.28, 2.35, 0);
      oval(arm, this.bodyMaterial, [side * 0.42, -0.12, 0], [0.65, 0.37, 0.48]);
      oval(arm, this.bodyMaterial, [side * 0.82, -0.17, 0.04], [0.25, 0.24, 0.25]);
      this.group.add(arm);
      this.arms.push(arm);
    }
    this.styleAccessories = this.buildStyleAccessories(sack);
    this.group.add(sack);

    this.legs = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.58, 0.48, 0);
      oval(leg, this.bodyMaterial, [0, -0.12, 0], [0.27, 0.48, 0.28]);
      oval(leg, threadMaterial, [side * 0.08, -0.42, 0.16], [0.4, 0.19, 0.51]);
      this.group.add(leg);
      this.legs.push(leg);
    }
    this.group.traverse((object) => {
      if (object.isMesh) object.castShadow = this.quality.shadows;
    });
  }

  buildStyleAccessories(sack) {
    const styles = [];

    const potatoHat = new THREE.Group();
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 8), leafGreen);
    hat.scale.set(1.1, 0.48, 0.95);
    hat.position.y = 4.42;
    potatoHat.add(hat);
    for (const x of [-0.28, 0, 0.28]) {
      const potato = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), gold);
      potato.position.set(x, 4.58 + (x === 0 ? 0.08 : 0), 0.12);
      potatoHat.add(potato);
    }
    styles.push(potatoHat);

    const mirchiRocket = new THREE.Group();
    const rocketBody = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 7), chilliRed);
    rocketBody.position.set(0, 4.68, 0);
    rocketBody.rotation.z = Math.PI;
    mirchiRocket.add(rocketBody);
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 5), leafGreen);
      leaf.position.set(side * 0.38, 4.42, 0.08);
      leaf.rotation.z = side * -0.85;
      mirchiRocket.add(leaf);
    }
    styles.push(mirchiRocket);

    const maharajaCrown = new THREE.Group();
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.6, 0.28, 8), gold);
    crownBase.position.set(0, 4.38, 0);
    maharajaCrown.add(crownBase);
    for (let point = -2; point <= 2; point += 1) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.58, 5), gold);
      spike.position.set(point * 0.2, 4.75 + (2 - Math.abs(point)) * 0.06, 0);
      maharajaCrown.add(spike);
    }
    for (const side of [-1, 1]) {
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.065, 6, 12), ink);
      curl.position.set(side * 0.3, 2.45, 1.02);
      curl.rotation.z = side * 0.35;
      maharajaCrown.add(curl);
    }
    styles.push(maharajaCrown);

    const dholStyle = new THREE.Group();
    const dhol = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.42, 12), dholRed);
    dhol.rotation.x = Math.PI / 2;
    dhol.position.set(0, 1.35, 0.95);
    dholStyle.add(dhol);
    for (const z of [0.72, 1.17]) {
      const drumRim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 6, 14), gold);
      drumRim.position.set(0, 1.35, z);
      dholStyle.add(drumRim);
    }
    for (const side of [-1, 1]) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 5), gold);
      stick.position.set(side * 0.85, 3.8, 0.45);
      stick.rotation.z = side * 0.45;
      dholStyle.add(stick);
    }
    styles.push(dholStyle);

    const ninjaStyle = new THREE.Group();
    const headband = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.17, 0.12), dholRed);
    headband.position.set(0, 3.15, 0.94);
    ninjaStyle.add(headband);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 0.1), ninjaInk);
    mask.position.set(0, 2.45, 0.96);
    ninjaStyle.add(mask);
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.11, 0.08), dholRed);
      tail.position.set(side * 1.0, 3.12, 0.4);
      tail.rotation.z = side * -0.25;
      ninjaStyle.add(tail);
      const leafSpike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 5), leafGreen);
      leafSpike.position.set(side * 0.8, 4.12, 0);
      leafSpike.rotation.z = side * -0.6;
      ninjaStyle.add(leafSpike);
    }
    styles.push(ninjaStyle);

    styles.forEach((style) => {
      style.visible = false;
      sack.add(style);
    });
    return styles;
  }

  setVeggiePool(collectibles) {
    this.veggiePool = collectibles;
    for (const item of this.veggiePool) item.inUse = false;
  }

  activate(player, level = 1) {
    this.level = THREE.MathUtils.clamp(level, 1, BOSS_STYLES.length);
    this.style = BOSS_STYLES[this.level - 1];
    this.bodyMaterial.color.setHex(this.style.tint);
    this.styleAccessories.forEach((accessory, index) => {
      accessory.visible = index === this.level - 1;
      accessory.rotation.set(0, 0, 0);
    });
    this.bodyVariants.forEach((body, index) => {
      body.visible = index === this.level - 1;
    });
    this.bodyLabels.forEach((label, index) => {
      label.visible = index === this.level - 1;
    });
    const forward = new THREE.Vector3(Math.sin(player.group.rotation.y), 0, Math.cos(player.group.rotation.y));
    this.group.position.copy(player.group.position).addScaledVector(forward, 10);
    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -22, 22);
    this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -28, 32);
    this.group.rotation.set(0, Math.atan2(-forward.x, -forward.z), 0);
    this.group.visible = true;
    this.active = true;
    this.phase = 1;
    this.animationTime = 0;
    this.sack.position.set(0, 0, 0);
    this.sack.rotation.set(0, 0, 0);
    this.baseScale = this.style.scale;
    this.group.scale.setScalar(this.baseScale);
    for (const arm of this.arms) arm.rotation.set(0, 0, 0);
    for (const leg of this.legs) leg.rotation.set(0, 0, 0);
    this.health = this.style.health;
    this.maxHealth = this.health;
    this.attackCooldown = this.style.cooldown;
    this.windup = 0;
    this.currentAttack = "";
    this.chargeTime = 0;
    this.chargeHitDone = false;
    this.feedCount = 0;
    this.feedCooldown = 4;
    this.eating = 0;
    this.feedingItem = null;
    this.tauntTimer = 0;
    this.tauntCooldown = 6 + this.level * 2;
    this.downed = false;
    this.fallTimer = 0;
    this.projectiles.length = 0;
    return this.health;
  }

  deactivate() {
    this.active = false;
    this.downed = false;
    this.fallTimer = 0;
    this.group.visible = false;
    for (const projectile of this.projectiles) {
      this.scene.remove(projectile.group);
    }
    this.projectiles.length = 0;
    if (this.feedingItem) {
      this.feedingItem.group.visible = false;
      this.feedingItem.group.scale.setScalar(1);
      this.feedingItem.inUse = false;
    }
    this.feedingItem = null;
  }

  takeAttack(playerPosition, damage, reach = 5.2) {
    if (!this.active || this.group.position.distanceTo(playerPosition) > reach) return null;
    this.health = Math.max(0, this.health - damage);
    if (this.health === 0) {
      this.active = false;
      this.downed = true;
      this.fallTimer = this.fallDuration;
      this.fallDirection.copy(this.group.position).sub(playerPosition).setY(0);
      if (this.fallDirection.lengthSq() < 0.01) this.fallDirection.set(0, 0, -1);
      this.fallDirection.normalize();
      this.windup = 0;
      this.currentAttack = "";
      this.chargeTime = 0;
      this.eating = 0;
      if (this.feedingItem) {
        this.feedingItem.group.visible = false;
        this.feedingItem.group.scale.setScalar(1);
        this.feedingItem.inUse = false;
        this.feedingItem = null;
      }
      for (const projectile of this.projectiles) this.scene.remove(projectile.group);
      this.projectiles.length = 0;
      return "defeated";
    }
    return "hit";
  }

  nextPhase() {
    const ratio = this.health / this.maxHealth;
    if (this.phase < 2 && ratio <= 0.75) return 2;
    if (this.phase < 3 && ratio <= 0.5) return 3;
    if (this.phase < 4 && ratio <= 0.25) return 4;
    return this.phase;
  }

  get phaseName() {
    return ["", "NORMAL", "ANGRY", "VEGETABLE POWERED", "GIANT"][this.phase];
  }

  get styleName() {
    return this.style.name;
  }

  beginAttack(name, onAttack) {
    this.currentAttack = name;
    this.windup = name === "fastCharge" ? 0.52 : name === "vegetablePower" ? 0.72 : 0.58;
    this.chargeHitDone = false;
    onAttack({ type: "telegraph", attack: name });
  }

  startVegetablePower(player, onAttack) {
    const start = this.group.localToWorld(new THREE.Vector3(0, 2.45, 0.9));
    const target = player.group.position.clone().add(new THREE.Vector3(0, 0.9, 0));
    const centerDirection = target.sub(start).normalize();
    const side = new THREE.Vector3(centerDirection.z, 0, -centerDirection.x).normalize();
    for (const spread of [-0.16, 0, 0.16]) {
      const direction = centerDirection.clone().addScaledVector(side, spread).normalize();
      const group = new THREE.Group();
      const tomato = new THREE.Mesh(projectileGeometry, projectileMaterial);
      tomato.scale.set(1, 0.9, 1.08);
      tomato.castShadow = true;
      group.add(tomato);
      const leaf = new THREE.Mesh(projectileLeafGeometry, projectileLeafMaterial);
      leaf.position.y = 0.3;
      leaf.rotation.z = Math.PI;
      group.add(leaf);
      const glow = new THREE.Mesh(projectileGlowGeometry, projectileGlowMaterial);
      glow.rotation.x = Math.PI / 2;
      group.add(glow);
      for (let trailIndex = 0; trailIndex < 4; trailIndex += 1) {
        const trail = new THREE.Mesh(projectileTrailGeometry, projectileTrailMaterial);
        const size = 0.9 - trailIndex * 0.16;
        trail.scale.setScalar(size);
        trail.position.z = -0.3 - trailIndex * 0.2;
        group.add(trail);
      }
      group.position.copy(start);
      group.rotation.y = Math.atan2(direction.x, direction.z);
      this.scene.add(group);
      this.projectiles.push({ group, direction, time: 2.6, phase: spread * 10 });
    }
    onAttack({ type: "launch", attack: "vegetablePower", position: start.clone() });
  }

  startEating(onAttack) {
    const item = this.veggiePool.find((candidate) => candidate.collected && !candidate.inUse);
    if (!item) return false;
    item.inUse = true;
    item.group.visible = true;
    this.feedingItem = item;
    this.eating = 0.9;
    this.feedCount += 1;
    this.feedCooldown = 5.5;
    this.feedStart = this.group.position.clone().add(new THREE.Vector3(0, 0.5, 0));
    this.feedEnd = this.group.localToWorld(new THREE.Vector3(0, 3.05, 0.95));
    item.group.position.copy(this.feedStart);
    item.group.scale.setScalar(0.85);
    onAttack({ type: "telegraph", attack: "eat" });
    return true;
  }

  updateProjectiles(delta, player, onAttack) {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const projectile = this.projectiles[i];
      projectile.time -= delta;
      const target = player.group.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const desiredDirection = target.sub(projectile.group.position).normalize();
      projectile.direction.lerp(desiredDirection, 1 - Math.exp(-1.35 * delta)).normalize();
      projectile.group.position.addScaledVector(projectile.direction, 10.5 * delta);
      projectile.group.rotation.y = Math.atan2(projectile.direction.x, projectile.direction.z);
      projectile.group.rotation.x = -Math.asin(THREE.MathUtils.clamp(projectile.direction.y, -1, 1));
      projectile.group.rotateZ(delta * 5.5);
      projectile.phase += delta * 8;
      projectile.group.scale.setScalar(1 + Math.sin(projectile.phase) * 0.07);
      if (projectile.group.position.distanceTo(target) < 0.78) {
        onAttack({ type: "hit", attack: "vegetablePower", damage: 11, position: projectile.group.position.clone() });
        this.scene.remove(projectile.group);
        this.projectiles.splice(i, 1);
      } else if (projectile.time <= 0) {
        this.scene.remove(projectile.group);
        this.projectiles.splice(i, 1);
      }
    }
  }

  update(delta, player, onAttack) {
    if (this.downed) {
      this.fallTimer -= delta;
      const progress = 1 - THREE.MathUtils.clamp(this.fallTimer / this.fallDuration, 0, 1);
      this.group.position.addScaledVector(this.fallDirection, 7.5 * delta);
      this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -24, 24);
      this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -34, 34);
      this.group.rotation.z = Math.sign(this.fallDirection.x || 1) * Math.sin(progress * Math.PI / 2) * 1.25;
      this.sack.position.y = -0.5 * progress;
      this.sack.rotation.x = -0.4 * progress;
      if (this.fallTimer <= 0) {
        const position = this.group.position.clone();
        this.downed = false;
        this.group.visible = false;
        onAttack({ type: "downed", position });
      }
      return;
    }
    if (!this.active) return;
    this.animationTime += delta;
    const phase = this.nextPhase();
    if (phase !== this.phase) {
      this.phase = phase;
      onAttack({ type: "phase", phase, phaseName: this.phaseName });
    }
    const targetScale = this.phase === 4 ? this.baseScale * 1.42 : this.baseScale;
    const scale = THREE.MathUtils.damp(this.group.scale.x, targetScale, 3, delta);
    this.group.scale.setScalar(scale);
    this.sack.rotation.z = Math.sin(this.animationTime * 2.4) * (this.phase >= 2 ? 0.035 : 0.012);
    if (this.level === 2) this.sack.rotation.z += Math.sin(this.animationTime * 4.2) * 0.035;
    this.attackCooldown -= delta;
    const offset = player.group.position.clone().sub(this.group.position).setY(0);
    const distance = offset.length();
    const direction = distance > 0.001 ? offset.normalize() : new THREE.Vector3(0, 0, 1);
    this.group.rotation.y = Math.atan2(direction.x, direction.z);
    this.feedCooldown -= delta;
    this.tauntCooldown -= delta;
    if (this.eating > 0) {
      this.eating -= delta;
      const progress = 1 - Math.max(0, this.eating) / 0.9;
      this.feedingItem.group.position.lerpVectors(this.feedStart, this.feedEnd, progress);
      this.feedingItem.group.scale.setScalar(0.85 * (1 - progress * 0.75));
      this.arms[0].rotation.z = 0.3;
      this.arms[1].rotation.z = -0.3;
      if (this.eating <= 0) {
        this.feedingItem.group.visible = false;
        this.feedingItem.group.scale.setScalar(1);
        this.feedingItem.inUse = false;
        this.feedingItem = null;
        this.health = Math.min(this.maxHealth, this.health + (this.feedCount === 1 ? 14 : 10));
        onAttack({ type: "healed", health: this.health });
      }
      this.updateProjectiles(delta, player, onAttack);
      return;
    }
    if (this.phase >= 3 && this.feedCount < 2 &&
        this.health / this.maxHealth <= (this.feedCount === 0 ? 0.58 : 0.28) &&
        this.feedCooldown <= 0 && !this.currentAttack && this.chargeTime <= 0) {
      if (this.startEating(onAttack)) return;
    }
    this.updateProjectiles(delta, player, onAttack);
    if (this.tauntTimer > 0) {
      this.tauntTimer -= delta;
      if (this.level === 1) {
        this.group.rotation.y += delta * 2.8;
        this.sack.position.y = Math.abs(Math.sin(this.animationTime * 9)) * 0.35;
      } else if (this.level === 2) {
        this.sack.rotation.z = Math.sin(this.animationTime * 18) * 0.18;
        this.arms[0].rotation.z = Math.sin(this.animationTime * 20) * 0.9;
        this.arms[1].rotation.z = -this.arms[0].rotation.z;
      } else if (this.level === 3) {
        this.sack.rotation.x = Math.sin(this.tauntTimer * 5) * 0.3;
        this.arms[0].rotation.z = 0.75;
        this.arms[1].rotation.z = -0.75;
      } else if (this.level === 4) {
        this.styleAccessories[3].rotation.z = Math.sin(this.animationTime * 16) * 0.16;
        this.arms[0].rotation.z = Math.sin(this.animationTime * 18) * 0.85;
        this.arms[1].rotation.z = -this.arms[0].rotation.z;
      } else {
        this.sack.position.y = -0.18 + Math.abs(Math.sin(this.animationTime * 14)) * 0.12;
        this.styleAccessories[4].rotation.y = Math.sin(this.animationTime * 10) * 0.22;
        this.arms[0].rotation.z = -0.55;
        this.arms[1].rotation.z = 0.55;
      }
      if (this.tauntTimer <= 0) {
        this.sack.position.y = 0;
        this.sack.rotation.x = 0;
        this.styleAccessories[3].rotation.set(0, 0, 0);
        this.styleAccessories[4].rotation.set(0, 0, 0);
        this.tauntCooldown = 9 + Math.random() * 4;
      }
      return;
    }
    if (this.tauntCooldown <= 0 && this.attackCooldown > 0.8 &&
        !this.currentAttack && this.chargeTime <= 0) {
      this.tauntTimer = 1.15;
      onAttack({ type: "taunt", level: this.level, styleName: this.styleName });
      return;
    }
    if (this.chargeTime > 0) {
      this.chargeTime -= delta;
      this.group.position.addScaledVector(direction, 10.5 * delta);
      this.sack.rotation.x = -0.24;
      if (!this.chargeHitDone && distance < 1.9) {
        this.chargeHitDone = true;
        onAttack({ type: "hit", attack: "fastCharge", damage: 19, position: this.group.position.clone() });
      }
      if (this.chargeTime <= 0 || this.chargeHitDone) {
        this.chargeTime = 0;
        this.sack.rotation.x = 0;
        this.currentAttack = "";
        this.attackCooldown = 1.8;
      }
      return;
    }
    if (this.windup > 0) {
      this.windup -= delta;
      this.sack.rotation.x = this.currentAttack === "groundSlam" ? -0.32 : -0.14;
      this.arms[0].rotation.z = this.currentAttack === "bagSwing" ? 1.15 : 0.35;
      this.arms[1].rotation.z = this.currentAttack === "bagSwing" ? -0.75 : -0.35;
      if (this.windup <= 0) {
        const attack = this.currentAttack;
        this.sack.rotation.x = 0;
        if (attack === "fastCharge") {
          this.chargeTime = 0.65;
        } else if (attack === "vegetablePower") {
          this.startVegetablePower(player, onAttack);
          this.currentAttack = "";
          this.attackCooldown = 2.5;
        } else {
          const radius = attack === "groundSlam" ? 5.2 : 4.4;
          const damage = attack === "groundSlam" ? 17 : 12;
          if (distance < radius) onAttack({ type: "hit", attack, damage, position: this.group.position.clone() });
          this.currentAttack = "";
          this.attackCooldown = this.phase >= 4 ? 1.1 : this.phase >= 2 ? 1.4 : 1.7;
        }
      }
    } else {
      const armSwing = this.phase >= 2 ? 0.24 : 0.12;
      this.arms[0].rotation.z = Math.sin(this.animationTime * 3.6) * armSwing;
      this.arms[1].rotation.z = -Math.sin(this.animationTime * 3.6) * armSwing;
      if (distance > 3.25 && distance < 20 && this.attackCooldown > 0) {
          const speed = (distance < 7 ? 1.55 : this.style.speed) + (this.phase - 1) * 0.18;
        this.group.position.addScaledVector(direction, speed * delta);
      }
      if (this.attackCooldown <= 0) {
        const choices = this.level === 1
          ? ["bagSwing", "groundSlam"]
          : this.level === 2
            ? ["bagSwing", "fastCharge", "vegetablePower"]
              : this.level === 4
                ? ["groundSlam", "bagSwing", "fastCharge"]
                : ["groundSlam", "fastCharge", "vegetablePower", "bagSwing"];
        const attack = choices[Math.floor(Math.random() * choices.length)];
        this.beginAttack(attack, onAttack);
      }
    }
    const bounce = Math.abs(Math.sin(this.animationTime * 2.1)) * 0.045;
    this.sack.position.y = bounce;
    this.legs[0].rotation.x = Math.sin(this.animationTime * 2.7) * (distance > 4 ? 0.22 : 0.04);
    this.legs[1].rotation.x = -this.legs[0].rotation.x;
  }

  dispose() {
    this.scene.remove(this.group);
  }
}
