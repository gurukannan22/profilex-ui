'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import portrait from '@/assets/profile_char.png';
import { useLanguage } from '@/context/LanguageContext';
import type { World as Engine } from './engine';
import { STOPS } from './stops';
import { copy } from './copy';
import { fontVars } from './fonts';
import css from './world.module.css';

const LAST = STOPS.length + 1;
const EMAIL = 'gurukannan2000@gmail.com';
const LINKS = [
    ['GitHub', 'https://github.com/gurukannan22'],
    ['LinkedIn', 'https://www.linkedin.com/in/gurukannan0922/'],
    ['Medium', 'https://gurukannan22.medium.com/'],
];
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

export function World() {
    const { language, setLanguage, t } = useLanguage();
    const c = copy[language];
    const canvas = useRef<HTMLCanvasElement>(null);
    const panel = useRef<HTMLElement>(null);
    const engine = useRef<Engine | null>(null);
    const [progress, setProgress] = useState<[number, number]>([0, 5]);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [stop, setStop] = useState(0);
    const [riding, setRiding] = useState(false);
    const [poi, setPoi] = useState<string | null>(null);
    const [folded, setFolded] = useState(false);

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
                    onLeave: () => setRiding(true),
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
        return () => { gone = true; engine.current = null; world?.dispose(); };
    }, []);

    const go = useCallback((to: number) => {
        if (!engine.current || to < 0 || to > LAST) return;
        setStop(to); setPoi(null); setFolded(false);
        engine.current.go(to);
    }, []);
    const look = (id: string | null) => { setPoi(id); engine.current?.look(id); };

    useEffect(() => {
        const key = (e: KeyboardEvent) => {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            if (e.key === 'ArrowRight') go(stop + 1);
            else if (e.key === 'ArrowLeft') go(stop - 1);
            else if (e.key === 'Escape') { if (riding) engine.current?.hurry(); else if (poi) { setPoi(null); engine.current?.look(null); } }
        };
        addEventListener('keydown', key);
        return () => removeEventListener('keydown', key);
    }, [go, stop, riding, poi]);

    // Keep the place clear of whatever the panel covers.
    useEffect(() => {
        const el = panel.current;
        if (!ready || !el) { engine.current?.setInset(0, 0); return; }
        const fit = () => {
            const r = el.getBoundingClientRect();
            if (r.width > innerWidth * 0.7) engine.current?.setInset(0, innerHeight - r.top);
            else engine.current?.setInset(-r.right, 0);
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, [ready, stop, riding, folded]);

    const markerRef = (kind: 'stop' | 'poi', n: number, id?: string) => (el: HTMLElement | null) => {
        if (!el || !engine.current) return;
        return engine.current.addMarker({ el, kind, stop: n, poi: id });
    };

    const place = stop > 0 && stop < LAST ? STOPS[stop - 1] : null;
    const fact = place?.pois.find((p) => p.id === poi);
    const [done, total] = progress;

    return (
        <main className={`${css.world} ${fontVars}`} lang={language}>
            <canvas ref={canvas} className={css.canvas} aria-hidden="true" />

            <header className={css.top}>
                {stop > 0 ? <button className={css.home} onClick={() => go(0)}>{t.profile.name}</button> : <span />}
                <nav>
                    {stop > 0 && <Link href="/classic">{c.quick}</Link>}
                    <button onClick={() => go(LAST)} disabled={!ready}>{c.contact}</button>
                    <button onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')} lang={language === 'en' ? 'ta' : 'en'}>
                        {language === 'en' ? 'தமிழ்' : 'English'}
                    </button>
                </nav>
            </header>

            {ready && !riding && stop % LAST === 0 && STOPS.map((s, i) => (
                <button key={s.id} ref={markerRef('stop', i + 1)} className={css.marker} onClick={() => go(i + 1)}>
                    <span className={css.sign}>{language === 'ta' ? s.board.ta : s.board.en}<small>{c.stops[i + 1]}</small></span>
                </button>
            ))}
            {ready && !riding && place?.pois.filter((p) => !poi || p.id === poi).map((p) => (
                <button key={`${place.id}-${p.id}`} ref={markerRef('poi', stop, p.id)} className={css.marker} data-on={poi === p.id || undefined}
                    onClick={() => look(poi === p.id ? null : p.id)} aria-label={p.name}>
                    <span className={css.dot} /><span className={css.tip}>{p.name}</span>
                </button>
            ))}

            {!riding && (
                <section ref={panel} className={css.panel} data-hero={stop === 0 || undefined} data-folded={folded || undefined} key={stop} aria-live="polite">
                    {stop === 0 && (
                        <>
                            <Image src={portrait} alt="" className={css.portrait} priority />
                            <Board as="h1" ta="குரு கண்ணன்" hi="गुरु कण्णन" en="Guru Kannan" note={t.profile.role} />
                            <div className={css.body}>
                                <p className={css.lead}>{t.ui.hero.description}</p>
                                {failed ? <p role="alert">{c.noWebgl}</p> : (
                                    <button className={css.primary} onClick={() => go(1)} disabled={!ready}>
                                        {ready ? c.ride : c.laying(Math.min(done + 1, total), total)}
                                        {!ready && <i style={{ transform: `scaleX(${done / total})` }} />}
                                    </button>
                                )}
                                <Link className={css.secondary} href="/classic">{c.quick}</Link>
                                {ready && <p className={css.hint}>{c.hint}</p>}
                            </div>
                        </>
                    )}

                    {place && (
                        <>
                            <Board {...place.board} note={place.msl === null ? place.where : `MSL ${place.msl} M`} />
                            <button className={css.fold} aria-expanded={!folded} onClick={() => setFolded(!folded)}>{folded ? c.show : c.hide}</button>
                            <div className={css.body} hidden={folded} tabIndex={0} role="region" aria-label={c.stops[stop]}>
                                <div className={css.looks}>
                                    {place.pois.map((p) => (
                                        <button key={p.id} aria-pressed={poi === p.id} onClick={() => look(poi === p.id ? null : p.id)}>{p.name}</button>
                                    ))}
                                </div>
                                <p className={css.fact} lang={fact ? 'en' : undefined}>{fact ? fact.fact : c.why[place.id]}</p>
                                <h3>{c.stops[stop]}</h3>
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
                                        <ul>{t.education.map((e) => <li key={e.id}><strong>{e.degree}</strong><span>{e.institution}</span><small>{e.year}</small></li>)}</ul>
                                        <h4>{c.certificates}</h4>
                                        <ul>{t.certifications.map((e) => <li key={e.id}><strong>{e.title}</strong><small>{e.issuer}, {e.date}</small></li>)}</ul>
                                        <h4>{c.volunteering}</h4>
                                        <ul>{t.volunteering.map((e) => <li key={e.id}><strong>{e.role}</strong><span>{e.organization}</span><small>{e.duration}</small></li>)}</ul>
                                    </>
                                )}
                                {place.id === 'siruseri' && (
                                    <ul>
                                        {t.experiences.map((e) => (
                                            <li key={e.id}><strong>{e.role}</strong><span>{e.company}</span><small>{e.duration}</small>
                                                {e.responsibilities.map((r) => <p key={r}>{r}</p>)}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {place.id === 'sealink' && (
                                    <ul>{t.awards.map((a) => <li key={a.id}><strong>{a.title}</strong><span>{a.issuer}</span><small>{a.date}</small><p>{a.description}</p></li>)}</ul>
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

            {riding && (
                <div className={css.riding} role="status">
                    <span>{place ? <>{c.to} <b>{language === 'ta' ? place.board.ta : place.board.en}</b></> : <b>{c.stops[stop]}</b>}</span>
                    <button onClick={() => engine.current?.hurry()}>{c.skip}</button>
                </div>
            )}

            {ready && (
                <nav className={css.route} aria-label={c.ride}>
                    <button className={css.step} onClick={() => go(stop - 1)} disabled={stop === 0} aria-label={c.previous}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                    </button>
                    <ol style={{ '--at': stop / LAST } as React.CSSProperties}>
                        {c.stops.map((s, i) => (
                            <li key={i}><button aria-current={i === stop ? 'step' : undefined} data-past={i < stop || undefined} onClick={() => go(i)}><span>{s}</span></button></li>
                        ))}
                    </ol>
                    <button className={css.step} onClick={() => go(stop + 1)} disabled={stop === LAST} aria-label={c.next}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                    </button>
                </nav>
            )}
        </main>
    );
}
