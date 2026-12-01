import * as THREE from "three";
import { createCardboardMaterial } from "./materials.js";

const cardboard = createCardboardMaterial("#b9834b");
const lightCardboard = createCardboardMaterial("#d29a5c");
const darkCardboard = createCardboardMaterial("#a86e3d");
const packingTape = new THREE.MeshStandardMaterial({ color: 0xe7c18d, roughness: 0.96 });
const ink = new THREE.MeshStandardMaterial({ color: 0x463320, roughness: 1 });
const eyes = new THREE.MeshStandardMaterial({ color: 0xfff0d3, roughness: 0.55 });
const pupils = new THREE.MeshStandardMaterial({ color: 0x201c18, roughness: 0.5 });
const spoonMetal = new THREE.MeshStandardMaterial({
  color: 0xe7f4f6, emissive: 0x26373c, metalness: 0.35, roughness: 0.3,
});
const spoonShadow = new THREE.MeshStandardMaterial({ color: 0x8797a0, metalness: 0.3, roughness: 0.42 });
const panInterior = new THREE.MeshStandardMaterial({ color: 0x35413d, roughness: 0.72 });
const rollingPinWood = new THREE.MeshStandardMaterial({ color: 0xa86d36, roughness: 0.86 });
const rollingPinHandle = new THREE.MeshStandardMaterial({ color: 0xd5a45e, roughness: 0.86 });

export const PLAYER_WEAPONS = [
  {
    id: "spoon", label: "Spoon", icon: "🥄", attack: { damage: 8, reach: 5.2 },
    special: { damage: 28, reach: 4.5 },
  },
  {
    id: "wok", label: "Wok Pan", icon: "🍳", attack: { damage: 11, reach: 5.3 },
    special: { damage: 22, reach: 5.7 },
  },
  {
    id: "rollingPin", label: "Rolling Pin", icon: "🪵", attack: { damage: 13, reach: 5.1 },
    special: { damage: 24, reach: 5.3 },
  },
];

export const PLAYER_SKINS = [
  { id: "jute", label: "Jute", color: "#b9834b", light: "#d29a5c", dark: "#a86e3d" },
  { id: "haldi", label: "Haldi", color: "#bb7837", light: "#e1a94d", dark: "#8e522e" },
  { id: "neel", label: "Neel", color: "#4f8198", light: "#8fbac1", dark: "#355968" },
  { id: "hari", label: "Hari", color: "#63845a", light: "#9bb271", dark: "#405a3c" },
];

export const PLAYER_OUTFITS = [
  { id: "kurta", label: "Mandi kurta", color: "#2f7860", trim: "#e4c15c", width: 0.55 },
  { id: "vest", label: "Bandhani vest", color: "#bb4839", trim: "#f0d17b", width: 0.43 },
  { id: "festive", label: "Bazaar festive", color: "#d39b35", trim: "#3d7760", width: 0.6 },
];

function box(parent, material, position, size, rotationZ = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.rotation.z = rotationZ;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function oval(parent, material, position, scale) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function printArrow(parent, x, y, z) {
  box(parent, ink, [x, y - 0.025, z], [0.026, 0.12, 0.018]);
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.08, 3), ink);
  arrowHead.position.set(x, y + 0.06, z);
  arrowHead.castShadow = true;
  parent.add(arrowHead);
}

export class Player {
  constructor(scene, appearance = {}) {
    this.group = new THREE.Group();
    this.group.position.set(0, 0, 12);
    this.scene = scene;
    this.speed = 6.2;
    this.health = 75;
    this.attackTimer = 0;
    this.invulnerable = 0;
    this.dodgeTimer = 0;
    this.jumpTimer = 0;
    this.actionTimer = 0;
    this.action = "";
    this.jumpHeight = 0;
    this.dodgeDirection = new THREE.Vector3();
    this.knockbackVelocity = new THREE.Vector3();
    this.knockbackTimer = 0;
    this.staggerTimer = 0;
    this.dying = false;
    this.deathTimer = 0;
    this.deathDuration = 1.55;
    this.deathFallSide = 1;
    this.spoonHome = new THREE.Vector3(0.64, -0.74, -0.18);
    this.spoonFlight = null;
    this.walkTime = 0;
    this.velocity = new THREE.Vector3();
    this.cardboard = cardboard.clone();
    this.lightCardboard = lightCardboard.clone();
    this.darkCardboard = darkCardboard.clone();
    this.outfitMaterial = new THREE.MeshStandardMaterial({ roughness: 0.86 });
    this.outfitTrim = new THREE.MeshStandardMaterial({ roughness: 0.86 });
    this.makeBody();
    this.setAppearance(appearance);
    this.setWeapon("spoon");
    scene.add(this.group);
  }

