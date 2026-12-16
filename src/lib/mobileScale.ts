/**
 * Mobile Display-Size Normalization
 *
 * On Android devices, changing Settings > Display > "Display size" between
 * Small (~420-450 CSS px, lower DPR), Default/Standard (~360-393 CSS px,
 * higher DPR), and Large (~320-345 CSS px, highest DPR) changes the CSS
 * layout viewport width while leaving root `1rem` fixed at 16px.
 *
 * Normalizing `html { font-size }` proportionally against the Small-display
 * baseline (432px) on mobile viewports (< 768px) keeps Tailwind `rem`
 * typography, spacing, and card proportions visually consistent across
 * Small, Standard/Default, and Large Android display settings without
 * touching desktop/tablet layouts (>= 768px) or blocking pinch-zoom.
 */

const MOBILE_BREAKPOINT = 768;
const SMALL_DISPLAY_BASELINE_WIDTH = 472;
const WIDTH_COMPENSATION_DAMPING = 0.62;
const BASE_FONT_SIZE = 16;
const MIN_MOBILE_FONT_SIZE = 13.5;
const MAX_MOBILE_FONT_SIZE = 16;

declare global {
  interface Window {
    __jadmaaBaseRemPx?: number;
  }
}

function measureBaseRemPx(root: HTMLElement): number {
  let measured =
    typeof window.__jadmaaBaseRemPx === 'number' && window.__jadmaaBaseRemPx > 0
      ? window.__jadmaaBaseRemPx
      : parseFloat(window.getComputedStyle(root).fontSize) || BASE_FONT_SIZE;

  // Use a hidden 1rem probe element when body is ready to catch live OS/browser text inflation
  if (document.body) {
    try {
      const probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText =
        'position:fixed;top:-9999px;left:-9999px;visibility:hidden;pointer-events:none;font-size:100%;width:1em;height:0;margin:0;padding:0;border:0;';
      document.body.appendChild(probe);
      const probeWidth = probe.getBoundingClientRect().width;
      document.body.removeChild(probe);
      if (probeWidth > 0) {
        measured = Math.max(measured, probeWidth);
      }
    } catch {
      // Fall back to pre-paint measurement
    }
  }

  return measured;
}

export function applyMobileScaleNormalization(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const root = document.documentElement;

  // Never alter desktop/tablet viewports or explicit mobile "Desktop site" mode
  if (root.classList.contains('mobile-desktop-mode')) {
    root.style.fontSize = '';
    root.style.setProperty('--mobile-scale', '1');
    root.removeAttribute('data-mobile-scale');
    return;
  }

  // Use layout viewport width (unaffected by user pinch-zoom)
  const clientW = root.clientWidth || 0;
  const innerW = window.innerWidth || 0;
  const vw = clientW > 0 && innerW > 0 ? Math.min(clientW, innerW) : (clientW || innerW);

  if (!vw || vw >= MOBILE_BREAKPOINT) {
    root.style.fontSize = '';
    root.style.setProperty('--mobile-scale', '1');
    root.removeAttribute('data-mobile-scale');
    return;
  }

  const baseRemPx = measureBaseRemPx(root);
  const osFontRatio = baseRemPx > 16.5
    ? 1 + (Math.min(baseRemPx / BASE_FONT_SIZE, 1.4) - 1) * 0.75
    : 1;

  // Sweet-spot damped scale against Small-display baseline (472px):
  // ~15.5-16px on Small (450-472px+), ~14.15-14.75px on Standard (384-412px), 13.5px hard floor on Large
  const vwScale = vw < SMALL_DISPLAY_BASELINE_WIDTH
    ? 1 - ((SMALL_DISPLAY_BASELINE_WIDTH - vw) / SMALL_DISPLAY_BASELINE_WIDTH) * WIDTH_COMPENSATION_DAMPING
    : 1;
  let targetPx = (BASE_FONT_SIZE * vwScale) / osFontRatio;
  targetPx = Math.max(MIN_MOBILE_FONT_SIZE, Math.min(MAX_MOBILE_FONT_SIZE, targetPx));

  // Round to 2 decimal places for clean subpixel stability
  let appliedPx = Math.round(targetPx * 100) / 100;
  root.style.fontSize = `${appliedPx}px`;

  // Gently dampen post-apply browser font inflation while keeping a 13.5px readability floor
  try {
    const computedPx = parseFloat(window.getComputedStyle(root).fontSize);
    if (computedPx && computedPx > appliedPx * 1.04) {
      const inflation = Math.min(computedPx / appliedPx, 1.25);
      appliedPx = Math.max(
        MIN_MOBILE_FONT_SIZE,
        Math.min(MAX_MOBILE_FONT_SIZE, Math.round((appliedPx / inflation) * 100) / 100)
      );
      root.style.fontSize = `${appliedPx}px`;
    }
  } catch {
    // Ignore computed style read failures in restricted environments
  }

  const effectiveScale = Math.round((appliedPx / BASE_FONT_SIZE) * 1000) / 1000;
  root.style.setProperty('--mobile-scale', String(effectiveScale));
  root.setAttribute('data-mobile-scale', String(effectiveScale));
}

export function initMobileScaleNormalization(): () => void {
  applyMobileScaleNormalization();

  let rafId = 0;
  const scheduleUpdate = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      applyMobileScaleNormalization();
    });
  };

  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('orientationchange', scheduleUpdate, { passive: true });
  window.addEventListener('pageshow', scheduleUpdate, { passive: true });

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', scheduleUpdate);
    window.removeEventListener('orientationchange', scheduleUpdate);
    window.removeEventListener('pageshow', scheduleUpdate);
  };
}
