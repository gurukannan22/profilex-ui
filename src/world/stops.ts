import type { V3 } from './kit';

/** One look at a place: what to face, from where, in the place's own metres. */
export type View = { target: V3; dist: number; az: number; el: number };
export type Poi = { id: string; name: string; fact: string; view: View };

export type Light = {
    /** Sun bearing (clockwise from north) and height, in degrees. */
    sun: [number, number];
    sunColor: string; sunPower: number;
    sky: string; horizon: string; ground: string; hemi: number;
    exposure: number; night: number;
};

export type Stop = {
    id: string;
    /** Longitude of the stop on the planet, degrees. */
    lon: number;
    /** Planet units per metre. */
    scale: number;
    /** Turns the model on the spot, degrees counter-clockwise. */
    yaw: number;
    /** Station name board, in the three languages Indian Railways uses. */
    board: { ta: string; hi: string; en: string };
    /** Ground height above mean sea level in metres, from terrain tiles. */
    msl: number | null;
    where: string;
    label: string;
    view: View;
    /** Framing for upright phone screens, where the wide view would crop the subject. */
    tall?: View;
    pois: Poi[];
    light: Light;
};

/** `az` is where the camera stands: 0 = north of the target, 90 = east. */
export const STOPS: Stop[] = [
    {
        id: 'central', lon: 0, scale: 0.213, yaw: 0, msl: 15,
        board: { ta: 'சென்னை சென்ட்ரல்', hi: 'चेन्नई सेंट्रल', en: 'Chennai Central' },
        where: 'Park Town, Chennai', label: 'About',
        view: { target: [24, 15, 30], dist: 122, az: 209, el: 13 },
        tall: { target: [40, 18, 34], dist: 112, az: 204, el: 10 },
        light: { sun: [118, 26], sunColor: '#ffd9a6', sunPower: 3.6, sky: '#3f74b8', horizon: '#f3cfa8', ground: '#7d6a55', hemi: 1.15, exposure: 0.95, night: 0 },
        pois: [
            { id: 'clock', name: 'Clock tower', fact: 'The tower Robert Chisholm added rises 41 m and has four clock faces. These ones show the current time in India.', view: { target: [49, 32, 38], dist: 40, az: 196, el: 6 } },
            { id: 'front', name: 'The 1873 front', fact: 'George Harding designed the station in Gothic and Romanesque Revival brick. It opened as Madras Central in 1873.', view: { target: [14, 9, 46], dist: 46, az: 214, el: 12 } },
            { id: 'sheds', name: 'Platforms', fact: 'Seventeen bay platforms end here, five of them for suburban trains. Tracks and platforms follow the mapped layout.', view: { target: [36, 6, -52], dist: 92, az: 142, el: 30 } },
        ],
    },
    {
        id: 'temple', lon: 90, scale: 0.122, yaw: -45, msl: 192,
        board: { ta: 'திருவண்ணாமலை', hi: 'तिरुवण्णामलै', en: 'Tiruvannamalai' },
        where: 'Arunachaleswarar Temple', label: 'Education',
        view: { target: [30, 18, 0], dist: 330, az: 118, el: 23 },
        light: { sun: [96, 24], sunColor: '#ffc98a', sunPower: 4.1, sky: '#4f86bd', horizon: '#f6d3a2', ground: '#8a7450', hemi: 1.05, exposure: 0.92, night: 0 },
        pois: [
            { id: 'raja', name: 'Rajagopuram', fact: 'The east gateway stands 66 m tall in 11 tiers on a 41 by 30 m granite base. It was completed in the 16th century.', view: { target: [210, 33, 45], dist: 118, az: 108, el: 7 } },
            { id: 'pillars', name: 'Thousand-pillar hall', fact: 'The model has exactly 1,000 columns, set out 40 by 25 on the hall’s mapped footprint.', view: { target: [152, 4, -8], dist: 25, az: 118, el: 1 } },
            { id: 'hill', name: 'Arunachala', fact: 'The hill is shaped from real elevation data and peaks near 780 m. It stands at a fifth of the temple’s scale so both fit.', view: { target: [-120, 46, -60], dist: 330, az: 128, el: 12 } },
        ],
    },
    {
        id: 'siruseri', lon: 180, scale: 0.107, yaw: 90, msl: 1,
        board: { ta: 'சிறுசேரி', hi: 'सिरुसेरी', en: 'Siruseri' },
        where: 'TCS campus, Chennai', label: 'Experience',
        view: { target: [0, 14, 10], dist: 350, az: 250, el: 24 },
        light: { sun: [235, 42], sunColor: '#fff1dc', sunPower: 4, sky: '#2f79c4', horizon: '#cfe3ee', ground: '#6f7a4c', hemi: 1.3, exposure: 0.88, night: 0 },
        pois: [
            { id: 'spine', name: 'Central spine', fact: 'Seventeen steel portals about 21 m apart carry the roof. It is 55 m high in the middle and 18 m at the ends.', view: { target: [3, 26, 150], dist: 120, az: 168, el: 9 } },
            { id: 'blocks', name: 'Engineering blocks', fact: 'Six butterfly-shaped blocks, each a pair of wings joined by bridges and lift cores under floating roofs.', view: { target: [-86, 20, 10], dist: 120, az: 262, el: 14 } },
            { id: 'court', name: 'Under the roof', fact: 'Architects Carlos Ott and Carlos Ponce de León put a shaded water court along the length of the spine.', view: { target: [3, 30, -10], dist: 130, az: 176, el: -6 } },
        ],
    },
    {
        id: 'sealink', lon: 270, scale: 0.079, yaw: 0, msl: null,
        board: { ta: 'பாந்த்ரா–வொர்லி', hi: 'बांद्रा–वरळी', en: 'Bandra–Worli' },
        where: 'Sea Link, Mumbai', label: 'Awards',
        view: { target: [20, 46, 0], dist: 330, az: 222, el: 7 },
        light: { sun: [262, 7], sunColor: '#ffb48a', sunPower: 1.3, sky: '#101d49', horizon: '#a8626a', ground: '#1c2340', hemi: 0.85, exposure: 1.12, night: 1 },
        pois: [
            { id: 'tower', name: 'Twin towers', fact: 'Each carriageway has its own 128 m concrete tower. Four legs flare out to deck level, then join into one shaft.', view: { target: [0, 66, 0], dist: 170, az: 238, el: 4 } },
            { id: 'stays', name: '264 stay cables', fact: 'The cables meet the deck every 6 m and hold up two main spans of 250 m each.', view: { target: [40, 58, 12], dist: 92, az: 262, el: 16 } },
            { id: 'deck', name: 'Eight lanes', fact: 'All eight lanes opened in March 2010. The viaduct piers stand 50 m apart.', view: { target: [-150, 26, 0], dist: 110, az: 285, el: 14 } },
        ],
    },
];

export const SPACE_LIGHT: Light = {
    sun: [130, 34], sunColor: '#ffd3a0', sunPower: 3.5, sky: '#142350', horizon: '#4a62a6', ground: '#2c3550', hemi: 0.75, exposure: 0.98, night: 0.0,
};
