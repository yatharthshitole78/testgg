const STORAGE_KEY = "jholamanav-settings-v1";
const APPEARANCE_KEY = "jholamanav-appearance-v1";

const DEFAULTS = {
  soundOn: true,
  musicVolume: 28,
  sfxVolume: 65,
  quality: "medium",
};

const QUALITY = {
  low: { pixelRatio: 0.75, shadows: false, shadowMapSize: 512, fogFar: 115, dprCap: 1 },
  medium: { pixelRatio: 1, shadows: true, shadowMapSize: 1024, fogFar: 155, dprCap: 1.35 },
  high: { pixelRatio: 1, shadows: true, shadowMapSize: 2048, fogFar: 210, dprCap: 2 },
};

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      soundOn: typeof saved.soundOn === "boolean" ? saved.soundOn : DEFAULTS.soundOn,
      musicVolume: clampNumber(saved.musicVolume, 0, 100, DEFAULTS.musicVolume),
      sfxVolume: clampNumber(saved.sfxVolume, 0, 100, DEFAULTS.sfxVolume),
      quality: QUALITY[saved.quality] ? saved.quality : DEFAULTS.quality,
    };
  } catch (error) {
    console.warn("Could not read saved game settings; using defaults.", error);
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn("Could not save game settings.", error);
  }
}

export function loadAppearance(outfits, skins) {
  try {
    const saved = JSON.parse(localStorage.getItem(APPEARANCE_KEY) || "{}");
    const outfit = outfits.some((option) => option.id === saved.outfit) ? saved.outfit : outfits[0].id;
    const skin = skins.some((option) => option.id === saved.skin) ? saved.skin : skins[0].id;
    return { outfit, skin };
  } catch (error) {
    console.warn("Could not read saved character appearance; using defaults.", error);
    return { outfit: outfits[0].id, skin: skins[0].id };
  }
}

export function saveAppearance(appearance) {
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance));
  } catch (error) {
    console.warn("Could not save character appearance.", error);
  }
}

export function getQualitySettings(quality) {
  return QUALITY[quality] || QUALITY.medium;
}

function clampNumber(value, min, max, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}
