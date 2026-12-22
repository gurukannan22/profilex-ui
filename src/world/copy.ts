/** Interface words for the 3D journey. Portfolio content itself comes from locales.ts. */
const en = {
    ride: 'Ride the train', quick: 'Read the quick version', contact: 'Contact',
    laying: (n: number, of: number) => `Building place ${n} of ${of}`, ready: 'Ready to depart',
    next: 'Next stop', previous: 'Previous stop', to: 'Next stop:', skip: 'Skip the ride',
    start: 'Start', look: 'Look closer', back: 'See the whole place',
    skills: 'Skills', core: 'Works with daily', supporting: 'Also uses', exposure: 'Has worked with',
    certificates: 'Certificates', volunteering: 'Volunteering',
    write: 'Write an email', again: 'Ride again', credits: 'About these models',
    contactLine: 'Open to new Java roles and freelance work. Email is the quickest way to reach Guru.',
    hint: 'Drag to look around, scroll or pinch to zoom.',
    noWebgl: 'This browser could not start the 3D view. The quick version has everything on one page.',
    hide: 'Hide details', show: 'Show details',
    stops: ['Start', 'About', 'Education', 'Experience', 'Awards', 'Contact'],
    why: {
        central: 'The journey starts at Chennai’s best-known railway terminus.',
        temple: 'Arunai Engineering College, where Guru studied IT, is in this temple town.',
        siruseri: 'Guru builds trade processing systems at TCS. This is the company’s Siruseri campus.',
        sealink: 'Aditya Birla Capital, the Mumbai client behind the ABCD app, gave two of these awards.',
    } as Record<string, string>,
    about: [
        'Building footprints, tracks and tank outlines come from OpenStreetMap. Heights and spans come from published figures, and Arunachala from terrain elevation data. Detail between those measurements was modelled by eye from photographs.',
        'Houses, trees, people, traffic and the Mumbai skyline are only indicative. Arunachala is shown at a fifth of the temple’s scale.',
    ],
    osm: 'Map data © OpenStreetMap contributors', dem: 'Elevation from Mapzen terrain tiles on AWS',
};
export type Copy = typeof en;
const ta: Copy = {
    ride: 'ரயிலில் ஏறுங்கள்', quick: 'சுருக்கமாகப் படிக்க', contact: 'தொடர்பு',
    laying: (n, of) => `இடம் ${n} / ${of} உருவாகிறது`, ready: 'புறப்படத் தயார்',
    next: 'அடுத்த நிறுத்தம்', previous: 'முந்தைய நிறுத்தம்', to: 'அடுத்த நிறுத்தம்:', skip: 'பயணத்தைத் தவிர்',
    start: 'தொடக்கம்', look: 'அருகில் பாருங்கள்', back: 'முழு இடத்தையும் காண்க',
    skills: 'திறன்கள்', core: 'தினமும் பயன்படுத்துவது', supporting: 'கூடுதலாகப் பயன்படுத்துவது', exposure: 'பயன்படுத்திய அனுபவம்',
    certificates: 'சான்றிதழ்கள்', volunteering: 'தன்னார்வப் பணி',
    write: 'மின்னஞ்சல் எழுதுங்கள்', again: 'மீண்டும் பயணிக்க', credits: 'இந்த மாதிரிகள் பற்றி',
    contactLine: 'புதிய ஜாவா பணிகளுக்கும் ஃப்ரீலான்ஸ் பணிகளுக்கும் தயார். மின்னஞ்சலே விரைவான வழி.',
    hint: 'சுற்றிப் பார்க்க இழுக்கவும், பெரிதாக்க உருட்டவும்.',
    noWebgl: 'இந்த உலாவியில் 3D காட்சி இயங்கவில்லை. சுருக்கப் பக்கத்தில் எல்லாம் உள்ளது.',
    hide: 'விவரங்களை மறை', show: 'விவரங்களைக் காட்டு',
    stops: ['தொடக்கம்', 'என்னை பற்றி', 'கல்வி', 'அனுபவம்', 'விருதுகள்', 'தொடர்பு'],
    why: {
        central: 'சென்னையின் புகழ்பெற்ற ரயில் முனையத்திலிருந்து பயணம் தொடங்குகிறது.',
        temple: 'குரு ஐ.டி. படித்த அருணை பொறியியல் கல்லூரி இந்தக் கோயில் நகரில் உள்ளது.',
        siruseri: 'குரு TCS இல் வர்த்தகச் செயலாக்க அமைப்புகளை உருவாக்குகிறார். இது அந்நிறுவனத்தின் சிறுசேரி வளாகம்.',
        sealink: 'ABCD செயலியின் வாடிக்கையாளரான ஆதித்யா பிர்லா கேபிடல் மும்பையில் உள்ளது.',
    },
    about: [
        'கட்டிட எல்லைகள், தண்டவாளங்கள், குளங்கள் OpenStreetMap இலிருந்து. உயரங்களும் நீளங்களும் வெளியிடப்பட்ட அளவுகளிலிருந்து. நுண்விவரங்கள் புகைப்படங்களைப் பார்த்து உருவாக்கப்பட்டவை.',
        'வீடுகள், மரங்கள், மக்கள், வாகனங்கள், மும்பை வானளாவிகள் தோராயமானவை. அருணாசல மலை கோயிலின் அளவில் ஐந்தில் ஒரு பங்கு.',
    ],
    osm: 'வரைபடத் தரவு © OpenStreetMap contributors', dem: 'உயரத் தரவு: Mapzen terrain tiles, AWS',
};
export const copy = { en, ta };
