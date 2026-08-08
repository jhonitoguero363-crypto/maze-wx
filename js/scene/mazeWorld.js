import * as THREE from '../libs/three.module.min.js';
import { createPlayerCharacter } from './player';
import { getTheme } from '../skins/catalog';

const CELL = 1;
const WALL_H = 1.2;
const CAM_OFFSET = { x: 0, y: 4.6, z: 4.8 };

function disposeObject(obj) {
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    const mat = child.material;
    if (!mat) return;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else mat.dispose();
  });
}

/**
 * Three.js 迷宫场景（无 GLB）
 */
export default class MazeWorld {
  constructor(canvas, width, height) {
    this.width = width;
    this.height = height;
    this.themeId = 'night';
    this.characterId = 'lantern';
    this._tpCamDesired = new THREE.Vector3();
    this._tpLookDesired = new THREE.Vector3();

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 90);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'low-power'
    });
    this.renderer.setPixelRatio(Math.min(2, wx.getSystemInfoSync().pixelRatio || 1));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = false;
    if (THREE.SRGBColorSpace) this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.displayPos = new THREE.Vector3();
    this.targetPos = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
    this.camTarget = new THREE.Vector3();
    this.lastGrid = { x: -1, y: -1 };

    this.mazeGroup = null;
    this.player = null;
    this.exitMesh = null;

    this.ambLight = new THREE.AmbientLight(0x8aa4c2, 0.58);
    this.scene.add(this.ambLight);
    this.hemiLight = new THREE.HemisphereLight(0xb4c8e0, 0x0b1524, 0.8);
    this.scene.add(this.hemiLight);
    this.moonLight = new THREE.DirectionalLight(0xc5d4e8, 0.8);
    this.moonLight.position.set(8, 16, 8);
    this.scene.add(this.moonLight);

    this.applyTheme('night');

    // HUD：离屏 2D → 纹理；丢弃近黑像素（微信 clearRect 不透明）
    this.hudScene = new THREE.Scene();
    this.hudCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
    this.hudCanvas = wx.createCanvas();
    const dpr = this.renderer.getPixelRatio();
    this.hudCanvas.width = Math.floor(width * dpr);
    this.hudCanvas.height = Math.floor(height * dpr);
    this.hudCtx = this.hudCanvas.getContext('2d');
    this.hudTexture = new THREE.CanvasTexture(this.hudCanvas);
    this.hudTexture.minFilter = THREE.LinearFilter;
    this.hudTexture.magFilter = THREE.LinearFilter;
    this.hudTexture.generateMipmaps = false;

    const hudMat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { map: { value: this.hudTexture } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D map;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(map, vUv);
          if (c.r + c.g + c.b < 0.04) discard;
          gl_FragColor = c;
        }
      `
    });
    this.hudMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), hudMat);
    this.hudMesh.frustumCulled = false;
    this.hudMesh.position.z = -1;
    this.hudScene.add(this.hudMesh);
  }

  applyAppearance(themeId, characterId) {
    if (themeId) this.applyTheme(themeId);
    if (characterId) this.characterId = characterId;
  }

  applyTheme(themeId) {
    const theme = getTheme(themeId);
    this.themeId = theme.id;
    this.scene.background = new THREE.Color(theme.bg);
    this.scene.fog = new THREE.Fog(theme.bg, theme.fogNear, theme.fogFar);
    this.renderer.setClearColor(theme.bg, 1);
    this.ambLight.color.setHex(theme.ambient);
    this.ambLight.intensity = theme.ambientIntensity;
    this.hemiLight.color.setHex(theme.hemiSky);
    this.hemiLight.groundColor.setHex(theme.hemiGround);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.moonLight.color.setHex(theme.moon);
    this.moonLight.intensity = theme.moonIntensity;
  }

  cellToWorld(x, y, maze) {
    return {
      x: (x - maze.width / 2 + 0.5) * CELL,
      z: (y - maze.height / 2 + 0.5) * CELL
    };
  }

  buildMaze(maze, playerPos) {
    if (this.player && this.mazeGroup) {
      this.mazeGroup.remove(this.player.root);
      this.player.dispose();
      this.player = null;
    }
    if (this.mazeGroup) {
      this.scene.remove(this.mazeGroup);
      disposeObject(this.mazeGroup);
      this.mazeGroup = null;
    }

    const theme = getTheme(this.themeId);
    const group = new THREE.Group();
    this.mazeGroup = group;

    const floorMat = new THREE.MeshStandardMaterial({
      color: theme.floor,
      roughness: 0.88,
      metalness: 0.06
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: theme.wall,
      roughness: 0.72,
      metalness: 0.14
    });
    const wallTopMat = new THREE.MeshStandardMaterial({
      color: theme.wallTop,
      roughness: 0.65,
      metalness: 0.16
    });

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(maze.width * CELL, 0.12, maze.height * CELL),
      floorMat
    );
    floor.position.y = -0.06;
    group.add(floor);

    const wallPositions = [];
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        if (maze.grid[y][x] !== 1) continue;
        const w = this.cellToWorld(x, y, maze);
        wallPositions.push(new THREE.Vector3(w.x, WALL_H / 2, w.z));
      }
    }

    const count = Math.max(1, wallPositions.length);
    const wallGeo = new THREE.BoxGeometry(CELL * 0.96, WALL_H, CELL * 0.96);
    const wallMesh = new THREE.InstancedMesh(wallGeo, wallMat, count);
    const dummy = new THREE.Object3D();
    wallPositions.forEach((pos, i) => {
      dummy.position.copy(pos);
      dummy.updateMatrix();
      wallMesh.setMatrixAt(i, dummy.matrix);
    });
    wallMesh.instanceMatrix.needsUpdate = true;
    if (wallPositions.length) group.add(wallMesh);

    const capGeo = new THREE.BoxGeometry(CELL * 0.98, 0.06, CELL * 0.98);
    const capMesh = new THREE.InstancedMesh(capGeo, wallTopMat, count);
    wallPositions.forEach((pos, i) => {
      dummy.position.set(pos.x, WALL_H + 0.02, pos.z);
      dummy.updateMatrix();
      capMesh.setMatrixAt(i, dummy.matrix);
    });
    capMesh.instanceMatrix.needsUpdate = true;
    if (wallPositions.length) group.add(capMesh);

    const exitWorld = this.cellToWorld(maze.exit.x, maze.exit.y, maze);
    const exitMat = new THREE.MeshStandardMaterial({
      color: theme.exit,
      emissive: theme.exitEmissive,
      emissiveIntensity: 1.4,
      roughness: 0.25
    });
    this.exitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), exitMat);
    this.exitMesh.position.set(exitWorld.x, 0.45, exitWorld.z);
    group.add(this.exitMesh);

    const exitLight = new THREE.PointLight(theme.exitLight, 2.8, 7, 2);
    exitLight.position.set(exitWorld.x, 1.1, exitWorld.z);
    group.add(exitLight);

    this.scene.add(group);

    const start = this.cellToWorld(playerPos.x, playerPos.y, maze);
    this.displayPos.set(start.x, 0, start.z);
    this.targetPos.copy(this.displayPos);
    this.lastGrid.x = playerPos.x;
    this.lastGrid.y = playerPos.y;

    this.camTarget.set(this.displayPos.x, 0.7, this.displayPos.z);
    this.camPos.set(
      this.displayPos.x + CAM_OFFSET.x,
      CAM_OFFSET.y,
      this.displayPos.z + CAM_OFFSET.z
    );
    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    this.player = createPlayerCharacter(THREE, this.characterId);
    this.player.root.position.set(this.displayPos.x, 0, this.displayPos.z);
    this.player.setFacing(0, -1);
    group.add(this.player.root);
  }

  facePlayer(dx, dy) {
    if (!this.player || (!dx && !dy)) return;
    this.player.setFacing(dx, dy);
  }

  setPlayerTarget(maze, playerPos) {
    if (!this.player) return;
    const w = this.cellToWorld(playerPos.x, playerPos.y, maze);
    this.targetPos.set(w.x, 0, w.z);

    if (this.lastGrid.x !== playerPos.x || this.lastGrid.y !== playerPos.y) {
      const dx = playerPos.x - this.lastGrid.x;
      const dy = playerPos.y - this.lastGrid.y;
      if (dx || dy) this.player.setFacing(dx, dy);
      this.lastGrid.x = playerPos.x;
      this.lastGrid.y = playerPos.y;
    }
  }

  update(timeMs, won) {
    this.displayPos.lerp(this.targetPos, 0.18);
    const moving = this.displayPos.distanceToSquared(this.targetPos) > 0.0004;

    if (this.player) {
      this.player.root.position.x = this.displayPos.x;
      this.player.root.position.z = this.displayPos.z;
      this.player.update(timeMs, moving, won);
    }

    if (this.exitMesh) {
      this.exitMesh.position.y = 0.45 + Math.sin(timeMs * 0.004) * 0.08;
    }

    this._tpCamDesired.set(
      this.displayPos.x + CAM_OFFSET.x,
      CAM_OFFSET.y,
      this.displayPos.z + CAM_OFFSET.z
    );
    this._tpLookDesired.set(this.displayPos.x, 0.7, this.displayPos.z);
    this.camPos.lerp(this._tpCamDesired, 0.12);
    this.camTarget.lerp(this._tpLookDesired, 0.16);
    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  render(drawHud) {
    if (typeof drawHud === 'function') {
      const dpr = this.renderer.getPixelRatio();
      drawHud(this.hudCtx, this.hudCanvas.width, this.hudCanvas.height, dpr);
      this.hudTexture.needsUpdate = true;
    }

    this.renderer.autoClear = true;
    this.renderer.render(this.scene, this.camera);
    this.renderer.autoClear = false;
    this.renderer.clearDepth();
    this.renderer.render(this.hudScene, this.hudCamera);
  }

  dispose() {
    if (this.player && this.mazeGroup) {
      this.mazeGroup.remove(this.player.root);
      this.player.dispose();
      this.player = null;
    }
    if (this.mazeGroup) {
      this.scene.remove(this.mazeGroup);
      disposeObject(this.mazeGroup);
      this.mazeGroup = null;
    }
    this.hudTexture.dispose();
    this.hudMesh.geometry.dispose();
    this.hudMesh.material.dispose();
    this.renderer.dispose();
  }
}
