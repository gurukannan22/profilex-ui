'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import portrait from '@/assets/profile_char.png';
import { useLanguage } from '@/context/LanguageContext';
import { fontVars } from '@/world/fonts';
import { StopIcon } from '@/world/icons';
import { lens } from '@/world/lens';
import { EMAIL, Employer, JOBS, LINKS, SCHOOLS, SIDE, SKILLS, words } from './content';
import planet from './stills/planet.webp';
import css from './quick.module.css';

const SECTIONS = ['work', 'skills', 'awards', 'education', 'contact'] as const;
type Section = (typeof SECTIONS)[number];
const ICONS: Record<Section, string> = { work: 'galent', skills: 'lakshmi', awards: 'kcsm', education: 'arunai', contact: 'contact' };

/** Which section the reader is in: the last one whose top has passed the upper third of the screen. */
function useSection() {
    const [at, setAt] = useState<Section | null>(null);
    useEffect(() => {
        let raf = 0;
        const read = () => {
            raf = 0;
            const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
            setAt(end ? 'contact' : SECTIONS.findLast((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < innerHeight * 0.35) ?? null);
        };
        const later = () => { raf ||= requestAnimationFrame(read); };
        later();
        addEventListener('scroll', later, { passive: true }); addEventListener('resize', later);
        return () => { cancelAnimationFrame(raf); removeEventListener('scroll', later); removeEventListener('resize', later); };
    }, []);
    return at;
}

function CopyEmail({ label, done, failed }: { label: string; done: string; failed: string }) {
    const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
    const timer = useRef(0);
    useEffect(() => () => clearTimeout(timer.current), []);
    const copy = async () => {
        try { await navigator.clipboard.writeText(EMAIL); setState('done'); } catch { setState('failed'); }
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setState('idle'), 2600);
    };
    return (
        <button className={css.quiet} onClick={copy} data-done={state === 'done' || undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{state === 'done' ? <path className={css.tick} pathLength={1} d="M5 12.500l4.500 4.500L19 7.500" /> : <path d="M9 9h10v11H9zM5 15V4h10" />}</svg>
            <span role="status">{state === 'done' ? done : state === 'failed' ? failed : label}</span>
        </button>
    );
}

export function Quick() {
    const { language, setLanguage, t } = useLanguage();
    const c = words[language], at = useSection();
    const [employer, setEmployer] = useState<Employer | null>(null);
    const job = (id: string) => t.experiences.find((e) => e.id === id)!;
    const writing = job('medium-2022');

    // The marker under the menu slides to the section being read.
    const menu = useRef<HTMLElement | null>(null);
    useEffect(() => {
        const el = menu.current;
        if (!el) return;
        const place = () => {
            const a = el.querySelector<HTMLElement>('[aria-current]');
            el.style.setProperty('--on', a ? '1' : '0');
            if (a) { el.style.setProperty('--x', `${a.offsetLeft}px`); el.style.setProperty('--w', `${a.offsetWidth}px`); }
        };
        place();
        const ro = new ResizeObserver(place);
        ro.observe(el);
        return () => ro.disconnect();
    }, [at, language]);
    const setMenu = useCallback((el: HTMLElement | null) => {
        menu.current = el;
        const off = lens(el);
        return () => { off?.(); menu.current = null; };
    }, []);

    return (
        <div className={`${css.page} ${fontVars}`} lang={language} id="top">
            <a className={css.skip} href="#work">{c.skip}</a>

            <header className={css.top}>
                <a ref={lens} href="#top" className={`${css.glass} ${css.name}`}>{t.profile.name}</a>
                <nav ref={setMenu} className={`${css.glass} ${css.menu}`} aria-label={c.sections}>
                    {SECTIONS.map((id) => (
                        <a key={id} href={`#${id}`} aria-current={at === id ? 'true' : undefined}><StopIcon id={ICONS[id]} />{c.nav[id]}</a>
                    ))}
                </nav>
                <div ref={lens} className={`${css.glass} ${css.tools}`}>
                    <button onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')} lang={language === 'en' ? 'ta' : 'en'}>{language === 'en' ? 'தமிழ்' : 'English'}</button>
                    <Link href="/">{c.rideShort}</Link>
                </div>
            </header>

            <main>
                <section className={css.hero}>
                    <div className={css.sky} aria-hidden="true">
                        <Image src={planet} alt="" className={css.planet} priority />
                        <Image src={portrait} alt="" className={css.portrait} priority />
                    </div>
                    <div className={css.intro}>
                        <div className={css.board}>
                            <span lang="ta">குரு கண்ணன்</span><span lang="hi">गुरु कण्णन</span>
                            <h1 lang="en">Guru Kannan</h1>
                            <small>{t.profile.role}</small>
                        </div>
                        <p className={css.lead}>{c.lead}</p>
                        <p className={css.now}>{c.now}</p>
                        <div className={css.actions}>
                            <a className={css.primary} href={`mailto:${EMAIL}`}>{c.write}</a>
                            <CopyEmail label={c.copy} done={c.copied} failed={c.copyFailed} />
                        </div>
                        <p className={css.links}>{LINKS.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}</p>
                    </div>
                </section>

                <section id="work" className={css.section}>
                    <h2>{c.work}</h2>
                    <ol className={css.line}>
                        {JOBS.map(({ id, still, stop }) => {
                            const e = job(id);
                            return (
                                <li key={id} className={css.job}>
                                    <Image src={still} alt="" className={css.still} sizes="(max-width: 860px) 230vw, 1160px" />
                                    <article ref={lens} className={css.glass} lang="en">
                                        <p className={css.when}>{e.duration}</p>
                                        <h3>{e.role}</h3>
                                        <p className={css.where}>{e.company}</p>
                                        <ul>{e.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
                                        <Link href={`/#${stop}`} lang={language}>{c.see}</Link>
                                    </article>
                                </li>
                            );
                        })}
                    </ol>
                    <div className={css.pair}>
                        <div>
                            <h3>{c.side}</h3>
                            <ul className={css.rows}>
                                {SIDE.map((p) => (
                                    <li key={p.title}><a href={p.href} target="_blank" rel="noopener noreferrer" aria-label={`${p.title}, ${c.open}`}><strong lang="en">{p.title}</strong><span lang="en">{p.tech}</span></a></li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <h3>{c.writing}</h3>
                            <ul className={css.rows}>
                                <li><a href={LINKS[2][1]} target="_blank" rel="noopener noreferrer" lang="en"><strong>{writing.role}, {writing.company}</strong><span>{writing.duration}. {writing.responsibilities[0]}</span></a></li>
                            </ul>
                        </div>
                    </div>
                </section>

                <section id="skills" className={css.section}>
                    <h2>{c.skills}</h2>
                    <div className={css.filter} role="group" aria-labelledby="used">
                        <span id="used">{c.used}</span>
                        {([null, 'tcs', 'neurealm', 'galent'] as const).map((e) => (
                            <button key={e ?? 'all'} aria-pressed={employer === e} onClick={() => setEmployer(e)}>{e ? c.employers[e] : c.all}</button>
                        ))}
                    </div>
                    <dl className={css.skills}>
                        {SKILLS.map(({ kind, items }) => {
                            const shown = items.filter(([, ...jobs]) => !employer || jobs.includes(employer));
                            return (
                                <div key={kind} data-off={!shown.length || undefined}>
                                    <dt>{c.kinds[kind]}</dt>
                                    <dd lang="en">{items.map(([name, ...jobs]) => <span key={name} data-off={(employer && !jobs.includes(employer)) || undefined}>{name}</span>)}</dd>
                                </div>
                            );
                        })}
                    </dl>
                </section>

                <section id="awards" className={css.section}>
                    <h2>{c.awards}</h2>
                    <ul className={css.awards} lang="en">
                        {t.awards.map((a) => (
                            <li key={a.id}>
                                <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 18l-3 11 8-4 8 4-3-11" /><circle cx="16" cy="12" r="9" /><path d="M16 6.500l1.700 3.500 3.800.5-2.800 2.700.7 3.800-3.400-1.800-3.400 1.800.7-3.800-2.800-2.700 3.800-.5z" /></svg>
                                <div><h3>{a.title}</h3><p className={css.where}>{a.issuer}, <time>{a.date}</time></p><p>{a.description}</p></div>
                            </li>
                        ))}
                    </ul>
                    <div className={css.pair}>
                        <div>
                            <h3>{c.certificates}</h3>
                            <ul className={css.rows} lang="en">{t.certifications.map((e) => <li key={e.id}><strong>{e.title}</strong><span>{e.issuer}, {e.date}</span></li>)}</ul>
                        </div>
                        <div>
                            <h3>{c.volunteering}</h3>
                            <ul className={css.rows} lang="en">
                                {t.volunteering.map((e) => (
                                    <li key={e.id}><strong>{e.role}, {e.organization}</strong><span>{e.duration}. {e.description}</span>
                                        {'certificate' in e && e.certificate && <a className={css.inline} href={e.certificate} target="_blank" rel="noopener noreferrer" lang={language}>{c.certificate}</a>}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>

                <section id="education" className={css.section}>
                    <h2>{c.education}</h2>
                    <ul className={css.schools}>
                        {SCHOOLS.map(({ id, still, stop }) => {
                            const e = t.education.find((x) => x.id === id)!;
                            return (
                                <li key={id}>
                                    <Link href={`/#${stop}`} aria-label={`${e.degree}, ${e.institution}. ${c.see}`}>
                                        <span className={css.frame}><Image src={still} alt="" sizes="(max-width: 860px) 80vw, 580px" /></span>
                                        <strong lang="en">{e.degree}</strong><span lang="en">{e.institution}</span>{e.year && <small>{e.year}</small>}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>

                <section id="contact" className={`${css.section} ${css.contact}`}>
                    <h2>{c.contact}</h2>
                    <p className={css.lead}>{c.contactLine}</p>
                    <a className={css.address} href={`mailto:${EMAIL}`}>{EMAIL}</a>
                    <div className={css.actions}>
                        <CopyEmail label={c.copy} done={c.copied} failed={c.copyFailed} />
                        <Link className={css.primary} href="/">{c.ride}</Link>
                    </div>
                    <p className={css.links}>{LINKS.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}<a href="#top">{c.top}</a></p>
                </section>
            </main>
        </div>
    );
}
