import "./../style.css";
import { Game } from "./game.js";
import { AudioManager } from "./audio.js";
import { PLAYER_OUTFITS, PLAYER_SKINS } from "./player.js";
import { loadAppearance, loadSettings, saveAppearance, saveSettings } from "./settings.js";

const $ = (selector) => document.querySelector(selector);
const elements = {
  menu: $("#main-menu"),
  hud: $("#hud"),
  pause: $("#pause-screen"),
  settings: $("#settings-screen"),
  result: $("#result-screen"),
  loading: $("#loading"),
  toast: $("#toast"),
  dialogue: $("#dialogue"),
  dialogueSpeaker: $("#dialogue-speaker"),
  dialogueText: $("#dialogue-text"),
  hint: $("#hint"),
  touchControls: $("#touch-controls"),
  rotatePrompt: $("#rotate-prompt"),
};
let settings = loadSettings();
let game = null;
let selectedLevel = 1;
let appearance = loadAppearance(PLAYER_OUTFITS, PLAYER_SKINS);
const LEVEL_PREVIEWS = [
  "ALOO TOPI · POTATO BOUNCE",
  "MIRCHI ROCKET · SPICY SNEEZE",
  "MAHARAJA JHOLA · ROYAL BOW",
  "DHOL JHOLA · BAZAAR BEAT",
  "KARELA NINJA · SACK SHADOW",
];
const speechAvailable = "speechSynthesis" in window &&
  typeof SpeechSynthesisUtterance !== "undefined";
let settingsReturn = "menu";
let toastTimer;
let ending = false;
let orientationPaused = false;
const audio = new AudioManager(settings);

function show(element, visible) {
  element.classList.toggle("hidden", !visible);
}

function stopDialogueVoice() {
  if (speechAvailable) window.speechSynthesis.cancel();
}

function speakDialogue(line) {
  if (!line || !speechAvailable || !settings.soundOn || settings.sfxVolume === 0) return;
  const synthesis = window.speechSynthesis;
  synthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(line.text);
  utterance.lang = "hi-IN";
  utterance.volume = settings.sfxVolume / 100;
  const isBoss = line.speaker.includes("झोला") || line.speaker.includes("टोपी") ||
    line.speaker.includes("रॉकेट") || line.speaker.includes("निंजा");
  utterance.pitch = isBoss ? 0.78 : 1.08;
  utterance.rate = isBoss ? 0.92 : 1;
  const hindiVoice = synthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith("hi"));
  if (hindiVoice) utterance.voice = hindiVoice;
  synthesis.speak(utterance);
}

