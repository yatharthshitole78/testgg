import * as THREE from "three";
import { World } from "./world.js";
import { Player } from "./player.js";
import { ChairSideCharacters } from "./marketChairs.js";
import { FollowCamera } from "./camera.js";
import { Controls } from "./controls.js";
import { Effects } from "./effects.js";
import { BagBoss } from "./bagBoss.js";

const DANCE_LINES = [
  { speaker: "झोला मानव", text: "एक ठुमका बाज़ार के नाम!" },
  { speaker: "सब्ज़ीवाला", text: "अरे वाह! झोला भाई का डांस देखो!" },
  { speaker: "झोला मानव", text: "ढोल बजाओ, मेरा डांस शुरू!" },
];

export class Game {
  constructor({ mount, settings, audio, onHud, onToast, onEnd, onDialogue, onWeaponChange = () => {}, initialLevel = 1, appearance }) {
    this.mount = mount;
    this.settings = settings;
    this.audio = audio;
    this.onHud = onHud;
    this.onToast = onToast;
    this.onEnd = onEnd;
    this.onDialogue = onDialogue;
    this.onWeaponChange = onWeaponChange;
    this.running = false;
    this.elapsed = 0;
    this.veggies = 0;
    this.maxLevels = 5;
    this.selectedLevel = THREE.MathUtils.clamp(Math.floor(initialLevel), 1, this.maxLevels);
    this.level = this.selectedLevel;
    this.levelStarted = false;
    this.dialogueLines = [];
    this.dialogueTimer = 0;
    this.dialogueActive = false;
    this.dialogueAfter = null;
    this.emoteDialogueTimer = 0;
    this.danceLineIndex = 0;
    this.actionCooldowns = { punch: 0, kick: 0, jump: 0, dodge: 0, special: 0, dance: 0 };
    this.renderer = new THREE.WebGLRenderer({
      antialias: settings.quality !== "low" && !this.isMobile(),
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setPixelRatio(this.pixelRatio());
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = settings.quality !== "low";
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    mount.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 140);
    this.qualityConfig = this.getQualitySettings();
    this.world = new World(this.scene, this.qualityConfig);
    this.player = new Player(this.scene, appearance);
    this.onWeaponChange(this.player.weapon);
    this.chairCharacters = new ChairSideCharacters(this.scene, [[3, -7], [-8, -17], [11, 12], [-16, 5]]);
    this.effects = new Effects(this.scene);
    this.boss = new BagBoss(this.scene, this.qualityConfig);
    this.followCamera = new FollowCamera(this.camera, this.renderer.domElement);
    this.controls = new Controls((action) => this.attack(action));
    this.resizeHandler = () => this.resize();
    window.addEventListener("resize", this.resizeHandler);
    this.lastTime = performance.now();
    this.loop = this.loop.bind(this);
    this.animationFrame = requestAnimationFrame(this.loop);
    this.notifyHud();
  }

  isMobile() {
    return matchMedia("(pointer: coarse)").matches;
  }

  getQualitySettings() {
    return this.settings.quality === "low"
      ? { shadows: false, shadowMapSize: 512, fogFar: 115 }
      : this.settings.quality === "high"
        ? { shadows: true, shadowMapSize: 2048, fogFar: 210 }
        : { shadows: true, shadowMapSize: 1024, fogFar: 155 };
  }

  pixelRatio() {
    const cap = this.settings.quality === "low" ? 0.9 : this.settings.quality === "high" ? 1.7 : 1.25;
    return Math.min(window.devicePixelRatio || 1, cap);
  }

  setQuality(quality) {
    this.settings.quality = quality;
    this.qualityConfig = this.getQualitySettings();
    this.renderer.setPixelRatio(this.pixelRatio());
    this.renderer.shadowMap.enabled = this.qualityConfig.shadows;
    this.world.sun.castShadow = this.qualityConfig.shadows;
    this.world.sun.shadow.mapSize.set(this.qualityConfig.shadowMapSize, this.qualityConfig.shadowMapSize);
    this.scene.fog.far = this.qualityConfig.fogFar;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  start() {
    this.running = true;
    this.lastTime = performance.now();
    if (!this.levelStarted) this.startLevel(this.selectedLevel);
  }

  setAppearance(appearance) {
    this.player.setAppearance(appearance);
  }

  showLobbyPreview() {
    this.running = false;
    this.levelStarted = false;
    this.dialogueLines = [];
    this.emoteDialogueTimer = 0;
    this.dialogueActive = false;
    this.dialogueAfter = null;
    this.onDialogue(null);
    this.boss.deactivate();
    this.world.resetNPCs();
    this.player.health = 75;
    this.player.invulnerable = 0;
    this.player.dodgeTimer = 0;
    this.player.jumpTimer = 0;
    this.player.actionTimer = 0;
    this.player.action = "";
    this.player.knockbackTimer = 0;
    this.player.staggerTimer = 0;
    this.player.knockbackVelocity.set(0, 0, 0);
    this.player.dying = false;
    this.player.body.visible = true;
    this.player.body.position.y = 0;
    this.player.body.rotation.set(0, 0, 0);
    this.player.head.rotation.set(0, 0, 0);
    for (const limb of [...this.player.arms, ...this.player.legs]) limb.rotation.set(0, 0, 0);
    this.player.velocity.set(0, 0, 0);
    this.player.resetSpoon();
    this.player.shadow.material.opacity = 0.2;
    this.player.group.position.set(0, 0, 9);
    this.player.group.rotation.y = 0;
    this.followCamera.cameraAngle = Math.PI;
    const portrait = window.innerHeight > window.innerWidth;
    this.followCamera.distance = portrait ? 10.4 : 7.6;
    this.followCamera.height = portrait ? 4.2 : 3.8;
    this.followCamera.update(1, this.player);
    if (portrait) {
      this.camera.lookAt(
        this.player.group.position.x,
        this.player.group.position.y - 0.05,
        this.player.group.position.z - 2.4,
      );
    }
  }

  startLevel(level) {
    this.level = level;
    this.levelStarted = true;
    this.world.resetNPCs();
    this.player.group.position.set(0, 0, 9);
    this.player.group.rotation.y = Math.PI;
    this.player.velocity.set(0, 0, 0);
    this.player.invulnerable = 0;
    this.player.dodgeTimer = 0;
    this.player.jumpTimer = 0;
    this.player.actionTimer = 0;
    this.player.action = "";
    this.player.jumpHeight = 0;
    this.player.knockbackTimer = 0;
    this.player.staggerTimer = 0;
    this.player.knockbackVelocity.set(0, 0, 0);
    this.player.dying = false;
    this.player.deathTimer = 0;
    this.player.deathFallSide = 1;
    this.player.body.visible = true;
    this.player.body.position.y = 0;
    this.player.body.rotation.set(0, 0, 0);
    this.player.velocity.set(0, 0, 0);
    for (const limb of [...this.player.arms, ...this.player.legs]) limb.rotation.set(0, 0, 0);
    this.player.resetSpoon();
    this.player.shadow.material.opacity = 0.2;
    this.player.head.rotation.set(0, 0, 0);
    this.followCamera.cameraAngle = Math.PI;
    this.followCamera.distance = 8.6 + (level - 1) * 0.6;
    this.followCamera.height = 4.6 + (level - 1) * 0.15;
    for (const action of Object.keys(this.actionCooldowns)) this.actionCooldowns[action] = 0;
    this.veggies = 0;
    for (const item of this.world.collectibles) {
      item.collected = false;
      item.inUse = false;
      item.group.visible = true;
      item.group.position.y = item.baseY;
    }
    this.boss.deactivate();
    this.boss.setVeggiePool(this.world.collectibles);
    this.boss.activate(this.player, level);
    const bossX = [0, -3.5, 3.5, -4.5, 4.5][level - 1];
    this.boss.group.position.set(bossX, 0, -5);
    this.boss.group.rotation.y = Math.atan2(
      this.player.group.position.x - this.boss.group.position.x,
      this.player.group.position.z - this.boss.group.position.z,
    );
    const intros = [
      [
        { speaker: "सब्ज़ीवाला", text: "अरे! आलू टोपी वाला झोलामानव फिर आ गया!" },
        { speaker: "आलू टोपी", text: "मेरी टोपी असली आलू की है... शायद!" },
      ],
      [
        { speaker: "सब्ज़ीवाला", text: "अब ये मिर्ची रॉकेट बनकर लौट आया!" },
        { speaker: "मिर्ची रॉकेट", text: "छींक! मेरी नाक में बहुत तीखा बारूद है!" },
      ],
      [
        { speaker: "सब्ज़ीवाला", text: "ये रहा महाराजा झोला—सबसे बड़ा और सबसे घमंडी!" },
        { speaker: "महाराजा झोला", text: "पहले ताज को सलाम... फिर सब्ज़ी को प्रणाम!" },
      ],
      [
        { speaker: "सब्ज़ीवाला", text: "ढोल वाला झोला आ गया! कान संभालकर!" },
        { speaker: "ढोल झोला", text: "मेरे ठुमके पर पूरा बाज़ार नाचेगा!" },
      ],
      [
        { speaker: "सब्ज़ीवाला", text: "आख़िरी मुकाबला—करेला निंजा झोला!" },
        { speaker: "करेला निंजा", text: "मैं इतना कड़वा हूँ कि मच्छर भी भागते हैं!" },
      ],
    ];
    this.audio.playEffect("bossRoar");
    this.startDialogue(intros[level - 1]);
    this.notifyHud();
  }

  pause() {
    this.running = false;
  }

  attack(action = "punch") {
    if (!this.running || this.dialogueActive || this.player.dying) return;
    if (action === "cycleWeapon") {
      const weapon = this.player.cycleWeapon();
      this.onWeaponChange(weapon);
      this.onToast(`EQUIPPED ${weapon.label.toUpperCase()}!`);
      return;
    }
    if (this.actionCooldowns[action] > 0) {
      this.onToast(`${action.toUpperCase()} IS RECHARGING!`);
      return;
    }
    const cooldown = { punch: 0.42, kick: 0.68, jump: 0.9, dodge: 1.05, special: 3.8, dance: 4.5 };
    this.actionCooldowns[action] = cooldown[action] ?? 0.42;
    if (action === "dance") {
      this.player.startAction("dance");
      this.emoteDialogueTimer = 2.8;
      this.onDialogue(DANCE_LINES[this.danceLineIndex]);
      this.danceLineIndex = (this.danceLineIndex + 1) % DANCE_LINES.length;
      return;
    }
    if (action === "dodge" || action === "jump") {
      this.player.startAction(action);
      return;
    }
    if (!this.boss.active) return;
    if (action === "special" && this.player.weapon.id === "spoon") {
      if (!this.player.throwSpoon(this.boss.group)) {
        this.onToast("THE SPOON IS STILL RETURNING!");
        return;
      }
      this.player.startAction("special");
      this.audio.playEffect("bossWindup");
      this.onToast("SPOON OUT! IT'LL COME BACK!");
      return;
    }
    const resolvedAction = this.player.startAction(action);
    if (this.boss.active) {
      const attackStats = {
        punch: this.player.weapon.attack,
        kick: { damage: 11, reach: 5.1 },
        jumpAttack: { damage: 15, reach: 5.4 },
      };
      const stats = action === "special"
        ? this.player.weapon.special
        : attackStats[resolvedAction] || attackStats.punch;
      if (action === "special") this.audio.playEffect("bossWindup");
      const result = this.boss.takeAttack(this.player.group.position, stats.damage, stats.reach);
      if (result) {
        this.player.group.rotation.y = Math.atan2(
          this.boss.group.position.x - this.player.group.position.x,
          this.boss.group.position.z - this.player.group.position.z,
        );
        this.audio.playEffect("bossHit");
        this.effects.burst(this.boss.group.position.clone().add(new THREE.Vector3(0, 3, 0)), "bonk", result === "defeated" ? 22 : 12);
        const attackName = action === "special"
          ? `${this.player.weapon.label.toUpperCase()} ${this.player.weapon.id === "rollingPin" ? "BONK" : "SMASH"}`
          : resolvedAction.toUpperCase();
        this.onToast(result === "defeated" ? "JHOLA MANAV IS DOWN!" : `${attackName}! THE BAG STAGGERS!`);
        if (result === "defeated") {
          this.audio.playEffect("bossSlam");
          this.onToast(`${this.boss.styleName} IS DOWN! THE MARKET CROWD IS SCATTERING!`);
        }
      } else {
        this.audio.playEffect("hit");
        this.onToast("GET CLOSER TO THE GIANT BAG!");
      }
      this.notifyHud();
    }
  }

  update(delta) {
    if (this.emoteDialogueTimer > 0) {
      this.emoteDialogueTimer = Math.max(0, this.emoteDialogueTimer - delta);
      if (this.emoteDialogueTimer === 0 && !this.dialogueActive) this.onDialogue(null);
    }
    if (this.dialogueActive) {
      this.dialogueTimer -= delta;
      if (this.dialogueTimer <= 0) {
        const line = this.dialogueLines.shift();
        if (line) {
          this.dialogueTimer = 2.8;
          this.onDialogue(line);
        } else {
          this.dialogueActive = false;
          this.onDialogue(null);
          const after = this.dialogueAfter;
          this.dialogueAfter = null;
          if (after) after();
        }
      }
      this.followCamera.update(delta, this.player);
      this.world.update(delta, this.elapsed, this.player);
      this.effects.update(delta);
      return;
    }
    if (this.player.dying) {
      this.player.update(delta, this.controls.movement, this.followCamera.cameraAngle);
      this.followCamera.update(delta, this.player);
      this.chairCharacters.update(delta);
      this.world.update(delta, this.elapsed, this.player);
      this.effects.update(delta);
      if (this.player.deathTimer <= 0) this.onEnd(false);
      return;
    }
    for (const action of Object.keys(this.actionCooldowns)) {
      this.actionCooldowns[action] = Math.max(0, this.actionCooldowns[action] - delta);
    }
    const movement = this.controls.movement;
    const previousPosition = this.player.group.position.clone();
    const spoonImpact = this.player.update(delta, movement, this.followCamera.cameraAngle);
    this.world.resolvePlayerPosition(this.player.group.position, previousPosition);
    if (spoonImpact && this.boss.active) {
      const result = this.boss.takeAttack(
        spoonImpact.position,
        this.player.weapon.special.damage,
        this.player.weapon.special.reach,
      );
      if (result) {
        this.audio.playEffect("bossHit");
        this.effects.burst(spoonImpact.position, "bonk", result === "defeated" ? 22 : 14);
        this.onToast(result === "defeated" ? "THE SPOON KNOCKED JHOLAMANAV DOWN!" : "SPOON SHOT! THE BAG STAGGERS!");
        if (result === "defeated") this.audio.playEffect("bossSlam");
        this.notifyHud();
      }
    }
    this.followCamera.update(delta, this.player);
    this.chairCharacters.update(delta);
    if (this.dialogueActive) {
      this.world.update(delta, this.elapsed, this.player);
      this.effects.update(delta);
      return;
    }
    this.boss.update(delta, this.player, (event) => {
      if (event.type === "telegraph") {
        this.audio.playEffect("bossWindup");
        this.world.reactToBossAttack(this.boss.group.position);
        this.chairCharacters.reactToBossAttack();
        const warnings = {
          bagSwing: "BAG SWING! DODGE OUT OF REACH!",
          groundSlam: "GROUND SLAM! DODGE THE SHOCKWAVE!",
          fastCharge: "FAST CHARGE! DODGE SIDEWAYS!",
          vegetablePower: "VEGETABLE POWER! MOVE TO EVADE!",
          eat: "JHOLAMANAV IS EATING A VEGETABLE!",
        };
        this.onToast(warnings[event.attack] || "WATCH OUT!");
      } else if (event.type === "phase") {
        this.audio.playEffect("bossRoar");
        this.onToast(`JHOLAMANAV PHASE ${event.phase}: ${event.phaseName}!`);
      } else if (event.type === "taunt") {
        this.audio.playEffect("bossWindup");
        const taunts = {
          1: "ALOO TOPI IS DOING A POTATO DANCE!",
          2: "MIRCHI ROCKET SNEEZES! WATCH OUT!",
          3: "MAHARAJA JHOLA IS BOWING... HOW POLITE!",
          4: "DHOL JHOLA IS BEATING THE MARKET RHYTHM!",
          5: "KARELA NINJA VANISHES INTO A VERY GREEN SHADOW!",
        };
        this.onToast(taunts[event.level] || "JHOLAMANAV IS SHOWING OFF!");
        this.effects.burst(event.position || this.boss.group.position.clone().add(new THREE.Vector3(0, 3, 0)), "pickup", 10);
      } else if (event.type === "launch") {
        this.audio.playEffect("bossRoar");
        this.effects.burst(event.position, "pickup", 10);
      } else if (event.type === "downed") {
        this.world.reactToBossDown(event.position);
        this.chairCharacters.reactToBossDown();
        this.audio.playEffect("bossSlam");
        this.effects.burst(event.position.clone().add(new THREE.Vector3(0, 1.2, 0)), "bonk", 30);
        this.startDialogue([
          { speaker: this.boss.styleName, text: "ये ज़मीन इतनी पास कब आ गई?" },
          { speaker: "सब्ज़ीवाला", text: "वाह! चलो, सब लोग वापस बाज़ार में!" },
        ], () => this.onEnd(true));
        this.notifyHud();
      } else if (event.type === "healed") {
        this.audio.playEffect("bossRoar");
        this.effects.burst(this.boss.group.position.clone().add(new THREE.Vector3(0, 2.8, 0)), "pickup", 16);
        this.onToast("JHOLAMANAV ATE A VEGETABLE AND HEALED!");
      } else if (event.type === "hit" && this.player.takeDamage(event.damage)) {
        this.audio.playEffect("bossSlam");
        this.effects.burst(event.position || this.player.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)), "hit", 12);
        const knockback = event.attack === "fastCharge"
          ? 22
          : event.attack === "vegetablePower" ? 24 : 14;
        this.player.knockbackFrom(event.position || this.boss.group.position, knockback);
        this.onToast(`JHOLAMANAV'S ${event.attack.toUpperCase()} HIT! YOU GOT KNOCKED BACK!`);
        this.notifyHud();
      }
    });
    this.world.update(delta, this.elapsed, this.player);
    this.effects.update(delta);
    for (const item of this.world.collectibles) {
      if (!item.collected && item.group.position.distanceTo(this.player.group.position) < 1.25) {
        item.collected = true;
        item.group.visible = false;
        this.veggies += 1;
        const healthBefore = this.player.health;
        this.player.health = Math.min(100, this.player.health + 18);
        this.effects.burst(item.group.position.clone(), "pickup", 12);
        this.audio.playEffect("pickup");
        const restored = this.player.health - healthBefore;
        this.onToast(restored > 0 ? `FRESH VEGGIE! +${restored} HEALTH.` : "FRESH VEGGIE! HEALTH FULL.");
        this.notifyHud();
      }
    }
    if (this.player.health <= 0) {
      this.player.startDeath();
      this.audio.playEffect("bossSlam");
      this.effects.burst(this.player.group.position.clone().add(new THREE.Vector3(0, 1, 0)), "hit", 24);
      this.onToast("YOU'RE DOWN! THE MARKET NEEDS YOU!");
      return;
    }
    this.notifyHud();
  }

