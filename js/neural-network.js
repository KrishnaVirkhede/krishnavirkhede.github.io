const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

const stageEl = document.getElementById("neuralStage");
const wrapEl = document.getElementById("neuralCanvasWrap");
const modeBadgeEl = document.getElementById("neuralModeBadge");
const nodeInfoEl = document.getElementById("neuralNodeInfo");
const zoomInBtn = document.getElementById("neuralZoomIn");
const zoomOutBtn = document.getElementById("neuralZoomOut");
const resetBtn = document.getElementById("neuralReset");
const pauseBtn = document.getElementById("neuralPause");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = window.innerWidth < 768;

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

async function initNeuralNetwork() {
  if (!stageEl || !wrapEl) return;

  if (!supportsWebGL()) {
    init2DFallback();
    return;
  }

  try {
    const THREE = await import(THREE_CDN);
    initThreeScene(THREE);
  } catch (err) {
    console.warn("Three.js failed to load, switching to 2D Canvas fallback:", err);
    init2DFallback();
  }
}

function initThreeScene(THREE) {
  const width = wrapEl.clientWidth || 520;
  const height = wrapEl.clientHeight || 460;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
  const defaultZ = isMobile ? 10.6 : 9.0;
  camera.position.set(0, 0.2, defaultZ);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setSize(width, height);
  wrapEl.innerHTML = "";
  wrapEl.appendChild(renderer.domElement);

  const networkGroup = new THREE.Group();
  scene.add(networkGroup);

  // Layer definition
  const layers = isMobile
    ? [
        { name: "Input Layer", count: 4, x: -3.2, color: 0x22d3ee },
        { name: "Hidden Layer 1", count: 6, x: -1.05, color: 0x38bdf8 },
        { name: "Hidden Layer 2", count: 5, x: 1.05, color: 0x818cf8 },
        { name: "Output Layer", count: 3, x: 3.2, color: 0xa78bfa }
      ]
    : [
        { name: "Input Layer", count: 5, x: -3.4, color: 0x22d3ee },
        { name: "Hidden Layer 1", count: 7, x: -1.15, color: 0x38bdf8 },
        { name: "Hidden Layer 2", count: 6, x: 1.15, color: 0x818cf8 },
        { name: "Output Layer", count: 4, x: 3.4, color: 0xa78bfa }
      ];

  const nodeGeo = new THREE.SphereGeometry(0.145, 18, 18);
  const haloGeo = new THREE.SphereGeometry(0.24, 14, 14);

  const nodeMeshes = [];
  const layerNodes = [];

  layers.forEach((layer, layerIndex) => {
    const currentLayer = [];
    for (let i = 0; i < layer.count; i++) {
      const angle = (i / layer.count) * Math.PI * 2 + layerIndex * 0.45;
      const radius = layer.count > 4 ? 1.75 : 1.25;
      const y = Math.cos(angle) * radius * 0.85;
      const z = Math.sin(angle) * radius * 0.85;

      const mat = new THREE.MeshBasicMaterial({ color: layer.color });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(layer.x, y, z);
      mesh.userData = {
        layerName: layer.name,
        nodeIndex: i + 1,
        baseColor: layer.color,
        edges: []
      };

      const haloMat = new THREE.MeshBasicMaterial({
        color: layer.color,
        transparent: true,
        opacity: 0.2
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      mesh.add(halo);

      networkGroup.add(mesh);
      nodeMeshes.push(mesh);
      currentLayer.push(mesh);
    }
    layerNodes.push(currentLayer);
  });

  // Build synaptic edges between adjacent layers
  const edges = [];
  for (let l = 0; l < layerNodes.length - 1; l++) {
    const fromLayer = layerNodes[l];
    const toLayer = layerNodes[l + 1];

    fromLayer.forEach((fromNode, i) => {
      toLayer.forEach((toNode, j) => {
        // Connect most nodes for clean depth without visual clutter
        if (isMobile && (i + j) % 2 === 1 && toLayer.length > 3) return;

        const points = [fromNode.position.clone(), toNode.position.clone()];
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.22
        });
        const line = new THREE.Line(geo, mat);
        networkGroup.add(line);

        const edgeObj = { line, from: fromNode, to: toNode };
        edges.push(edgeObj);
        fromNode.userData.edges.push(edgeObj);
        toNode.userData.edges.push(edgeObj);
      });
    });
  }

  // Traveling signal pulses along edges
  const pulseCount = isMobile ? 16 : 32;
  const pulseGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const pulses = [];

  for (let i = 0; i < pulseCount; i++) {
    const edge = edges[Math.floor(Math.random() * edges.length)];
    const pulseMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x22d3ee : 0xa78bfa
    });
    const mesh = new THREE.Mesh(pulseGeo, pulseMat);
    networkGroup.add(mesh);
    pulses.push({
      mesh,
      edge,
      t: Math.random(),
      speed: 0.005 + Math.random() * 0.009
    });
  }

  // Ambient starfield particles
  const starCount = isMobile ? 80 : 160;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 18;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 12;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0x64748b,
    size: 0.045,
    transparent: true,
    opacity: 0.55
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Interactive rotation & hover state
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let targetRotY = -0.22;
  let targetRotX = 0.14;
  let currentRotY = targetRotY;
  let currentRotX = targetRotX;
  let targetZ = defaultZ;
  let isPaused = prefersReducedMotion;
  let isVisible = true;
  let hoveredNode = null;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-99, -99);

  if (pauseBtn) {
    pauseBtn.textContent = isPaused ? "Play" : "Pause";
  }

  function highlightNode(node) {
    if (hoveredNode === node) return;

    // Reset previous
    edges.forEach((e) => {
      e.line.material.opacity = 0.22;
      e.line.material.color.setHex(0x38bdf8);
    });
    nodeMeshes.forEach((m) => {
      m.scale.set(1, 1, 1);
      m.material.color.setHex(m.userData.baseColor);
    });

    hoveredNode = node;

    if (node) {
      node.scale.set(1.45, 1.45, 1.45);
      node.material.color.setHex(0xffffff);
      node.userData.edges.forEach((e) => {
        e.line.material.opacity = 0.85;
        e.line.material.color.setHex(0x22d3ee);
      });
      if (nodeInfoEl) {
        nodeInfoEl.textContent = `${node.userData.layerName} • Node #${node.userData.nodeIndex}`;
      }
    } else if (nodeInfoEl) {
      nodeInfoEl.textContent = `${layers.length} Layers • ${nodeMeshes.length} Nodes`;
    }
  }

  function onPointerDown(e) {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  }

  function onPointerMove(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      targetRotY += dx * 0.008;
      targetRotX = Math.max(-1.1, Math.min(1.1, targetRotX + dy * 0.008));
      lastX = e.clientX;
      lastY = e.clientY;
    } else {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      highlightNode(hits.length > 0 ? hits[0].object : null);
    }
  }

  function onPointerUp() {
    isDragging = false;
  }

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);

  if (zoomInBtn) {
    zoomInBtn.addEventListener("click", () => {
      targetZ = Math.max(5.5, targetZ - 1.0);
    });
  }
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener("click", () => {
      targetZ = Math.min(13.5, targetZ + 1.0);
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      targetRotY = -0.22;
      targetRotX = 0.14;
      targetZ = defaultZ;
      highlightNode(null);
    });
  }
  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      isPaused = !isPaused;
      pauseBtn.textContent = isPaused ? "Play" : "Pause";
    });
  }

  // Handle WebGL context loss gracefully
  renderer.domElement.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    init2DFallback();
  });

  // Pause rendering when hero is scrolled out of view
  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0].isIntersecting;
    },
    { threshold: 0.05 }
  );
  observer.observe(stageEl);

  // Resize handler
  const resizeObserver = new ResizeObserver(() => {
    const newW = wrapEl.clientWidth;
    const newH = wrapEl.clientHeight;
    if (!newW || !newH) return;
    camera.aspect = newW / newH;
    camera.updateProjectionMatrix();
    renderer.setSize(newW, newH);
  });
  resizeObserver.observe(wrapEl);

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible) return;

    if (!isPaused && !isDragging) {
      targetRotY += 0.0022;
    }

    currentRotY += (targetRotY - currentRotY) * 0.08;
    currentRotX += (targetRotX - currentRotX) * 0.08;
    camera.position.z += (targetZ - camera.position.z) * 0.08;

    networkGroup.rotation.y = currentRotY;
    networkGroup.rotation.x = currentRotX;
    stars.rotation.y = currentRotY * 0.15;

    if (!isPaused) {
      pulses.forEach((p) => {
        p.t += p.speed;
        if (p.t >= 1) {
          p.t = 0;
          p.edge = edges[Math.floor(Math.random() * edges.length)];
        }
        p.mesh.position.lerpVectors(p.edge.from.position, p.edge.to.position, p.t);
      });
    }

    renderer.render(scene, camera);
  }

  animate();
}

