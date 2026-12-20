import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import SiteLayout from './layouts/SiteLayout';
import Home from './pages/Home';
import About from './pages/About';
import Docs from './pages/Docs';

// Setiap route membungkus halamannya dengan SiteLayout, sama seperti
// `Page.layout = ...` di versi Inertia.
export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<SiteLayout><Home /></SiteLayout>} />
                <Route path="/about" element={<SiteLayout><About /></SiteLayout>} />
                <Route path="/docs" element={<SiteLayout><Docs /></SiteLayout>} />
                <Route path="/docs/:slug" element={<SiteLayout><Docs /></SiteLayout>} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