function selectLevel(level) {
  selectedLevel = Math.max(1, Math.min(5, Number(level)));
  document.querySelectorAll("[data-level]").forEach((button) => {
    const selected = Number(button.dataset.level) === selectedLevel;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  $("#level-preview").textContent = LEVEL_PREVIEWS[selectedLevel - 1];
  $("#play-button").textContent = `START LEVEL ${selectedLevel}  ↗`;
}

function renderAppearanceOptions() {
  const outfitOptions = $("#outfit-options");
  const skinOptions = $("#skin-options");
  outfitOptions.replaceChildren();
  skinOptions.replaceChildren();
  for (const outfit of PLAYER_OUTFITS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "outfit-option";
    button.dataset.outfit = outfit.id;
    button.textContent = outfit.label;
    button.setAttribute("aria-label", `Choose ${outfit.label}`);
    outfitOptions.append(button);
  }
  for (const skin of PLAYER_SKINS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "skin-option";
    button.dataset.skin = skin.id;
    button.style.setProperty("--skin-swatch", skin.color);
    button.title = `${skin.label} bag skin`;
    button.setAttribute("aria-label", `Choose ${skin.label} bag skin`);
    skinOptions.append(button);
  }
  updateAppearanceOptions();
}

function updateAppearanceOptions() {
  document.querySelectorAll("[data-outfit]").forEach((button) => {
    const selected = button.dataset.outfit === appearance.outfit;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  document.querySelectorAll("[data-skin]").forEach((button) => {
    const selected = button.dataset.skin === appearance.skin;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function updateWeaponControls(weapon) {
  const shortName = weapon.id === "rollingPin" ? "ROLL" : weapon.id.toUpperCase();
  const specialName = weapon.id === "spoon" ? "THROW" : weapon.id === "wok" ? "SMASH" : "BONK";
  const button = $("#weapon-button");
  button.textContent = `${weapon.icon} ${shortName}`;
  button.title = `Current weapon: ${weapon.label}. Press R or tap to switch.`;
  button.setAttribute("aria-label", `Switch weapon. Current weapon: ${weapon.label}`);
  $("#special-button").textContent = specialName;
  $("#special-button").setAttribute("aria-label", `${specialName.toLowerCase()} with ${weapon.label}`);
}

function syncMobileOrientation() {
  const isTouchDevice = matchMedia("(pointer: coarse)").matches;
  if (!document.body.classList.contains("game-playing") && game && !game.running) {
    game.showLobbyPreview();
  }
  const needsLandscape = document.body.classList.contains("game-playing") &&
    isTouchDevice &&
    matchMedia("(orientation: portrait)").matches;
  show(elements.rotatePrompt, needsLandscape);
  if (needsLandscape && game?.running) {
    game.pause();
    if (speechAvailable) window.speechSynthesis.pause();
    orientationPaused = true;
    show(elements.hint, false);
    show(elements.touchControls, false);
  } else if (!needsLandscape && orientationPaused && game) {
    orientationPaused = false;
    show(elements.pause, false);
    show(elements.hud, true);
    show(elements.hint, true);
    show(elements.touchControls, isTouchDevice);
    game.start();
    if (speechAvailable) window.speechSynthesis.resume();
    if (speechAvailable) window.speechSynthesis.resume();
  }
}

function requestLandscape() {
  if (!matchMedia("(pointer: coarse)").matches || typeof screen.orientation?.lock !== "function") return;
  screen.orientation.lock("landscape").catch((error) => {
    console.info("Landscape lock is unavailable; showing the rotate-phone prompt instead.", error);
  });
}

function releaseLandscape() {
  document.body.classList.remove("game-playing");
  if (typeof screen.orientation?.unlock === "function") screen.orientation.unlock();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.remove("hidden");
  elements.toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("visible");
    window.setTimeout(() => elements.toast.classList.add("hidden"), 220);
  }, 1450);
}

function updateHud({ health, veggies, level = 1, maxLevels = 5, bossStyle = "ALOO TOPI", bossActive = false, bossHealth = 0, bossMaxHealth = 0, bossPhase = 1, bossPhaseName = "NORMAL" }) {
  $("#health-bar").style.width = `${health}%`;
  $("#health-bar").style.background = health < 30 ? "#ff755e" : "";
  $("#veggie-count").textContent = String(veggies);
  $("#mission-kicker").textContent = `LEVEL ${level} / ${maxLevels}`;
  const progress = bossActive
    ? 100 - bossHealth / Math.max(1, bossMaxHealth) * 100
    : 0;
  $("#mission-progress").style.width = `${progress}%`;
  $("#mission-text").textContent = bossActive
    ? `${bossStyle} is here · veggies heal (${veggies}/3)`
    : `Level ${level} · ${bossStyle} showdown`;
  show($("#boss-health-wrap"), bossActive);
  $("#boss-health-bar").style.width = `${bossHealth / Math.max(1, bossMaxHealth) * 100}%`;
  $("#boss-health-text").textContent = `${bossHealth} / ${bossMaxHealth}`;
  $("#boss-name").textContent = `${bossStyle} · JHOLA MANAV`;
  $("#boss-phase-label").textContent = `PHASE ${bossPhase} · ${bossPhaseName}`;
}

function startGame() {
  stopDialogueVoice();
  if (!game) {
    game = createGame();
  } else {
    game.reset(selectedLevel);
  }
  game.setAppearance(appearance);
  ending = false;
  document.body.classList.add("game-playing");
  show(elements.menu, false);
  show(elements.pause, false);
  show(elements.result, false);
  show(elements.hud, true);
  show(elements.dialogue, false);
  show(elements.touchControls, matchMedia("(pointer: coarse)").matches);
  show(elements.hint, true);
  elements.hint.textContent = matchMedia("(pointer: coarse)").matches
    ? "D-pad move · WEAPON cycles · DANCE speaks · attack / dodge / jump / special · RUN"
    : "WASD move · R switch weapon · C dance + dialogue · Space attack · F kick · Q dodge · J jump · E special · Shift sprint";
  game.start();
  requestLandscape();
  syncMobileOrientation();
  audio.unlock().catch((error) => console.warn("Audio could not start.", error));
}

function createGame() {
  return new Game({
    mount: $("#game-view"),
    settings,
    audio,
    initialLevel: selectedLevel,
    appearance,
    onHud: updateHud,
    onToast: showToast,
    onEnd: endGame,
    onWeaponChange: updateWeaponControls,
    onDialogue: (line) => {
      show(elements.dialogue, Boolean(line));
      if (line) {
        elements.dialogueSpeaker.textContent = line.speaker;
        elements.dialogueText.textContent = line.text;
        speakDialogue(line);
      }
    },
  });
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (typeof $("#game-root").requestFullscreen !== "function") {
      throw new Error("Fullscreen is not supported by this browser.");
    }
    await $("#game-root").requestFullscreen({ navigationUI: "hide" });
  } catch (error) {
    console.warn("Could not change fullscreen mode.", error);
    showToast("Fullscreen is not available in this browser.");
  }
}

function updateFullscreenButtons() {
  const fullscreen = Boolean(document.fullscreenElement);
  const button = $("#fullscreen-button");
  button.textContent = fullscreen ? "×" : "⛶";
  button.setAttribute("aria-label", fullscreen ? "Exit fullscreen" : "Enter fullscreen");
  button.title = fullscreen ? "Exit fullscreen" : "Play fullscreen";
  $("#pause-fullscreen-button").innerHTML = fullscreen
    ? 'EXIT FULLSCREEN <span>×</span>'
    : 'FULLSCREEN <span>⛶</span>';
}

function pauseGame() {
  if (!game || !game.running) return;
  orientationPaused = false;
  game.pause();
  if (speechAvailable) window.speechSynthesis.pause();
  show(elements.pause, true);
  show(elements.hint, false);
  show(elements.touchControls, false);
}

function endGame(won) {
  if (ending) return;
  ending = true;
  stopDialogueVoice();
  game.pause();
  orientationPaused = false;
  releaseLandscape();
  show(elements.hud, false);
  show(elements.touchControls, false);
  show(elements.hint, false);
  show(elements.dialogue, false);
  $("#result-kicker").textContent = won ? "NEIGHBOURHOOD LEGEND" : "THAT'S A WRAP";
  $("#result-title").textContent = won ? "झोलामानव हार गया!" : "TAKE FIVE.";
  $("#result-message").textContent = won
    ? `You beat ${game.boss.styleName} in Level ${game.level}! The chairs celebrate as the market crowd returns.`
    : `Jholamanav won Level ${game.level}. Collect vegetables for health and try again!`;
  show(elements.result, true);
}

function openSettings(from = "menu") {
  settingsReturn = from;
  $("#sound-toggle").checked = settings.soundOn;
  $("#music-volume").value = String(settings.musicVolume);
  $("#sfx-volume").value = String(settings.sfxVolume);
  $("#quality-select").value = settings.quality;
  show(elements.settings, true);
}

function closeSettings() {
  show(elements.settings, false);
  if (settingsReturn === "pause") show(elements.pause, true);
}

function setSetting(key, value) {
  settings = { ...settings, [key]: value };
  saveSettings(settings);
  audio.update(settings);
  if ((key === "soundOn" && !value) || (key === "sfxVolume" && value === 0)) {
    stopDialogueVoice();
  }
  if (key === "quality" && game) game.setQuality(value);
}

document.querySelectorAll("[data-level]").forEach((button) => {
  button.addEventListener("click", () => selectLevel(button.dataset.level));
});
$("#play-button").addEventListener("click", startGame);
$("#settings-button").addEventListener("click", () => openSettings("menu"));
$("#pause-button").addEventListener("click", pauseGame);
$("#weapon-button").addEventListener("click", () => game?.attack("cycleWeapon"));
$("#emote-button").addEventListener("click", () => game?.attack("dance"));
$("#fullscreen-button").addEventListener("click", toggleFullscreen);
$("#pause-fullscreen-button").addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", updateFullscreenButtons);
$("#resume-button").addEventListener("click", () => {
  show(elements.pause, false);
  show(elements.hint, true);
  show(elements.touchControls, matchMedia("(pointer: coarse)").matches);
  game.start();
});
$("#pause-settings-button").addEventListener("click", () => {
  show(elements.pause, false);
  openSettings("pause");
});
$("#close-settings").addEventListener("click", closeSettings);
$("#home-button").addEventListener("click", () => {
  stopDialogueVoice();
  orientationPaused = false;
  releaseLandscape();
  show(elements.pause, false);
  show(elements.hud, false);
  show(elements.hint, false);
  show(elements.touchControls, false);
  show(elements.menu, true);
  game.pause();
  game.showLobbyPreview();
});
$("#replay-button").addEventListener("click", startGame);
$("#result-home-button").addEventListener("click", () => {
  show(elements.result, false);
  show(elements.menu, true);
  game.showLobbyPreview();
});
$("#outfit-options").addEventListener("click", (event) => {
  const button = event.target.closest("[data-outfit]");
  if (!button) return;
  appearance = { ...appearance, outfit: button.dataset.outfit };
  saveAppearance(appearance);
  updateAppearanceOptions();
  game?.setAppearance(appearance);
});
$("#skin-options").addEventListener("click", (event) => {
  const button = event.target.closest("[data-skin]");
  if (!button) return;
  appearance = { ...appearance, skin: button.dataset.skin };
  saveAppearance(appearance);
  updateAppearanceOptions();
  game?.setAppearance(appearance);
});
$("#sound-toggle").addEventListener("change", (event) => setSetting("soundOn", event.target.checked));
$("#music-volume").addEventListener("input", (event) => setSetting("musicVolume", Number(event.target.value)));
$("#sfx-volume").addEventListener("input", (event) => setSetting("sfxVolume", Number(event.target.value)));
$("#quality-select").addEventListener("change", (event) => setSetting("quality", event.target.value));
renderAppearanceOptions();
game = createGame();
game.showLobbyPreview();
document.addEventListener("keydown", (event) => {
  if (event.code === "Escape" && game?.running) pauseGame();
});
window.addEventListener("orientationchange", syncMobileOrientation);
window.addEventListener("resize", syncMobileOrientation);
window.addEventListener("beforeunload", () => {
  stopDialogueVoice();
  if (game) game.dispose();
  audio.dispose();
});

window.setTimeout(() => {
  elements.loading.style.opacity = "0";
  window.setTimeout(() => elements.loading.remove(), 450);
}, 650);
