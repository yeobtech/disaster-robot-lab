import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createS3Pro } from "./ks-board.mjs";

const angles = { front: [-56, 82, 65], top: [0, 110, 0.01], back: [0, -110, 0.01] };

export function openBoard(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0f5f2);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd9d2, 2.4));
  const sun = new THREE.DirectionalLight(0xfff9e8, 2.6);
  sun.position.set(-45, 60, 25);
  scene.add(sun);
  const board = createS3Pro();
  scene.add(board);
  const camera = new THREE.OrthographicCamera(-50, 50, 36, -36, 0.1, 500);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  const draw = () => renderer.render(scene, camera);
  function size() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const half = Math.max(34, 44 * height / width);
    camera.top = half;
    camera.bottom = -half;
    camera.left = -half * width / height;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    draw();
  }
  function setView(name) {
    camera.position.set(...angles[name]);
    camera.up.set(0,1,0);
    controls.update();
    draw();
  }
  controls.addEventListener("change", draw);
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  setView("front");
  size();
  return { setView, dispose() {
    observer.disconnect();
    controls.dispose();
    board.traverse(({ geometry, material }) => {
      geometry?.dispose();
      material?.map?.dispose();
      material?.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
  } };
}
