import { Anek_Devanagari, Anek_Latin, Anek_Tamil } from 'next/font/google';

const latin = Anek_Latin({ subsets: ['latin'], variable: '--anek-latin' });
const tamil = Anek_Tamil({ subsets: ['tamil'], variable: '--anek-tamil', preload: false });
const devanagari = Anek_Devanagari({ subsets: ['devanagari'], variable: '--anek-devanagari', preload: false });

export const fontVars = `${latin.variable} ${tamil.variable} ${devanagari.variable}`;
