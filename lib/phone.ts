import * as THREE from "three";
import { mix, smooth } from "@/lib/scroll";

type PartName =
  | "frame" | "back" | "board" | "battery" | "camera"
  | "port" | "display" | "oldGlass" | "newGlass";

type Part = {
  group: THREE.Group;
  closed: number;
  open: number;
  fade: number;
  materials: { material: THREE.Material; base: number }[];
};

export type FrameState = {
  progress: number;
  activePart: number; // -1 = none, 0 screen, 1 battery, 2 port, 3 camera
  time: number;
  mouseX: number;
  mouseY: number;
  still: boolean;
};

const HIGHLIGHT: PartName[][] = [["oldGlass", "display"], ["battery"], ["port"], ["camera"]];

// progress, x (share of view width), y, scale, turn, tilt, roll, opened
const KEYS = [
  [0, 0, -2.55, 1.3, -0.25, 0.1, 0, 0],
  [0.11, 0, -0.1, 1.1, 0.4, 0.05, 0, 0],
  [0.19, 0.21, 0, 1.05, -0.45, 0.1, 0.08, 0],
  [0.33, 0.22, 0, 0.9, -0.95, 0.3, 0.05, 1],
  [0.57, 0.22, 0, 0.98, -1.08, 0.2, 0.03, 1],
  [0.71, 0.22, 0, 0.92, -0.85, 0.26, 0.03, 1],
  [0.85, 0.21, 0, 1.06, -6.283, 0.05, 0, 0],
  [1, 0.21, 0, 1.14, -6.62, 0.05, 0.04, 0],
];

function poseAt(p: number) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const t = smooth(KEYS[i][0], KEYS[i + 1][0], p);
  return KEYS[i].map((value, j) => mix(value, KEYS[i + 1][j], t));
}

function roundedRect<T extends THREE.Path>(path: T, w: number, h: number, r: number): T {
  const x = -w / 2;
  const y = -h / 2;
  const q = Math.PI / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.absarc(x + w - r, y + r, r, -q, 0, false);
  path.lineTo(x + w, y + h - r);
  path.absarc(x + w - r, y + h - r, r, 0, q, false);
  path.lineTo(x + r, y + h);
  path.absarc(x + r, y + h - r, r, q, q * 2, false);
  path.lineTo(x, y + r);
  path.absarc(x + r, y + r, r, q * 2, q * 3, false);
  return path;
}

function slab(w: number, h: number, r: number, depth: number, bevel: number, wall = 0) {
  const shape = roundedRect(new THREE.Shape(), w - bevel * 2, h - bevel * 2, r);
  if (wall) {
    shape.holes.push(roundedRect(new THREE.Path(), w - wall * 2, h - wall * 2, r - 0.04));
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 20,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function screenTexture(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1064;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.beginPath();
    ctx.moveTo(70, 0);
    ctx.arcTo(512, 0, 512, 1064, 70);
    ctx.arcTo(512, 1064, 0, 1064, 70);
    ctx.arcTo(0, 1064, 0, 0, 70);
    ctx.arcTo(0, 0, 512, 0, 70);
    ctx.closePath();
    ctx.clip();
    draw(ctx);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function drawCracks(ctx: CanvasRenderingContext2D) {
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rays = 19;
  const cx = 345;
  const cy = 280;
  const rows: number[][][] = [];

  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";

  for (let i = 0; i < rays; i++) {
    const angle = (i / rays) * Math.PI * 2 + random() * 0.22;
    const row: number[][] = [];
    let x = cx;
    let y = cy;
    for (let k = 1; k < 11; k++) {
      const distance = k * k * 6 + k * 16;
      const bend = angle + (random() - 0.5) * 0.16;
      ctx.globalAlpha = 0.95 - k * 0.06;
      ctx.lineWidth = (1.2 + random() * 2.2) * (1 - k * 0.05);
      ctx.beginPath();
      ctx.moveTo(x, y);
      x = cx + Math.cos(bend) * distance;
      y = cy + Math.sin(bend) * distance;
      ctx.lineTo(x, y);
      ctx.stroke();
      row.push([x, y]);
    }
    rows.push(row);
  }

  ctx.lineWidth = 1.1;
  for (let k = 0; k < 6; k++) {
    for (let i = 0; i < rays; i++) {
      if (random() <= 0.3) continue;
      const a = rows[i][k];
      const b = rows[(i + 1) % rays][k];
      ctx.globalAlpha = 0.8 - k * 0.09;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
      if (k < 2) {
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.fill();
      }
    }
  }
}

function drawRepairedScreen(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#120203";
  ctx.fillRect(0, 0, 512, 1064);
  const glows: [string, number, number][] = [
    ["#5c0a0d", 500, 495],
    ["#a81216", 640, 405],
    ["#ff2125", 780, 322],
    ["#ff7a5c", 890, 195],
  ];
  for (const [color, y, radius] of glows) {
    const g = ctx.createRadialGradient(330, y, 10, 330, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 1064);
  }
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = "600 44px sans-serif";
  ctx.fillText("Repaired", 256, 210);
  ctx.font = "30px sans-serif";
  ctx.fillText("Ready to test", 256, 256);
}

function studioLight(renderer: THREE.WebGLRenderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x060607);
  const lamp = (
    w: number, h: number, x: number, y: number, z: number, color: number, power: number
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        side: THREE.DoubleSide,
      })
    );
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  lamp(5, 9, -8, 3, 4, 0xffffff, 9);
  lamp(9, 2, 0, 9, 1, 0xffffff, 7);
  lamp(1.2, 10, 8, 0, 3, 0xffffff, 6);
  lamp(3, 9, 7, 0, -6, 0xff2125, 9);
  lamp(5, 2, -2, -8, 4, 0xffffff, 1.5);

  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(studio, 0.03);
  generator.dispose();
  disposeScene(studio);
  return target;
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((m: THREE.Material) => {
      if ("map" in m && m.map instanceof THREE.Texture) m.map.dispose();
      m.dispose();
    });
  });
}

