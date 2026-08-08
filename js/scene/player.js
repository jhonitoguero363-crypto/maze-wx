/**
 * 多款程序化探险者（统一接口：root / light / setFacing / update / dispose）
 */

function makeMat(THREE, opts) {
  return new THREE.MeshStandardMaterial(opts);
}

function disposeRoot(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  root.clear();
}

const STYLES = {
  lantern: {
    cloak: 0x2a4a6e,
    fur: 0xf2f2f0,
    accent: 0x1a1a1a,
    pack: 0x3ecf9a,
    metal: 0xc49a45,
    glass: 0xffe2a0,
    emissive: 0xf0a020,
    light: 0xffb347,
    marker: 0xf0a020,
    winLight: 0x3ecf9a
  },
  fox: {
    cloak: 0xc45a28,
    fur: 0xf8e0c8,
    accent: 0x2a1810,
    pack: 0xff9040,
    metal: 0xd8a060,
    glass: 0xffd0a0,
    emissive: 0xff7040,
    light: 0xff9040,
    marker: 0xff9040,
    winLight: 0xffc070,
    ears: 'pointy',
    tail: true
  },
  knight: {
    cloak: 0x4a5560,
    fur: 0xc0c8d4,
    accent: 0x2a3038,
    pack: 0x3ecf9a,
    metal: 0xa8b0bc,
    glass: 0xc8f0e0,
    emissive: 0x3ecf9a,
    light: 0x80e0c0,
    marker: 0x3ecf9a,
    winLight: 0x9ef0c8,
    helm: true
  },
  mage: {
    cloak: 0x5a2a8a,
    fur: 0xe8d0ff,
    accent: 0x2a1040,
    pack: 0xc080ff,
    metal: 0xd0a0ff,
    glass: 0xf0d8ff,
    emissive: 0xa060ff,
    light: 0xc080ff,
    marker: 0xc080ff,
    winLight: 0xff80e0,
    hat: true,
    staff: true
  },
  slime: {
    cloak: 0x3ecf9a,
    fur: 0x9ef0c8,
    accent: 0x1a6048,
    pack: 0xffe2a0,
    metal: 0xc49a45,
    glass: 0xffe2a0,
    emissive: 0xf0a020,
    light: 0xffb347,
    marker: 0x3ecf9a,
    winLight: 0x9ef0c8,
    blob: true
  },
  ninja: {
    cloak: 0x1a1a28,
    fur: 0x4a4a60,
    accent: 0x0a0a12,
    pack: 0xff6060,
    metal: 0x707088,
    glass: 0xff9090,
    emissive: 0xff4040,
    light: 0xff6060,
    marker: 0xff6060,
    winLight: 0xffa0a0,
    mask: true
  },
  bot: {
    cloak: 0x5a6a78,
    fur: 0xc0d0e0,
    accent: 0x2a3038,
    pack: 0x40e0ff,
    metal: 0xa8b8c8,
    glass: 0xc0f0ff,
    emissive: 0x40c0e0,
    light: 0x40e0ff,
    marker: 0x40e0ff,
    winLight: 0x80f0ff,
    helm: true
  },
  owl: {
    cloak: 0x4a3828,
    fur: 0xe8d0a0,
    accent: 0x2a2010,
    pack: 0xf0a020,
    metal: 0xc49a45,
    glass: 0xffe2a0,
    emissive: 0xf0a020,
    light: 0xffb347,
    marker: 0xf0a020,
    winLight: 0xffe2a0,
    ears: 'pointy'
  },
  ghost: {
    cloak: 0xc8d8ff,
    fur: 0xe8f0ff,
    accent: 0x8090c0,
    pack: 0x80a0ff,
    metal: 0xa0b8ff,
    glass: 0xe0e8ff,
    emissive: 0x80a0ff,
    light: 0xa0c0ff,
    marker: 0x80a0ff,
    winLight: 0xc0d8ff,
    blob: true
  },
  dragon: {
    cloak: 0x2a6040,
    fur: 0x6ad090,
    accent: 0x143020,
    pack: 0xffd060,
    metal: 0xc49a45,
    glass: 0xffe2a0,
    emissive: 0xf0a020,
    light: 0xffb347,
    marker: 0x6ad090,
    winLight: 0xffd060,
    ears: 'pointy',
    tail: true
  }
};

