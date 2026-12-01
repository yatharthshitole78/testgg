import * as THREE from "three";

const DAY_SKY = new THREE.Color(0x9acbd2);
const NIGHT_SKY = new THREE.Color(0x192b44);

function material(color, roughness = 0.92) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function terrainMaterial(baseColor, fleckColor, repeatX, repeatY) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  context.fillStyle = baseColor;
  context.fillRect(0, 0, 64, 64);
  context.fillStyle = fleckColor;
  for (let i = 0; i < 140; i += 1) {
    const x = (i * 37 + 13) % 64;
    const y = (i * 53 + 7) % 64;
    context.globalAlpha = 0.12 + (i % 4) * 0.035;
    context.fillRect(x, y, 1 + (i % 3), 1 + (i % 2));
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return new THREE.MeshStandardMaterial({ map: texture, color: 0xffffff, roughness: 0.98 });
}

function speechBubble(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const context = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  }));
  sprite.scale.set(1.45, 0.55, 1);
  sprite.position.y = 2.55;

  const setText = (message) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#fff8df";
    context.strokeStyle = "#405c42";
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(20, 10);
    context.quadraticCurveTo(10, 10, 10, 24);
    context.lineTo(10, 66);
    context.quadraticCurveTo(10, 80, 24, 80);
    context.lineTo(106, 80);
    context.lineTo(120, 94);
    context.lineTo(134, 80);
    context.lineTo(232, 80);
    context.quadraticCurveTo(246, 80, 246, 66);
    context.lineTo(246, 24);
    context.quadraticCurveTo(246, 10, 232, 10);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = "#263a2d";
    context.font = "bold 28px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(message, 128, 45, 220);
    texture.needsUpdate = true;
  };
  setText(text);
  return { sprite, setText };
}

export class World {
  constructor(scene, quality) {
    this.scene = scene;
    this.quality = quality;
    this.clouds = [];
    this.colliders = [];
    this.npcs = [];
    this.makeEnvironment();
    this.makeBuildings();
    this.makeTrees();
    this.makeStreetProps();
    this.makeMarketStalls();
    this.makeMarketNPCs();
    this.makeCollectibles();
  }

