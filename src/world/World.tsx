'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import type { World as Engine } from './engine';
import { STOPS } from './stops';
import { copy } from './copy';
import { fontVars } from './fonts';
import { Flap } from './Flap';
import { StopIcon } from './icons';
import { dropLenses, lens } from './lens';
import { Sky, isDark } from './sky';
import { Sound, createSound } from './sound';
import { SkyMenu } from './SkyMenu';
import css from './world.module.css';

const LAST = STOPS.length + 1;
const EMAIL = 'gurukannan2000@gmail.com';
const LINKS = [
    ['GitHub', 'https://github.com/gurukannan22'],
    ['LinkedIn', 'https://www.linkedin.com/in/gurukannan0922/'],
    ['Medium', 'https://gurukannan22.medium.com/'],
];
/** What can be tapped in the office; the ids match office.ts, which loads later with the 3D code. */
const THINGS = ['laptop', 'phone', 'dashboard', 'board', 'awards'];
const CALM = '(prefers-reduced-motion: reduce)';
/** Which jobs belong to which stop. */
const JOBS: Record<string, string[]> = { galent: ['galent-2022'], neurealm: ['neurealm-2023'], siruseri: ['tcs-2025'] };
const idOf = (i: number) => (i === 0 ? 'start' : i === LAST ? 'contact' : STOPS[i - 1].id);
const hashOf = (i: number) => (i === 0 ? '' : i === LAST ? 'contact' : STOPS[i - 1].id);

function Board({ ta, hi, en, note, as: Tag = 'h2' }: { ta: string; hi: string; en: string; note?: string; as?: 'h1' | 'h2' }) {
    return (
        <div className={css.board}>
            <span lang="ta" className={css.ta}>{ta}</span>
            <span lang="hi" className={css.hi}>{hi}</span>
            <Tag className={css.en}>{en}</Tag>
            {note && <span className={css.msl}>{note}</span>}
        </div>
    );
}

function Seal() {
    return <svg className={css.seal} viewBox="0 0 32 32" aria-hidden="true"><path d="M11 18l-3 11 8-4 8 4-3-11" /><circle cx="16" cy="12" r="9" /><path d="M16 6.500l1.700 3.500 3.800.5-2.800 2.700.7 3.800-3.400-1.800-3.400 1.800.7-3.800-2.800-2.700 3.800-.5z" /></svg>;
}

function Job({ e }: { e: { role: string; company: string; duration: string; responsibilities: string[] } }) {
    return (
        <li><strong>{e.role}</strong><span>{e.company}</span><small>{e.duration}</small>
            {e.responsibilities.map((r) => <p key={r}>{r}</p>)}
        </li>
    );
}

function Awards({ list }: { list: { id: string; title: string; issuer: string; date: string; description: string }[] }) {
    return <ul>{list.map((a) => <li key={a.id} className={css.award}><Seal /><strong>{a.title}</strong><span>{a.issuer}</span><small>{a.date}</small><p>{a.description}</p></li>)}</ul>;
}

