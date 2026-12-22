'use client';

import { useEffect, useState } from 'react';
import css from './world.module.css';

const DRUM = 'abcdeghknopqrsuvxyz';
const split = (s: string) => (typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter().segment(s), (x) => x.segment) : Array.from(s));

/** A name on a split-flap board: each cell flips through a few letters and settles left to right. */
export function Flap({ text }: { text: string }) {
    const [step, setStep] = useState(0);
    const cells = split(text), last = cells.length + 5;
    useEffect(() => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let n = 0;
        const id = setInterval(() => { setStep(++n); if (n >= last) clearInterval(id); }, 45);
        return () => clearInterval(id);
    }, [last]);
    return (
        <b className={css.flap}>
            <span className={css.sr}>{text}</span>
            <span aria-hidden="true">
                {cells.map((ch, i) => {
                    const turning = step > 0 && step < i + 5 && /[a-z]/i.test(ch);
                    return <i key={i} style={{ animationDelay: `${i * 45}ms` }}>{turning ? (ch < 'a' ? DRUM.toUpperCase() : DRUM)[(i * 7 + step * 5) % DRUM.length] : ch}</i>;
                })}
            </span>
        </b>
    );
}
