import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HeroSection } from './components/HeroSection';
import { PublicAthletesSection } from './components/PublicAthletesSection';
import { RegistrationForm } from './components/RegistrationForm';
import { AdminPage } from './pages/AdminPage';

function LandingPage() {
  return (
    <main className="min-h-screen bg-[#020617] text-slate-50">
      <HeroSection />
      <PublicAthletesSection />
      <RegistrationForm />
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  );
}
