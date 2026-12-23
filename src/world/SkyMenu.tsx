'use client';

import { useEffect, useRef, useState } from 'react';
import { copy } from './copy';
import { lens } from './lens';
import { Sky, Time, clockIn } from './sky';
import css from './world.module.css';

const TIMES: Time[] = ['live', 'day', 'evening', 'night'];

/** Small glass sheet for the time of day and the rain. */
export function SkyMenu({ sky, language, low, onChange, onClose }: { sky: Sky; language: 'en' | 'ta'; low: boolean; onChange: (s: Partial<Sky>) => void; onClose: () => void }) {
    const c = copy[language], box = useRef<HTMLDivElement | null>(null), [now, setNow] = useState(() => new Date());
    useEffect(() => { const id = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(id); }, []);
    // A tap anywhere else puts it away.
    useEffect(() => {
        const away = (e: PointerEvent) => { const t = e.target as Element; if (!box.current?.contains(t) && !t.closest?.('[aria-expanded]')) onClose(); };
        addEventListener('pointerdown', away);
        return () => removeEventListener('pointerdown', away);
    }, [onClose]);
    return (
        <div ref={(el) => { box.current = el; return lens(el); }} className={`${css.glass} ${css.sheet}`} data-low={low || undefined} role="group" aria-label={c.sky}>
            <fieldset>
                <legend>{c.time}</legend>
                <div className={css.times}>
                    {TIMES.map((t) => <label key={t}><input type="radio" name="time" checked={sky.time === t} onChange={() => onChange({ time: t })} /><span>{c.times[t]}</span></label>)}
                </div>
            </fieldset>
            <p>{c.clock.replace('{t}', clockIn(now, language))}</p>
            <label className={css.switch}><span>{c.monsoon}</span><input type="checkbox" role="switch" checked={sky.rain} onChange={(e) => onChange({ rain: e.target.checked })} /></label>
        </div>
    );
}
