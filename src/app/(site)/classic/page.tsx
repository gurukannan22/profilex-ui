import type { Metadata } from 'next';
import { Quick } from '@/quick/Quick';

export const metadata: Metadata = {
    title: 'Guru Kannan, Java Developer: the quick version',
    description: 'Work, skills, awards and education of Guru Kannan, a Java developer in Chennai, on one page.',
};

export default function QuickPage() {
    return <Quick />;
}
