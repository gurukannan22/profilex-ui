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

/**
 * The stops in the order Guru lived them. They stand on alternate sides of the
 * line, evenly spaced, with one empty slot where the journey starts and ends.
 * `az` is where the camera stands: 0 = north of the target, 90 = east.
 */
export const STOPS: Stop[] = [
    {
        id: 'jipmer', scale: 0.137, yaw: 0, msl: 49,
        board: { ta: 'ஜிப்மர்', hi: 'जिपमेर', en: 'JIPMER' },
        where: 'Gorimedu, Puducherry', label: 'Born',
        view: { target: [-112, 8, 46], dist: 178, az: 246, el: 15 },
        tall: { target: [-120, 8, 45], dist: 175, az: 250, el: 14 },
        light: { sun: [196, 38], sunColor: '#ffdcae', sunPower: 3.8, sky: '#4a86c4', horizon: '#f2dcb8', ground: '#8a7a55', hemi: 1.15, exposure: 0.92, night: 0 },
        pois: [
            { id: 'gate', name: 'Main gate', fact: 'Two concrete ribs cross under an arched canopy, with the name in Tamil, Hindi and English above. The model keeps its mapped 33 m width.', view: { target: [-157, 6, 72], dist: 58, az: 248, el: 6 } },
            { id: 'emergency', name: 'Emergency block', fact: 'The casualty block sits on its mapped footprint, with the raised entrance bay and red cross board copied from photographs.', view: { target: [78, 11, -78], dist: 110, az: 215, el: 11 } },
            { id: 'women', name: 'Women and Children’s Hospital', fact: 'A rose-coloured block near the south-east corner of the campus, set around its mapped wings.', view: { target: [131, 9, 96], dist: 165, az: 232, el: 20 } },
        ],
    },
    {
        id: 'melandal', scale: 0.187, yaw: 0, msl: 141,
        board: { ta: 'மேலந்தல்', hi: 'मेलंदल', en: 'Melandal' },
        where: 'Near Tirukovilur', label: 'Native village',
        view: { target: [12, 2, 14], dist: 112, az: 158, el: 19 },
        tall: { target: [14, 3, 22], dist: 88, az: 160, el: 16 },
        light: { sun: [112, 34], sunColor: '#ffdcae', sunPower: 3.8, sky: '#4a86c4', horizon: '#f2dcb8', ground: '#8a7a55', hemi: 1.15, exposure: 0.92, night: 0 },
        pois: [
            { id: 'home', name: 'Family home', fact: 'White walls with a green band, a chevron strip up the stair tower and a kolam at the steps, modelled from photographs. Its spot in the village is not the real one.', view: { target: [14, 3.4, 32], dist: 27, az: 163, el: 9 } },
            { id: 'kovil', name: 'Village temple', fact: 'A small painted temple at the north end of the street, with a stepped tower over the shrine.', view: { target: [-6, 5, -112], dist: 42, az: 150, el: 12 } },
            { id: 'fields', name: 'Fields and coconut groves', fact: 'The streets follow the map. Houses, palms and field edges are indicative, matched to the satellite view.', view: { target: [-60, 2, 40], dist: 190, az: 205, el: 34 } },
        ],
    },
    {
        id: 'lakshmi', scale: 0.192, yaw: 0, msl: 96,
        board: { ta: 'அரகண்டநல்லூர்', hi: 'अरकंडनल्लूर', en: 'Arakandanallur' },
        where: 'Sri Lakshmi Vidhyalaya', label: 'First school',
        view: { target: [14, 6, -48], dist: 135, az: 118, el: 17 },
        tall: { target: [8, 7, -48], dist: 128, az: 112, el: 15 },
        light: { sun: [150, 46], sunColor: '#fff0d8', sunPower: 4, sky: '#3a80c6', horizon: '#d6e5ea', ground: '#80804f', hemi: 1.25, exposure: 0.88, night: 0 },
        pois: [
            { id: 'block', name: 'Long classroom block', fact: 'Three storeys of open corridor with shallow arches along the roofline, about 98 m long on the satellite view.', view: { target: [2, 6, -42], dist: 70, az: 100, el: 9 } },
            { id: 'play', name: 'Playground', fact: 'Morning assembly on the sand, with a slide and swings for the youngest classes.', view: { target: [32, 1, -34], dist: 62, az: 168, el: 20 } },
            { id: 'arch', name: 'Entrance', fact: 'An arch faces MG Road, the main road through Arakandanallur. It is indicative.', view: { target: [14, 4, 74], dist: 36, az: 150, el: 8 } },
        ],
    },
    {
        id: 'kcsm', scale: 0.248, yaw: 0, msl: 145,
        board: { ta: 'மூங்கில்துறைப்பட்டு', hi: 'मूंगिलतुरैपट्टु', en: 'Moongilthuraipattu' },
        where: 'KCSM Matric Hr. Sec. School', label: 'Middle school',
        view: { target: [6, 1, 12], dist: 58, az: 176, el: 24 },
        tall: { target: [6, 1, 14], dist: 52, az: 178, el: 26 },
        light: { sun: [205, 50], sunColor: '#fff0d8', sunPower: 4, sky: '#3a80c6', horizon: '#d6e5ea', ground: '#80804f', hemi: 1.25, exposure: 0.88, night: 0 },
        pois: [
            { id: 'board', name: 'Name board', fact: 'The blue board hangs on a gabled hall with maroon posts, one of several low sheet-roofed halls under the trees.', view: { target: [4, 4, 8], dist: 25, az: 180, el: 7 } },
            { id: 'map', name: 'Floral map of India', fact: 'For national days the school lays out India in flowers on a painted blue sea. The model copies that display.', view: { target: [6, 0, 22], dist: 26, az: 180, el: 42 } },
            { id: 'wall', name: 'Under the trees', fact: 'The school belongs to the Kallakurichi sugar mill, on a wooded site between farmland and the Then Pennai river.', view: { target: [6, 2, 10], dist: 160, az: 215, el: 34 } },
        ],
    },
    {
        id: 'kabilar', scale: 0.24, yaw: 0, msl: 101,
        board: { ta: 'திருக்கோவிலூர்', hi: 'तिरुक्कोविलूर', en: 'Tirukovilur' },
        where: 'Kabilar Govt. Boys Hr. Sec. School', label: 'High school',
        view: { target: [6, 3, 16], dist: 112, az: 8, el: 24 },
        tall: { target: [8, 3, 20], dist: 100, az: 2, el: 24 },
        light: { sun: [320, 50], sunColor: '#fff0d8', sunPower: 4, sky: '#3a80c6', horizon: '#d6e5ea', ground: '#80804f', hemi: 1.25, exposure: 0.88, night: 0 },
        pois: [
            { id: 'gate', name: 'Street gate', fact: 'White pillars banded in green on North Street, with fruit carts parked outside.', view: { target: [6, 3, -32], dist: 26, az: 352, el: 8 } },
            { id: 'arches', name: 'Arched corridors', fact: 'Three storeys of arches in cream and blue face the playground.', view: { target: [8, 6, 56], dist: 44, az: 4, el: 8 } },
            { id: 'office', name: 'Old office block', fact: 'The name runs along a yellow band under a painted crest, behind two inscribed stones.', view: { target: [-22, 4, -20], dist: 30, az: 350, el: 9 } },
        ],
    },
    {
        id: 'sky', scale: 0.204, yaw: 0, msl: 185,
        board: { ta: 'மெய்யூர்', hi: 'मेय्यूर', en: 'Meyyur' },
        where: 'SKY Matric Hr. Sec. School', label: 'Higher secondary',
        view: { target: [2, 4, 6], dist: 150, az: 52, el: 17 },
        tall: { target: [-4, 6, 14], dist: 130, az: 50, el: 16 },
        light: { sun: [95, 42], sunColor: '#fff0d8', sunPower: 4, sky: '#3a80c6', horizon: '#d6e5ea', ground: '#80804f', hemi: 1.25, exposure: 0.88, night: 0 },
        pois: [
            { id: 'tower', name: 'Entrance tower', fact: 'Tiled canopies step up the front above a raised porch where the two wings meet.', view: { target: [-10, 7, 28], dist: 52, az: 48, el: 8 } },
            { id: 'assembly', name: 'Assembly', fact: 'The whole school lines up in blocks on the sand, as photographs from the school show.', view: { target: [14, 1, 6], dist: 58, az: 70, el: 26 } },
            { id: 'buses', name: 'School buses', fact: 'A row of yellow buses waits along the edge of the ground.', view: { target: [52, 1.5, -26], dist: 44, az: 265, el: 14 } },
        ],
    },
    {
        id: 'arunai', scale: 0.172, yaw: 0, msl: 164,
        board: { ta: 'அருணை பொறியியல் கல்லூரி', hi: 'अरुणै इंजीनियरिंग कॉलेज', en: 'Arunai College' },
        where: 'Arunai Engineering College', label: 'College',
        view: { target: [2, 4, -8], dist: 142, az: 84, el: 14 },
        tall: { target: [0, 5, -10], dist: 120, az: 86, el: 13 },
        light: { sun: [118, 34], sunColor: '#ffdcae', sunPower: 3.8, sky: '#4a86c4', horizon: '#f2dcb8', ground: '#8a7a55', hemi: 1.15, exposure: 0.92, night: 0 },
        pois: [
            { id: 'front', name: 'Colonnaded front', fact: 'The pink front block bends around a circular lawn. White columns and a pediment mark the entrance.', view: { target: [-8, 5, -11], dist: 46, az: 101, el: 8 } },
            { id: 'rotunda', name: 'Glass rotunda', fact: 'Curved blue glazing under a white ringed turret, on the south side of the lawn.', view: { target: [-13, 8, 74], dist: 46, az: 20, el: 9 } },
            { id: 'gateway', name: 'Gateway', fact: 'A pale crested arch on brown pillars opens on to the highway.', view: { target: [125, 6, -21], dist: 32, az: 100, el: 7 } },
        ],
    },
    {
        id: 'temple', scale: 0.122, yaw: -45, msl: 192,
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
        id: 'central', scale: 0.213, yaw: 0, msl: 15,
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
        id: 'galent', scale: 0.182, yaw: 0, msl: 5,
        board: { ta: 'கந்தன்சாவடி', hi: 'कंदनचावडी', en: 'Kandanchavadi' },
        where: 'Prince Infocity II, Chennai', label: 'First job',
        view: { target: [52, 20, 2], dist: 215, az: 212, el: 13 },
        tall: { target: [66, 24, 0], dist: 190, az: 205, el: 11 },
        light: { sun: [228, 44], sunColor: '#fff0d8', sunPower: 4, sky: '#3a80c6', horizon: '#d6e5ea', ground: '#80804f', hemi: 1.25, exposure: 0.88, night: 0 },
        pois: [
            { id: 'floor', name: 'Thirteenth floor', fact: 'The amber line marks the 13th floor, Galent’s address in this tower.', view: { target: [73, 47, -12], dist: 70, az: 200, el: 9 } },
            { id: 'porch', name: 'Entrance porch', fact: 'A dark curved canopy on round columns, in front of a white grid of frames over blue glass.', view: { target: [60, 6, 16], dist: 70, az: 194, el: 24 } },
            { id: 'road', name: 'Old Mahabalipuram Road', fact: 'The IT corridor, with the elevated metro line that now runs above it. Streets and most neighbouring blocks are mapped.', view: { target: [-86, 8, 20], dist: 120, az: 214, el: 15 } },
        ],
    },
    {
        id: 'neurealm', scale: 0.154, yaw: 0, msl: null,
        board: { ta: 'சோழிங்கநல்லூர்', hi: 'शोलिंगनल्लूर', en: 'Sholinganallur' },
        where: 'Futura Tech Park, Chennai', label: 'Neurealm',
        view: { target: [-40, 12, -6], dist: 225, az: 146, el: 17 },
        tall: { target: [-60, 16, -10], dist: 205, az: 150, el: 15 },
        light: { sun: [140, 40], sunColor: '#ffdcae', sunPower: 3.8, sky: '#4a86c4', horizon: '#f2dcb8', ground: '#8a7a55', hemi: 1.15, exposure: 0.92, night: 0 },
        pois: [
            { id: 'tower', name: 'Neurealm’s floor', fact: 'The office is on the 7th floor of Block B, marked here by the orange lines.', view: { target: [-72, 24, -10], dist: 85, az: 165, el: 8 } },
            { id: 'prow', name: 'Glass corner', fact: 'Green glazing wraps the corner of the east block, against white walls with punched windows.', view: { target: [22, 18, -10], dist: 72, az: 128, el: 7 } },
            { id: 'road', name: 'Old Mahabalipuram Road', fact: 'The IT corridor’s main road, with the elevated metro line above it.', view: { target: [160, 6, 30], dist: 130, az: 120, el: 16 } },
        ],
    },
    {
        id: 'sealink', scale: 0.079, yaw: 0, msl: null,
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
    {
        id: 'siruseri', scale: 0.107, yaw: 90, msl: 1,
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
];

const SLOT = 360 / (STOPS.length + 1);
/** Longitude of a stop, degrees. */
export const lonAt = (i: number) => i * SLOT;
/** Which side of the line it stands on: 1 north, -1 south. */
export const sideOf = (i: number) => (i % 2 ? -1 : 1);

export const SPACE_LIGHT: Light = {
    sun: [130, 34], sunColor: '#ffd3a0', sunPower: 3.5, sky: '#142350', horizon: '#4a62a6', ground: '#2c3550', hemi: 0.75, exposure: 0.98, night: 0.0,
};
