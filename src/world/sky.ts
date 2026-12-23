import * as THREE from 'three';
import type { Light } from './stops';

/**
 * Time of day and weather. Each stop keeps its own daytime light; this turns it
 * towards sunset, night or rain. "live" follows the clock in Tamil Nadu.
 */
export type Time = 'live' | 'day' | 'evening' | 'night';
export type Sky = { time: Time; rain: boolean; festival: boolean };

const rad = Math.PI / 180;
/** Tiruvannamalai, close to the middle of the journey. */
const LAT = 12.23, LON = 79.07;

/** Where the sun really is: bearing clockwise from north and height, in degrees. */
export function sunAt(when: Date): [number, number] {
    const n = when.getTime() / 86400000 + 2440587.5 - 2451545;
    const g = (357.528 + 0.9856003 * n) * rad, L = 280.46 + 0.9856474 * n;
    const ecl = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, tilt = 23.439 * rad;
    const dec = Math.asin(Math.sin(tilt) * Math.sin(ecl)), ra = Math.atan2(Math.cos(tilt) * Math.sin(ecl), Math.cos(ecl));
    const h = (280.46062 + 360.98564737 * n + LON) * rad - ra, lat = LAT * rad;
    const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h));
    const az = Math.atan2(-Math.sin(h) * Math.cos(dec), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(h));
    return [(az / rad + 360) % 360, el / rad];
}

/** Clock time in Tamil Nadu, for the label next to the live setting. */
export const clockIn = (when: Date, lang: string) => new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(when);

/** Whether a setting means night, for the icon. */
export const isDark = (time: Time) => time === 'night' || (time === 'live' && sunAt(new Date())[1] < -3);

type Look = Omit<Light, 'sun'>;
const GOLD: Look = { sunColor: '#ffab5e', sunPower: 3.3, sky: '#5a7bab', horizon: '#f7bf86', ground: '#7c6244', hemi: 0.95, exposure: 0.95, night: 0.2 };
const DUSK: Look = { sunColor: '#ff8f66', sunPower: 0.9, sky: '#34437e', horizon: '#d98a72', ground: '#4a4048', hemi: 0.85, exposure: 1.05, night: 0.85 };
const NIGHT: Look = { sunColor: '#a9bdf0', sunPower: 0.85, sky: '#0c1433', horizon: '#2b3866', ground: '#20263c', hemi: 0.8, exposure: 1.15, night: 1 };

const a = new THREE.Color(), b = new THREE.Color();
const tint = (from: string, to: string, k: number) => '#' + a.set(from).lerp(b.set(to), k).getHexString();
const mix = (p: Look, q: Look, k: number): Look => {
    const n = (x: number, y: number) => x + (y - x) * k;
    return {
        sunColor: tint(p.sunColor, q.sunColor, k), sky: tint(p.sky, q.sky, k), horizon: tint(p.horizon, q.horizon, k), ground: tint(p.ground, q.ground, k),
        sunPower: n(p.sunPower, q.sunPower), hemi: n(p.hemi, q.hemi), exposure: n(p.exposure, q.exposure), night: n(p.night, q.night),
    };
};
const between = (lo: number, hi: number, x: number) => Math.min(1, Math.max(0, (x - lo) / (hi - lo)));

/** The light at a stop under this sky. */
export function lightFor(base: Light, sky: Sky, when: Date): Light {
    let sun = base.sun, el = base.sun[1] < 20 ? 30 : Math.max(24, base.sun[1]);
    if (sky.festival) { el = -8; sun = [base.sun[0], 30]; }
    else if (sky.time === 'live') { sun = sunAt(when); el = sun[1]; }
    else if (sky.time === 'evening') { el = 5; sun = [base.sun[0], 7]; }
    else if (sky.time === 'night') el = -20;
    let look: Look = el > 7 ? mix(GOLD, base, between(7, 22, el)) : el > -3 ? mix(DUSK, GOLD, between(-3, 7, el)) : mix(NIGHT, DUSK, between(-12, -3, el));
    // Once the sun is down the moon takes over, from the side that suits the place.
    if (el < -3) sun = [base.sun[0], 42];
    else if (el < 4) sun = [sun[0], 4];
    // Festival evenings keep the last blue of the sky, so the lamps stand out.
    if (sky.festival) look = { sunColor: '#a9b4ea', sunPower: 0.55, sky: '#141b45', horizon: '#6b5580', ground: '#2a2433', hemi: 0.72, exposure: 1.1, night: 1 };
    if (sky.rain) {
        const lit = 1 - look.night * 0.82, grey = (h: string) => '#' + a.set(h).multiplyScalar(lit).getHexString();
        look = {
            ...look, sky: tint(look.sky, grey('#6b7a86'), 0.86), horizon: tint(look.horizon, grey('#a8b3b5'), 0.86), sunColor: tint(look.sunColor, '#cfd8dc', 0.7),
            sunPower: look.sunPower * 0.22, hemi: look.hemi * 1.15, night: Math.max(look.night, 0.3),
        };
    }
    return { sun, ...look };
}
