document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("scene") || document.getElementById("canvas-container") || document.body;
  const startBtn = document.getElementById("startBtn") || document.getElementById("action-btn") || document.querySelector("button");
  const restartBtn = document.getElementById("restartBtn");
  const hudEl = document.getElementById("hud");
  const menuEl = document.getElementById("menu");
  const gameoverEl = document.getElementById("gameover");
  const scoreEl = document.getElementById("score");
  const speedEl = document.getElementById("speed");
  const bestEl = document.getElementById("best");
  const finalScoreEl = document.getElementById("finalScore");
  const finalBestEl = document.getElementById("finalBest");

  if (typeof THREE === "undefined") {
    console.warn("Three.js runtime not found on window object.");
    return;
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030712, 0.015);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 3.5, 7);
  camera.lookAt(0, 1.2, -10);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x030712);
  container.appendChild(renderer.domElement);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
  dirLight.position.set(5, 12, 7);
  scene.add(dirLight);

  const playerLight = new THREE.PointLight(0x00f0ff, 2, 15);
  playerLight.position.set(0, 1.5, 0);
  scene.add(playerLight);

  const gridHelper = new THREE.GridHelper(300, 60, 0x00f0ff, 0x1e293b);
  gridHelper.position.y = 0;
  gridHelper.position.z = -50;
  scene.add(gridHelper);

  const starGeo = new THREE.BufferGeometry();
  const starCount = 400;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount * 3; i += 3) {
    starPos[i] = (Math.random() - 0.5) * 80;
    starPos[i + 1] = Math.random() * 30 + 1;
    starPos[i + 2] = -Math.random() * 200;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.35 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const playerGroup = new THREE.Group();
  const shipGeo = new THREE.ConeGeometry(0.7, 2, 4);
  const shipMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x0088aa,
    roughness: 0.2,
    metalness: 0.8
  });
  const ship = new THREE.Mesh(shipGeo, shipMat);
  ship.rotation.x = Math.PI / 2;
  ship.rotation.z = Math.PI;
  playerGroup.add(ship);
  playerGroup.position.set(0, 0.8, 0);
  scene.add(playerGroup);

  const obstacles = [];
  const obsGeo = new THREE.BoxGeometry(1.2, 1.6, 1.2);
  const obsMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xaa1122,
    roughness: 0.3
  });

  function spawnObstacle(zPos) {
    const mesh = new THREE.Mesh(obsGeo, obsMat);
    const lanes = [-3.5, 0, 3.5];
    mesh.position.x = lanes[Math.floor(Math.random() * lanes.length)];
    mesh.position.y = 0.8;
    mesh.position.z = zPos;
    scene.add(mesh);
    obstacles.push(mesh);
  }

  for (let i = 0; i < 8; i++) {
    spawnObstacle(-30 - i * 25);
  }

  let gameState = "menu";
  let score = 0;
  let bestScore = 0;
  let speed = 1.0;
  let targetX = 0;
  let isJumping = false;
  let jumpVelocity = 0;

  function startGame() {
    gameState = "playing";
    score = 0;
    speed = 1.0;
    targetX = 0;
    playerGroup.position.set(0, 0.8, 0);
    playerLight.position.set(0, 1.5, 0);
    if (menuEl) menuEl.classList.add("hidden");
    if (gameoverEl) gameoverEl.classList.add("hidden");
    if (hudEl) hudEl.classList.remove("hidden");

    obstacles.forEach((obs, idx) => {
      obs.position.z = -30 - idx * 25;
      const lanes = [-3.5, 0, 3.5];
      obs.position.x = lanes[Math.floor(Math.random() * lanes.length)];
    });
  }

  function gameOver() {
    gameState = "gameover";
    if (score > bestScore) bestScore = score;
    if (hudEl) hudEl.classList.add("hidden");
    if (gameoverEl) gameoverEl.classList.remove("hidden");
    if (finalScoreEl) finalScoreEl.textContent = Math.floor(score);
    if (finalBestEl) finalBestEl.textContent = Math.floor(bestScore);
    if (bestEl) bestEl.textContent = Math.floor(bestScore);
  }

  if (startBtn) startBtn.addEventListener("click", startGame);
  if (restartBtn) restartBtn.addEventListener("click", startGame);

  window.addEventListener("keydown", (e) => {
    if (gameState !== "playing") return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      targetX = Math.max(targetX - 3.5, -3.5);
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      targetX = Math.min(targetX + 3.5, 3.5);
    } else if (e.key === " " && !isJumping) {
      isJumping = true;
      jumpVelocity = 0.28;
    }
  });

  let touchStartX = 0;
  window.addEventListener("touchstart", (e) => {
    if (e.touches.length > 0) touchStartX = e.touches[0].clientX;
  }, { passive: true });

  window.addEventListener("touchend", (e) => {
    if (gameState !== "playing" || e.changedTouches.length === 0) return;
    const diff = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diff) < 25 && !isJumping) {
      isJumping = true;
      jumpVelocity = 0.28;
    } else if (diff > 25) {
      targetX = Math.min(targetX + 3.5, 3.5);
    } else if (diff < -25) {
      targetX = Math.max(targetX - 3.5, -3.5);
    }
  }, { passive: true });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.1);

    if (gameState === "playing") {
      score += delta * 15 * speed;
      speed = Math.min(speed + delta * 0.015, 3.5);

      if (scoreEl) scoreEl.textContent = Math.floor(score);
      if (speedEl) speedEl.textContent = speed.toFixed(1) + "x";

      playerGroup.position.x += (targetX - playerGroup.position.x) * 0.15;
      playerGroup.rotation.z = -(targetX - playerGroup.position.x) * 0.15;

      if (isJumping) {
        playerGroup.position.y += jumpVelocity;
        jumpVelocity -= 0.014;
        if (playerGroup.position.y <= 0.8) {
          playerGroup.position.y = 0.8;
          isJumping = false;
        }
      }

      playerLight.position.x = playerGroup.position.x;
      playerLight.position.y = playerGroup.position.y + 0.5;

      gridHelper.position.z += delta * 40 * speed;
      if (gridHelper.position.z > 0) gridHelper.position.z -= 50;

      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        obs.position.z += delta * 40 * speed;

        const dx = Math.abs(obs.position.x - playerGroup.position.x);
        const dz = Math.abs(obs.position.z - playerGroup.position.z);
        const dy = playerGroup.position.y;

        if (dx < 1.1 && dz < 1.1 && dy < 1.6) {
          gameOver();
          break;
        }

        if (obs.position.z > 15) {
          obs.position.z = -180;
          const lanes = [-3.5, 0, 3.5];
          obs.position.x = lanes[Math.floor(Math.random() * lanes.length)];
        }
      }
    } else {
      playerGroup.rotation.y += 0.01;
      gridHelper.position.z += delta * 5;
      if (gridHelper.position.z > 0) gridHelper.position.z -= 50;
    }

    renderer.render(scene, camera);
  }

  animate();
  console.log("M.A.R.C.U.S. Engine Online: " + title);
});