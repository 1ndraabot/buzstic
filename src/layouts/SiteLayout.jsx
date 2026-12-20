import { useState } from 'react';
import { LangContext, STRINGS } from '../i18n';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import RestartButton from '../components/RestartButton';

export default function SiteLayout({ children }) {
    const [lang, setLang] = useState('en');
    const value = { lang, setLang, t: STRINGS[lang] };

    return (
        <LangContext.Provider value={value}>
            <Navbar />
            <main id="app">{children}</main>
            <Footer />
            <RestartButton />
        </LangContext.Provider>
    );
}
