import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import MobileNav from './MobileNav';
import TopBar from './TopBar';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  pageTitle: string;
}

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
};

export default function Layout({ children, darkMode, onToggleDarkMode, pageTitle }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="flex min-h-[100dvh] bg-brand-gray dark:bg-dark-bg">
      {/* Desktop sidebar */}
      <Navbar darkMode={darkMode} onToggleDarkMode={onToggleDarkMode} />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar - desktop only */}
        <div className="hidden sm:block">
          <TopBar title={pageTitle} />
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="p-4 sm:p-6 lg:p-8 pb-20 sm:pb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.15, ease: 'easeOut' }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        <Footer />
      </div>

      {/* Mobile bottom nav */}
      <MobileNav />
    </div>
  );
}