function init2DFallback() {
  if (modeBadgeEl) modeBadgeEl.textContent = "2D NEURAL CANVAS";
  if (nodeInfoEl) nodeInfoEl.textContent = "Fallback Mode • Interactive";

  const canvas = document.createElement("canvas");
  wrapEl.innerHTML = "";
  wrapEl.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  let w = (canvas.width = wrapEl.clientWidth || 500);
  let h = (canvas.height = wrapEl.clientHeight || 420);
  let isPaused = prefersReducedMotion;

  if (pauseBtn) {
    pauseBtn.textContent = isPaused ? "Play" : "Pause";
    pauseBtn.onclick = () => {
      isPaused = !isPaused;
      pauseBtn.textContent = isPaused ? "Play" : "Pause";
    };
  }

  const layerCounts = [4, 6, 5, 3];
  const nodes = [];
  const edges = [];

  function buildLayout() {
    nodes.length = 0;
    edges.length = 0;
    const padX = w * 0.16;
    const stepX = (w - padX * 2) / (layerCounts.length - 1);

    const layers = layerCounts.map((count, lIdx) => {
      const layer = [];
      const padY = h * 0.18;
      const stepY = count > 1 ? (h - padY * 2) / (count - 1) : 0;
      for (let i = 0; i < count; i++) {
        const node = {
          x: padX + lIdx * stepX,
          y: count > 1 ? padY + i * stepY : h / 2,
          phase: Math.random() * Math.PI * 2,
          color: lIdx < 2 ? "#22d3ee" : "#a78bfa"
        };
        nodes.push(node);
        layer.push(node);
      }
      return layer;
    });

    for (let l = 0; l < layers.length - 1; l++) {
      layers[l].forEach((a) => {
        layers[l + 1].forEach((b) => {
          edges.push({ a, b, t: Math.random(), speed: 0.004 + Math.random() * 0.006 });
        });
      });
    }
  }

  buildLayout();

  window.addEventListener("resize", () => {
    w = canvas.width = wrapEl.clientWidth || 500;
    h = canvas.height = wrapEl.clientHeight || 420;
    buildLayout();
  });

  function draw() {
    ctx.clearRect(0, 0, w, h);

    edges.forEach((edge) => {
      ctx.beginPath();
      ctx.moveTo(edge.a.x, edge.a.y);
      ctx.lineTo(edge.b.x, edge.b.y);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (!isPaused) {
        edge.t = (edge.t + edge.speed) % 1;
      }
      const px = edge.a.x + (edge.b.x - edge.a.x) * edge.t;
      const py = edge.a.y + (edge.b.y - edge.a.y) * edge.t;
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = "#22d3ee";
      ctx.fill();
    });

    nodes.forEach((n) => {
      ctx.beginPath();
      ctx.arc(n.x, n.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = n.color;
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }

  draw();
}

initNeuralNetwork();
