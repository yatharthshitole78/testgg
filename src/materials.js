import * as THREE from "three";

export function createCardboardMaterial(baseColor) {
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

export function createJuteBagMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#b99a6d";
  context.fillRect(0, 0, 128, 128);

  context.globalAlpha = 0.24;
  for (let y = 0; y < 128; y += 4) {
    context.fillStyle = y % 8 === 0 ? "#72583c" : "#f0d7a4";
    context.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 4) {
    context.fillStyle = x % 8 === 0 ? "#745a3d" : "#f0d7a4";
    context.fillRect(x, 0, 1, 128);
  }
  context.globalAlpha = 1;
  context.fillStyle = "#50704a";
  context.font = "bold 22px serif";
  context.fillText("झोला", 16, 59);
  context.fillStyle = "#a74936";
  context.font = "bold 17px serif";
  context.fillText("सामान", 48, 91);
  context.strokeStyle = "#50704a";
  context.lineWidth = 3;
  context.strokeRect(8, 24, 112, 78);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return new THREE.MeshStandardMaterial({ map: texture, color: 0xffffff, roughness: 1 });
}