export function createPhone(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 12;

  const environment = studioLight(renderer);
  scene.environment = environment.texture;

  const key = new THREE.DirectionalLight(0xffffff, 2.8);
  key.position.set(-4, 6, 8);
  const rim = new THREE.DirectionalLight(0xff2125, 4.4);
  rim.position.set(6, 1, -4);
  scene.add(key, rim);

  const phone = new THREE.Group();
  scene.add(phone);

  const makePart = (closed: number, open: number): Part => {
    const group = new THREE.Group();
    phone.add(group);
    return { group, closed, open, fade: 1, materials: [] };
  };

  const material = (
    part: Part,
    color: number,
    roughness: number,
    metalness = 0,
    extra: THREE.MeshPhysicalMaterialParameters = {}
  ) => {
    const base = extra.opacity ?? 1;
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      transparent: true,
      depthWrite: base === 1,
      ...extra,
    });
    part.materials.push({ material: m, base });
    return m;
  };

  const add = (
    part: Part, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0
  ) => {
    const mesh = new THREE.Mesh(geometry, m);
    mesh.position.set(x, y, z);
    part.group.add(mesh);
    return mesh;
  };

  const disc = (
    part: Part, radius: number, depth: number, m: THREE.Material, x: number, y: number, z: number
  ) => {
    add(part, new THREE.CylinderGeometry(radius, radius, depth, 48), m, x, y, z)
      .rotation.x = Math.PI / 2;
  };

  // Frame
  const frame = makePart(0, 0.05);
  const titanium = material(frame, 0x8f8b86, 0.28, 1);
  add(frame, slab(2.08, 4.24, 0.3, 0.2, 0.045, 0.1), titanium);
  add(frame, slab(1.86, 4.02, 0.22, 0.02, 0.005), material(frame, 0x2b2b2e, 0.5, 0.7), 0, 0, -0.07);
  [[1.04, 0.75, 0.55], [-1.04, 0.95, 0.28], [-1.04, 0.5, 0.28]].forEach(([x, y, h]) =>
    add(frame, new THREE.BoxGeometry(0.05, h, 0.09), titanium, x, y, 0)
  );

  // Back cover
  const back = makePart(-0.14, -1.05);
  add(back, slab(2.02, 4.18, 0.29, 0.02, 0.015),
    material(back, 0x3a0a0c, 0.16, 0.2, { clearcoat: 1, clearcoatRoughness: 0.05 }));
  add(back, slab(0.92, 0.92, 0.24, 0.07, 0.025),
    material(back, 0x250708, 0.2, 0.4, { clearcoat: 1 }), 0.46, 1.5, -0.07);
  const backRing = material(back, 0xaaa6a0, 0.2, 1);
  const backLens = material(back, 0x05070c, 0.05, 0.3, { clearcoat: 1 });
  [[0.68, 1.72], [0.25, 1.72], [0.46, 1.29]].forEach(([x, y]) => {
    disc(back, 0.19, 0.1, backRing, x, y, -0.14);
    disc(back, 0.15, 0.12, backLens, x, y, -0.14);
  });

  // Logic board
  const board = makePart(0, 0.45);
  add(board, slab(0.82, 1.55, 0.06, 0.03, 0.008), material(board, 0x0f4a31, 0.45, 0.1), 0.44, 1.02);
  const shield = material(board, 0xb8b8bb, 0.3, 1);
  const chip = material(board, 0x131316, 0.35, 0.2);
  const gold = material(board, 0xe0ac45, 0.22, 1);
  add(board, slab(0.36, 0.4, 0.03, 0.05, 0.008), chip, 0.28, 1.4, 0.04);
  add(board, slab(0.28, 0.34, 0.03, 0.05, 0.008), shield, 0.64, 1.4, 0.04);
  add(board, slab(0.62, 0.36, 0.03, 0.05, 0.008), shield, 0.44, 0.92, 0.04);
  for (let i = 0; i < 20; i++) {
    add(board, new THREE.BoxGeometry(0.035, 0.06, 0.03), gold,
      0.14 + (i % 10) * 0.066, i > 9 ? 0.53 : 0.42, 0.03);
  }

  // Battery
  const battery = makePart(0, 0.75);
  add(battery, slab(1.6, 1.75, 0.08, 0.07, 0.02), material(battery, 0x1d1d20, 0.55, 0.2), 0, -0.72);
  add(battery, new THREE.BoxGeometry(1.6, 0.09, 0.115), material(battery, 0xff2125, 0.4), 0, -0.2);

  // Camera
  const cameraPart = makePart(0, 0.95);
  add(cameraPart, slab(0.8, 0.95, 0.12, 0.07, 0.02),
    material(cameraPart, 0x3c3c41, 0.3, 1), -0.48, 1.42);
  const lensRing = material(cameraPart, 0xc4c0ba, 0.18, 1);
  const lens = material(cameraPart, 0x070a14, 0.04, 0.4, { clearcoat: 1 });
  [[-0.64, 1.65], [-0.33, 1.2]].forEach(([x, y]) => {
    disc(cameraPart, 0.19, 0.18, lensRing, x, y, 0.05);
    disc(cameraPart, 0.14, 0.2, lens, x, y, 0.05);
  });

  // Charging port
  const port = makePart(0, 0.95);
  add(port, slab(1.05, 0.2, 0.05, 0.04, 0.008), material(port, 0xc07a36, 0.3, 0.7), 0, -1.8);
  add(port, slab(0.42, 0.16, 0.07, 0.12, 0.01), material(port, 0xd8d5d0, 0.2, 1), 0, -1.86, 0.03);

  // Display
  const display = makePart(0.1, 1.5);
  add(display, slab(1.92, 4.08, 0.24, 0.015, 0.006),
    material(display, 0x050506, 0.12, 0.1, { clearcoat: 1 }));
  const screenOn = new THREE.MeshBasicMaterial({
    map: screenTexture(drawRepairedScreen),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  add(display, new THREE.PlaneGeometry(1.86, 4.02), screenOn, 0, 0, 0.03);

  // Old and new glass
  const glassOptions = {
    opacity: 0.2,
    envMap: environment.texture,
    envMapIntensity: 1.6,
  };
  const oldGlass = makePart(0.15, 2.15);
  add(oldGlass, slab(2.02, 4.18, 0.29, 0.02, 0.012),
    material(oldGlass, 0x9fb4c4, 0.04, 0, glassOptions));
  const cracks = new THREE.MeshBasicMaterial({
    map: screenTexture(drawCracks),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  oldGlass.materials.push({ material: cracks, base: 0.9 });
  add(oldGlass, new THREE.PlaneGeometry(1.96, 4.12), cracks, 0, 0, 0.03);

  const newGlass = makePart(0.15, 2.15);
  add(newGlass, slab(2.02, 4.18, 0.29, 0.02, 0.012),
    material(newGlass, 0xd6ecff, 0.02, 0, glassOptions));

  const parts: Record<PartName, Part> = {
    frame, back, board, battery, camera: cameraPart, port, display, oldGlass, newGlass,
  };

  let viewWidth = 8;
  let narrow = false;

  return {
    resize(width: number, height: number) {
      if (!width || !height) return;
      narrow = width < 768;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      viewWidth = 24 * Math.tan(Math.PI / 12) * camera.aspect;
    },

    render({ progress: p, activePart, time, mouseX, mouseY, still }: FrameState) {
      const [, x, y, scale, turn, tilt, roll, opened] = poseAt(p);
      const removeOld = smooth(0.6, 0.66, p);
      const addNew = smooth(0.63, 0.7, p);
      const active = activePart < 0 ? null : HIGHLIGHT[activePart];

      (Object.keys(parts) as PartName[]).forEach((name) => {
        const part = parts[name];
        const target = active && !active.includes(name) ? 0.16 : 1;
        part.fade += (target - part.fade) * (still ? 1 : 0.12);
        part.group.position.z = mix(part.closed, part.open, opened);

        let opacity = part.fade;
        if (name === "oldGlass") opacity *= 1 - removeOld;
        if (name === "newGlass") opacity *= addNew;
        part.group.visible = opacity > 0.01;
        part.materials.forEach(({ material: m, base }) => {
          m.opacity = base * opacity;
        });
      });

      oldGlass.group.position.x = -removeOld * 1.3;
      oldGlass.group.position.y = removeOld * 1.8;
      oldGlass.group.rotation.z = removeOld * 0.4;
      newGlass.group.position.y = (1 - addNew) * -2.2;
      screenOn.opacity = smooth(0.86, 0.92, p);

      // On phones, the model moves to the top half and shrinks
      const compact = narrow ? smooth(0.11, 0.19, p) : 0;
      const float = still ? 0 : Math.sin(time / 1500) * 0.05;
      phone.position.set(narrow ? 0 : x * viewWidth, y + compact * 1.35 + float, 0);
      phone.scale.setScalar(scale * (narrow ? mix(0.85, 0.56, compact) : 1));
      phone.rotation.set(tilt + mouseY * 0.16, turn + mouseX * 0.3, roll);
      renderer.render(scene, camera);
    },

    dispose() {
      disposeScene(scene);
      environment.dispose();
      renderer.dispose();
    },
  };
}
