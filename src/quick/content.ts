import arunai from './stills/arunai.webp';
import galent from './stills/galent.webp';
import kabilar from './stills/kabilar.webp';
import kcsm from './stills/kcsm.webp';
import lakshmi from './stills/lakshmi.webp';
import neurealm from './stills/neurealm.webp';
import siruseri from './stills/siruseri.webp';
import sky from './stills/sky.webp';

export const EMAIL = 'gurukannan2000@gmail.com';
export const LINKS = [
    ['GitHub', 'https://github.com/gurukannan22'],
    ['LinkedIn', 'https://www.linkedin.com/in/gurukannan0922/'],
    ['Medium', 'https://gurukannan22.medium.com/'],
];

/** Jobs and schools by their id in portfolio.json, with a still of the model and its stop in the 3D journey. */
export const JOBS = [
    { id: 'tcs-2025', still: siruseri, stop: 'siruseri' },
    { id: 'neurealm-2023', still: neurealm, stop: 'neurealm' },
    { id: 'galent-2022', still: galent, stop: 'galent' },
] as const;
export const SCHOOLS = [
    { id: 'arunai-2022', still: arunai, stop: 'arunai' },
    { id: 'hsc-2018', still: sky, stop: 'sky' },
    { id: 'kabilar', still: kabilar, stop: 'kabilar' },
    { id: 'kcsm', still: kcsm, stop: 'kcsm' },
    { id: 'lakshmi', still: lakshmi, stop: 'lakshmi' },
] as const;

export const SIDE = [
    { title: 'Ednue Invoice App', tech: 'Java, JavaFX, PDF generation', href: 'https://github.com/Ednue-Technologies' },
    { title: 'Frontend Learning', tech: 'HTML, CSS, JavaScript', href: 'https://github.com/gurukannan22/frontend-learning' },
];

export type Employer = 'tcs' | 'neurealm' | 'galent';
const t = 'tcs', n = 'neurealm', g = 'galent';
/** Skills by kind, each with the jobs that used it. */
export const SKILLS: { kind: 'code' | 'messaging' | 'cloud' | 'release' | 'data' | 'quality' | 'ai'; items: [string, ...Employer[]][] }[] = [
    { kind: 'code', items: [['Java', t, n], ['Spring Boot', t, n], ['Microservices', t, n], ['REST APIs', t, n], ['Hibernate', t], ['React.js', g], ['JavaScript', g], ['Perl', g], ['Tailwind CSS']] },
    { kind: 'messaging', items: [['Kafka', n], ['Solace', t], ['JMS', t]] },
    { kind: 'cloud', items: [['AWS', t, n], ['Kubernetes', t, n], ['OpenShift', t], ['Docker'], ['GCP'], ['Linux', g]] },
    { kind: 'data', items: [['SQL', t, n], ['Oracle', t], ['SQL Server', t], ['MySQL', n], ['MongoDB', t], ['Redis', n], ['Firebase', n], ['PostgreSQL']] },
    { kind: 'release', items: [['Git', n, g], ['Jenkins', t, n], ['TeamCity', t], ['Harness', t], ['Gradle', t], ['Maven', t], ['AutoSys', t]] },
    { kind: 'quality', items: [['JUnit', g], ['Cucumber', g], ['Postman'], ['Grafana', t, n], ['Dynatrace', n], ['Red Hat DMN', g]] },
    { kind: 'ai', items: [['Claude Code'], ['Codex'], ['GitHub Copilot'], ['Devin']] },
];

const en = {
    nav: { work: 'Work', skills: 'Skills', awards: 'Awards', education: 'Education', contact: 'Contact' },
    sections: 'Sections', skip: 'Skip to content', ride: 'Ride the 3D journey', rideShort: '3D journey',
    lead: 'I turn heavy legacy systems into fast Java microservices.',
    now: 'Systems Engineer at TCS, moving Citi Bank’s trade processors to the cloud. Before that, UPI payments at Neurealm.',
    write: 'Write an email', copy: 'Copy address', copied: 'Address copied', copyFailed: 'Select the address below to copy it',
    work: 'Work', see: 'See this place in 3D', writing: 'Also writing', side: 'Side projects', open: 'Open on GitHub',
    skills: 'Skills', used: 'Show what I used at', all: 'All',
    kinds: { code: 'Code', messaging: 'Messaging', cloud: 'Cloud', release: 'Build and release', data: 'Data', quality: 'Testing and monitoring', ai: 'AI tools' },
    employers: { tcs: 'TCS', neurealm: 'Neurealm', galent: 'GS Lab | GAVS, on contract' },
    awards: 'Awards', certificates: 'Certificates', volunteering: 'Volunteering', certificate: 'View certificate',
    education: 'Education', contact: 'Contact',
    contactLine: 'Open to new Java roles and freelance work. Email is the quickest way to reach me.',
    top: 'Back to top',
};
type Words = typeof en;
const ta: Words = {
    nav: { work: 'பணி', skills: 'திறன்கள்', awards: 'விருதுகள்', education: 'கல்வி', contact: 'தொடர்பு' },
    sections: 'பகுதிகள்', skip: 'உள்ளடக்கத்துக்குச் செல்க', ride: '3D பயணத்தில் ஏறுங்கள்', rideShort: '3D பயணம்',
    lead: 'பழைய பெரிய அமைப்புகளை வேகமான ஜாவா மைக்ரோசர்வீஸ்களாக மாற்றுகிறேன்.',
    now: 'TCS இல் சிஸ்டம்ஸ் இன்ஜினியர். Citi Bank வர்த்தகச் செயலிகளை கிளவுடுக்கு மாற்றுகிறேன். அதற்கு முன் Neurealm இல் UPI பணப்பரிமாற்றச் சேவைகள்.',
    write: 'மின்னஞ்சல் எழுதுங்கள்', copy: 'முகவரியை நகலெடு', copied: 'முகவரி நகலெடுக்கப்பட்டது', copyFailed: 'கீழே உள்ள முகவரியைத் தேர்ந்தெடுத்து நகலெடுக்கவும்',
    work: 'பணி', see: 'இந்த இடத்தை 3D இல் காண்க', writing: 'எழுத்துப் பணி', side: 'சொந்தத் திட்டங்கள்', open: 'GitHub இல் திற',
    skills: 'திறன்கள்', used: 'பயன்படுத்திய இடம்', all: 'அனைத்தும்',
    kinds: { code: 'நிரலாக்கம்', messaging: 'செய்திப் பரிமாற்றம்', cloud: 'கிளவுட்', release: 'உருவாக்கமும் வெளியீடும்', data: 'தரவு', quality: 'சோதனையும் கண்காணிப்பும்', ai: 'AI கருவிகள்' },
    employers: { tcs: 'TCS', neurealm: 'Neurealm', galent: 'GS Lab | GAVS, ஒப்பந்தப் பணி' },
    awards: 'விருதுகள்', certificates: 'சான்றிதழ்கள்', volunteering: 'தன்னார்வப் பணி', certificate: 'சான்றிதழைக் காண்க',
    education: 'கல்வி', contact: 'தொடர்பு',
    contactLine: 'புதிய ஜாவா பணிகளுக்கும் ஃப்ரீலான்ஸ் பணிகளுக்கும் தயார். மின்னஞ்சலே விரைவான வழி.',
    top: 'மேலே செல்க',
};
export const words = { en, ta };
