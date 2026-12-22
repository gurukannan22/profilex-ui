/** Line icons for the stops, in journey order: start, thirteen places, contact. */
const PATHS: Record<string, string> = {
    start: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3.5 9.5c5 2.6 12 2.6 17 0M3.5 14.5c5 2.6 12 2.6 17 0',
    jipmer: 'M4 21V6.5L12 3l8 3.5V21M9.5 21v-4.5h5V21M12 7.5v5M9.5 10h5',
    melandal: 'M3 12l9-7 9 7M5.5 10.5V20h13v-9.5M10 20v-5h4v5',
    lakshmi: 'M4 4.5h16v10.5H4zM12 15v3M8 21l4-3 4 3M8 11.5l2.5-3.5 2 2.5 1.5-1.5 2 2.5',
    kcsm: 'M6 21V3M6 4h13v9H6M6 7h13M6 10h13',
    kabilar: 'M3 21V5h18v16M6 21v-6a2.5 2.5 0 0 1 5 0v6M13 21v-6a2.5 2.5 0 0 1 5 0v6M3 9h18',
    sky: 'M4 17V6.5A1.5 1.5 0 0 1 5.5 5h11A3.5 3.5 0 0 1 20 8.5V17zM4 11h16M9.5 5v6M15 5v6M7.5 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M16.5 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3',
    arunai: 'M2 9.5L12 5l10 4.5L12 14zM6.5 11.5V16c2.5 2.300 8.5 2.300 11 0v-4.5M22 9.5V15',
    temple: 'M4 21h16M6 21l1-5h10l1 5M7.5 16l.8-4h7.400l.8 4M9 12l.7-4h4.600l.7 4M10.5 8L12 3l1.5 5M11 21v-3h2v3',
    central: 'M7 3.5h10A1.5 1.5 0 0 1 18.5 5v10A2.5 2.5 0 0 1 16 17.5H8A2.5 2.5 0 0 1 5.5 15V5A1.5 1.5 0 0 1 7 3.5M5.5 10.5h13M9 14h.01M15 14h.01M8 17.5L6 21M16 17.5l2 3.5',
    galent: 'M6 21V3.5h12V21M4 21h16M9.5 7h1M13.5 7h1M9.5 11h1M13.5 11h1M9.5 15h1M13.5 15h1M10.5 21v-2.5h3V21',
    neurealm: 'M3 21h18M5 21V8l6-3v16M11 21V10h8v11M14 13.5h2M14 17h2M8 10v.01M8 13.5v.01M8 17v.01',
    sealink: 'M2 17h20M7 21V4M17 21V4M7 5L2 14M7 5l5 9M17 5l-5 9M17 5l5 9',
    siruseri: 'M3 20h18M5 20c0-8 3-13 7-16 4 3 7 8 7 16M9 20c0-6 1-10 3-13 2 3 3 7 3 13M6 13h12',
    contact: 'M3.5 6h17v12.5h-17zM3.5 7l8.5 6.5L20.5 7',
};
export function StopIcon({ id }: { id: string }) {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[id]} /></svg>;
}
