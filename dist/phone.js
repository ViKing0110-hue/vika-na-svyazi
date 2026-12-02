import * as T from './three.module.min.js';
import { drawNameArtwork, makeStickerArtwork } from './sticker-art.js';

const material = (color, metalness = 0, roughness = .35) => new T.MeshStandardMaterial({ color, metalness, roughness });

function roundedPath(path, w, h, radius) {
  const x = -w / 2;
  const y = -h / 2;
  path.moveTo(x + radius, y);
  path.lineTo(x + w - radius, y);
  path.quadraticCurveTo(x + w, y, x + w, y + radius);
  path.lineTo(x + w, y + h - radius);
  path.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  path.lineTo(x + radius, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - radius);
  path.lineTo(x, y + radius);
  path.quadraticCurveTo(x, y, x + radius, y);
  return path;
}

function slab(w, h, depth, radius, surface, bevel = .033, inset = 0) {
  const shape = roundedPath(new T.Shape(), w, h, radius);
  if (inset) shape.holes.push(roundedPath(new T.Path(), w - inset * 2, h - inset * 2, radius - inset / 2));
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: Math.max(depth - bevel * 2, .001), bevelEnabled: Boolean(bevel),
    bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 16, steps: 1,
  });
  geometry.translate(0, 0, -Math.max(depth - bevel * 2, .001) / 2);
  return new T.Mesh(geometry, surface);
}

function disc(radius, depth, surface, x, y, z) {
  const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, depth, 56), surface);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  return mesh;
}

function orb(surface, x, y, z, scale) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 28, 18), surface);
  mesh.position.set(x, y, z);
  mesh.scale.set(...scale);
  return mesh;
}

const stickerZones = [
  { x: 0, y: .89, width: 1.85, height: .30, radius: .14, artwork: 'iskro' },
  { x: -.63, y: -1.61, width: 1.04, height: .91, radius: .20, artwork: 'kursor', square: true },
  { x: .63, y: -1.61, width: 1.04, height: .91, radius: .20, artwork: 'paketa', square: true },
  { x: 0, y: -2.40, width: 1.86, height: .46, radius: .21, artwork: 'vozduh' },
];