  makeEnvironment() {
    this.scene.background = new THREE.Color(0x9acbd2);
    this.scene.fog = new THREE.Fog(0x9acbd2, 28, this.quality.fogFar);

    this.hemisphere = new THREE.HemisphereLight(0xd8f2f2, 0x6a593d, 2.15);
    this.scene.add(this.hemisphere);
    this.sun = new THREE.DirectionalLight(0xffe6b2, 3.2);
    this.sun.position.set(-24, 34, 15);
    this.sun.castShadow = this.quality.shadows;
    this.sun.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize);
    this.sun.shadow.camera.left = -38;
    this.sun.shadow.camera.right = 38;
    this.sun.shadow.camera.top = 38;
    this.sun.shadow.camera.bottom = -38;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 90;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), terrainMaterial("#83a96e", "#d0d69b", 44, 44));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(11, 86), terrainMaterial("#555d5b", "#9aa198", 5, 38));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, -0.01, 0);
    road.receiveShadow = true;
    this.scene.add(road);
    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(86, 9), terrainMaterial("#555d5b", "#9aa198", 38, 5));
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.set(0, -0.005, -6);
    this.scene.add(crossRoad);

    const lineMaterial = material(0xd4ca9c);
    const markings = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.025, 2.2), lineMaterial, 16);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 16; i += 1) {
      dummy.position.set(0, 0.005, -40 + i * 5.2);
      dummy.updateMatrix();
      markings.setMatrixAt(i, dummy.matrix);
    }
    markings.receiveShadow = true;
    this.scene.add(markings);

    const cloudMaterial = new THREE.MeshBasicMaterial({ color: 0xf2f5df, transparent: true, opacity: 0.66 });
    for (let i = 0; i < 9; i += 1) {
      const cloud = new THREE.Group();
      const blobCount = 3 + (i % 3);
      for (let j = 0; j < blobCount; j += 1) {
        const blob = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), cloudMaterial);
        blob.scale.set(1.5 + (j % 2) * 0.55, 0.42 + (j % 2) * 0.1, 0.55);
        blob.position.x = (j - (blobCount - 1) / 2) * 1.35;
        cloud.add(blob);
      }
      cloud.position.set(-40 + i * 10, 20 + (i % 4) * 2.8, -40 + ((i * 13) % 80));
      cloud.scale.setScalar(0.85 + (i % 3) * 0.16);
      this.clouds.push(cloud);
      this.scene.add(cloud);
    }
  }

  makeBuildings() {
    const colors = [0xe3aa70, 0xc87c5b, 0xe7d092, 0x91b7a0, 0xd18c66];
    for (let i = 0; i < 16; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const x = side * (20.5 + (row % 2) * 2.5);
      const z = -36 + row * 10;
      const height = 4.5 + (i % 4) * 1.1;
      const width = 6.2 + (i % 3) * 1.2;
      this.colliders.push({
        minX: x - width / 2 - 0.55,
        maxX: x + width / 2 + 0.55,
        minZ: z - 3.4,
        maxZ: z + 3.4,
      });
      const building = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(width, height, 5.7), material(colors[i % colors.length]));
      base.position.y = height / 2;
      base.castShadow = true;
      base.receiveShadow = true;
      building.add(base);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.25, 6), material(0x6c5143));
      roof.position.y = height + 0.1;
      building.add(roof);

      const windowMaterial = material(0x344c50, 0.72);
      for (let floor = 0; floor < Math.floor(height / 1.9); floor += 1) {
        for (const wx of [-1, 1]) {
          const window = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.83, 0.08), windowMaterial);
          window.position.set(wx * width * 0.25, 1.45 + floor * 1.7, 2.91);
          building.add(window);
        }
      }
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.65, 0.1), material(0x4d3328));
      door.position.set(0, 0.82, 2.92);
      building.add(door);
      building.position.set(x, 0, z);
      this.scene.add(building);
    }

  }

  makeMarketStalls() {
    const stallSigns = ["ताज़ी सब्ज़ी", "आलू ₹20", "टमाटर ₹30", "हरी मिर्च"];
    this.produceCatalog = [
      { geometry: new THREE.SphereGeometry(0.18, 10, 8), color: 0xe85a3b, scale: [1, 0.88, 0.92] },
      { geometry: new THREE.SphereGeometry(0.18, 10, 8), color: 0x8dbd4a, scale: [1, 0.92, 1] },
      { geometry: new THREE.SphereGeometry(0.18, 10, 8), color: 0xd88739, scale: [1.05, 0.74, 0.9] },
      { geometry: new THREE.ConeGeometry(0.13, 0.4, 8), color: 0xe9a33b, scale: [0.8, 1, 0.8] },
      { geometry: new THREE.SphereGeometry(0.16, 10, 8), color: 0x765294, scale: [0.78, 1.3, 0.78] },
      { geometry: new THREE.CylinderGeometry(0.095, 0.095, 0.38, 8), color: 0x527b48, scale: [1, 1, 1] },
    ].map((item) => ({ ...item, material: material(item.color, 0.78) }));
    [[-10, 0, 0], [10, 0, Math.PI], [-10, -14, 0], [10, -14, Math.PI]].forEach(([x, z, rotation], index) => {
      const stall = new THREE.Group();
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.85, 1.4), material(0x966746));
      counter.position.y = 0.58;
      counter.castShadow = true;
      stall.add(counter);
      for (let stripe = 0; stripe < 7; stripe += 1) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.17, 1.9),
          material(stripe % 2 ? 0xf0d17b : 0xc74737),
        );
        awning.position.set(-1.68 + stripe * 0.56, 2.35, 0);
        awning.castShadow = true;
        stall.add(awning);
      }
      for (const postX of [-1.72, 1.72]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 0.12), material(0x5b4638));
        post.position.set(postX, 1.5, 0);
        stall.add(post);
      }
      const signCanvas = document.createElement("canvas");
      signCanvas.width = 512;
      signCanvas.height = 128;
      const context = signCanvas.getContext("2d");
      context.fillStyle = index % 2 ? "#a94735" : "#173b31";
      context.fillRect(0, 0, signCanvas.width, signCanvas.height);
      context.fillStyle = "#fff1bd";
      context.font = "bold 54px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(stallSigns[index], 256, 64, 470);
      const signTexture = new THREE.CanvasTexture(signCanvas);
      signTexture.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 0.6),
        new THREE.MeshBasicMaterial({ map: signTexture }),
      );
      sign.position.set(0, 2.95, 0.94);
      stall.add(sign);
      for (let crateIndex = 0; crateIndex < 3; crateIndex += 1) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.8), material(0x795238));
        crate.position.set(-1.15 + crateIndex * 1.15, 1.22, 0.12);
        crate.castShadow = true;
        stall.add(crate);
        for (let produce = 0; produce < 5; produce += 1) {
          const item = this.produceItem(produce + crateIndex * 2 + index);
          const vegetable = new THREE.Mesh(item.geometry, item.material);
          vegetable.position.set(
            crate.position.x - 0.3 + (produce % 3) * 0.28,
            1.5 + Math.floor(produce / 3) * 0.13,
            0.12 + (produce % 2) * 0.3,
          );
          vegetable.scale.set(...item.scale);
          if (item.geometry.type === "ConeGeometry") vegetable.rotation.z = Math.PI;
          if (item.geometry.type === "CylinderGeometry") vegetable.rotation.x = Math.PI / 2;
          if (item.color === 0x765294) vegetable.rotation.z = (produce % 2 ? 1 : -1) * 0.2;
          stall.add(vegetable);
        }
      }
      stall.position.set(x, 0, z);
      stall.rotation.y = rotation;
      this.colliders.push({
        minX: x - 2.2, maxX: x + 2.2, minZ: z - 1.1, maxZ: z + 1.1,
      });
      this.scene.add(stall);
    });
  }

  produceItem(index) {
    return this.produceCatalog[index % this.produceCatalog.length];
  }

  makeMarketNPCs() {
    const outfits = [0xc34934, 0x3f7868, 0xd3a344, 0x47638b];
    const people = [
      { position: [-7.3, 0, 1.8], color: outfits[0], vendor: true },
      { position: [7.2, 0, 1.8], color: outfits[1], vendor: true },
      { position: [-2.7, 0, -10], color: outfits[2], vendor: false },
      { position: [3.2, 0, 5], color: outfits[3], vendor: false },
      { position: [5.5, 0, -13], color: outfits[0], vendor: false },
    ];
    for (const [index, person] of people.entries()) {
      const group = new THREE.Group();
      const outfit = material(person.color, 0.86);
      const skin = material(0xb8754f, 0.92);
      const dark = material(0x342820, 0.9);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.31, 0.78, 7), outfit);
      torso.position.y = 1.18;
      group.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), skin);
      head.position.y = 1.82;
      group.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), dark);
      hair.position.y = 1.91;
      group.add(hair);
      const eyes = material(0x28231e, 0.7);
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.043, 8, 6), eyes);
        eye.position.set(side * 0.085, 1.84, 0.226);
        group.add(eye);
      }
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.34), material(index % 2 ? 0xe7bd55 : 0xeee0bf));
      scarf.position.set(0, 1.48, 0.04);
      group.add(scarf);
      if (person.vendor) {
        const turban = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 7), material(index % 2 ? 0x2d594d : 0xb93f31));
        turban.scale.set(1, 0.52, 1);
        turban.position.set(0, 2.06, 0);
        group.add(turban);
        const apron = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.52, 0.11), material(0xead8ae));
        apron.position.set(0, 1.12, 0.24);
        group.add(apron);
      } else {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 0.25), material(index % 2 ? 0xb48b51 : 0x527a6a));
        bag.position.set(index % 2 ? 0.34 : -0.34, 1.04, -0.04);
        group.add(bag);
      }
      const legs = [];
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.58, 6), dark);
        leg.position.set(side * 0.13, 0.48, 0);
        group.add(leg);
        legs.push(leg);
      }
      const arms = [];
      for (const side of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(side * 0.3, 1.42, 0);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.5, 6), outfit);
        sleeve.position.y = -0.2;
        sleeve.rotation.z = side * -0.18;
        arm.add(sleeve);
        group.add(arm);
        arms.push(arm);
      }
      group.position.set(...person.position);
      group.rotation.y = person.vendor ? Math.PI : index * 0.9;
      group.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = this.quality.shadows;
          object.receiveShadow = true;
        }
      });
      this.npcs.push({
        group, legs, arms, phase: index * 1.9, home: group.position.clone(),
        homeRotationY: group.rotation.y,
        vendor: person.vendor, shopperPath: index % 2 ? 1 : -1,
        fleeDirection: new THREE.Vector3(), fleeTimer: 0, recovering: false,
        greetingCooldown: 2 + index * 1.6, waveTimer: 0, bubbleTimer: 0,
        bubble: speechBubble(person.vendor ? "FRESH VEG!" : "NAMASTE!"),
      });
      const npc = this.npcs[this.npcs.length - 1];
      group.add(npc.bubble.sprite);
      npc.bubble.sprite.visible = false;
      npc.say = (message, duration = 1.5) => {
        npc.bubble.setText(message);
        npc.bubbleTimer = duration;
        npc.bubble.sprite.visible = true;
      };
      this.scene.add(group);
    }
  }

  startNpcFleeing(position, duration, message) {
    for (const npc of this.npcs) {
      npc.fleeDirection.copy(npc.group.position).sub(position).setY(0);
      if (npc.fleeDirection.lengthSq() < 0.01) {
        npc.fleeDirection.set(npc.shopperPath || 1, 0, npc.vendor ? 1 : -1);
      }
      npc.fleeDirection.normalize();
      npc.fleeTimer = Math.max(npc.fleeTimer, duration);
      npc.recovering = false;
      npc.waveTimer = 0;
      npc.say(message, Math.min(2, duration));
    }
  }

  reactToBossAttack(position) {
    this.startNpcFleeing(position, 2.4, "BHAAGO!");
  }

  reactToBossDown(position) {
    this.startNpcFleeing(position, 3.2, "BHAAGO!");
  }

  resetNPCs() {
    for (const npc of this.npcs) {
      npc.group.position.copy(npc.home);
      npc.group.rotation.y = npc.homeRotationY;
      npc.fleeTimer = 0;
      npc.recovering = false;
      npc.waveTimer = 0;
      npc.bubbleTimer = 0;
      npc.bubble.sprite.visible = false;
      npc.legs.forEach((leg) => leg.rotation.set(0, 0, 0));
      npc.arms.forEach((arm) => arm.rotation.set(0, 0, 0));
    }
  }

  resolvePlayerPosition(position, previous) {
    for (const bounds of this.colliders) {
      if (position.x <= bounds.minX || position.x >= bounds.maxX ||
          position.z <= bounds.minZ || position.z >= bounds.maxZ) continue;

      if (previous.x <= bounds.minX || previous.x >= bounds.maxX) {
        position.x = previous.x <= bounds.minX ? bounds.minX : bounds.maxX;
      } else if (previous.z <= bounds.minZ || previous.z >= bounds.maxZ) {
        position.z = previous.z <= bounds.minZ ? bounds.minZ : bounds.maxZ;
      } else {
        const distances = [
          [Math.abs(position.x - bounds.minX), "x", bounds.minX],
          [Math.abs(bounds.maxX - position.x), "x", bounds.maxX],
          [Math.abs(position.z - bounds.minZ), "z", bounds.minZ],
          [Math.abs(bounds.maxZ - position.z), "z", bounds.maxZ],
        ].sort((a, b) => a[0] - b[0]);
        position[distances[0][1]] = distances[0][2];
      }
    }
  }

  makeTrees() {
    const trunk = new THREE.CylinderGeometry(0.24, 0.33, 2.5, 6);
    const crown = new THREE.IcosahedronGeometry(1.3, 0);
    const trunkMesh = new THREE.InstancedMesh(trunk, material(0x75513b), 24);
    const crownMesh = new THREE.InstancedMesh(crown, material(0x648e54), 24);
    const dummy = new THREE.Object3D();
    let count = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i += 1) {
        const z = -38 + i * 6.8 + (i % 2) * 1.3;
        const x = side * (28.5 + (i % 3) * 1.8);
        dummy.position.set(x, 1.25, z);
        dummy.rotation.set(0, i * 0.8, 0);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(count, dummy.matrix);
        dummy.position.set(x, 3.45 + (i % 3) * 0.15, z);
        const scale = 0.8 + (i % 3) * 0.13;
        dummy.scale.set(scale, scale * (1.05 + (i % 2) * 0.2), scale);
        dummy.updateMatrix();
        crownMesh.setMatrixAt(count, dummy.matrix);
        count += 1;
      }
    }
    trunkMesh.castShadow = this.quality.shadows;
    crownMesh.castShadow = this.quality.shadows;
    trunkMesh.receiveShadow = true;
    this.scene.add(trunkMesh, crownMesh);
  }

  makeStreetProps() {
    const lampPost = new THREE.Group();
    const metal = material(0x424e49);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.4, 6), metal);
    pole.position.y = 1.7;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.13, 0.28), material(0xe4c36f));
    cap.position.set(0, 3.38, 0.06);
    lampPost.add(pole, cap);
    for (let i = 0; i < 6; i += 1) {
      const lamp = lampPost.clone();
      lamp.position.set(i % 2 ? 9.5 : -9.5, 0, -29 + Math.floor(i / 2) * 18);
      lamp.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      this.scene.add(lamp);
    }
  }

  makeCollectibles() {
    const colors = [0xe85a3b, 0x8dbd4a, 0xd88739];
    this.collectibles = [[-5.5, 7], [5.5, -4], [0, -16]].map((position, index) => {
      const group = new THREE.Group();
      const veg = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), material(colors[index], 0.72));
      veg.scale.set(0.88, 1.13, 0.88);
      veg.castShadow = true;
      group.add(veg);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 5), material(0x528742));
      leaf.position.set(0, 0.48, 0);
      leaf.rotation.z = -0.3;
      group.add(leaf);
      group.position.set(position[0], 0.62, position[1]);
      this.scene.add(group);
      return { group, baseY: 0.62, phase: index * 1.7, collected: false, inUse: false };
    });
  }

  update(delta, elapsed, player = null) {
    for (const cloud of this.clouds) {
      cloud.position.x += delta * 0.35;
      if (cloud.position.x > 50) cloud.position.x = -50;
    }
    for (const item of this.collectibles) {
      if (item.collected) continue;
      item.phase += delta * 2;
      item.group.position.y = item.baseY + Math.sin(item.phase) * 0.13;
      item.group.rotation.y = elapsed * 0.6;
    }
    for (const npc of this.npcs) {
      npc.greetingCooldown = Math.max(0, npc.greetingCooldown - delta);
      npc.bubbleTimer = Math.max(0, npc.bubbleTimer - delta);
      npc.bubble.sprite.visible = npc.bubbleTimer > 0;
      npc.phase += delta * (npc.vendor ? 1.5 : 2.2);
      const step = Math.sin(npc.phase);
      if (npc.fleeTimer > 0) {
        npc.fleeTimer = Math.max(0, npc.fleeTimer - delta);
        npc.group.position.addScaledVector(npc.fleeDirection, delta * 4.5);
        npc.group.position.x = THREE.MathUtils.clamp(npc.group.position.x, -26, 26);
        npc.group.position.z = THREE.MathUtils.clamp(npc.group.position.z, -36, 36);
        npc.group.position.y = Math.abs(Math.sin(npc.phase * 4)) * 0.09;
        npc.group.rotation.y = Math.atan2(npc.fleeDirection.x, npc.fleeDirection.z);
        npc.legs[0].rotation.x = Math.sin(npc.phase * 5) * 0.62;
        npc.legs[1].rotation.x = -npc.legs[0].rotation.x;
        npc.arms[0].rotation.z = 1.1;
        npc.arms[1].rotation.z = -1.1;
        if (npc.fleeTimer === 0) npc.recovering = true;
        continue;
      }
      if (player && !npc.recovering && npc.greetingCooldown === 0 &&
          npc.group.position.distanceTo(player.group.position) < 3.5) {
        npc.greetingCooldown = 8;
        npc.waveTimer = 0.9;
        npc.say(npc.vendor ? "FRESH VEG!" : "NAMASTE!");
        const towardPlayer = player.group.position.clone().sub(npc.group.position);
        npc.group.rotation.y = Math.atan2(towardPlayer.x, towardPlayer.z);
      }
      if (npc.recovering) {
        npc.group.position.x = THREE.MathUtils.damp(npc.group.position.x, npc.home.x, 1.8, delta);
        npc.group.position.z = THREE.MathUtils.damp(npc.group.position.z, npc.home.z, 1.8, delta);
        if (npc.group.position.distanceTo(npc.home) < 0.12) npc.recovering = false;
      }
      if (npc.waveTimer > 0) {
        npc.waveTimer = Math.max(0, npc.waveTimer - delta);
        npc.arms[0].rotation.z = -0.18;
        npc.arms[1].rotation.z = -Math.sin(npc.phase * 12) * 0.75;
      } else if (npc.recovering) {
        npc.arms[0].rotation.z = 0;
        npc.arms[1].rotation.z = 0;
      }
      if (npc.vendor) {
        npc.arms[0].rotation.x = -0.35 + Math.sin(npc.phase * 1.7) * 0.18;
        npc.arms[1].rotation.x = 0.12 + Math.cos(npc.phase * 1.4) * 0.12;
        npc.group.position.y = Math.sin(npc.phase * 0.7) * 0.025;
      } else {
        if (!npc.recovering && npc.waveTimer <= 0) {
          const targetX = npc.home.x + Math.sin(npc.phase * 0.25) * 0.75 * npc.shopperPath;
          const targetZ = npc.home.z + Math.cos(npc.phase * 0.22) * 0.55;
          npc.group.position.x = THREE.MathUtils.damp(npc.group.position.x, targetX, 3, delta);
          npc.group.position.z = THREE.MathUtils.damp(npc.group.position.z, targetZ, 3, delta);
          npc.group.rotation.y = Math.atan2(
            Math.cos(npc.phase * 0.25) * npc.shopperPath,
            -Math.sin(npc.phase * 0.22),
          );
        }
        npc.group.position.y = 0;
        npc.legs[0].rotation.x = step * 0.28;
        npc.legs[1].rotation.x = -step * 0.28;
        npc.arms[0].rotation.x = -step * 0.22;
        npc.arms[1].rotation.x = step * 0.22;
      }
    }
    const cycle = (elapsed / 180) * Math.PI * 2;
    const altitude = Math.sin(cycle + Math.PI / 2);
    const daylight = THREE.MathUtils.clamp((altitude + 0.12) / 1.12, 0.06, 1);
    this.sun.position.set(-24 * Math.cos(cycle), 34 * altitude, 15);
    this.sun.intensity = daylight * 3.2;
    this.hemisphere.intensity = 0.3 + daylight * 1.85;
    this.scene.background.copy(NIGHT_SKY).lerp(DAY_SKY, daylight);
    this.scene.fog.color.copy(this.scene.background);
  }
}
