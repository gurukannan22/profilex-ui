/**
 * Real refraction for the glass panels. The backdrop is bent near each edge by
 * a displacement map drawn for that element's exact size and corner radius.
 * Only Chromium applies SVG filters to a backdrop, so other browsers keep the
 * plain blur from the stylesheet.
 */
const SVG = 'http://www.w3.org/2000/svg';
let count = 0, off = false;
const live = new Set<() => void>();

/** Back to the plain blur everywhere, for devices that cannot keep up. */
export function dropLenses() { off = true; live.forEach((drop) => drop()); }

const canRefract = () => 'userAgentData' in navigator && !matchMedia('(prefers-reduced-transparency: reduce)').matches;

/** Red and green hold how far to look sideways and down; 128 means straight through. */
function drawMap(w: number, h: number, radius: number) {
    const s = w * h > 90000 ? 0.5 : 1, W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d')!, img = c.createImageData(W, H), px = img.data;
    const r = Math.min(radius, w / 2, h / 2), band = Math.min(26, h * 0.42);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const x = (i + 0.5) / s - w / 2, y = (j + 0.5) / s - h / 2;
        const qx = Math.abs(x) - w / 2 + r, qy = Math.abs(y) - h / 2 + r, ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
        const inside = r - len - Math.min(Math.max(qx, qy), 0), k = Math.max(0, 1 - Math.max(inside, 0) / band);
        let nx = 0, ny = 0;
        if (len > 0) { nx = ox / len; ny = oy / len; } else if (qx > qy) nx = 1; else ny = 1;
        // The rim of a rounded slab: hardly bent inside, steeply at the very edge.
        const bend = 1 - Math.sqrt(Math.max(0, 1 - k * k)), o = (j * W + i) * 4;
        px[o] = 128 - 127 * bend * nx * Math.sign(x); px[o + 1] = 128 - 127 * bend * ny * Math.sign(y); px[o + 2] = 128; px[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    return cv.toDataURL();
}

const node = (tag: string, attrs: Record<string, string | number>, parent: Element) => {
    const n = document.createElementNS(SVG, tag);
    for (const k in attrs) n.setAttribute(k, String(attrs[k]));
    parent.append(n);
    return n;
};

/** Ref callback: gives an element the lens for as long as it is mounted. */
export function lens(el: HTMLElement | null) {
    if (!el || off || !canRefract()) return;
    const id = `lens-${++count}`, svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0';
    document.body.append(svg);
    let w = 0, h = 0, timer = 0;
    const fit = () => {
        if (el.offsetWidth === w && el.offsetHeight === h) return;
        w = el.offsetWidth; h = el.offsetHeight;
        if (!w || !h) return;
        svg.replaceChildren();
        const f = node('filter', { id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, svg);
        const small = w * h < 60000;
        node('feImage', { href: drawMap(w, h, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }, f);
        node('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: small ? 2.2 : 5, result: 'soft' }, f);
        const bend = (scale: number, result: string) => node('feDisplacementMap', { in: 'soft', in2: 'map', scale, xChannelSelector: 'R', yChannelSelector: 'G', result }, f);
        if (small) {
            // Glass splits light a little, so red, green and blue bend by different amounts.
            const only = (k: number, scale: number) => { bend(scale, `d${k}`); node('feColorMatrix', { in: `d${k}`, values: [0, 1, 2].map((r) => (r === k ? [0, 1, 2].map((c) => (c === k ? 1 : 0)).join(' ') : '0 0 0') + ' 0 0').join(' ') + ' 0 0 0 1 0', result: `c${k}` }, f); };
            only(0, 74); only(1, 66); only(2, 58);
            node('feBlend', { in: 'c0', in2: 'c1', mode: 'screen', result: 'rg' }, f);
            node('feBlend', { in: 'rg', in2: 'c2', mode: 'screen' }, f);
        } else bend(84, 'out');
        el.style.backdropFilter = `url(#${id}) saturate(1.5) brightness(1.04)`;
    };
    fit();
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(fit, 90); });
    ro.observe(el);
    const drop = () => { clearTimeout(timer); ro.disconnect(); svg.remove(); el.style.backdropFilter = ''; live.delete(drop); };
    live.add(drop);
    return drop;
}