export function World() {
    const { language, setLanguage, t } = useLanguage();
    const c = copy[language];
    const root = useRef<HTMLElement>(null);
    const dock = useRef<HTMLOListElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const panel = useRef<HTMLElement>(null);
    const engine = useRef<Engine | null>(null);
    const [progress, setProgress] = useState<[number, number]>([0, 3]);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [stop, setStop] = useState(0);
    const [riding, setRiding] = useState(false);
    const [poi, setPoi] = useState<string | null>(null);
    const [folded, setFolded] = useState(false);
    const [sky, setSky] = useState<Sky>({ time: 'live', rain: false, festival: false });
    const [menu, setMenu] = useState(false);
    const [inside, setInside] = useState(false);
    const [thing, setThing] = useState<string | null>(null);
    const [veil, setVeil] = useState(false);
    const [loud, setLoud] = useState(false);
    const sound = useRef<Sound | null>(null);
    const passing = useRef(0);

    /** Slides the drop of glass along the dock; at is a stop number and may sit between two. */
    const bead = useCallback((at: number, stretch = 0) => {
        const ol = dock.current, a = ol?.querySelectorAll<HTMLElement>('li[data-stop]')[Math.floor(at)], b = ol?.querySelectorAll<HTMLElement>('li[data-stop]')[Math.ceil(at)];
        if (!ol || !a || !b) return;
        const x = a.offsetLeft + (b.offsetLeft - a.offsetLeft) * (at % 1);
        ol.style.setProperty('--x', `${x}px`);
        ol.style.setProperty('--stretch', String(stretch * 0.35));
    }, []);

    useEffect(() => {
        let gone = false;
        let world: Engine | null = null;
        (async () => {
            try {
                const { createWorld } = await import('./engine');
                if (gone || !canvas.current) return;
                world = await createWorld(canvas.current, {
                    onProgress: (a, b) => { if (!gone) setProgress([a, b]); },
                    onArrive: (i) => {
                        setRiding(false);
                        const h = hashOf(i);
                        history.replaceState(null, '', h ? `#${h}` : location.pathname + location.search);
                    },
                    onSlow: dropLenses,
                    onLeave: () => setRiding(true),
                    onTouch: (id) => { if (!gone) { setThing(id); setFolded(false); world?.look(id); } },
                    onTravel: (from, to, k) => { if (!gone) bead(from + (to - from) * k, Math.sin(k * Math.PI)); },
                });
                if (gone) { world.dispose(); return; }
                engine.current = world;
                if (new URLSearchParams(location.search).has('still')) (window as unknown as { world: Engine }).world = world;
                const at = Array.from({ length: LAST + 1 }, (_, i) => hashOf(i)).indexOf(location.hash.slice(1));
                if (at > 0) { setStop(at); world.go(at, true); }
                setReady(true);
            } catch (e) {
                console.error(e);
                if (!gone) setFailed(true);
            }
        })();
        return () => { gone = true; engine.current = null; world?.dispose(); sound.current?.dispose(); sound.current = null; };
    }, [bead]);

    const go = useCallback((to: number) => {
        if (!engine.current || to < 0 || to > LAST) return;
        clearTimeout(passing.current);
        setStop(to); setPoi(null); setFolded(false); setInside(false); setThing(null); setVeil(false);
        engine.current.go(to);
    }, []);
    const look = (id: string | null) => { setPoi(id); engine.current?.look(id); };
    const touch = useCallback((id: string | null) => { setThing(id); engine.current?.look(id); }, []);
    const change = (next: Partial<Sky>) => { const s = { ...sky, ...next }; setSky(s); engine.current?.setSky(s); };
    /** The way through the door: the picture goes dark, the scene changes, and it comes back. */
    const door = useCallback((into: boolean) => {
        setVeil(true); setPoi(null); setThing(null);
        clearTimeout(passing.current);
        passing.current = window.setTimeout(() => {
            if (into) engine.current?.enter(); else engine.current?.leave();
            setInside(into); setFolded(false);
            passing.current = window.setTimeout(() => setVeil(false), 80);
        }, matchMedia(CALM).matches ? 0 : 380);
    }, []);

    const spoken = useCallback((i: number, words: 'saysNext' | 'saysHere') => {
        const s = STOPS[i - 1];
        if (s) sound.current?.announce(copy.ta[words].replace('{n}', s.board.ta), copy.en[words].replace('{n}', s.board.en), language);
    }, [language]);
    const toggleSound = () => {
        if (loud) { sound.current?.stop(); setLoud(false); return; }
        sound.current ??= createSound();
        sound.current.start(); setLoud(true);
        if (stop === 0 || stop === LAST) sound.current.horn(); else if (!riding) spoken(stop, 'saysHere');
    };
    // The horn and the wheels go with the train; the platform announces each stop.
    const heard = useRef({ stop: 0, riding: false });
    useEffect(() => {
        const was = heard.current;
        heard.current = { stop, riding };
        const s = sound.current;
        if (!loud || !s) return;
        s.ride(riding);
        if (riding && (!was.riding || was.stop !== stop)) { s.horn(); const id = setTimeout(() => spoken(stop, 'saysNext'), 2400); return () => clearTimeout(id); }
        if (!riding && was.riding) spoken(stop, 'saysHere');
    }, [loud, riding, stop, spoken]);
    const atTemple = !riding && stop > 0 && STOPS[stop - 1]?.id === 'temple';
    useEffect(() => { if (loud) sound.current?.temple(!atTemple ? 'off' : sky.festival ? 'festival' : 'few'); }, [loud, atTemple, sky.festival]);
    useEffect(() => { if (loud) sound.current?.rain(sky.rain); }, [loud, sky.rain]);
    useEffect(() => { if (loud) sound.current?.indoors(inside); }, [loud, inside]);

    useEffect(() => {
        const key = (e: KeyboardEvent) => {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            // Arrow keys belong to the time choices while one of them has focus.
            if (e.key.startsWith('Arrow') && e.target instanceof HTMLInputElement) return;
            if (e.key === 'ArrowRight') go(stop + 1);
            else if (e.key === 'ArrowLeft') go(stop - 1);
            else if (e.key === 'Escape') { if (riding) engine.current?.hurry(); else if (menu) setMenu(false); else if (thing) touch(null); else if (inside) door(false); else if (poi) { setPoi(null); engine.current?.look(null); } }
        };
        addEventListener('keydown', key);
        return () => removeEventListener('keydown', key);
    }, [go, stop, riding, poi, menu, thing, inside, touch, door]);

    // Keep the place clear of whatever the panel covers.
    useEffect(() => {
        const el = panel.current;
        if (!ready || !el) { engine.current?.setInset(0, 0); return; }
        const fit = () => {
            const r = el.getBoundingClientRect();
            if (r.width > innerWidth * 0.7) engine.current?.setInset(0, innerHeight - r.top);
            else engine.current?.setInset(r.left < innerWidth / 3 ? -r.right : innerWidth - r.left, 0);
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, [ready, stop, riding, folded, inside]);

    const markerRef = (kind: 'stop' | 'poi' | 'thing', n: number, id?: string) => (el: HTMLElement | null) => {
        if (!el || !engine.current) return;
        return engine.current.addMarker({ el, kind, stop: n, poi: id });
    };

    // Keep the current stop in view when the dock is wider than the screen.
    useEffect(() => {
        const ol = dock.current, li = ol?.children[stop + 1] as HTMLElement | undefined;
        if (ol && li) ol.scrollTo({ left: li.offsetLeft - ol.clientWidth / 2 + li.clientWidth / 2, behavior: 'smooth' });
    }, [stop, ready]);

    // At rest the bead sits on the current stop.
    useEffect(() => {
        if (!ready || riding) return;
        const rest = () => bead(stop);
        rest();
        addEventListener('resize', rest);
        return () => removeEventListener('resize', rest);
    }, [ready, riding, stop, bead]);

    // Light on the glass follows the pointer, and the dock swells under it.
    useEffect(() => {
        const el = root.current;
        if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let raf = 0, x = 0, y = 0;
        const paint = () => {
            raf = 0;
            for (const g of el.querySelectorAll<HTMLElement>(`.${css.glass}`)) {
                const r = g.getBoundingClientRect();
                g.style.setProperty('--mx', `${Math.round(x - r.left)}px`); g.style.setProperty('--my', `${Math.round(y - r.top)}px`);
            }
            const ol = dock.current, box = ol?.getBoundingClientRect();
            if (!ol || !box || matchMedia('(hover: none)').matches) return;
            const over = x > box.left - 20 && x < box.right + 20 && y > box.top - 22 && y < box.bottom + 24;
            ol.querySelectorAll<HTMLElement>('li[data-stop]').forEach((li) => {
                const d = over ? Math.abs(x - box.left - li.offsetLeft - li.offsetWidth / 2) / 92 : 1;
                const swell = (d < 1 ? Math.cos((d * Math.PI) / 2) ** 2 : 0).toFixed(3);
                li.style.setProperty('--swell', swell);
                if (li.querySelector('[aria-current]')) ol.style.setProperty('--lift', swell);
            });
        };
        const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; raf ||= requestAnimationFrame(paint); };
        // A ring spreads from wherever a button is pressed.
        const press = (e: PointerEvent) => {
            const b = (e.target as Element).closest?.<HTMLElement>('button, a');
            if (!b || !el.contains(b) || b.classList.contains(css.marker) || (b as HTMLButtonElement).disabled) return;
            const r = b.getBoundingClientRect(), ring = document.createElement('span');
            ring.className = css.ripple; ring.setAttribute('aria-hidden', 'true');
            ring.style.cssText = `--x:${e.clientX - r.left}px;--y:${e.clientY - r.top}px;--d:${Math.hypot(r.width, r.height) * 2}px`;
            ring.innerHTML = '<i></i>';
            b.append(ring);
            setTimeout(() => ring.remove(), 650);
        };
        addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', press, { passive: true });
        return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerdown', press); };
    }, []);

    const setPanel = useCallback((el: HTMLElement | null) => {
        panel.current = el;
        const off = lens(el);
        return () => { off?.(); panel.current = null; };
    }, []);

    const place = stop > 0 && stop < LAST ? STOPS[stop - 1] : null;
    const [when, title, line] = place ? c.story[place.id] : [];
    const jobs = place ? t.experiences.filter((e) => JOBS[place.id]?.includes(e.id)) : [];
    const jobOf = (id: string) => t.experiences.find((e) => e.id === id)?.responsibilities ?? [];
    const nameOf = (i: number) => (i === 0 || i === LAST ? c.stops[i] : language === 'ta' ? STOPS[i - 1].board.ta : STOPS[i - 1].board.en);
    const fact = place?.pois.find((p) => p.id === poi);
    const [done, total] = progress;
    const dark = ready && isDark(sky.time);

    return (
        <main ref={root} className={`${css.world} ${fontVars}`} lang={language}>
            <canvas ref={canvas} className={css.canvas} aria-hidden="true" />

            <header className={css.top}>
                {stop > 0 ? <button ref={lens} className={`${css.glass} ${css.home}`} onClick={() => go(0)}>{t.profile.name}</button> : <span />}
                {ready && (
                    <div ref={lens} className={`${css.glass} ${css.tools}`} data-low={stop > 0 || undefined}>
                        <button aria-expanded={menu} aria-label={c.sky} title={c.sky} onClick={() => setMenu(!menu)}><StopIcon id={sky.rain ? 'rain' : dark ? 'moon' : 'sun'} /></button>
                        <button aria-pressed={loud} aria-label={c.sound} title={loud ? c.soundOff : c.soundOn} onClick={toggleSound}><StopIcon id={loud ? 'sound' : 'mute'} /></button>
                    </div>
                )}
                <nav ref={lens} className={css.glass}>
                    {stop > 0 && <Link href="/classic">{c.quick}</Link>}
                    <button onClick={() => go(LAST)} disabled={!ready}>{c.contact}</button>
                    <button onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')} lang={language === 'en' ? 'ta' : 'en'}>
                        {language === 'en' ? 'தமிழ்' : 'English'}
                    </button>
                </nav>
            </header>

            {ready && menu && <SkyMenu sky={sky} language={language} low={stop > 0} onChange={change} onClose={() => setMenu(false)} />}
            <div className={css.veil} data-on={veil || undefined} aria-hidden="true" />

            {ready && stop > 0 && (
                <div ref={lens} data-riding={riding || undefined} className={`${css.glass} ${css.departures}`} role="status">
                    <button className={css.step} onClick={() => go(stop - 1)} aria-label={c.previous}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                    </button>
                    <p key={`${stop}${riding}${language}`}><span>{riding ? c.to : c.now}</span><Flap text={nameOf(stop)} /></p>
                    {riding ? <button className={css.skip} onClick={() => engine.current?.hurry()}>{c.skip}</button> : (
                        <button className={css.step} onClick={() => go(stop + 1)} disabled={stop === LAST} aria-label={stop < LAST ? `${c.next}: ${nameOf(stop + 1)}` : c.next}>
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                        </button>
                    )}
                </div>
            )}

            {ready && !riding && stop % LAST === 0 && STOPS.map((s, i) => (
                <button key={s.id} ref={markerRef('stop', i + 1)} className={css.marker} style={{ '--n': i } as React.CSSProperties} onClick={() => go(i + 1)}>
                    <span className={css.sign}>{language === 'ta' ? s.board.ta : s.board.en}<small>{c.stops[i + 1]}</small></span>
                </button>
            ))}
            {ready && inside && !thing && THINGS.map((id, i) => (
                <button key={id} ref={markerRef('thing', stop, id)} className={css.marker} style={{ '--n': i } as React.CSSProperties}
                    onClick={() => touch(id)} aria-label={c.things[id][0]}>
                    <span className={css.dot} /><span className={css.tip}>{c.things[id][0]}</span>
                </button>
            ))}
            {ready && !riding && !inside && place?.pois.filter((p) => !poi || p.id === poi).map((p, i) => (
                <button key={`${place.id}-${p.id}`} ref={markerRef('poi', stop, p.id)} className={css.marker} style={{ '--n': i } as React.CSSProperties} data-on={poi === p.id || undefined}
                    onClick={() => look(poi === p.id ? null : p.id)} aria-label={p.name}>
                    <span className={css.dot} /><span className={css.tip}>{p.name}</span>
                </button>
            ))}

            {!riding && (
                <section ref={setPanel} className={`${css.glass} ${css.panel}`} data-hero={stop === 0 || undefined} data-folded={folded || undefined} key={`${stop}${inside}`} aria-live="polite">
                    {stop === 0 && (
                        <>
                            <Board as="h1" ta="குரு கண்ணன்" hi="गुरु कण्णन" en="Guru Kannan" note={t.profile.role} />
                            <div className={css.body}>
                                <p className={css.lead}>{t.ui.hero.description}</p>
                                {failed ? <p role="alert">{c.noWebgl}</p> : (
                                    <button className={css.primary} onClick={() => go(1)} disabled={!ready}>
                                        {ready ? c.ride : `${c.laying} ${Math.round((done / total) * 100)}%`}
                                        {!ready && <i style={{ transform: `scaleX(${done / total})` }} />}
                                    </button>
                                )}
                                <Link className={css.secondary} href="/classic">{c.quick}</Link>
                                {ready && <p className={css.hint}>{c.hint}</p>}
                            </div>
                        </>
                    )}

                    {place && inside && (
                        <>
                            <Board {...place.board} note={c.inside} />
                            <button className={css.fold} aria-expanded={!folded} onClick={() => setFolded(!folded)}>{folded ? c.show : c.hide}</button>
                            <div className={css.body} hidden={folded} tabIndex={0} role="region" aria-label={c.inside}>
                                <h3>{thing ? c.things[thing][1] : c.insideTitle}</h3>
                                {!thing && <p>{c.insideLine}</p>}
                                {thing && thing !== 'awards' && (
                                    <div key={thing} className={css.told}>
                                        {(thing === 'board' ? jobOf('galent-2022') : jobOf('neurealm-2023').slice(['laptop', 'phone', 'dashboard'].indexOf(thing)).slice(0, 1)).map((r) => <p key={r}>{r}</p>)}
                                    </div>
                                )}
                                {thing === 'awards' && <><p>{c.awardsLine}</p><Awards list={t.awards} /></>}
                                <div className={css.looks} role="group" aria-label={c.look}>
                                    {THINGS.map((id) => <button key={id} aria-pressed={thing === id} onClick={() => touch(thing === id ? null : id)}>{c.things[id][0]}</button>)}
                                </div>
                                <button className={css.secondary} onClick={() => door(false)}>{c.exit}</button>
                                <p className={css.hint}>{c.insideNote}</p>
                            </div>
                        </>
                    )}

                    {place && !inside && (
                        <>
                            <Board {...place.board} note={place.msl === null ? place.where : `MSL ${place.msl} M`} />
                            <button className={css.fold} aria-expanded={!folded} onClick={() => setFolded(!folded)}>{folded ? c.show : c.hide}</button>
                            <div className={css.body} hidden={folded} tabIndex={0} role="region" aria-label={c.stops[stop]}>
                                <p className={css.when}>{when}</p>
                                <h3>{title}</h3>
                                <p>{line}</p>
                                {place.id === 'neurealm' && <button className={`${css.primary} ${css.special}`} onClick={() => door(true)}>{c.enter}</button>}
                                {place.id === 'temple' && (
                                    <>
                                        <button className={`${css.primary} ${css.special}`} aria-pressed={sky.festival} onClick={() => { change({ festival: !sky.festival }); look(sky.festival ? null : 'hill'); }}>{sky.festival ? c.festivalOff : c.festival}</button>
                                        {sky.festival && <p>{c.festivalLine}</p>}
                                    </>
                                )}
                                <div className={css.looks} role="group" aria-label={c.look}>
                                    {place.pois.map((p) => (
                                        <button key={p.id} aria-pressed={poi === p.id} onClick={() => look(poi === p.id ? null : p.id)}>{p.name}</button>
                                    ))}
                                </div>
                                {fact && <div key={fact.id} className={css.fact} lang="en"><p>{fact.fact}</p></div>}
                                {place.id === 'central' && (
                                    <>
                                        <p>{t.about.summary}</p>
                                        <h4>{c.skills}</h4>
                                        <dl>
                                            {(['core', 'supporting', 'exposure'] as const).map((k) => (
                                                <div key={k}><dt>{c[k]}</dt><dd>{t.skills[k].join(', ')}</dd></div>
                                            ))}
                                        </dl>
                                    </>
                                )}
                                {place.id === 'temple' && (
                                    <>
                                        <h4>{c.certificates}</h4>
                                        <ul>{t.certifications.map((e) => <li key={e.id}><strong>{e.title}</strong><small>{e.issuer}, {e.date}</small></li>)}</ul>
                                        <h4>{c.volunteering}</h4>
                                        <ul>{t.volunteering.map((e) => <li key={e.id}><strong>{e.role}</strong><span>{e.organization}</span><small>{e.duration}</small></li>)}</ul>
                                    </>
                                )}
                                {jobs.length > 0 && <ul>{jobs.map((e) => <Job key={e.id} e={e} />)}</ul>}
                                {place.id === 'siruseri' && (
                                    <>
                                        <h4>{c.side}</h4>
                                        <ul>{t.experiences.filter((e) => e.id === 'medium-2022').map((e) => <Job key={e.id} e={e} />)}</ul>
                                    </>
                                )}
                                {place.id === 'neurealm' && (
                                    <>
                                        <h4>{c.awards}</h4>
                                        <p>{c.awardsLine}</p>
                                        <Awards list={t.awards} />
                                    </>
                                )}
                            </div>
                        </>
                    )}

                    {stop === LAST && (
                        <>
                            <Board ta="தொடர்பு" hi="संपर्क" en="Contact" />
                            <div className={css.body}>
                                <p className={css.lead}>{c.contactLine}</p>
                                <a className={css.primary} href={`mailto:${EMAIL}`}>{c.write}</a>
                                <p className={css.links}>{LINKS.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}</p>
                                <button className={css.secondary} onClick={() => go(1)}>{c.again}</button>
                                <details>
                                    <summary>{c.credits}</summary>
                                    {c.about.map((p) => <p key={p}>{p}</p>)}
                                    <p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">{c.osm}</a></p>
                                    <p><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener noreferrer">{c.dem}</a></p>
                                </details>
                            </div>
                        </>
                    )}
                </section>
            )}

            {ready && (
                <nav ref={lens} data-riding={riding || undefined} className={`${css.glass} ${css.dock}`} aria-label={c.allStops}>
                    <ol ref={dock}>
                        <li className={css.bead} role="presentation" aria-hidden="true" />
                        {c.stops.map((name, i) => (
                            <li key={i} data-stop>
                                <button aria-current={i === stop ? 'step' : undefined} data-past={i < stop || undefined} onClick={() => go(i)} aria-label={name}>
                                    <StopIcon id={idOf(i)} /><span aria-hidden="true">{name}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>
            )}
        </main>
    );
}
