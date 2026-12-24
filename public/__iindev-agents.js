(() => {
  const NAMES = [
    "Кек",
    "Лол",
    "Жмых",
    "Вован",
    "Саня",
    "Гигачад",
    "Шрек",
    "Бобр",
    "Пельмень",
    "Кабан",
    "Сырник",
    "Сигма",
    "Скибиди",
    "Капибара",
  ];
  const COLORS = [
    "blue",
    "red",
    "green",
    "ochre",
    "violet",
    "pink",
    "rust",
    "pine",
    "deep",
    "olive",
    "maroon",
  ];
  const POINTER_ICON = '<path class="body" d="M2 2L14 6.7L8.7 8.7L6.7 14Z"/>';
  const POINTER_HOTSPOT = { x: 2, y: 2 };
  const DEFAULT_ANGLE = Math.atan2(-1, -1);
  const SPEED = 0.52;
  const GUIDE_FADE_DELAY = 600;
  const GUIDE_FULL_LIFETIME = 500;
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const easeCurve = (u) => {
    const t = Math.pow(clamp(u, 0, 1), 0.86);
    return t * t * t * (10 - 15 * t + 6 * t * t);
  };
  const gaussian = () =>
    Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) *
    Math.cos(2 * Math.PI * Math.random());
  const travelCost = (distance, minimum, speed = SPEED) =>
    (120 + 140 * Math.log2(distance / Math.max(minimum, 6) + 1)) * speed;
  const toDocRect = (rect) => ({
    left: rect.left + window.scrollX,
    top: rect.top + window.scrollY,
    right: rect.right + window.scrollX,
    bottom: rect.bottom + window.scrollY,
    width: rect.width,
    height: rect.height,
  });
  const docRect = (element) => toDocRect(element.getBoundingClientRect());
  const nearestEdge = (point) => {
    const left = window.scrollX;
    const top = window.scrollY;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const distances = [
      point.x - left,
      left + width - point.x,
      point.y - top,
      top + height - point.y,
    ];
    const edge = distances.indexOf(Math.min(...distances));
    const x = clamp(point.x, left, left + width);
    const y = clamp(point.y, top, top + height);
    return [
      { x: left - 38, y },
      { x: left + width + 38, y },
      { x, y: top - 38 },
      { x, y: top + height + 38 },
    ][edge];
  };
  const centerOf = (element) => {
    const rect = docRect(element);
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };
  const rectPoint = (element, fx = 0.5, fy = 0.5, dx = 0, dy = 0) => {
    const rect = docRect(element);
    return {
      x: rect.left + rect.width * fx + dx,
      y: rect.top + rect.height * fy + dy,
    };
  };
  const visibleRect = (element) => {
    const rect = element.getBoundingClientRect();
    return {
      top: Math.max(rect.top, 0) + 3 + window.scrollY,
      bottom: Math.min(rect.bottom, window.innerHeight) - 3 + window.scrollY,
      left: Math.max(rect.left, 0) + 3 + window.scrollX,
      right: Math.min(rect.right, window.innerWidth) - 3 + window.scrollX,
    };
  };

  const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];
  const CJK = /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/;
  const nearbyKey = (character, text) => {
    const lower = character.toLowerCase();
    for (const row of KEY_ROWS) {
      const index = row.indexOf(lower);
      if (index < 0) continue;
      const neighbor =
        index === 0
          ? 1
          : index === row.length - 1
            ? index - 1
            : index + (Math.random() < 0.5 ? -1 : 1);
      return character === lower ? row[neighbor] : row[neighbor].toUpperCase();
    }
    if (CJK.test(character)) {
      const options = Array.from(text).filter(
        (entry) => entry !== character && CJK.test(entry),
      );
      return options.length
        ? options[Math.floor(Math.random() * options.length)]
        : null;
    }
    return null;
  };
  const typingSchedule = (chars, mean = 50, allowTypo = true) => {
    const charsString = chars.join("");
    const delayFor = (index) => {
      if (chars[index] === "") return 0;
      const previous = chars[index - 1] ?? " ";
      let delay = Math.exp(Math.log(mean) + 0.35 * gaussian());
      if (/\s/.test(previous)) delay *= 1.5;
      if (/[,.;:!?，。；：！？、]/.test(previous)) delay *= 1.9;
      if (/[A-Z]/.test(chars[index])) delay *= 1.2;
      return delay;
    };
    const steps = [];
    let clock = 0;
    for (let index = 0; index < chars.length; index += 1) {
      const mistake =
        allowTypo &&
        index > 1 &&
        index < chars.length - 4 &&
        Math.random() < 1 / 60
          ? nearbyKey(chars[index], charsString)
          : null;
      if (mistake) {
        let typed = mistake;
        clock += delayFor(index);
        steps.push({ t: clock, n: index, extra: typed });
        for (
          let offset = 1;
          offset <= 1 + Math.floor(Math.random() * 2);
          offset += 1
        ) {
          typed += chars[index + offset] ?? "";
          clock += delayFor(index + offset);
          steps.push({ t: clock, n: index, extra: typed });
        }
        clock += 240 + Math.random() * 220;
        while (typed) {
          typed = Array.from(typed).slice(0, -1).join("");
          clock += 70 + Math.random() * 40;
          steps.push({ t: clock, n: index, extra: typed });
        }
        clock += 110;
      }
      clock += delayFor(index);
      steps.push({ t: clock, n: index + 1, extra: "" });
    }
    const speed = clamp(clock / 1200, 1, 4);
    return steps.map((step) => ({ ...step, t: step.t / speed }));
  };

  class Hand {
    constructor(rootElement, index) {
      this.index = index;
      this.name = NAMES[index % NAMES.length];
      this.color = COLORS[index % COLORS.length];
      this.pos = { x: -120, y: -120 };
      this.at = { at: { ...this.pos } };
      this.heading = DEFAULT_ANGLE;
      this.tool = "arrow";
      this.lastActive = performance.now();
      this.down = false;
      this.aim = false;
      this.visible = false;
      this.moveSerial = 0;
      this.el = document.createElement("span");
      this.el.className = `rv-hand k-${this.color}`;
      this.el.dataset.agent = this.name;
      this.el.dataset.tool = "arrow";
      this.icon = document.createElement("span");
      this.icon.className = "rv-icon";
      this.icon.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${POINTER_ICON}</svg>`;
      this.icon.style.transformOrigin = `${POINTER_HOTSPOT.x}px ${POINTER_HOTSPOT.y}px`;
      this.tag = document.createElement("span");
      this.tag.className = "rv-tag";
      this.tag.textContent = this.name;
      this.tag.style.rotate = `${(Math.random() - 0.5) * 9}deg`;
      this.el.append(this.icon, this.tag);
      rootElement.append(this.el);
      this.hide();
    }

    setTool() {
      this.tool = "arrow";
      this.el.dataset.tool = "arrow";
    }

    place(point) {
      this.lastActive = performance.now();
      const dx = point.x - this.pos.x;
      const dy = point.y - this.pos.y;
      if (!this.aim) this.heading = DEFAULT_ANGLE;
      else if (Math.hypot(dx, dy) > 0.8) {
        const target = Math.atan2(dy, dx);
        this.heading +=
          Math.atan2(
            Math.sin(target - this.heading),
            Math.cos(target - this.heading),
          ) * 0.25;
      }
      this.pos = { x: point.x, y: point.y };
      const rotation = this.heading - DEFAULT_ANGLE;
      this.el.style.transform = `translate(${point.x - POINTER_HOTSPOT.x}px, ${point.y - POINTER_HOTSPOT.y}px)`;
      this.icon.style.rotate = rotation ? `${rotation}rad` : "";
      if (!this.tagWidth) {
        this.tagWidth = this.tag.offsetWidth || this.name.length * 7 + 16;
      }
      const useLeftTag =
        point.x + this.tagWidth + 18 > window.innerWidth &&
        point.x >= this.tagWidth + 24;
      this.el.classList.toggle("is-tag-left", useLeftTag);
      this.el.classList.toggle(
        "is-tag-up",
        point.y + 34 > window.innerHeight,
      );
    }

    setDown(down) {
      if (this.down === down) return;
      this.lastActive = performance.now();
      this.down = down;
      this.el.classList.toggle("is-down", down);
    }

    cancelMove() {
      this.moveSerial += 1;
    }

    hide() {
      this.cancelMove();
      this.setDown(false);
      this.visible = false;
      this.el.style.display = "none";
    }

    showAt(point, tool = "arrow") {
      this.cancelMove();
      this.visible = true;
      this.aim = false;
      this.setDown(false);
      this.setTool(tool);
      this.el.style.display = "block";
      this.heading = DEFAULT_ANGLE;
      this.pos = { ...point };
      this.at = { at: { ...point } };
      this.place(point);
    }

    moveTo(point, options = {}) {
      const {
        tool = "arrow",
        duration = 460,
        bow = 0,
        ease = easeCurve,
        aim = true,
        onFrame = null,
      } = options;
      const serial = ++this.moveSerial;
      const from = { ...this.pos };
      const to = { x: point.x, y: point.y };
      const startedAt = performance.now();
      this.aim = aim;
      this.setTool(tool);
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const curve = bow
        ? {
            x: -(to.y - from.y) / Math.max(distance, 1),
            y: (to.x - from.x) / Math.max(distance, 1),
          }
        : { x: 0, y: 0 };
      const curveAmount = bow
        ? (Math.random() < 0.75 ? 1 : -0.6) *
          (0.02 + Math.random() * 0.05) *
          Math.max(distance, 1) *
          0.8
        : 0;
      if (duration <= 0) {
        this.place(to);
        if (onFrame) onFrame();
        return Promise.resolve(true);
      }
      return new Promise((resolve) => {
        const tick = (now) => {
          if (serial !== this.moveSerial) {
            resolve(false);
            return;
          }
          const progress = clamp((now - startedAt) / duration, 0, 1);
          const eased = ease(progress);
          const arc = Math.sin(Math.PI * eased) * curveAmount;
          this.place({
            x: from.x + (to.x - from.x) * eased + curve.x * arc,
            y: from.y + (to.y - from.y) * eased + curve.y * arc,
          });
          if (onFrame) onFrame();
          if (progress < 1) requestAnimationFrame(tick);
          else {
            this.place(to);
            resolve(true);
          }
        };
        requestAnimationFrame(tick);
      });
    }

    async flyTo(point, options = {}) {
      const {
        min = 24,
        speed = SPEED,
        arrivalTool = "cross",
        bow = true,
      } = options;
      const distance = Math.hypot(
        point.x - this.pos.x,
        point.y - this.pos.y,
      );
      const duration = Math.max(
        170,
        travelCost(distance, min, speed),
      );
      const result = await this.moveTo(point, {
        tool: "arrow",
        duration,
        bow: bow ? 1 : 0,
        ease: easeCurve,
        aim: true,
      });
      if (result) this.setTool(arrivalTool);
      return result;
    }

    async click(duration = 90) {
      this.setDown(true);
      await sleep(duration);
      this.setDown(false);
    }
  }

  class FrameBox {
    constructor(engine, getRect, options = {}) {
      this.engine = engine;
      this.getRect = getRect;
      this.text = Boolean(options.text);
      this.badgeEnabled = options.badge !== false;
      this.el = document.createElement("div");
      this.el.className = `rv-frame${this.text ? " rv-text" : ""}`;
      ["tl", "tr", "bl", "br"].forEach((corner) => {
        const marker = document.createElement("i");
        marker.className = corner;
        this.el.append(marker);
      });
      this.badge = document.createElement("span");
      this.badge.className = "rv-badge";
      if (options.badgeTop) this.badge.classList.add("rv-badge-top");
      this.el.append(this.badge);
      if (!this.badgeEnabled) this.badge.style.display = "none";
      engine.root.append(this.el);
      engine.registerFrame(this);
      this.update();
    }

    update() {
      const rect = this.getRect();
      if (!rect) return;
      const width = Math.max(0, rect.width);
      const height = Math.max(0, rect.height);
      this.el.style.left = `${rect.left}px`;
      this.el.style.top = `${rect.top}px`;
      this.el.style.width = `${width}px`;
      this.el.style.height = `${height}px`;
      this.badge.textContent = `${Math.round(width)} × ${Math.round(height)}`;
      if (this.badgeEnabled) {
        this.badge.style.visibility =
          width >= 10 && height >= 8 ? "visible" : "hidden";
      }
    }

    fade() {
      if (this.fading || this.gone) return;
      this.fading = true;
      this.el.classList.add("rv-leaving");
      window.setTimeout(() => this.destroy(), 380);
    }

    destroy() {
      if (this.gone) return;
      this.gone = true;
      this.engine.unregisterFrame(this);
      this.el.remove();
    }
  }

  class TextTyper {
    constructor(element, mean = 50) {
      this.el = element;
      this.nodes = [];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) this.nodes.push(walker.currentNode);
      this.chars = Array.from(element.textContent ?? "");
      this.steps = typingSchedule(this.chars, mean, true);
      this.duration = this.steps.at(-1)?.t ?? 0;
      this.untypedRange = null;
      this.selectedRange = null;
      this.engine = null;
    }

    prepare(engine) {
      this.engine = engine;
      if (!engine.untyped || !engine.selected) return;
      if (!this.nodes.length) return;
      this.untypedRange = document.createRange();
      this.untypedRange.selectNodeContents(this.el);
      this.selectedRange = document.createRange();
      this.selectedRange.setStart(this.nodes[0], 0);
      this.selectedRange.collapse(true);
      engine.untyped.add(this.untypedRange);
      engine.selected.add(this.selectedRange);
      this.update(0);
    }

    locate(count) {
      let remaining = count;
      for (const node of this.nodes) {
        if (remaining <= node.length) return [node, remaining];
        remaining -= node.length;
      }
      const last = this.nodes.at(-1);
      return [last, last?.length ?? 0];
    }

    update(shown) {
      if (!this.untypedRange || !this.selectedRange || !this.nodes.length)
        return;
      const total = this.chars.length;
      const [endNode, endOffset] = this.locate(clamp(shown, 0, total));
      const [lastNode, lastOffset] = this.locate(total);
      if (shown <= 0) {
        this.untypedRange.setStart(this.nodes[0], 0);
        this.untypedRange.setEnd(lastNode, lastOffset);
        this.selectedRange.setStart(this.nodes[0], 0);
        this.selectedRange.setEnd(this.nodes[0], 0);
        return;
      }
      this.selectedRange.setStart(this.nodes[0], 0);
      this.selectedRange.setEnd(endNode, endOffset);
      this.untypedRange.setStart(endNode, endOffset);
      this.untypedRange.setEnd(lastNode, lastOffset);
    }

    pointAt(count) {
      if (!this.chars.length) return null;
      const total = this.chars.length;
      const index = clamp(count, 0, total);
      const candidates = [];
      for (let offset = 0; offset < total; offset += 1) {
        if (index + offset < total) candidates.push([index + offset, false]);
        if (index - offset - 1 >= 0) candidates.push([index - offset - 1, true]);
      }
      for (const [charIndex, isPrevious] of candidates) {
        const [node, start] = this.locate(charIndex);
        if (!node || start >= node.length) continue;
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, Math.min(node.length, start + 1));
        const rect = range.getBoundingClientRect();
        if (rect.width > 0 || rect.height > 0) {
          return {
            x: (isPrevious ? rect.right : rect.left) + window.scrollX,
            y: rect.top + rect.height / 2 + window.scrollY,
          };
        }
      }
      return null;
    }

    cleanup() {
      if (this.untypedRange && this.engine?.untyped) {
        this.engine.untyped.delete(this.untypedRange);
      }
      if (this.selectedRange && this.engine?.selected) {
        this.engine.selected.delete(this.selectedRange);
      }
      this.untypedRange = null;
      this.selectedRange = null;
    }
  }

  class CursorEngine {
    constructor() {
      this.root = document.createElement("div");
      this.root.className = "rv-hands";
      this.root.setAttribute("aria-hidden", "true");
      document.body.append(this.root);
      this.hands = NAMES.map((_, index) => new Hand(this.root, index));
      this.byName = new Map(this.hands.map((hand) => [hand.name, hand]));
      this.highlightSupported = Boolean(
        window.CSS &&
          CSS.highlights &&
          typeof window.Highlight === "function",
      );
      this.untyped = null;
      this.selected = null;
      if (this.highlightSupported) {
        this.untyped = new Highlight();
        this.selected = new Highlight();
        CSS.highlights.set("iv-untyped", this.untyped);
        CSS.highlights.set("iv-selected", this.selected);
      }
      this.frames = new Set();
      this.guides = new Set();
      this.animations = new Set();
      this.generation = 0;
      this.activeCleanup = null;
      this.frameRaf = 0;
    }

    hand(name) {
      return this.byName.get(name);
    }

    isLive(generation) {
      return generation === this.generation;
    }

    syncStageBounds() {
      const height = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight,
        window.innerHeight,
      );
      this.root.style.height = `${Math.ceil(height)}px`;
    }

    begin(cleanup) {
      this.cancel();
      this.syncStageBounds();
      this.activeCleanup = cleanup;
      this.generation += 1;
      return this.generation;
    }

    cancel() {
      this.generation += 1;
      const cleanup = this.activeCleanup;
      this.activeCleanup = null;
      if (cleanup) {
        try {
          cleanup();
        } catch {}
      }
      this.clearAnimations();
      this.clearHighlights();
      this.clearFrames();
      this.clearGuides();
      this.hands.forEach((hand) => hand.hide());
    }

    finish(generation) {
      if (!this.isLive(generation)) return;
      const cleanup = this.activeCleanup;
      this.activeCleanup = null;
      if (cleanup) cleanup();
      this.clearAnimations();
      this.clearHighlights();
      this.clearFrames();
      this.clearGuides();
      this.hands.forEach((hand) => {
        if (hand.visible) this.flyAway(hand, generation);
      });
    }

    animate(element, keyframes, options) {
      const animation = element.animate(keyframes, options);
      this.animations.add(animation);
      animation.finished
        .catch(() => {})
        .finally(() => this.animations.delete(animation));
      return animation;
    }

    clearAnimations() {
      this.animations.forEach((animation) => {
        try {
          animation.cancel();
        } catch {}
      });
      this.animations.clear();
    }

    clearHighlights() {
      [this.untyped, this.selected].forEach((highlight) => {
        if (!highlight) return;
        try {
          highlight.clear();
        } catch {
          Array.from(highlight ?? []).forEach((range) => {
            try {
              highlight.delete(range);
            } catch {}
          });
        }
      });
    }

    registerFrame(frame) {
      this.frames.add(frame);
      this.ensureFrameLoop();
    }

    unregisterFrame(frame) {
      this.frames.delete(frame);
    }

    ensureFrameLoop() {
      if (this.frameRaf) return;
      const step = () => {
        this.frameRaf = 0;
        this.frames.forEach((frame) => {
          if (!frame.fading) frame.update();
        });
        if (this.frames.size) this.frameRaf = requestAnimationFrame(step);
      };
      this.frameRaf = requestAnimationFrame(step);
    }

    clearFrames() {
      if (this.frameRaf) {
        cancelAnimationFrame(this.frameRaf);
        this.frameRaf = 0;
      }
      this.frames.forEach((frame) => frame.destroy());
      this.frames.clear();
    }

    makeGuide(across) {
      const guide = document.createElement("i");
      guide.className = across ? "rv-guide rv-across" : "rv-guide";
      this.root.append(guide);
      this.guides.add(guide);
      return guide;
    }

    removeGuide(guide) {
      if (!guide) return;
      guide.remove();
      this.guides.delete(guide);
    }

    clearGuides() {
      this.guides.forEach((guide) => guide.remove());
      this.guides.clear();
    }

    sweepIdleHands() {
      const now = performance.now();
      this.hands.forEach((hand) => {
        if (!hand.visible || hand.down) return;
        if (now - hand.lastActive < 1000) return;
        this.flyAway(hand, this.generation);
      });
    }

    flyAway(hand, generation) {
      const edge = nearestEdge(hand.pos);
      hand.moveTo(edge, {
        tool: "arrow",
        duration: 480 + Math.random() * 140,
        bow: 1,
        ease: easeCurve,
        aim: true,
      }).then((ok) => {
        if (ok && generation === this.generation) hand.hide();
      });
    }
  }

  const engine = new CursorEngine();
  const header = document.getElementById("header");
  const hero = document.getElementById("hero");
  const work = document.getElementById("work");
  const heroPre = document.getElementById("heroPre");
  const heroSuffix = document.getElementById("heroPreSuffix");
  const heroLines = Array.from(document.querySelectorAll(".hero-line"));
  const heroDesc = document.querySelector(".hero-desc");
  const heroFacts = Array.from(document.querySelectorAll(".hero-facts li"));
  const heroFactsList = document.querySelector(".hero-facts");
  const heroActions = document.querySelector(".hero-actions");
  const heroOrbs = Array.from(document.querySelectorAll(".hero-orb"));
  const primaryButton = document.querySelector(".hero-actions .btn-primary");
  const secondaryLink = document.querySelector(".hero-secondary");
  const headerLogo = document.querySelector(".header-logo");
  const headerNavLinks = Array.from(
    document.querySelectorAll(".header-nav-link"),
  );
  const headerCta = document.querySelector(".header-cta");
  const burgerLines = Array.from(document.querySelectorAll(".burger-line"));
  const headerDrawElements = [
    header,
    headerLogo,
    headerCta,
    ...headerNavLinks,
    ...burgerLines,
  ].filter(Boolean);
  const workTitle = document.querySelector(".work-title");
  const workLabel = document.querySelector(".work-label");
  const workMore = document.querySelector(".work-more-link");
  const workCards = Array.from(document.querySelectorAll(".work-card"));
  const workImages = Array.from(
    document.querySelectorAll(".work-card-cover img"),
  );
  const about = document.getElementById("about");
  const aboutTitle = document.querySelector(".about-title");
  const aboutLines = Array.from(document.querySelectorAll(".about-line"));
  const aboutText = document.querySelector(".about-text");
  const aboutPills = Array.from(
    document.querySelectorAll(".about-tech-pill"),
  );
  const aboutMore = document.querySelector(".about-more");
  const aboutStats = Array.from(document.querySelectorAll(".about-stat"));
  const services = document.getElementById("services");
  const servicesLabel = document.querySelector(".services-label");
  const servicesLines = Array.from(
    document.querySelectorAll(".services-line"),
  );
  const servicesCards = Array.from(
    document.querySelectorAll(".services-card"),
  );
  const faqSection = document.getElementById("faq");
  const faqLabel = document.querySelector(".faq-label");
  const faqTitle = document.querySelector(".faq-title");
  const faqNote = document.querySelector(".faq-note");
  const faqItems = Array.from(document.querySelectorAll(".faq-item"));
  const ctaSection = document.getElementById("contact");
  const ctaLines = Array.from(document.querySelectorAll(".cta-line"));
  const ctaDesc = document.querySelector(".cta-desc");
  const ctaButtons = document.querySelector(".cta-buttons");
  const serviceLinksQuery = window.matchMedia("(max-width: 768px)");
  let servicesStarted = false;
  let servicesComplete = false;
  let workStarted = false;
  let workComplete = false;
  let workAssetsReady = false;
  let workAssetsPromise = null;
  let workStartPending = false;
  let aboutStarted = false;
  let aboutComplete = false;
  let heroStarted = false;
  let heroComplete = false;
  let pagePrepared = false;
  let suffixIndex = 0;
  const suffixes = [
    "iinda",
    "igidon",
    "iiana djons",
    "ustria spesodejdy",
    "iebit baay da",
    "igistan",
  ];

  function fadeUp(element, delay, duration = 560, distance = 16) {
    return engine.animate(
      element,
      [
        { opacity: 0, transform: `translateY(${distance}px)` },
        { opacity: 1, transform: "translateY(0)" },
      ],
      {
        duration,
        delay,
        easing: "cubic-bezier(0.33, 1, 0.68, 1)",
        fill: "both",
      },
    );
  }

  function restoreHero() {
    const elements = [
      heroPre,
      ...heroLines,
      heroDesc,
      heroFactsList,
      ...heroFacts,
      heroActions,
      primaryButton,
      secondaryLink,
      ...heroOrbs,
      ...headerDrawElements,
    ].filter(Boolean);
    elements.forEach((element) => {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
      element.style.removeProperty("transition");
      element.style.removeProperty("clip-path");
    });
    root.classList.add("iv-hero-ready", "iv-header-ready", "iv-header-drawn");
    root.classList.remove("iv-header-building");
  }

  function restoreWorks() {
    const elements = document.querySelectorAll(
      ".work-title, .work-label, .work-more-link, .work-card-meta *, .work-card-cover, .mini-hero *",
    );
    elements.forEach((element) => {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
      element.style.removeProperty("transition");
      element.style.removeProperty("clip-path");
    });
    root.classList.remove("iv-js");
  }

  function prepareForFly(hand, point) {
    if (!hand.visible) {
      const edge = nearestEdge(point);
      hand.showAt(
        {
          x: edge.x + (Math.random() - 0.5) * 46,
          y: edge.y + (Math.random() - 0.5) * 46,
        },
        "arrow",
      );
    }
  }

  async function launchHand(hand, point, live, options = {}) {
    prepareForFly(hand, point);
    if (!live()) return false;
    return hand.flyTo(point, {
      min: options.min ?? 24,
      speed: options.speed ?? SPEED,
      arrivalTool: options.arrivalTool ?? "cross",
      bow: options.bow ?? true,
    });
  }

  async function clickAt(hand, point, live, tool = "arrow", hold = 90) {
    if (!live()) return false;
    const arrived = await launchHand(hand, point, live, {
      min: 24,
      arrivalTool: tool,
    });
    if (!arrived || !live()) return false;
    hand.setTool(tool);
    hand.setDown(true);
    await sleep(hold);
    hand.setDown(false);
    return live();
  }

  async function typeWithHand(hand, element, live, options = {}) {
    const {
      delay = 0,
      mean = 50,
      hold = 580,
      frame = true,
      tool = "ibeam",
    } = options;
    if (delay > 0) {
      await sleep(delay);
      if (!live()) return false;
    }
    element.style.transition = "none";
    element.style.transform = "none";
    const typer = new TextTyper(element, mean);
    typer.prepare(engine);
    element.style.opacity = "1";
    const startPoint = typer.pointAt(0);
    if (!startPoint) {
      typer.cleanup();
      await clickAt(hand, centerOf(element), live, "ibeam", 90);
      return live();
    }
    const arrived = await launchHand(hand, startPoint, live, {
      min: 20,
      arrivalTool: tool,
    });
    if (!arrived || !live()) {
      typer.cleanup();
      return false;
    }
    hand.setTool(tool);
    hand.setDown(true);
    await sleep(90);
    if (!live()) {
      hand.setDown(false);
      typer.cleanup();
      return false;
    }
    hand.setDown(false);
    let frameBox = null;
    if (frame) {
      frameBox = new FrameBox(
        engine,
        () => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const rect = range.getBoundingClientRect();
          if (!rect.width && !rect.height) return null;
          return {
            left: rect.left - 2 + window.scrollX,
            top: rect.top - 1 + window.scrollY,
            width: rect.width + 4,
            height: rect.height + 2,
          };
        },
        { text: true },
      );
    }
    const duration = Math.max(240, typer.duration);
    const typingResult = await new Promise((resolve) => {
      const startedAt = performance.now();
      const step = (now) => {
        if (!live()) {
          typer.cleanup();
          resolve(false);
          return;
        }
        const elapsed = now - startedAt;
        if (elapsed < duration) {
          let low = 0;
          let high = typer.steps.length - 1;
          let found = 0;
          while (low <= high) {
            const middle = (low + high) >> 1;
            if (typer.steps[middle].t <= elapsed) {
              found = middle;
              low = middle + 1;
            } else {
              high = middle - 1;
            }
          }
          const shown = typer.steps[found].n;
          typer.update(shown);
          hand.setTool(tool);
          const point = typer.pointAt(shown);
          if (point) hand.place(point);
          requestAnimationFrame(step);
        } else {
          typer.update(typer.chars.length);
          const point = typer.pointAt(typer.chars.length);
          if (point) hand.place(point);
          resolve(true);
        }
      };
      requestAnimationFrame(step);
    });
    if (!typingResult || !live()) {
      if (frameBox) frameBox.destroy();
      typer.cleanup();
      return false;
    }
    await sleep(hold);
    typer.cleanup();
    if (frameBox) frameBox.fade();
    return live();
  }

  async function dragFrameBegin(hand, element, live, options = {}) {
    const {
      delay = 0,
      text = false,
      badge = true,
      badgeTop = false,
      pad = 2,
      paint = null,
    } = options;
    if (delay > 0) {
      await sleep(delay);
      if (!live()) return null;
    }
    if (paint) {
      paint.style.opacity = "1";
      paint.style.clipPath = "inset(0 100% 100% 0)";
    }
    const rect = docRect(element);
    const start = { x: rect.left - pad, y: rect.top - pad };
    const end = { x: rect.right + pad, y: rect.bottom + pad };
    const arrived = await launchHand(hand, start, live, {
      min: 24,
      arrivalTool: "cross",
    });
    if (!arrived || !live()) {
      hand.setDown(false);
      return null;
    }
    hand.setTool("cross");
    hand.setDown(true);
    const dynamicRect = () => ({
      left: Math.min(start.x, hand.pos.x),
      top: Math.min(start.y, hand.pos.y),
      width: Math.abs(hand.pos.x - start.x),
      height: Math.abs(hand.pos.y - start.y),
    });
    const box = new FrameBox(engine, dynamicRect, { text, badge, badgeTop });
    await sleep(70);
    if (!live()) {
      hand.setDown(false);
      box.destroy();
      return null;
    }
    const width = end.x - start.x;
    const height = end.y - start.y;
    const duration = Math.min(
      Math.max(
        170 + 105 * Math.log2(Math.hypot(width, height) / 24 + 1),
        260,
      ),
      700,
    );
    const painting = paint
      ? () => {
          const progressX = clamp(
            (hand.pos.x - start.x) / Math.max(width, 1),
            0,
            1,
          );
          const progressY = clamp(
            (hand.pos.y - start.y) / Math.max(height, 1),
            0,
            1,
          );
          paint.style.clipPath = `inset(0 ${(1 - progressX) * 100}% ${(1 - progressY) * 100}% 0)`;
          box.update();
        }
      : undefined;
    const moved = await hand.moveTo(end, {
      tool: "cross",
      duration,
      bow: 0,
      ease: easeCurve,
      aim: false,
      onFrame: painting,
    });
    if (!moved || !live()) {
      hand.setDown(false);
      box.destroy();
      return null;
    }
    if (paint) paint.style.clipPath = "none";
    await sleep(70);
    hand.setDown(false);
    box.getRect = () => {
      const current = docRect(element);
      return {
        left: current.left - pad,
        top: current.top - pad,
        width: current.width + pad * 2,
        height: current.height + pad * 2,
      };
    };
    box.update();
    return box;
  }

  async function drawGuide(hand, live, options = {}) {
    const {
      across = false,
      x = 0,
      y = 0,
      from,
      to,
      delay = 0,
      hold = GUIDE_FULL_LIFETIME,
    } = options;
    if (delay > 0) {
      await sleep(delay);
      if (!live()) return false;
    }
    const arrived = await launchHand(hand, from, live, {
      min: 10,
      arrivalTool: "cross",
    });
    if (!arrived || !live()) return false;
    hand.setTool("cross");
    hand.setDown(true);
    const guide = engine.makeGuide(across);
    const span = across ? window.innerWidth : window.innerHeight;
    guide.style.width = across ? `${span}px` : "1px";
    guide.style.height = across ? "1px" : `${span}px`;
    const apply = () => {
      if (across) {
        const left = Math.min(from.x, hand.pos.x);
        const width = Math.abs(hand.pos.x - from.x);
        guide.style.transform = `translate3d(${left}px, ${from.y}px, 0) scaleX(${Math.max(0, width / span)})`;
      } else {
        const top = Math.min(from.y, hand.pos.y);
        const height = Math.abs(hand.pos.y - from.y);
        guide.style.transform = `translate3d(${from.x}px, ${top}px, 0) scaleY(${Math.max(0, height / span)})`;
      }
    };
    apply();
    await sleep(60);
    if (!live()) {
      hand.setDown(false);
      engine.removeGuide(guide);
      return false;
    }
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const duration = Math.max(
      180,
      travelCost(distance, 40, SPEED) * 1.25,
    );
    const moved = await hand.moveTo(to, {
      tool: "cross",
      duration,
      bow: 0,
      ease: easeCurve,
      aim: false,
      onFrame: apply,
    });
    if (!moved || !live()) {
      hand.setDown(false);
      engine.removeGuide(guide);
      return false;
    }
    await sleep(70);
    hand.setDown(false);
    guide.style.transform = across
      ? `translate3d(0px, ${y}px, 0) scaleX(1)`
      : `translate3d(${x}px, 0px, 0) scaleY(1)`;
    guide.classList.add("is-full");
    await sleep(hold);
    if (!live()) {
      engine.removeGuide(guide);
      return false;
    }
    guide.classList.add("rv-leaving");
    await sleep(GUIDE_FADE_DELAY);
    engine.removeGuide(guide);
    return live();
  }

  async function runHero() {
    heroStarted = true;
    heroComplete = false;
    const generation = engine.begin(restoreHero);
    const live = () => engine.isLive(generation);
    root.classList.add("iv-header-building");
    header.classList.remove("iv-header-hidden");
    header.style.transition = "none";
    header.style.opacity = "0";
    header.style.transform = "translateY(0)";
    const ada = engine.hand("Кек");
    const leo = engine.hand("Лол");
    const mia = engine.hand("Жмых");
    const kai = engine.hand("Вован");
    const zoe = engine.hand("Саня");
    const max = engine.hand("Гигачад");
    const olli = engine.hand("Капибара");
    const jun = engine.hand("Скибиди");
    const ivy = engine.hand("Шрек");
    const tess = engine.hand("Сигма");
    const sam = engine.hand("Бобр");
    const factAgents = ["Пельмень", "Кабан", "Сырник"].map((name) => engine.hand(name));
    heroOrbs.forEach((orb, index) => {
      engine.animate(
        orb,
        [{ opacity: 0 }, { opacity: 1 }],
        {
          duration: 2500,
          delay: index * 400,
          easing: "cubic-bezier(0.33, 1, 0.68, 1)",
          fill: "both",
        },
      );
    });
    if (heroPre) fadeUp(heroPre, 100, 500, 10);
    heroFacts.forEach((item, index) => {
      fadeUp(item, 1450 + index * 80, 500, 12);
    });
    const tasks = [];
    tasks.push(
      (async () => {
        const box = await dragFrameBegin(tess, header, live, {
          delay: 70,
          pad: 0,
          paint: header,
        });
        if (!box) return false;
        root.classList.add("iv-header-ready");
        header.style.removeProperty("opacity");
        header.style.removeProperty("transform");
        header.style.removeProperty("transition");
        fadeGroup(headerNavLinks, 150, 58, 420, 8);
        fadeGroup(burgerLines, 150, 48, 320, 6);
        await sleep(440);
        box.fade();
        return live();
      })(),
    );
    tasks.push(
      typeWithHand(sam, headerLogo, live, {
        delay: 980,
        mean: 48,
        hold: 360,
        frame: false,
      }),
    );
    if (headerCta && headerCta.getBoundingClientRect().width > 0) {
      tasks.push(frameMiniButton(sam, headerCta, live, 2200, 620, headerCta));
    }
    if (heroPre) {
      tasks.push(
        (async () => {
          const box = await dragFrameBegin(ivy, heroPre, live, {
            delay: 540,
            pad: 4,
            paint: heroPre,
          });
          if (!box) return false;
          await sleep(520);
          box.fade();
          return true;
        })(),
      );
    }
    tasks.push(
      typeWithHand(ada, heroLines[0], live, {
        delay: 180,
        mean: 50,
        hold: 650,
      }),
    );
    tasks.push(
      typeWithHand(leo, heroLines[1], live, {
        delay: 800,
        mean: 50,
        hold: 620,
      }),
    );
    tasks.push(
      typeWithHand(mia, heroDesc, live, {
        delay: 1430,
        mean: 46,
        hold: 640,
      }),
    );
    if (heroFacts.length) {
      heroFacts.forEach((item, index) => {
        tasks.push(
          (async () => {
            const delay = 1120 + index * 130;
            await sleep(delay);
            if (!live()) return false;
            return clickAt(
              factAgents[index % factAgents.length],
              centerOf(item),
              live,
              "arrow",
              90,
            );
          })(),
        );
      });
    }
    if (primaryButton) {
      tasks.push(
        (async () => {
          const compact = window.innerWidth <= 768;
          const box = await dragFrameBegin(kai, primaryButton, live, {
            delay: 1960,
            pad: compact ? 0 : 3,
            badgeTop: compact,
            paint: primaryButton,
          });
          if (!box) return false;
          await sleep(900);
          box.fade();
          return true;
        })(),
      );
    }
    if (secondaryLink) {
      tasks.push(
        (async () => {
          const box = await dragFrameBegin(jun, secondaryLink, live, {
            delay: window.innerWidth <= 768 ? 3560 : 2180,
            pad: 3,
            paint: secondaryLink,
          });
          if (!box) return false;
          await sleep(620);
          box.fade();
          return true;
        })(),
      );
    }
    const heroVisible = visibleRect(hero);
    const heroLeft = document.querySelector(".hero-left");
    const heroRight = document.querySelector(".hero-right");
    if (heroLeft && heroRight) {
      const leftX = heroLeft.getBoundingClientRect().left + window.scrollX;
      const rightX = heroRight.getBoundingClientRect().right + window.scrollX;
      tasks.push(
        drawGuide(zoe, live, {
          x: leftX,
          from: { x: leftX, y: heroVisible.top },
          to: { x: leftX, y: heroVisible.bottom },
          delay: 900,
        }),
      );
      tasks.push(
        drawGuide(max, live, {
          x: rightX,
          from: { x: rightX, y: heroVisible.top },
          to: { x: rightX, y: heroVisible.bottom },
          delay: 1030,
        }),
      );
    }
    const headingTop =
      document.querySelector(".hero-title").getBoundingClientRect().top +
      window.scrollY;
    tasks.push(
      drawGuide(olli, live, {
        across: true,
        y: headingTop,
        from: { x: heroVisible.left, y: headingTop },
        to: { x: heroVisible.right, y: headingTop },
        delay: 1080,
      }),
    );
    await Promise.all(tasks);
    if (!live()) return;
    await sleep(300);
    if (!live()) return;
    await Promise.all(
      engine.hands
        .filter((hand) => hand.visible)
        .map((hand, index) => {
          const edge = nearestEdge(hand.pos);
          return hand
            .moveTo(
              {
                x: edge.x + (Math.random() - 0.5) * 40,
                y: edge.y + (Math.random() - 0.5) * 40,
              },
              {
                tool: "arrow",
                duration: 480 + index * 35,
                bow: 1,
                ease: easeCurve,
                aim: true,
              },
            )
            .then((ok) => {
              if (ok && live()) hand.hide();
              return ok;
            });
        }),
    );
    if (!live()) return;
    engine.finish(generation);
    heroComplete = true;
  }

  function fadeGroup(elements, delay = 0, stagger = 60, duration = 440, distance = 12) {
    Array.from(elements).forEach((element, index) => {
      if (!element) return;
      element.style.transition = "none";
      engine.animate(
        element,
        [
          { opacity: 0, transform: `translateY(${distance}px)` },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration,
          delay: delay + index * stagger,
          easing: "cubic-bezier(0.33, 1, 0.68, 1)",
          fill: "both",
        },
      );
    });
  }

  function revealMiniPhoto(image, delay = 0, duration = 700) {
    if (!image) return;
    image.style.transition = "none";
    engine.animate(
      image,
      [
        { opacity: 0, transform: "scale(1.035)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      {
        duration,
        delay,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        fill: "both",
      },
    );
  }

  async function revealCaseMeta(card, live) {
    fadeGroup(
      card.querySelectorAll(
        ".work-card-name, .work-card-type, .work-card-desc, .work-card-link",
      ),
      30,
      70,
      460,
      12,
    );
    return live();
  }

  function frameMiniButton(hand, element, live, delay, hold = 640, paint = null) {
    return (async () => {
      const box = await dragFrameBegin(hand, element, live, {
        delay,
        pad: 1,
        paint,
      });
      if (!box) return false;
      await sleep(hold);
      box.fade();
      return live();
    })();
  }

  async function runBaartMini(live) {
    const section = document.querySelector('[data-mini="baart"]');
    const card = document.querySelector('.work-card[data-case="baart"]');
    if (!section || !card) return false;
    const cover = card.querySelector(".work-card-cover");
    const bg = section.querySelector(".mh-bg");
    const top = section.querySelector(".mh-top");
    const foot = section.querySelector(".mh-foot");
    const eyebrow = section.querySelector(".mh-eyebrow");
    const title = section.querySelector("[data-mini-title]");
    const lead = section.querySelector("[data-mini-lead]");
    const actions = section.querySelector(".mh-actions");
    const meta = section.querySelector(".mh-meta");
    const tasks = [];
    tasks.push(
      (async () => {
        const box = await dragFrameBegin(
          engine.hand("Лол"),
          section,
          live,
          { delay: 220, pad: 0, paint: cover },
        );
        if (!box) return false;
        revealMiniPhoto(bg, 90, 720);
        fadeGroup([top], 160, 0, 460, 8);
        fadeGroup([eyebrow], 240, 0, 440, 8);
        fadeGroup([foot], 280, 0, 460, 10);
        fadeGroup([meta], 440, 0, 460, 8);
        revealCaseMeta(card, live);
        await sleep(520);
        box.fade();
        return live();
      })(),
    );
    tasks.push(
      typeWithHand(engine.hand("Жмых"), title, live, {
        delay: 940,
        mean: 48,
        hold: 620,
        frame: true,
      }),
    );
    tasks.push(
      typeWithHand(engine.hand("Бобр"), lead, live, {
        delay: 1780,
        mean: 40,
        hold: 480,
        frame: false,
      }),
    );
    tasks.push(frameMiniButton(engine.hand("Вован"), actions, live, 2320, 620, actions));
    await Promise.all(tasks);
    return live();
  }

  async function runBertMini(live) {
    const section = document.querySelector('[data-mini="bert"]');
    const card = document.querySelector('.work-card[data-case="bert-coffee"]');
    if (!section || !card) return false;
    const cover = card.querySelector(".work-card-cover");
    const top = section.querySelector(".mh-top");
    const photo = section.querySelector(".mh-bert-photo");
    const content = section.querySelector(".mh-bert-content");
    let surface = section.querySelector(".mh-bert-surface");
    if (content && !surface) {
      surface = document.createElement("span");
      surface.className = "mh-bert-surface";
      surface.setAttribute("aria-hidden", "true");
      content.prepend(surface);
    }
    const image = photo?.querySelector("img");
    const comp = section.querySelector("[data-mini-comp]");
    const title = section.querySelector("[data-mini-title]");
    const quote = section.querySelector("[data-mini-quote]");
    const stars = section.querySelector("[data-mini-stars]");
    const actions = section.querySelector(".mh-bert-actions");
    const note = section.querySelector(".mh-bert-note");
    const tasks = [];
    tasks.push(
      (async () => {
        const box = await dragFrameBegin(
          engine.hand("Саня"),
          section,
          live,
          { delay: 330, pad: 0, paint: cover },
        );
        if (!box) return false;
        fadeGroup([top], 130, 0, 420, 8);
        revealCaseMeta(card, live);
        await sleep(360);
        box.fade();
        return live();
      })(),
    );
    tasks.push(
      (async () => {
        const box = await dragFrameBegin(
          engine.hand("Кабан"),
          content,
          live,
          { delay: 1420, pad: 0, paint: surface },
        );
        if (!box) return false;
        await sleep(360);
        box.fade();
        return live();
      })(),
    );
    tasks.push(
      (async () => {
        const box = await dragFrameBegin(
          engine.hand("Капибара"),
          photo,
          live,
          { delay: 1540, pad: 0, paint: photo },
        );
        if (!box) return false;
        revealMiniPhoto(image, 80, 700);
        fadeGroup([comp], 270, 0, 520, 14);
        fadeGroup([stars], 500, 0, 420, 8);
        fadeGroup([note], 640, 0, 440, 8);
        await sleep(560);
        box.fade();
        return live();
      })(),
    );
    tasks.push(
      typeWithHand(engine.hand("Шрек"), title, live, {
        delay: 1020,
        mean: 48,
        hold: 620,
        frame: true,
      }),
    );
    tasks.push(
      typeWithHand(engine.hand("Пельмень"), quote, live, {
        delay: 1680,
        mean: 42,
        hold: 480,
        frame: false,
      }),
    );
    tasks.push(frameMiniButton(engine.hand("Гигачад"), actions, live, 2450, 620, actions));
    await Promise.all(tasks);
    return live();
  }

  async function runWorks() {
    const generation = engine.begin(restoreWorks);
    root.classList.add("iv-js");
    const live = () => engine.isLive(generation);
    await Promise.all(
      workImages.map((image) =>
        image.decode ? image.decode().catch(() => {}) : Promise.resolve(),
      ),
    );
    if (!live()) return;
    const tasks = [];
    if (workTitle) {
      tasks.push(
        typeWithHand(engine.hand("Кек"), workTitle, live, {
          delay: 100,
          mean: 55,
          hold: 600,
        }),
      );
    }
    if (workLabel) {
      fadeUp(workLabel, 260, 500, 20);
      tasks.push(
        (async () => {
          await sleep(180);
          if (!live()) return false;
          return clickAt(
            engine.hand("Капибара"),
            centerOf(workLabel),
            live,
            "arrow",
            90,
          );
        })(),
      );
    }
    const wrapper = document.querySelector(".work .l-wrapper");
    const workVisible = visibleRect(work);
    if (wrapper) {
      const wr = docRect(wrapper);
      const style = getComputedStyle(wrapper);
      const edgeLeft = wr.left + parseFloat(style.paddingLeft || "0");
      const edgeRight = wr.right - parseFloat(style.paddingRight || "0");
      const titleRect = docRect(workTitle);
      tasks.push(
        drawGuide(engine.hand("Сырник"), live, {
          x: edgeLeft,
          from: { x: edgeLeft, y: workVisible.top },
          to: { x: edgeLeft, y: workVisible.bottom },
          delay: 620,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Сигма"), live, {
          x: edgeRight,
          from: { x: edgeRight, y: workVisible.top },
          to: { x: edgeRight, y: workVisible.bottom },
          delay: 710,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Скибиди"), live, {
          across: true,
          y: titleRect.top,
          from: { x: workVisible.left, y: titleRect.top },
          to: { x: workVisible.right, y: titleRect.top },
          delay: 760,
        }),
      );
    }
    tasks.push(runBaartMini(live));
    tasks.push(runBertMini(live));
    if (workMore) {
      tasks.push(
        (async () => {
          const box = await dragFrameBegin(
            engine.hand("Саня"),
            workMore,
            live,
            { delay: 1960, pad: 3, paint: workMore },
          );
          if (!box) return false;
          await sleep(680);
          box.fade();
          return live();
        })(),
      );
    }
    await Promise.all(tasks);
    if (!live()) return;
    await sleep(220);
    if (!live()) return;
    engine.finish(generation);
    if (live()) {
      workComplete = true;
      checkAboutTrigger();
      checkServicesTrigger();
      checkTailSections();
    }
  }

  function restoreAbout() {
    const elements = [
      aboutText,
      aboutMore,
      ...aboutLines,
      ...aboutPills,
      ...aboutStats,
      ...aboutStats.flatMap((card) => [
        card.querySelector(".about-stat-title"),
        card.querySelector(".about-stat-text"),
      ]),
    ].filter(Boolean);
    elements.forEach((element) => {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
      element.style.removeProperty("transition");
      element.style.removeProperty("clip-path");
    });
    root.classList.remove("iv-about-js");
  }

  async function runAbout() {
    const generation = engine.begin(restoreAbout);
    const live = () => engine.isLive(generation);
    if (!live()) return;
    const tasks = [];
    const wrapper = about.querySelector(".l-wrapper");
    if (wrapper) {
      const wr = docRect(wrapper);
      const style = getComputedStyle(wrapper);
      const contentLeft = wr.left + parseFloat(style.paddingLeft || "0");
      const contentRight = wr.right - parseFloat(style.paddingRight || "0");
      const visible = visibleRect(about);
      const titleTop = docRect(aboutTitle).top;
      tasks.push(
        drawGuide(engine.hand("Сырник"), live, {
          x: contentLeft,
          from: { x: contentLeft, y: visible.top },
          to: { x: contentLeft, y: visible.bottom },
          delay: 80,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Сигма"), live, {
          x: contentRight,
          from: { x: contentRight, y: visible.top },
          to: { x: contentRight, y: visible.bottom },
          delay: 150,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Скибиди"), live, {
          across: true,
          y: titleTop,
          from: { x: visible.left, y: titleTop },
          to: { x: visible.right, y: titleTop },
          delay: 220,
        }),
      );
    }
    if (aboutLines[0]) {
      tasks.push(
        typeWithHand(engine.hand("Кек"), aboutLines[0], live, {
          delay: 150,
          mean: 52,
          hold: 600,
        }),
      );
    }
    if (aboutLines[1]) {
      tasks.push(
        typeWithHand(engine.hand("Лол"), aboutLines[1], live, {
          delay: 270,
          mean: 52,
          hold: 620,
        }),
      );
    }
    if (aboutText) fadeUp(aboutText, 1320, 540, 14);
    if (aboutPills.length) fadeGroup(aboutPills, 1640, 55, 400, 10);
    if (aboutMore) {
      tasks.push(
        (async () => {
          const box = await dragFrameBegin(
            engine.hand("Кабан"),
            aboutMore,
            live,
            { delay: 1980, pad: 3, paint: aboutMore },
          );
          if (!box) return false;
          await sleep(640);
          box.fade();
          return live();
        })(),
      );
    }
    const cardAssignments = [
      ["Жмых", 280],
      ["Вован", 540],
      ["Саня", 800],
      ["Гигачад", 1060],
    ];
    aboutStats.forEach((card, index) => {
      const [name, delay] = cardAssignments[index] || ["Бобр", 1060 + index * 220];
      tasks.push(
        (async () => {
          const box = await dragFrameBegin(
            engine.hand(name),
            card,
            live,
            { delay, pad: 0, paint: card },
          );
          if (!box) return false;
          const title = card.querySelector(".about-stat-title");
          const text = card.querySelector(".about-stat-text");
          fadeGroup([title], 130, 0, 380, 8);
          fadeGroup([text], 240, 0, 430, 8);
          await sleep(420);
          box.fade();
          return live();
        })(),
      );
    });
    await Promise.all(tasks);
    if (!live()) return;
    await sleep(220);
    if (!live()) return;
    engine.finish(generation);
    if (live()) {
      aboutComplete = true;
      checkServicesTrigger();
    }
  }

  function restoreServices() {
    const elements = [
      servicesLabel,
      ...servicesLines,
      ...servicesCards,
      ...servicesCards.flatMap((card) => [
        card.querySelector(".services-card-title"),
        card.querySelector(".services-card-text"),
        card.querySelector(".services-card-list"),
        card.querySelector(".services-card-link"),
      ]),
    ].filter(Boolean);
    elements.forEach((element) => {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
      element.style.removeProperty("transition");
      element.style.removeProperty("clip-path");
    });
    root.classList.remove("iv-services-js");
  }

  async function runServices() {
    const generation = engine.begin(restoreServices);
    const live = () => engine.isLive(generation);
    if (!live()) return;
    const tasks = [];
    const intro = services.querySelector(".services-intro");
    if (intro) {
      const introRect = docRect(intro);
      const style = getComputedStyle(intro);
      const left = introRect.left + parseFloat(style.paddingLeft || "0");
      const right = introRect.right - parseFloat(style.paddingRight || "0");
      const visible = visibleRect(services);
      const titleTop = docRect(services.querySelector(".services-title")).top;
      tasks.push(
        drawGuide(engine.hand("Сырник"), live, {
          x: left,
          from: { x: left, y: visible.top },
          to: { x: left, y: visible.bottom },
          delay: 60,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Сигма"), live, {
          x: right,
          from: { x: right, y: visible.top },
          to: { x: right, y: visible.bottom },
          delay: 130,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Скибиди"), live, {
          across: true,
          y: titleTop,
          from: { x: visible.left, y: titleTop },
          to: { x: visible.right, y: titleTop },
          delay: 190,
        }),
      );
    }
    if (servicesLabel) fadeUp(servicesLabel, 90, 480, 10);
    if (servicesLines[0]) {
      tasks.push(
        typeWithHand(engine.hand("Кек"), servicesLines[0], live, {
          delay: 140,
          mean: 50,
          hold: 600,
        }),
      );
    }
    if (servicesLines[1]) {
      tasks.push(
        typeWithHand(engine.hand("Лол"), servicesLines[1], live, {
          delay: 250,
          mean: 50,
          hold: 600,
        }),
      );
    }
    const cardPlan = [
      ["Жмых", "Бобр", 480],
      ["Вован", "Шрек", 840],
      ["Саня", "Пельмень", 1200],
      ["Гигачад", "Капибара", 1560],
    ];
    const showCardLink = serviceLinksQuery.matches;
    servicesCards.forEach((card, index) => {
      const [frameName, typeName, delay] = cardPlan[index] || [
        "Жмых",
        "Бобр",
        480 + index * 360,
      ];
      tasks.push(
        (async () => {
          const box = await dragFrameBegin(
            engine.hand(frameName),
            card,
            live,
            { delay, pad: 0, paint: card },
          );
          if (!box) return false;
          const title = card.querySelector(".services-card-title");
          const text = card.querySelector(".services-card-text");
          const list = card.querySelector(".services-card-list");
          const listItems = list ? Array.from(list.children) : [];
          const link = card.querySelector(".services-card-link");
          if (text) fadeGroup([text], 200, 0, 420, 10);
          if (listItems.length) fadeGroup(listItems, 380, 55, 360, 8);
          if (link && showCardLink) fadeUp(link, 760, 420, 8);
          if (title) {
            await typeWithHand(engine.hand(typeName), title, live, {
              delay: 80,
              mean: 44,
              hold: 420,
              frame: false,
            });
          }
          if (!live()) return false;
          await sleep(180);
          box.fade();
          return live();
        })(),
      );
    });
    await Promise.all(tasks);
    if (!live()) return;
    await sleep(220);
    if (!live()) return;
    engine.finish(generation);
    if (live()) {
      servicesComplete = true;
      checkTailSections();
    }
  }

  function tailState(key) {
    return tailSections.find((section) => section.key === key);
  }

  function restoreFaq() {
    const elements = [
      faqLabel,
      faqTitle,
      faqNote,
      ...faqItems,
      ...faqItems.map((item) => item.querySelector("summary")),
    ].filter(Boolean);
    elements.forEach((element) => {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
      element.style.removeProperty("transition");
      element.style.removeProperty("clip-path");
    });
    root.classList.remove("iv-faq-js");
  }

  async function runFaq() {
    const generation = engine.begin(restoreFaq);
    const live = () => engine.isLive(generation);
    if (!live()) return;
    const tasks = [];
    const wrapper = faqSection.querySelector(".l-wrapper");
    if (wrapper) {
      const wr = docRect(wrapper);
      const style = getComputedStyle(wrapper);
      const left = wr.left + parseFloat(style.paddingLeft || "0");
      const right = wr.right - parseFloat(style.paddingRight || "0");
      const visible = visibleRect(faqSection);
      const titleTop = docRect(faqTitle).top;
      tasks.push(
        drawGuide(engine.hand("Сырник"), live, {
          x: left,
          from: { x: left, y: visible.top },
          to: { x: left, y: visible.bottom },
          delay: 60,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Сигма"), live, {
          x: right,
          from: { x: right, y: visible.top },
          to: { x: right, y: visible.bottom },
          delay: 130,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Скибиди"), live, {
          across: true,
          y: titleTop,
          from: { x: visible.left, y: titleTop },
          to: { x: visible.right, y: titleTop },
          delay: 190,
        }),
      );
    }
    if (faqLabel) fadeUp(faqLabel, 70, 460, 8);
    if (faqTitle) {
      tasks.push(
        typeWithHand(engine.hand("Кек"), faqTitle, live, {
          delay: 110,
          mean: 52,
          hold: 600,
        }),
      );
    }
    if (faqNote) fadeUp(faqNote, 980, 480, 12);
    const plan = [
      ["Жмых", 280],
      ["Вован", 430],
      ["Саня", 580],
      ["Гигачад", 730],
      ["Бобр", 880],
      ["Шрек", 1030],
    ];
    faqItems.forEach((item, index) => {
      const [name, delay] = plan[index] || ["Жмых", 280 + index * 150];
      tasks.push(
        (async () => {
          const box = await dragFrameBegin(
            engine.hand(name),
            item,
            live,
            { delay, pad: 0, paint: item },
          );
          if (!box) return false;
          const summary = item.querySelector("summary");
          if (summary) fadeUp(summary, 90, 360, 8);
          await sleep(220);
          box.fade();
          return live();
        })(),
      );
    });
    await Promise.all(tasks);
    if (!live()) return;
    await sleep(220);
    if (!live()) return;
    engine.finish(generation);
    if (live()) {
      tailState("faq").complete = true;
      checkTailSections();
    }
  }

  function restoreCta() {
    const elements = [
      ...ctaLines,
      ctaDesc,
      ctaButtons,
      ...(ctaButtons ? Array.from(ctaButtons.querySelectorAll(".cta-btn")) : []),
    ].filter(Boolean);
    elements.forEach((element) => {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
      element.style.removeProperty("transition");
      element.style.removeProperty("clip-path");
    });
    root.classList.remove("iv-cta-js");
  }

  async function runCta() {
    const generation = engine.begin(restoreCta);
    const live = () => engine.isLive(generation);
    if (!live()) return;
    const tasks = [];
    const wrapper = ctaSection.querySelector(".l-wrapper");
    if (wrapper) {
      const wr = docRect(wrapper);
      const style = getComputedStyle(wrapper);
      const left = wr.left + parseFloat(style.paddingLeft || "0");
      const right = wr.right - parseFloat(style.paddingRight || "0");
      const visible = visibleRect(ctaSection);
      const titleTop = docRect(ctaSection.querySelector(".cta-title")).top;
      tasks.push(
        drawGuide(engine.hand("Сырник"), live, {
          x: left,
          from: { x: left, y: visible.top },
          to: { x: left, y: visible.bottom },
          delay: 60,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Сигма"), live, {
          x: right,
          from: { x: right, y: visible.top },
          to: { x: right, y: visible.bottom },
          delay: 130,
        }),
      );
      tasks.push(
        drawGuide(engine.hand("Бобр"), live, {
          across: true,
          y: titleTop,
          from: { x: visible.left, y: titleTop },
          to: { x: visible.right, y: titleTop },
          delay: 190,
        }),
      );
    }
    if (ctaLines[0]) {
      tasks.push(
        typeWithHand(engine.hand("Кек"), ctaLines[0], live, {
          delay: 130,
          mean: 50,
          hold: 600,
        }),
      );
    }
    if (ctaLines[1]) {
      tasks.push(
        typeWithHand(engine.hand("Лол"), ctaLines[1], live, {
          delay: 250,
          mean: 50,
          hold: 600,
        }),
      );
    }
    if (ctaDesc) fadeUp(ctaDesc, 1100, 500, 12);
    const primary = ctaButtons?.querySelector(".cta-btn:not(.cta-btn-ghost)");
    const ghost = ctaButtons?.querySelector(".cta-btn-ghost");
    const frameButton = (hand, element, delay, hold) =>
      (async () => {
        if (!element) return false;
        const box = await dragFrameBegin(hand, element, live, {
          delay,
          pad: 2,
          paint: element,
        });
        if (!box) return false;
        await sleep(hold);
        box.fade();
        return live();
      })();
    if (primary) tasks.push(frameButton(engine.hand("Вован"), primary, 1900, 640));
    if (ghost) tasks.push(frameButton(engine.hand("Шрек"), ghost, 2060, 640));
    await Promise.all(tasks);
    if (!live()) return;
    await sleep(220);
    if (!live()) return;
    engine.finish(generation);
    if (live()) {
      tailState("cta").complete = true;
      checkTailSections();
    }
  }

  const tailSections = [
    {
      key: "faq",
      element: faqSection,
      className: "iv-faq-js",
      started: false,
      complete: false,
      ready: () => servicesComplete,
      run: runFaq,
      restore: restoreFaq,
    },
    {
      key: "cta",
      element: ctaSection,
      className: "iv-cta-js",
      started: false,
      complete: false,
      ready: () => tailState("faq").complete,
      run: runCta,
      restore: restoreCta,
    },
  ];

  function checkTailSections() {
    if (reduceQuery.matches || !pagePrepared) return;
    for (const section of tailSections) {
      if (section.complete) continue;
      if (section.started) return;
      if (!section.ready()) return;
      if (!section.element) {
        section.started = true;
        section.complete = true;
        continue;
      }
      const rect = section.element.getBoundingClientRect();
      if (rect.bottom <= 0) {
        section.started = true;
        section.complete = true;
        engine.cancel();
        section.restore();
        continue;
      }
      if (rect.top >= window.innerHeight) return;
      if (rect.top < window.innerHeight * 0.72) {
        section.started = true;
        section.run();
      }
      return;
    }
  }

  function startSuffixCycle() {
    if (reduceQuery.matches || !heroSuffix) return;
    const visible = () => {
      if (document.hidden || reduceQuery.matches) return false;
      const rect = hero.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    };
    const cycle = () => {
      if (!heroSuffix) return;
      if (!visible()) {
        window.setTimeout(cycle, 900);
        return;
      }
      suffixIndex = (suffixIndex + 1) % suffixes.length;
      const out = heroSuffix.animate(
        [
          { opacity: 1, transform: "translateY(0)" },
          { opacity: 0, transform: "translateY(-6px)" },
        ],
        { duration: 160, fill: "forwards", easing: "ease-in" },
      );
      out.finished
        .then(() => {
          heroSuffix.textContent = suffixes[suffixIndex];
          const enter = heroSuffix.animate(
            [
              { opacity: 0, transform: "translateY(6px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            {
              duration: 240,
              fill: "forwards",
              easing: "cubic-bezier(0.33, 1, 0.68, 1)",
            },
          );
          return enter.finished;
        })
        .then(() => {
          heroSuffix.style.removeProperty("opacity");
          heroSuffix.style.removeProperty("transform");
          window.setTimeout(cycle, 1700);
        })
        .catch(() => {});
    };
    window.setTimeout(cycle, 2200);
  }

  function initHeader() {
    let lastScroll = window.scrollY;
    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const current = window.scrollY;
          if (current > lastScroll + 2 && current > 100) {
            header.classList.add("iv-header-hidden");
          } else if (current < lastScroll - 2 || current <= 100) {
            header.classList.remove("iv-header-hidden");
          }
          lastScroll = current;
          ticking = false;
        });
      },
      { passive: true },
    );
  }

  function initMenu() {
    const burger = document.getElementById("burger");
    const overlay = document.getElementById("menuOverlay");
    if (!burger || !overlay) return;
    let menuOpen = false;
    const setMenu = (open) => {
      menuOpen = open;
      burger.classList.toggle("active", open);
      burger.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("menu-open", open);
    };
    burger.addEventListener("click", () => setMenu(!menuOpen));
    overlay.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuOpen) setMenu(false);
    });
  }

  function loadWorkAssets() {
    if (workAssetsPromise) return workAssetsPromise;
    workAssetsPromise = (async () => {
      try {
        if (!document.querySelector("link[data-work-fonts]")) {
          await new Promise((resolve) => {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = "/__iindev-work-fonts.css";
            link.dataset.workFonts = "";
            link.addEventListener("load", resolve, { once: true });
            link.addEventListener("error", resolve, { once: true });
            document.head.append(link);
          });
        }
        await Promise.all(
          [
            '700 16px "MiniRubik"',
            '400 16px "MiniInter"',
            '500 16px "MiniGilroy"',
            '700 16px "MiniGilroy"',
            '400 16px "MiniGolos"',
            '500 16px "MiniGolos"',
          ].map((font) =>
            document.fonts.load(font, "Одежда TESTED 123").catch(() => {}),
          ),
        );
        const images = Array.from(
          document.querySelectorAll(".mini-hero img[data-src]"),
        );
        await Promise.all(
          images.map(
            (image) =>
              new Promise((resolve) => {
                const finish = () => resolve();
                if (image.complete && image.naturalWidth > 0) {
                  finish();
                  return;
                }
                image.addEventListener("load", finish, { once: true });
                image.addEventListener("error", finish, { once: true });
                image.loading = "eager";
                image.src = image.dataset.src;
                image.removeAttribute("data-src");
              }),
          ),
        );
        await Promise.all(
          images.map((image) =>
            image.decode ? image.decode().catch(() => {}) : Promise.resolve(),
          ),
        );
      } catch {}
      workAssetsReady = true;
      return true;
    })();
    return workAssetsPromise;
  }

  function preloadWorkAssetsIfNear() {
    if (workAssetsReady || workAssetsPromise) return;
    const rect = work.getBoundingClientRect();
    if (rect.top < window.innerHeight - 24 && rect.bottom > -300) {
      loadWorkAssets();
    }
  }

  function resetSectionsAfterWork() {
    aboutStarted = false;
    aboutComplete = false;
    servicesStarted = false;
    servicesComplete = false;
    tailSections.forEach((section) => {
      section.started = false;
      section.complete = false;
    });
    root.classList.add(
      "iv-about-js",
      "iv-services-js",
      ...tailSections.map((section) => section.className),
    );
  }

  function checkWorkTrigger() {
    if (workStarted || reduceQuery.matches || !pagePrepared) return;
    if (window.scrollY < 120) return;
    const rect = work.getBoundingClientRect();
    if (rect.bottom <= 0) {
      if (!workComplete) {
        workComplete = true;
        engine.cancel();
        restoreWorks();
      }
      return;
    }
    if (rect.top < window.innerHeight * 0.28) {
      if (!workAssetsReady) {
        if (!workStartPending) {
          workStartPending = true;
          loadWorkAssets().then(() => {
            if (!workStartPending) return;
            workStartPending = false;
            checkWorkTrigger();
          });
        }
        return;
      }
      const replay = workComplete;
      workStarted = true;
      workComplete = false;
      runWorks();
      if (replay) resetSectionsAfterWork();
    }
  }

  function checkAboutTrigger() {
    if (aboutStarted || reduceQuery.matches || !pagePrepared || !workComplete) {
      return;
    }
    if (!about) {
      aboutComplete = true;
      return;
    }
    const rect = about.getBoundingClientRect();
    if (rect.bottom <= 0) {
      aboutStarted = true;
      aboutComplete = true;
      engine.cancel();
      restoreAbout();
      return;
    }
    if (rect.top < window.innerHeight * 0.72) {
      aboutStarted = true;
      runAbout();
    }
  }

  function checkServicesTrigger() {
    if (
      servicesStarted ||
      reduceQuery.matches ||
      !pagePrepared ||
      !aboutComplete
    ) {
      return;
    }
    if (!services) {
      servicesComplete = true;
      return;
    }
    const rect = services.getBoundingClientRect();
    if (rect.bottom <= 0) {
      servicesStarted = true;
      servicesComplete = true;
      engine.cancel();
      restoreServices();
      return;
    }
    if (rect.top >= window.innerHeight) return;
    if (rect.top < window.innerHeight * 0.72) {
      servicesStarted = true;
      runServices();
    }
  }

  function handlePageScroll() {
    if (reduceQuery.matches) return;
    if (
      heroStarted &&
      !heroComplete &&
      !workStarted &&
      hero.getBoundingClientRect().bottom <= 0
    ) {
      engine.cancel();
      heroComplete = true;
    }
    if (aboutStarted && !aboutComplete) {
      const aboutRect = about?.getBoundingClientRect();
      if (
        !aboutRect ||
        aboutRect.bottom <= 0 ||
        aboutRect.top >= window.innerHeight
      ) {
        engine.cancel();
        aboutComplete = true;
      }
    }
    if (servicesStarted && !servicesComplete) {
      const servicesRect = services?.getBoundingClientRect();
      if (
        !servicesRect ||
        servicesRect.bottom <= 0 ||
        servicesRect.top >= window.innerHeight
      ) {
        engine.cancel();
        servicesComplete = true;
      }
    }
    for (const section of tailSections) {
      if (!section.started || section.complete) continue;
      const rect = section.element?.getBoundingClientRect();
      if (
        !rect ||
        rect.bottom <= 0 ||
        rect.top >= window.innerHeight
      ) {
        engine.cancel();
        section.complete = true;
      }
    }
  }

  function onPageScroll() {
    handlePageScroll();
    checkWorkTrigger();
    checkAboutTrigger();
    checkServicesTrigger();
    checkTailSections();
  }

  function init() {
    document.querySelectorAll(".year").forEach((element) => {
      element.textContent = String(new Date().getFullYear());
    });
    initHeader();
    initMenu();
    window.addEventListener("scroll", preloadWorkAssetsIfNear, { passive: true });
    if (reduceQuery.matches) {
      root.classList.remove(
        "iv-js",
        "iv-header-building",
        "iv-about-js",
        "iv-services-js",
      );
      tailSections.forEach((section) => {
        root.classList.remove(section.className);
        section.started = true;
        section.complete = true;
      });
      root.classList.add("iv-header-ready", "iv-hero-ready", "iv-header-drawn");
      engine.cancel();
      window.setTimeout(preloadWorkAssetsIfNear, 0);
      return;
    }
    root.classList.add(
      "iv-about-js",
      "iv-services-js",
      ...tailSections.map((section) => section.className),
    );
    startSuffixCycle();
    window.addEventListener("scroll", onPageScroll, { passive: true });
    window.setInterval(() => engine.sweepIdleHands(), 250);
    Promise.race([document.fonts.ready, sleep(1100)]).then(() => {
      if (reduceQuery.matches) return;
      pagePrepared = true;
      preloadWorkAssetsIfNear();
      if (workStarted || workComplete) {
        root.classList.add("iv-header-ready", "iv-header-drawn");
        checkAboutTrigger();
        checkServicesTrigger();
        checkTailSections();
        return;
      }
      runHero();
      checkWorkTrigger();
      checkAboutTrigger();
      checkServicesTrigger();
      checkTailSections();
    });
    reduceQuery.addEventListener("change", (event) => {
      if (!event.matches) return;
      engine.cancel();
      root.classList.remove(
        "iv-js",
        "iv-header-building",
        "iv-about-js",
        "iv-services-js",
      );
      tailSections.forEach((section) => {
        root.classList.remove(section.className);
        section.started = true;
        section.complete = true;
      });
      root.classList.add("iv-hero-ready", "iv-header-ready", "iv-header-drawn");
      heroComplete = true;
      workComplete = true;
      aboutComplete = true;
      servicesComplete = true;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
