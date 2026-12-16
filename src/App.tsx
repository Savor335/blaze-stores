import { useRef } from 'react';
import { AccountDrawer } from './components/AccountDrawer';
import { AdminPortal } from './components/AdminPortal';
import { BagDrawer } from './components/BagDrawer';
import { CatalogSection } from './components/CatalogSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FitFinderModal } from './components/FitFinderModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { QuickViewModal } from './components/QuickViewModal';
import { StoreHubsModal } from './components/StoreHubsModal';
import { StoreProvider, useStore } from './context/StoreContext';

function BlazeStoreShell() {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { toastMessage } = useStore();

  const handleFocusSearch = () => {
    const el = searchInputRef.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => el.focus(), 200);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111113]">
      <Header onFocusSearch={handleFocusSearch} />
      <main className="flex-1">
        <HeroSection />
        <CatalogSection searchInputRef={searchInputRef} />
      </main>
      <Footer />

      <QuickViewModal />
      <FitFinderModal />
      <BagDrawer />
      <AccountDrawer />
      <AdminPortal />
      <StoreHubsModal />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#111113] text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-white/10"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <BlazeStoreShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