function stickerSample(zone) {
  const { artwork, width, height, square } = zone;
  const sampleWidth = square ? height : width;
  const texture = new T.CanvasTexture(makeStickerArtwork(artwork, sampleWidth / height));
  texture.colorSpace = T.SRGBColorSpace;
  const surface = new T.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .3, toneMapped: false });
  const sweep = { value: 0 };
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.foilSweep = sweep;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float foilSweep;')
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        {
        float axis = vMapUv.x + .55 * vMapUv.y;
        float band = axis - (.77 + foilSweep);
        float sheen = exp(-band * band * 11.0);
        float reflection = exp(-pow(abs(band + .075) * 16.0, 2.0));
        float secondReflection = exp(-pow(abs(band - .052) * 43.0, 2.0));
        vec3 spectrum = .52 + .42 * cos(
          6.2831853 * (band * 1.65 + foilSweep * .48 + vec3(.02, .35, .63))
        );
        float ink = smoothstep(.015, .40, max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b));
        vec3 gloss = spectrum * sheen * .15 + vec3(.22) * reflection + vec3(.10) * secondReflection;
        diffuseColor.rgb += (1.0 - diffuseColor.rgb) * gloss * (.43 + .57 * ink);
        }
      `);
  };
  surface.userData.foilSweep = sweep;
  return new T.Mesh(new T.PlaneGeometry(sampleWidth, height), surface);
}

function stickerSlot(zone) {
  const { x, y, width, height, radius } = zone;
  const border = roundedPath(new T.Path(), width, height, radius);
  const outline = new T.Line(
    new T.BufferGeometry().setFromPoints(border.getSpacedPoints(96)),
    new T.LineDashedMaterial({ color: 0x784bd1, dashSize: .073, gapSize: .045, toneMapped: false }),
  );
  outline.computeLineDistances();
  const sample = stickerSample(zone);
  sample.visible = false;
  const rim = .026;
  const frame = roundedPath(new T.Shape(), width, height, radius);
  frame.holes.push(roundedPath(new T.Path(), width - rim * 2, height - rim * 2, radius - rim));
  const highlight = new T.Mesh(
    new T.ShapeGeometry(frame),
    new T.MeshBasicMaterial({ color: 0x5221cd, toneMapped: false }),
  );
  highlight.position.z = .012;
  highlight.visible = false;
  const group = new T.Group();
  group.position.set(x, y, .208);
  group.add(outline, sample, highlight);
  return { group, outline, sample, highlight, artwork: sample.material.map };
}

function phone(redraw) {
  const group = new T.Group();
  const silver = material(0xc9cbce, .78, .28);
  const back = material(0xe5e6e8, .28, .39);
  const graphite = material(0x24262b, .19, .32);
  const bright = material(0xe3e4e7, .79, .21);
  const caseMaterial = new T.MeshPhysicalMaterial({
    color: 0xd0d6db, metalness: .18, roughness: .16, transparent: true, opacity: .53,
    clearcoat: 1, side: T.DoubleSide, depthWrite: false,
  });
  const body = slab(2.77, 5.79, .28, .33, silver, .065);
  const glass = slab(2.66, 5.62, .08, .28, back, .026);
  glass.position.z = .14;
  const bumper = slab(2.94, 5.98, .40, .37, caseMaterial, .048, .09);
  bumper.renderOrder = 2;
  const display = slab(2.67, 5.67, .075, .31, graphite, .02);
  display.position.z = -.14;
  const screen = slab(2.53, 5.50, .022, .27, material(0x191c22, .28, .21), .008);
  screen.position.z = -.179;
  const cameraPlate = slab(2.68, 1.58, .27, .28, silver, .073);
  cameraPlate.position.set(0, 2.02, .24);
  group.add(body, glass, bumper, display, screen, cameraPlate);

  const lenses = [[-.88, 2.42], [-.88, 1.59], [-.14, 2.00]];
  const lensGlass = new T.MeshPhysicalMaterial({ color: 0x080d16, metalness: .52, roughness: .11, clearcoat: 1 });
  for (const [x, y] of lenses) {
    group.add(disc(.387, .14, bright, x, y, .436));
    group.add(disc(.348, .087, graphite, x, y, .494));
    group.add(disc(.298, .055, lensGlass, x, y, .528));
    group.add(orb(material(0x152131, .52, .14), x, y, .555, [.174, .174, .021]));
    group.add(orb(material(0x2b425b, .45, .18), x - .021, y + .024, .574, [.070, .062, .009]));
  }
  group.add(disc(.162, .033, bright, .865, 2.43, .387));
  group.add(disc(.127, .021, material(0xfff4dc, .14, .20), .865, 2.43, .413));
  group.add(disc(.111, .028, graphite, .89, 1.66, .398));
  group.add(disc(.034, .016, graphite, .93, 2, .389));
  for (const [x, y, length] of [[1.423, 1.34, .55], [-1.423, 1.64, .24], [-1.423, 1.14, .36], [-1.423, .64, .36]]) {
    const button = slab(.102, length, .16, .038, bright, .026);
    button.position.set(x, y, -.005);
    group.add(button);
  }
  const port = slab(.39, .10, .09, .038, graphite, .012);
  port.rotation.x = Math.PI / 2;
  port.position.set(0, -2.931, .002);
  group.add(port);

  const textureLoader = new T.TextureLoader();
  const stickers = stickerZones.map(stickerSlot);
  const { grip, mark } = popsocket(textureLoader, redraw);
  grip.position.set(0, -.20, .209);
  const cursorSticker = stickers[stickerZones.findIndex(({ artwork }) => artwork === 'kursor')];
  const { charm, artwork: charmArtwork } = merchCharm(cursorSticker.sample.material.map);
  charm.position.set(-1.04, -2.90, .10);
  group.add(...stickers.map((sticker) => sticker.group), grip, charm);
  return { group, stickers, grip, mark, charm, charmArtwork };
}

function merchCharm(texture) {
  const charm = new T.Group();
  const hardware = material(0xa8a8ad, .75, .24);
  for (const [x, y, angle] of [[-.04, -.12, .22], [-.15, -.26, .58], [-.28, -.41, .29]]) {
    const link = new T.Mesh(new T.TorusGeometry(.10, .023, 12, 32), hardware);
    link.position.set(x, y, .10);
    link.scale.x = .66;
    link.rotation.set(0, angle * 1.25, -angle);
    charm.add(link);
  }

  const tag = new T.Group();
  tag.position.set(-.43, -.88, .10);
  tag.rotation.z = -.31;
  tag.add(slab(.96, .96, .125, .19, material(0x352241, .03, .46), .038));
  const face = slab(.77, .77, .04, .155, material(0xe9e4df, .04, .43), .012);
  face.position.z = .066;
  tag.add(face);
  const artwork = new T.Mesh(
    new T.PlaneGeometry(.85, .85),
    new T.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .3, toneMapped: false }),
  );
  artwork.position.z = .089;
  artwork.visible = false;
  tag.add(artwork);
  charm.add(tag);
  return { charm, artwork };
}

function popsocket(textureLoader, redraw) {
  const grip = new T.Group();
  const graphite = material(0x24262b, .19, .32);
  grip.add(disc(.83, .080, graphite, 0, 0, .038));
  grip.add(disc(.79, .030, material(0x42444a, .45, .32), 0, 0, .081));
  grip.add(disc(.39, .195, graphite, 0, 0, .141));
  grip.add(disc(.64, .12, graphite, 0, 0, .255));
  grip.add(disc(.60, .035, material(0xf6efe0, .1, .30), 0, 0, .329));
  const artwork = textureLoader.load('./popgrip-tok.webp', redraw);
  artwork.colorSpace = T.SRGBColorSpace;
  const mark = new T.Mesh(
    new T.CircleGeometry(.596, 64),
    new T.MeshBasicMaterial({ map: artwork, toneMapped: false }),
  );
  mark.position.z = .3485;
  mark.visible = false;
  grip.add(mark);
  return { grip, mark };
}

function setLighting(scene, renderer) {
  scene.add(new T.HemisphereLight(0xffffff, 0xb5afb0, 2.1));
  for (const [intensity, position] of [[2.25, [-4, 7, 8]], [1.25, [5, 2, 3]], [1.3, [1, 3, -6]]]) {
    const light = new T.DirectionalLight(0xffffff, intensity);
    light.position.set(...position);
    scene.add(light);
  }
  const studio = new T.Scene();
  studio.background = new T.Color(0x74777d);
  const panel = (w, h, x, y, z, color) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  panel(5, 8, -7, 3, 5, 0xffffff);
  panel(3, 9, 7, 2, 3, 0xe7ecf7);
  panel(5, 8, 0, 4, -6, 0xffffff);
  panel(2, 9, 1, -5, 3, 0x363941);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, .05).texture;
  scene.environmentIntensity = .72;
  pmrem.dispose();
  studio.traverse((object) => {
    object.geometry?.dispose();
    object.material?.dispose();
  });
}

export function mountPhone(stage, pins, poster, reset) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.insertBefore(renderer.domElement, poster.nextSibling);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera();
  camera.position.set(0, 0, 20);
  setLighting(scene, renderer);
  const { group: model, stickers, grip, mark: gripArtwork, charm, charmArtwork } = phone(schedule);
  model.position.y = .46;
  model.rotation.order = 'YXZ';
  scene.add(model);
  const anchors = stickers.map(({ group }, index) => {
    const { x, width, height } = stickerZones[index];
    const side = x < 0 ? -1 : 1;
    return {
      object: group,
      point: new T.Vector3(width * .50 * side, height * .43, .035),
      previewPoint: new T.Vector3(1.68 * side - x, 0, .035),
    };
  });
  anchors.push({ object: grip, point: new T.Vector3(.47, .43, .37) });
  anchors.push({ object: charm, point: new T.Vector3(-.70, -.56, .26) });
  const vector = new T.Vector3();
  const initial = { x: -.09, y: -.29, z: -.17 };
  const rotation = { ...initial };
  const direction = new T.Vector3();
  let frame = null;
  let drag = null;
  let showingExample = false;

  function paint() {
    frame = null;
    model.rotation.set(rotation.x, rotation.y, rotation.z);
    if (showingExample) {
      stickers.forEach(({ sample }, index) => {
        sample.material.userData.foilSweep.value =
          Math.sin(rotation.y + .29) * .85 + Math.sin(rotation.x + .09) * .63 + (index - 1.5) * .15;
      });
    }
    renderer.render(scene, camera);
    direction.set(0, 0, 1).applyQuaternion(model.quaternion);
    const frontVisible = direction.z > .21;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    anchors.forEach(({ object, point, previewPoint }, index) => {
      vector.copy(previewSticker && previewPoint ? previewPoint : point);
      object.localToWorld(vector);
      vector.project(camera);
      const mark = pins[index];
      const showPin = !showingExample || (previewSticker && index < stickers.length);
      mark.hidden = !showPin || !frontVisible || Math.abs(vector.x) > .91 || Math.abs(vector.y) > .91;
      mark.style.left = (vector.x + 1) * width / 2 + 'px';
      mark.style.top = (1 - vector.y) * height / 2 + 'px';
    });
  }

  function schedule() {
    if (frame === null) frame = requestAnimationFrame(paint);
  }

  function size() {
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    const aspect = width / height;
    const half = Math.max(4, 2.38 / aspect);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.near = .1;
    camera.far = 50;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    schedule();
  }

  function restore() {
    Object.assign(rotation, initial);
    reset.hidden = true;
    schedule();
  }

  const turn = (dx, dy) => {
    rotation.y = (rotation.y + dx) % (Math.PI * 2);
    rotation.x = T.MathUtils.clamp(rotation.x + dy, -1.1, 1.1);
    reset.hidden = false;
    schedule();
  };

  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary || event.target.closest('button')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    turn((event.clientX - drag.x) * .012, (event.clientY - drag.y) * .009);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const name of ['lostpointercapture', 'pointerup', 'pointercancel']) {
    stage.addEventListener(name, (event) => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      stage.classList.remove('dragging');
    });
  }
  stage.addEventListener('keydown', (event) => {
    if (event.target !== stage) return;
    const moves = { ArrowLeft: [-.18,0], ArrowRight: [.18,0], ArrowUp: [0,-.16], ArrowDown: [0,.16] };
    if (moves[event.key]) turn(...moves[event.key]);
    else if (event.key === 'Home') restore();
    else return;
    event.preventDefault();
  });
  reset.addEventListener('click', () => { restore(); stage.focus(); });
  new ResizeObserver(size).observe(stage);
  size();
  poster.hidden = true;
  let nameTexture;
  let nameAspect;
  let previewSticker;
  return {
    restore,
    showExample(example) {
      showingExample = example;
      for (const { outline, sample, highlight } of stickers) {
        outline.visible = !example && !highlight.visible;
        sample.visible = example;
      }
      gripArtwork.visible = example;
      charmArtwork.visible = example;
      schedule();
    },
    highlightSticker(index, enabled) {
      const sticker = stickers[index];
      if (!sticker) return;
      sticker.highlight.visible = enabled;
      sticker.outline.visible = !showingExample && !enabled;
      schedule();
    },
    previewName(index, text) {
      if (previewSticker) previewSticker.sample.material.map = previewSticker.artwork;
      previewSticker = stickers[index];
      if (previewSticker) {
        const { width, height } = previewSticker.sample.geometry.parameters;
        const aspect = width / height;
        if (aspect !== nameAspect) {
          nameTexture?.dispose();
          nameTexture = new T.CanvasTexture(document.createElement('canvas'));
          nameTexture.colorSpace = T.SRGBColorSpace;
          nameAspect = aspect;
        }
        drawNameArtwork(nameTexture.image, text, aspect);
        nameTexture.needsUpdate = true;
        previewSticker.sample.material.map = nameTexture;
      }
      schedule();
    },
  };
}
