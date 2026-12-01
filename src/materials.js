import * as THREE from "three";

export function createCardboardMaterial(baseColor = "#fffaf0") {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  context.fillStyle = baseColor;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalAlpha = 0.12;
  context.fillStyle = "#f4d5a5";
  for (let i = 0; i < 80; i += 1) {
    const x = (i * 37 + 11) % 64;
    const y = (i * 23 + 5) % 64;
    context.fillRect(x, y, 1 + (i % 3), 1);
  }
  context.globalAlpha = 0.09;
  context.fillStyle = "#53391f";
  for (let y = 5; y < 64; y += 12) context.fillRect(0, y, 64, 1);
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, color: 0xffffff, roughness: 0.96 });
}

export function createMarketBagLabelMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 420;
  const context = canvas.getContext("2d");
  context.fillStyle = "#f4c51e";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#c6322d";
  context.lineWidth = 18;
  context.strokeRect(9, 9, 494, 402);

  context.fillStyle = "#25211d";
  context.fillRect(18, 18, 476, 58);
  context.fillStyle = "#fff5db";
  context.font = "bold 30px 'Noto Sans Devanagari', sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("झोला मानव · बाज़ार स्पेशल", 256, 47, 456);

  context.fillStyle = "#c6322d";
  context.fillRect(18, 78, 476, 54);
  context.fillStyle = "#fff4d5";
  context.font = "bold 32px 'Noto Sans Devanagari', sans-serif";
  context.fillText("भारत की पसंद", 256, 105);

  context.fillStyle = "#c6322d";
  context.font = "900 112px 'Noto Sans Devanagari', sans-serif";
  context.fillText("झोला", 256, 238);
  context.fillStyle = "#25211d";
  context.font = "bold 50px 'Noto Sans Devanagari', sans-serif";
  context.fillText("ताज़ा माल", 256, 300);

  context.fillStyle = "#c6322d";
  context.fillRect(18, 334, 476, 42);
  context.fillStyle = "#fff4d5";
  context.font = "bold 25px 'Noto Sans Devanagari', sans-serif";
  context.fillText("इन्दौर · सब्ज़ी मंडी", 256, 355);
  context.fillStyle = "#25211d";
  context.font = "bold 22px 'Noto Sans Devanagari', sans-serif";
  context.fillText("ताज़ा • मस्त • दमदार", 256, 392);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
}

export function createJuteBagMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#f4e3c5";
  context.fillRect(0, 0, 128, 128);

  context.globalAlpha = 0.18;
  for (let y = 0; y < 128; y += 4) {
    context.fillStyle = y % 8 === 0 ? "#9d805c" : "#fff8e9";
    context.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 4) {
    context.fillStyle = x % 8 === 0 ? "#9d805c" : "#fff8e9";
    context.fillRect(x, 0, 1, 128);
  }
  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return new THREE.MeshStandardMaterial({ map: texture, color: 0xffffff, roughness: 1 });
}