  makeBody() {
    this.body = new THREE.Group();
    this.group.add(this.body);

    box(this.body, this.cardboard, [0, 1.13, -0.01], [0.7, 0.8, 0.54]);
    box(this.body, packingTape, [0, 1.52, 0.265], [0.66, 0.075, 0.025]);
    for (const x of [-0.31, 0.31]) {
      box(this.body, packingTape, [x, 1.14, 0.265], [0.045, 0.68, 0.025]);
    }

    const chestLabel = new THREE.MeshStandardMaterial({ color: 0xcda16c, roughness: 1 });
    box(this.body, chestLabel, [0, 1.06, 0.287], [0.36, 0.23, 0.018]);
    printArrow(this.body, -0.075, 1.09, 0.302);
    printArrow(this.body, 0.075, 1.09, 0.302);
    box(this.body, ink, [0, 0.92, 0.299], [0.23, 0.025, 0.016]);

    this.outfitGroup = new THREE.Group();
    const tunic = box(this.outfitGroup, this.outfitMaterial, [0, 1.16, 0.315], [0.55, 0.62, 0.035]);
    this.outfitTrimMesh = box(this.outfitGroup, this.outfitTrim, [0, 1.46, 0.338], [0.55, 0.055, 0.012]);
    for (const x of [-0.12, 0, 0.12]) {
      oval(this.outfitGroup, this.outfitTrim, [x, 1.25, 0.339], [0.025, 0.025, 0.012]);
    }
    this.body.add(this.outfitGroup);
    this.outfitMeshes = { tunic, trim: this.outfitTrimMesh };

    this.head = new THREE.Group();
    this.head.position.set(0, 1.99, 0.015);
    this.body.add(this.head);
    box(this.head, this.lightCardboard, [0, 0.1, 0], [0.9, 0.82, 0.76]);
    box(this.head, packingTape, [0, 0.526, 0], [0.14, 0.018, 0.78]);
    box(this.head, packingTape, [0, 0.48, 0.392], [0.13, 0.11, 0.018]);

    for (const side of [-1, 1]) {
      oval(this.head, eyes, [side * 0.17, 0.17, 0.394], [0.12, 0.14, 0.035]);
      oval(this.head, pupils, [side * 0.15, 0.155, 0.424], [0.052, 0.075, 0.021]);
      box(this.head, this.darkCardboard, [side * 0.165, 0.345, 0.4], [0.33, 0.075, 0.06], -side * 0.35);
    }
    box(this.head, this.darkCardboard, [0, 0.005, 0.397], [0.075, 0.1, 0.08]);
    box(this.head, ink, [-0.055, -0.14, 0.405], [0.12, 0.035, 0.035], -0.32);
    box(this.head, ink, [0.055, -0.14, 0.405], [0.12, 0.035, 0.035], 0.32);

    this.legs = [];
    for (const x of [-0.22, 0.22]) {
      const leg = new THREE.Group();
      leg.position.set(x, 0.83, 0);
      box(leg, this.cardboard, [0, -0.19, 0], [0.25, 0.4, 0.3]);
      box(leg, this.darkCardboard, [0, -0.54, 0], [0.29, 0.36, 0.32]);
      box(leg, packingTape, [0, -0.42, 0.166], [0.2, 0.055, 0.018]);
      box(leg, this.lightCardboard, [0, -0.75, 0.075], [0.37, 0.16, 0.46]);
      this.body.add(leg);
      this.legs.push(leg);
    }

    this.arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.47, 1.48, 0);
      box(arm, this.cardboard, [side * 0.12, -0.18, 0], [0.28, 0.42, 0.32], -side * 0.08);
      box(arm, this.darkCardboard, [side * 0.33, -0.49, 0.02], [0.31, 0.39, 0.34], side * 0.1);
      box(arm, packingTape, [side * 0.33, -0.39, 0.196], [0.27, 0.06, 0.018]);
      box(arm, this.lightCardboard, [side * 0.38, -0.75, 0.08], [0.29, 0.24, 0.3]);
      box(arm, this.cardboard, [side * 0.54, -0.77, 0.17], [0.16, 0.17, 0.16], -side * 0.2);
      this.body.add(arm);
      this.arms.push(arm);
    }

    this.spoon = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 8), spoonMetal);
    handle.position.set(0, 0.39, 0);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8), spoonMetal);
    bowl.position.set(0, 0.81, 0.015);
    bowl.scale.set(0.82, 1.18, 0.32);
    const bowlInset = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 7), spoonShadow);
    bowlInset.position.set(0, 0.82, 0.06);
    bowlInset.scale.set(0.72, 0.88, 0.16);
    this.spoon.add(handle, bowl, bowlInset);
    this.spoon.position.copy(this.spoonHome);
    this.spoon.rotation.z = -0.12;
    this.spoon.scale.setScalar(1.45);
    this.spoon.traverse((object) => {
      if (object.isMesh) object.castShadow = true;
    });
    this.arms[1].add(this.spoon);

    this.wokPan = new THREE.Group();
    const panHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.68, 8), spoonMetal);
    panHandle.position.y = 0.34;
    const panBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.16, 16), spoonMetal);
    panBody.position.y = 0.77;
    const panBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.025, 16), panInterior);
    panBase.position.y = 0.865;
    const panRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 7, 18), spoonMetal);
    panRim.rotation.x = Math.PI / 2;
    panRim.position.y = 0.86;
    this.wokPan.add(panHandle, panBody, panBase, panRim);
    this.arms[1].add(this.wokPan);

    this.rollingPin = new THREE.Group();
    const pinBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.66, 10), rollingPinWood);
    pinBody.position.y = 0.53;
    const pinTopHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8), rollingPinHandle);
    pinTopHandle.position.y = 0.95;
    const pinBottomHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8), rollingPinHandle);
    pinBottomHandle.position.y = 0.11;
    this.rollingPin.add(pinBody, pinTopHandle, pinBottomHandle);
    this.arms[1].add(this.rollingPin);
    this.weaponMeshes = { spoon: this.spoon, wok: this.wokPan, rollingPin: this.rollingPin };
    for (const weapon of Object.values(this.weaponMeshes)) {
      weapon.position.copy(this.spoonHome);
      weapon.traverse((object) => {
        if (object.isMesh) object.castShadow = true;
      });
    }

    this.body.traverse((object) => {
      if (object.isMesh) object.receiveShadow = true;
    });

    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 16),
      new THREE.MeshBasicMaterial({ color: 0x1e2d27, transparent: true, opacity: 0.2, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.018;
    this.group.add(this.shadow);
  }

  setAppearance({ skin = "jute", outfit = "kurta" } = {}) {
    const selectedSkin = PLAYER_SKINS.find((option) => option.id === skin) || PLAYER_SKINS[0];
    const selectedOutfit = PLAYER_OUTFITS.find((option) => option.id === outfit) || PLAYER_OUTFITS[0];
    this.cardboard.color.set(selectedSkin.color);
    this.lightCardboard.color.set(selectedSkin.light);
    this.darkCardboard.color.set(selectedSkin.dark);
    this.outfitMaterial.color.set(selectedOutfit.color);
    this.outfitTrim.color.set(selectedOutfit.trim);
    this.outfitMeshes.tunic.scale.x = selectedOutfit.width / 0.55;
    this.outfitMeshes.trim.scale.x = selectedOutfit.width / 0.55;
    this.appearance = { skin: selectedSkin.id, outfit: selectedOutfit.id };
  }

  setWeapon(weaponId) {
    const weapon = PLAYER_WEAPONS.find((option) => option.id === weaponId) || PLAYER_WEAPONS[0];
    if (this.spoonFlight) this.resetSpoon();
    this.weaponId = weapon.id;
    this.weapon = weapon;
    for (const [id, model] of Object.entries(this.weaponMeshes)) {
      model.visible = id === weapon.id;
    }
    return weapon;
  }

  cycleWeapon() {
    const currentIndex = PLAYER_WEAPONS.findIndex((weapon) => weapon.id === this.weaponId);
    const next = PLAYER_WEAPONS[(currentIndex + 1) % PLAYER_WEAPONS.length];
    return this.setWeapon(next.id);
  }

  update(delta, movement, cameraAngle) {
    if (this.dying) {
      this.updateDeath(delta);
      return null;
    }
    const spoonImpact = this.updateSpoonFlight(delta);
    this.attackTimer = Math.max(0, this.attackTimer - delta);
    this.invulnerable = Math.max(0, this.invulnerable - delta);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - delta);
    this.jumpTimer = Math.max(0, this.jumpTimer - delta);
    this.actionTimer = Math.max(0, this.actionTimer - delta);
    this.knockbackTimer = Math.max(0, this.knockbackTimer - delta);
    this.staggerTimer = Math.max(0, this.staggerTimer - delta);
    const dancing = this.action === "dance" && this.actionTimer > 0;
    const input = dancing ? { ...movement, x: 0, z: 0, sprint: false } : movement;
    const forward = new THREE.Vector3(Math.sin(cameraAngle), 0, Math.cos(cameraAngle));
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const targetVelocity = forward.multiplyScalar(input.z).addScaledVector(right, input.x);
    if (targetVelocity.lengthSq() > 0) {
      targetVelocity.normalize().multiplyScalar(this.speed * (input.sprint ? 1.45 : 1));
    }
    if (this.staggerTimer > 0) {
      targetVelocity.multiplyScalar(1 - this.staggerTimer / 0.58);
    }
    this.velocity.lerp(targetVelocity, 1 - Math.exp(-delta * 13));
    if (this.knockbackTimer > 0) {
      this.group.position.addScaledVector(this.knockbackVelocity, delta);
      this.knockbackVelocity.multiplyScalar(Math.exp(-delta * 5.2));
    }
    if (this.velocity.lengthSq() > 0.015) {
      this.group.position.addScaledVector(this.velocity, delta);
      const targetAngle = Math.atan2(this.velocity.x, this.velocity.z);
      const angleDelta = THREE.MathUtils.euclideanModulo(targetAngle - this.group.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
      this.group.rotation.y += angleDelta * (1 - Math.exp(-delta * 14));
    }
    if (this.dodgeTimer > 0) this.group.position.addScaledVector(this.dodgeDirection, 12 * delta);
    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -39, 39);
    this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -39, 39);
    const moving = this.velocity.length() > 0.18;
    this.walkTime += delta * (input.sprint ? 14 : 9);
    const swing = moving ? Math.sin(this.walkTime) * 0.48 : 0;
    let leftLeg = swing;
    let rightLeg = -swing;
    let leftArm = -swing * 0.85;
    let rightArm = swing * 0.85;
    let rightArmTwist = 0;
    let spoonSwing = 0;
    let bodyTilt = moving ? Math.sin(this.walkTime) * 0.025 : 0;
    let fallTilt = this.staggerTimer > 0 ? 0.82 * (this.staggerTimer / 0.58) : 0;
    this.jumpHeight = this.jumpTimer > 0 ? Math.sin((0.72 - this.jumpTimer) / 0.72 * Math.PI) * 1.15 : 0;
    let bodyBounce = this.jumpHeight + (moving ? Math.abs(Math.sin(this.walkTime * 2)) * 0.045 : 0);
    if (this.actionTimer > 0) {
      if (this.action === "punch") {
        const punchProgress = THREE.MathUtils.clamp(1 - this.actionTimer / 0.3, 0, 1);
        const strike = Math.sin(punchProgress * Math.PI);
        rightArm = -1.65 * strike;
        rightArmTwist = 0.38 * strike;
        spoonSwing = 0.55 * strike;
      }
      if (this.action === "kick" || this.action === "jumpAttack") rightLeg = -1.15;
      if (this.action === "special" || this.action === "jumpAttack") {
        leftArm = -0.8;
        rightArm = -0.8;
      }
      if (this.action === "dodge") bodyTilt = Math.sin(this.actionTimer * 12) * 0.32;
      if (this.action === "dance") {
        const beat = this.walkTime * 4.2;
        leftLeg = Math.sin(beat) * 0.48;
        rightLeg = Math.sin(beat + Math.PI) * 0.48;
        leftArm = Math.sin(beat + Math.PI / 2) * 1.05 - 0.35;
        rightArm = Math.sin(beat - Math.PI / 2) * 1.05 - 0.35;
        rightArmTwist = Math.sin(beat) * 0.28;
        bodyTilt = Math.sin(beat * 0.5) * 0.2;
        bodyBounce = Math.abs(Math.sin(beat)) * 0.14;
      }
    }
    if (this.staggerTimer > 0) {
      leftArm = 0.8;
      rightArm = -0.8;
      bodyTilt = Math.sin(this.actionTimer * 10) * 0.12;
    }
    this.legs[0].rotation.x = THREE.MathUtils.damp(this.legs[0].rotation.x, leftLeg, 16, delta);
    this.legs[1].rotation.x = THREE.MathUtils.damp(this.legs[1].rotation.x, rightLeg, 16, delta);
    this.arms[0].rotation.x = THREE.MathUtils.damp(this.arms[0].rotation.x, leftArm, 16, delta);
    this.arms[1].rotation.x = THREE.MathUtils.damp(this.arms[1].rotation.x, rightArm, 16, delta);
    this.arms[1].rotation.z = THREE.MathUtils.damp(this.arms[1].rotation.z, rightArmTwist, 18, delta);
    if (!this.spoonFlight) {
      this.spoon.rotation.z = THREE.MathUtils.damp(this.spoon.rotation.z, -0.12 + spoonSwing, 20, delta);
    }
    this.body.position.y = THREE.MathUtils.damp(this.body.position.y, bodyBounce, 18, delta);
    this.body.rotation.z = THREE.MathUtils.damp(this.body.rotation.z, bodyTilt, 14, delta);
    this.body.rotation.x = THREE.MathUtils.damp(this.body.rotation.x, fallTilt, 12, delta);
    this.head.rotation.z = THREE.MathUtils.damp(this.head.rotation.z, moving ? Math.sin(this.walkTime * 0.55) * 0.025 : 0, 10, delta);
    this.body.visible = this.invulnerable === 0 || Math.floor(this.invulnerable * 16) % 2 === 0;
    return spoonImpact;
  }

  throwSpoon(targetGroup) {
    if (this.spoonFlight) return false;
    this.spoon.updateWorldMatrix(true, false);
    const start = this.spoon.getWorldPosition(new THREE.Vector3());
    const orientation = this.spoon.getWorldQuaternion(new THREE.Quaternion());
    this.spoon.parent.remove(this.spoon);
    this.scene.add(this.spoon);
    this.spoon.position.copy(start);
    this.spoon.quaternion.copy(orientation);
    this.spoon.scale.setScalar(1.45);
    const target = targetGroup.position.clone().add(new THREE.Vector3(0, 2.2, 0));
    const distance = start.distanceTo(target);
    this.spoonFlight = {
      targetGroup,
      start,
      elapsed: 0,
      duration: THREE.MathUtils.clamp(distance / 28, 0.24, 0.7),
      phase: "outbound",
      returnStart: null,
    };
    return true;
  }

  updateSpoonFlight(delta) {
    const flight = this.spoonFlight;
    if (!flight) return null;
    flight.elapsed += delta;
    this.spoon.rotation.x += delta * 18;
    this.spoon.rotation.z += delta * 22;

    if (flight.phase === "outbound") {
      const progress = THREE.MathUtils.clamp(flight.elapsed / flight.duration, 0, 1);
      const target = flight.targetGroup.position.clone().add(new THREE.Vector3(0, 2.2, 0));
      this.spoon.position.lerpVectors(flight.start, target, progress);
      this.spoon.position.y += Math.sin(progress * Math.PI) * 1.6;
      if (progress >= 1) {
        flight.phase = "return";
        flight.elapsed = 0;
        flight.returnStart = this.spoon.position.clone();
        return { position: target };
      }
      return null;
    }

    const progress = THREE.MathUtils.clamp(flight.elapsed / 0.38, 0, 1);
    const hand = this.arms[1].localToWorld(this.spoonHome.clone());
    this.spoon.position.lerpVectors(flight.returnStart, hand, progress);
    this.spoon.position.y += Math.sin(progress * Math.PI) * 0.65;
    if (progress >= 1) this.resetSpoon();
    return null;
  }

  resetSpoon() {
    if (this.spoon.parent) this.spoon.parent.remove(this.spoon);
    this.arms[1].add(this.spoon);
    this.spoon.position.copy(this.spoonHome);
    this.spoon.rotation.set(0, 0, -0.12);
    this.spoon.scale.setScalar(1.45);
    this.spoonFlight = null;
  }

  startAction(action) {
    if (action === "dance") {
      this.velocity.set(0, 0, 0);
      this.action = action;
      this.actionTimer = 4.2;
      return action;
    }
    if (action === "dodge") {
      this.dodgeDirection.copy(this.velocity);
      if (this.dodgeDirection.lengthSq() < 0.01) {
        this.dodgeDirection.set(Math.sin(this.group.rotation.y), 0, Math.cos(this.group.rotation.y));
      } else {
        this.dodgeDirection.normalize();
      }
      this.dodgeTimer = 0.28;
      this.invulnerable = Math.max(this.invulnerable, 0.78);
      this.action = action;
      this.actionTimer = 0.32;
      return action;
    }
    if (action === "jump") {
      this.jumpTimer = 0.72;
      this.action = action;
      this.actionTimer = 0.72;
      return action;
    }
    const resolvedAction = this.jumpTimer > 0 && action !== "special" ? "jumpAttack" : action;
    this.action = resolvedAction;
    this.actionTimer = resolvedAction === "special" ? 0.48 : 0.3;
    return resolvedAction;
  }

  takeDamage(amount) {
    if (this.invulnerable > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnerable = 0.85;
    return true;
  }

  knockbackFrom(sourcePosition, force = 10) {
    this.knockbackVelocity.copy(this.group.position).sub(sourcePosition).setY(0);
    if (this.knockbackVelocity.lengthSq() < 0.01) {
      this.knockbackVelocity.set(Math.sin(this.group.rotation.y), 0, Math.cos(this.group.rotation.y));
    }
    this.knockbackVelocity.normalize().multiplyScalar(force);
    this.knockbackTimer = 0.58;
    this.staggerTimer = 0.58;
    this.action = "stagger";
    this.actionTimer = 0.58;
  }

  startDeath() {
    if (this.dying) return;
    this.dying = true;
    this.deathTimer = this.deathDuration;
    this.deathFallSide = Math.sign(this.knockbackVelocity.x || this.group.position.x || 1);
    this.body.visible = true;
    this.invulnerable = 0;
    this.velocity.set(0, 0, 0);
    this.dodgeTimer = 0;
    this.jumpTimer = 0;
    this.action = "death";
    this.actionTimer = this.deathDuration;
  }

  updateDeath(delta) {
    this.updateSpoonFlight(delta);
    this.deathTimer = Math.max(0, this.deathTimer - delta);
    if (this.knockbackTimer > 0) {
      this.knockbackTimer = Math.max(0, this.knockbackTimer - delta);
      this.group.position.addScaledVector(this.knockbackVelocity, delta);
      this.knockbackVelocity.multiplyScalar(Math.exp(-delta * 4.2));
    }
    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -39, 39);
    this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -39, 39);
    const progress = 1 - this.deathTimer / this.deathDuration;
    const fall = progress * progress * (3 - 2 * progress);
    this.body.rotation.z = THREE.MathUtils.damp(
      this.body.rotation.z,
      this.deathFallSide * 1.35 * fall,
      10,
      delta,
    );
    this.body.rotation.x = THREE.MathUtils.damp(this.body.rotation.x, 0.35 * fall, 8, delta);
    this.body.position.y = THREE.MathUtils.damp(this.body.position.y, -0.35 * fall, 8, delta);
    this.head.rotation.z = THREE.MathUtils.damp(this.head.rotation.z, -this.deathFallSide * 0.18 * fall, 8, delta);
    this.arms[0].rotation.x = THREE.MathUtils.damp(this.arms[0].rotation.x, -1.05 * fall, 8, delta);
    this.arms[1].rotation.x = THREE.MathUtils.damp(this.arms[1].rotation.x, -0.75 * fall, 8, delta);
    this.legs[0].rotation.x = THREE.MathUtils.damp(this.legs[0].rotation.x, -0.42 * fall, 7, delta);
    this.legs[1].rotation.x = THREE.MathUtils.damp(this.legs[1].rotation.x, -0.42 * fall, 7, delta);
    this.shadow.material.opacity = 0.2 + fall * 0.14;
  }

  dispose() {
    this.resetSpoon();
    this.scene.remove(this.group);
  }
}
