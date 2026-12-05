import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header.jsx';
import { MobileNavigation } from './MobileNavigation.jsx';
import { Sidebar } from './Sidebar.jsx';

/**
 * Authenticated owner workspace shell combining responsive sidebar,
 * mobile drawer, top header, and main page container.
 */
export function OwnerLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-canvas text-text-primary">
      <Sidebar />
      <MobileNavigation open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