  notifyHud() {
    this.onHud({
      health: this.player.health,
      veggies: this.veggies,
      level: this.level,
      maxLevels: this.maxLevels,
      bossStyle: this.boss?.styleName || "ALOO TOPI",
      bossActive: this.boss?.active || false,
      bossHealth: this.boss?.health || 0,
      bossMaxHealth: this.boss?.maxHealth || 0,
      bossPhase: this.boss?.phase || 1,
      bossPhaseName: this.boss?.phaseName || "NORMAL",
    });
  }

  startDialogue(lines, after = null) {
    this.emoteDialogueTimer = 0;
    this.dialogueLines = [...lines];
    this.dialogueAfter = after;
    this.dialogueActive = this.dialogueLines.length > 0;
    if (!this.dialogueActive) return;
    this.dialogueTimer = 2.8;
    this.onDialogue(this.dialogueLines.shift());
  }

  loop(now) {
    if (!this.renderer) return;
    const delta = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    if (this.running) {
      this.elapsed += delta;
      this.update(delta);
    } else {
      this.world.update(0, this.elapsed);
    }
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = requestAnimationFrame(this.loop);
  }

  resize() {
    if (!this.renderer) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.pixelRatio());
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  reset(level = this.selectedLevel) {
    this.selectedLevel = THREE.MathUtils.clamp(Math.floor(level), 1, this.maxLevels);
    this.level = this.selectedLevel;
    this.levelStarted = false;
    this.dialogueLines = [];
    this.dialogueTimer = 0;
    this.dialogueActive = false;
    this.dialogueAfter = null;
    this.emoteDialogueTimer = 0;
    this.onDialogue(null);
    for (const action of Object.keys(this.actionCooldowns)) this.actionCooldowns[action] = 0;
    this.player.health = 75;
    this.player.invulnerable = 0;
    this.player.dodgeTimer = 0;
    this.player.jumpTimer = 0;
    this.player.actionTimer = 0;
    this.player.knockbackTimer = 0;
    this.player.staggerTimer = 0;
    this.player.knockbackVelocity.set(0, 0, 0);
    this.player.dying = false;
    this.player.deathTimer = 0;
    this.player.deathFallSide = 1;
    this.player.body.visible = true;
    this.player.body.position.y = 0;
    this.player.body.rotation.set(0, 0, 0);
    this.player.velocity.set(0, 0, 0);
    for (const limb of [...this.player.arms, ...this.player.legs]) limb.rotation.set(0, 0, 0);
    this.player.resetSpoon();
    this.player.head.rotation.set(0, 0, 0);
    this.player.shadow.material.opacity = 0.2;
    this.player.group.position.set(0, 0, 9);
    this.player.group.rotation.y = Math.PI;
    this.veggies = 0;
    this.boss.deactivate();
    this.boss.health = this.boss.maxHealth;
    for (const item of this.world.collectibles) {
      item.collected = false;
      item.group.visible = true;
      item.group.position.y = item.baseY;
      item.inUse = false;
    }
    this.chairCharacters.dispose();
    this.chairCharacters = new ChairSideCharacters(this.scene, [[3, -7], [-8, -17], [11, 12], [-16, 5]]);
    this.followCamera.cameraAngle = Math.PI;
    this.notifyHud();
  }

  dispose() {
    if (!this.renderer) return;
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
    window.removeEventListener("resize", this.resizeHandler);
    this.controls.dispose();
    this.followCamera.dispose();
    this.player.dispose();
    this.chairCharacters.dispose();
    this.boss.dispose();
    this.effects.dispose();
    this.renderer.dispose();
    this.mount.replaceChildren();
    this.renderer = null;
  }
}
