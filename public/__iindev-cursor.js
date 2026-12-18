(() => {
  const canvas = document.getElementById("cursorCanvas");
  const dot = document.getElementById("cursorDot");
  if (!canvas || !dot) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = window.matchMedia("(hover: none), (pointer: coarse)");
  if (reduced.matches || coarse.matches) {
    canvas.style.display = "none";
    dot.style.display = "none";
    return;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const LENGTH = 25;
  const SIZE = 4;
  const LERP = 0.4;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const hoverSelector =
    'a, button, [role="button"], input, textarea, select, label[for], .work-card, .menu-link';
  const alpha = Array.from(
    { length: LENGTH },
    (_, index) => `rgba(94,234,212,${((1 - index / LENGTH) * 0.9).toFixed(3)})`,
  );
  const mouse = { x: -1000, y: -1000 };
  const dotPos = { x: 0, y: 0 };
  const points = Array.from({ length: LENGTH }, () => ({ x: -1000, y: -1000 }));
  let active = false;
  let rafId = 0;
  let lastFrame = 0;

  function resize() {
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setVisible(visible) {
    canvas.style.opacity = visible ? "1" : "0";
    dot.style.opacity = visible ? "1" : "0";
  }

  function schedule() {
    if (!rafId) rafId = requestAnimationFrame(render);
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    lastFrame = 0;
  }

  function clear() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  function hoverTarget(target) {
    return target instanceof Element && Boolean(target.closest(hoverSelector));
  }

  function onMove(event) {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
    if (!active) {
      active = true;
      dotPos.x = mouse.x - 3;
      dotPos.y = mouse.y - 3;
    }
    setVisible(true);
    schedule();
  }

  function onOver(event) {
    dot.classList.toggle("hover", hoverTarget(event.target));
  }

  function onOut(event) {
    if (event.relatedTarget && hoverTarget(event.relatedTarget)) return;
    dot.classList.remove("hover");
  }

  function onLeave() {
    if (!active) return;
    setVisible(false);
    stop();
    clear();
  }

  function onEnter() {
    if (!active) return;
    setVisible(true);
    schedule();
  }

  function render(now) {
    rafId = 0;
    const dt = Math.min(now - (lastFrame || now), 48);
    lastFrame = now;
    let settled = true;
    if (active) {
      const follow = 1 - Math.exp(-dt / 62);
      dotPos.x += (mouse.x - 3 - dotPos.x) * follow;
      dotPos.y += (mouse.y - 3 - dotPos.y) * follow;
      dot.style.translate = `${dotPos.x}px ${dotPos.y}px`;
      if (
        Math.abs(mouse.x - 3 - dotPos.x) > 0.1 ||
        Math.abs(mouse.y - 3 - dotPos.y) > 0.1
      ) {
        settled = false;
      }
    }
    clear();
    points[0].x = mouse.x;
    points[0].y = mouse.y;
    for (let index = 1; index < points.length; index += 1) {
      const point = points[index];
      const previous = points[index - 1];
      const nextX = point.x + LERP * (previous.x - point.x);
      const nextY = point.y + LERP * (previous.y - point.y);
      if (Math.abs(nextX - point.x) > 0.05 || Math.abs(nextY - point.y) > 0.05) {
        settled = false;
      }
      point.x = nextX;
      point.y = nextY;
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = SIZE;
    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1];
      const point = points[index];
      ctx.strokeStyle = alpha[index];
      ctx.beginPath();
      ctx.moveTo(previous.x, previous.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }
    if (!settled) schedule();
    else lastFrame = 0;
  }

  resize();
  setVisible(false);
  document.addEventListener("mousemove", onMove, { passive: true });
  document.addEventListener("mouseover", onOver, { passive: true });
  document.addEventListener("mouseout", onOut, { passive: true });
  document.documentElement.addEventListener("mouseleave", onLeave);
  document.documentElement.addEventListener("mouseenter", onEnter);
  window.addEventListener("resize", resize);
})();