export function createPlayerCharacter(THREE, characterId = 'lantern') {
  const style = STYLES[characterId] || STYLES.lantern;
  const root = new THREE.Group();
  root.name = `char-${characterId}`;

  const cloak = makeMat(THREE, { color: style.cloak, roughness: 0.75, metalness: 0.1 });
  const fur = makeMat(THREE, { color: style.fur, roughness: 0.85, metalness: 0.05 });
  const accent = makeMat(THREE, { color: style.accent, roughness: 0.9, metalness: 0.05 });
  const pack = makeMat(THREE, { color: style.pack, roughness: 0.6, metalness: 0.15 });
  const metal = makeMat(THREE, { color: style.metal, roughness: 0.4, metalness: 0.7 });
  const glass = makeMat(THREE, {
    color: style.glass,
    emissive: style.emissive,
    emissiveIntensity: 1.4,
    roughness: 0.25
  });

  let body;
  let head;
  const bobParts = [];

  if (style.blob) {
    body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), cloak);
    body.position.y = 0.34;
    body.scale.set(1, 0.85, 1);
    body.castShadow = true;
    root.add(body);
    bobParts.push(body);

    head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), fur);
    head.position.set(0, 0.52, 0.18);
    root.add(head);
    bobParts.push(head);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), accent);
    eyeL.position.set(-0.09, 0.4, 0.26);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.09;
    root.add(eyeL, eyeR);
  } else {
    body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.55, 12), cloak);
    body.position.y = 0.45;
    body.castShadow = true;
    root.add(body);
    bobParts.push(body);

    head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), fur);
    head.position.y = 0.92;
    head.castShadow = true;
    root.add(head);
    bobParts.push(head);

    if (style.ears === 'pointy') {
      const earGeo = new THREE.ConeGeometry(0.07, 0.18, 8);
      const earL = new THREE.Mesh(earGeo, cloak);
      earL.position.set(-0.12, 1.12, 0);
      earL.rotation.z = 0.35;
      const earR = new THREE.Mesh(earGeo, cloak);
      earR.position.set(0.12, 1.12, 0);
      earR.rotation.z = -0.35;
      root.add(earL, earR);
    } else if (!style.helm) {
      const earL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), accent);
      earL.position.set(-0.14, 1.08, 0);
      const earR = earL.clone();
      earR.position.x = 0.14;
      root.add(earL, earR);
    }

    if (style.helm) {
      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12), metal);
      helm.position.y = 1.02;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.18), accent);
      visor.position.set(0, 0.94, 0.12);
      root.add(helm, visor);
    }

    if (style.mask) {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.16), accent);
      mask.position.set(0, 0.9, 0.14);
      root.add(mask);
    }

    if (style.hat) {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16), accent);
      brim.position.y = 1.02;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 12), cloak);
      cone.position.y = 1.24;
      root.add(brim, cone);
    }

    if (style.tail) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 8), cloak);
      tail.position.set(0, 0.4, -0.32);
      tail.rotation.x = Math.PI / 2.4;
      root.add(tail);
    }

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.14), pack);
    backpack.position.set(0, 0.55, -0.2);
    backpack.castShadow = true;
    root.add(backpack);
  }

  // 灯 / 法杖光源
  const lantern = new THREE.Group();
  if (style.staff) {
    lantern.position.set(0.34, 0.35, 0.08);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 8), metal);
    shaft.position.y = 0.2;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), glass);
    orb.position.y = 0.58;
    lantern.add(shaft, orb);
  } else {
    lantern.position.set(0.32, 0.55, 0.12);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 8), metal);
    pole.position.y = 0.1;
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 8), metal);
    cage.position.y = -0.02;
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.12, 8), glass);
    glow.position.y = -0.02;
    lantern.add(pole, cage, glow);
  }
  root.add(lantern);

  const light = new THREE.PointLight(style.light, 4.2, 10, 1.4);
  light.position.copy(lantern.position);
  light.castShadow = false;
  root.add(light);

  const markerMat = new THREE.MeshBasicMaterial({
    color: style.marker,
    transparent: true,
    opacity: 0.5,
    depthWrite: false
  });
  const marker = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), markerMat);
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.03;
  root.add(marker);

  const bodyBaseY = body.position.y;
  const headBaseY = head.position.y;
  let facingY = Math.PI;
  let bobPhase = 0;

  function setFacing(dx, dy) {
    if (dx === 1) facingY = Math.PI / 2;
    else if (dx === -1) facingY = -Math.PI / 2;
    else if (dy === 1) facingY = 0;
    else if (dy === -1) facingY = Math.PI;
  }

  function getFacingY() {
    return facingY;
  }

  function update(timeMs, moving, won) {
    let delta = facingY - root.rotation.y;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    root.rotation.y += delta * 0.2;

    if (moving) bobPhase += 0.24;
    else bobPhase *= 0.88;
    const bob = Math.abs(Math.sin(bobPhase)) * (moving ? 0.03 : 0);
    body.position.y = bodyBaseY + bob;
    head.position.y = headBaseY + bob;
    if (style.blob) {
      body.scale.y = 0.85 + Math.sin(bobPhase) * (moving ? 0.06 : 0.02);
      body.scale.x = 1.05 - (body.scale.y - 0.85);
      body.scale.z = body.scale.x;
    }

    lantern.rotation.z = Math.sin(timeMs * 0.004 + bobPhase) * 0.14;
    const pulse = 1.8 + Math.sin(timeMs * 0.007) * 0.4;
    glass.emissiveIntensity = won ? 2.4 : pulse;
    light.intensity = won ? 6 : 4.2 + Math.sin(timeMs * 0.007) * 0.5;
    light.color.setHex(won ? style.winLight : style.light);
    markerMat.color.setHex(won ? style.winLight : style.marker);
    markerMat.opacity = won ? 0.72 : 0.42 + Math.sin(timeMs * 0.006) * 0.08;
    marker.scale.setScalar(moving ? 1.12 : 1);
  }

  function dispose() {
    disposeRoot(root);
  }

  return { root, light, setFacing, getFacingY, update, dispose, characterId };
}
