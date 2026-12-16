// 本文の1/4速を保ち、同じ絵柄を繰り返さない一続きの背景を作る。
const slowBackground = document.querySelector('.ambient-scene');

if (slowBackground) {
  const backgroundScrollRatio = 0.25;
  const backgroundMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let scrollRange = 0;
  let slowBackgroundFrame = 0;
  let layoutKey = '';

  // 同じ画面サイズでは再訪・逆スクロールでも配置が変わらない乱数。
  function seededBackgroundRandom() {
    let seed = 0x46a71f03;

    return () => {
      seed += 0x6d2b79f5;
      let value = seed;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeBackgroundLayout(width, height, sceneHeight) {
    const mobile = width <= 560;

    // 最初の画面の物量・配置は、直前の版を維持する。
    const first = mobile
      ? [
          [-0.18, 0.17, 0.58, 0.14],
          [0.69, -0.02, 0.48, 0.31],
          [0.46, 0.4, 0.22, 0.1],
          [0.62, 0.64, 0.56, 0.21],
          [-0.18, 0.77, 0.5, 0.3],
          [0.35, 0.95, 0.28, 0.13],
          [-0.05, 0.48, 0.24, 0.12],
        ]
      : [
          [-0.12, 0.16, 0.34, 0.17],
          [0.79, -0.02, 0.29, 0.32],
          [0.43, 0.39, 0.14, 0.1],
          [0.74, 0.62, 0.38, 0.22],
          [-0.1, 0.72, 0.29, 0.32],
          [0.24, 0.95, 0.23, 0.15],
          [0.08, 0.45, 0.12, 0.13],
        ];
    const shades = ['#10100f', '#0b0b0a', '#141413', '#0b0b0a', '#10100f', '#111110', '#0c0c0b'];
    const blocks = first.map((box, index) => ({
      x: box[0] * width,
      y: box[1] * height,
      w: box[2] * width,
      h: box[3] * height,
      color: shades[index],
    }));
    const random = seededBackgroundRandom();
    let y = height * 1.08;

    while (y < sceneHeight) {
      let candidate;

      for (let attempt = 0; attempt < 8; attempt++) {
        const w = width * ((mobile ? 0.24 : 0.15) + random() * (mobile ? 0.31 : 0.25));
        const h = height * (0.11 + random() * 0.19);
        const x = width * (-0.16 + random() * 1.12);
        candidate = { x, y, w, h, color: shades[Math.floor(random() * shades.length)] };
        const overlaps = blocks.slice(-5).some((other) => {
          const overlapWidth = Math.max(
            0,
            Math.min(x + w, other.x + other.w) - Math.max(x, other.x),
          );
          const overlapHeight = Math.max(
            0,
            Math.min(y + h, other.y + other.h) - Math.max(y, other.y),
          );
          return overlapWidth * overlapHeight > Math.min(w * h, other.w * other.h) * 0.18;
        });
        if (!overlaps) break;
      }
      blocks.push(candidate);
      y += height * (0.12 + random() * 0.07);
    }

    return blocks;
  }

  function paintSlowBackground() {
    slowBackgroundFrame = 0;
    if (document.hidden) return;

    const distance = Math.max(0, Math.min(scrollRange, scrollY)) * backgroundScrollRatio;
    slowBackground.style.transform = backgroundMotion.matches
      ? ''
      : `translate3d(0,${-distance}px,0)`;
  }

  function sizeSlowBackground() {
    const height = Math.max(1, innerHeight);
    const width = Math.max(1, document.documentElement.clientWidth || innerWidth);
    scrollRange = Math.max(
      0,
      Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - height,
    );
    const sceneHeight = height + scrollRange * backgroundScrollRatio + height * 0.35;
    const nextKey = `${width}:${height}:${sceneHeight}`;

    if (nextKey !== layoutKey) {
      layoutKey = nextKey;
      const fragment = document.createDocumentFragment();
      makeBackgroundLayout(width, height, sceneHeight).forEach((box) => {
        const block = document.createElement('span');
        block.className = 'ambient-block';
        Object.assign(block.style, {
          left: `${box.x}px`,
          right: 'auto',
          top: `${box.y}px`,
          width: `${box.w}px`,
          height: `${box.h}px`,
          background: box.color,
        });
        fragment.append(block);
      });
      slowBackground.style.height = `${sceneHeight}px`;
      slowBackground.replaceChildren(fragment);
    }

    paintSlowBackground();
  }

  function queueSlowBackground() {
    if (!slowBackgroundFrame && !backgroundMotion.matches && !document.hidden)
      slowBackgroundFrame = requestAnimationFrame(paintSlowBackground);
  }

  window.addEventListener('scroll', queueSlowBackground, { passive: true });
  window.addEventListener('resize', sizeSlowBackground);
  window.addEventListener('pageshow', sizeSlowBackground);
  backgroundMotion.addEventListener('change', sizeSlowBackground);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(slowBackgroundFrame);
      slowBackgroundFrame = 0;
    } else sizeSlowBackground();
  });

  if ('ResizeObserver' in window) new ResizeObserver(sizeSlowBackground).observe(document.body);

  sizeSlowBackground();
}
