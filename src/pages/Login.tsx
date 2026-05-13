import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { login } from '@/lib/auth';
import { cn } from '@/lib/utils';

interface LoginProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const containerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const illustrationVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.4, delay: 0.2 },
  },
};

export default function Login({ darkMode, onToggleDarkMode }: LoginProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Simulate network delay
    await new Promise(r => setTimeout(r, 800));

    const success = login(email || 'admin@hakatech.tn', password || 'password');
    if (success) {
      navigate('/', { replace: true });
    } else {
      setError('Invalid email or password');
      setIsLoading(false);
    }
  };

  return (
    <div
      className={cn(
        'min-h-[100dvh] flex flex-col sm:flex-row',
        darkMode ? 'bg-dark-bg' : 'bg-brand-gray',
      )}
      style={!darkMode ? {
        backgroundImage: 'url(/hero-pattern.svg)',
        backgroundRepeat: 'repeat',
      } : undefined}
    >
      {/* Left panel - brand (desktop) */}
      <motion.div
        variants={illustrationVariants}
        initial="hidden"
        animate="visible"
        className={cn(
          'hidden sm:flex sm:w-[40%] flex-col items-center justify-center p-8',
          darkMode ? 'bg-dark-card' : 'bg-white',
        )}
      >
        <img src="/logo-hakatech.svg" alt="HakaTech" className="w-44 mb-4" />
        <p
          className={cn(
            'text-xs uppercase tracking-[0.2em] mb-6',
            darkMode ? 'text-dark-muted' : 'text-text-secondary',
          )}
        >
          WORKSHOP MANAGER
        </p>
        <img
          src="/login-illustration.svg"
          alt="Login illustration"
          className="w-64 mb-6"
          style={{ opacity: darkMode ? 0.6 : 0.85 }}
        />
        <p
          className={cn(
            'text-sm italic text-center px-4',
            darkMode ? 'text-dark-muted' : 'text-text-muted',
          )}
        >
          Gerez votre atelier de reparation avec intelligence.
        </p>
      </motion.div>

      {/* Right panel - form */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 relative">
        {/* Mobile logo */}
        <div className="sm:hidden flex flex-col items-center mb-6">
          <img src="/logo-hakatech.svg" alt="HakaTech" className="w-36 mb-2" />
          <p className="text-xs uppercase tracking-[0.2em] text-text-secondary dark:text-dark-muted">
            WORKSHOP MANAGER
          </p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className={cn(
            'w-full max-w-[420px] rounded-[16px] p-8 sm:p-10',
            darkMode
              ? 'bg-dark-card border border-dark-border'
              : 'bg-white shadow-login-card',
          )}
        >
          <div className="mb-6">
            <h1
              className={cn(
                'text-h1 mb-1',
                darkMode ? 'text-dark-text' : 'text-text-primary',
              )}
            >
              Welcome Back
            </h1>
            <p className={cn('text-body', darkMode ? 'text-dark-muted' : 'text-text-secondary')}>
              Sign in to your HakaTech account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label
                className={cn(
                  'block text-sm font-medium mb-1.5',
                  darkMode ? 'text-dark-text' : 'text-[#374151]',
                )}
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  className={cn(
                    'absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5',
                    darkMode ? 'text-dark-muted' : 'text-text-muted',
                  )}
                />
                <input
                  type="email"
                  placeholder="tech@hakatech.tn"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={cn(
                    'w-full h-11 pl-10 pr-4 rounded-button border text-sm outline-none transition-colors',
                    darkMode
                      ? 'bg-dark-border border-dark-border text-dark-text placeholder:text-dark-muted focus:border-brand-teal focus:ring-2 focus:ring-[rgba(72,186,187,0.15)]'
                      : 'bg-white border-border-light text-text-primary placeholder:text-text-muted focus:border-brand-teal focus:ring-2 focus:ring-[rgba(72,186,187,0.15)]',
                    error && 'border-[#ef4444] focus:border-[#ef4444] focus:ring-[rgba(239,68,68,0.15)]',
                  )}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                className={cn(
                  'block text-sm font-medium mb-1.5',
                  darkMode ? 'text-dark-text' : 'text-[#374151]',
                )}
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className={cn(
                    'absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5',
                    darkMode ? 'text-dark-muted' : 'text-text-muted',
                  )}
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={cn(
                    'w-full h-11 pl-10 pr-10 rounded-button border text-sm outline-none transition-colors',
                    darkMode
                      ? 'bg-dark-border border-dark-border text-dark-text placeholder:text-dark-muted focus:border-brand-teal focus:ring-2 focus:ring-[rgba(72,186,187,0.15)]'
                      : 'bg-white border-border-light text-text-primary placeholder:text-text-muted focus:border-brand-teal focus:ring-2 focus:ring-[rgba(72,186,187,0.15)]',
                    error && 'border-[#ef4444] focus:border-[#ef4444] focus:ring-[rgba(239,68,68,0.15)]',
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? (
                    <EyeOff className={cn('w-5 h-5', darkMode ? 'text-dark-muted' : 'text-text-muted')} />
                  ) : (
                    <Eye className={cn('w-5 h-5', darkMode ? 'text-dark-muted' : 'text-text-muted')} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: [0, -8, 8, -4, 4, 0] }}
                transition={{ duration: 0.4 }}
                className="text-sm text-[#ef4444] font-medium"
              >
                {error}
              </motion.p>
            )}

            {/* Remember me + forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-brand-teal"
                />
                <span className={cn('text-sm', darkMode ? 'text-dark-text' : 'text-text-primary')}>
                  Remember me
                </span>
              </label>
              <a
                href="#"
                className="text-sm text-brand-teal hover:underline transition-colors"
              >
                Forgot password?
              </a>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className={cn(
                'w-full h-11 rounded-button bg-brand-teal text-white font-medium text-sm',
                'hover:brightness-95 active:scale-[0.97] transition-all duration-100',
                'disabled:opacity-70 disabled:cursor-not-allowed',
              )}
            >
              {isLoading ? (
                <span className="inline-flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </button>

            {/* Demo hint */}
            <p className={cn('text-xs text-center mt-2', darkMode ? 'text-dark-muted' : 'text-text-muted')}>
              Demo: admin@hakatech.tn / password
            </p>
          </form>

          {/* Dark mode toggle */}
          <div className="mt-6 pt-4 border-t border-border-light dark:border-dark-border flex justify-center">
            <button
              onClick={onToggleDarkMode}
              className={cn(
                'w-9 h-9 flex items-center justify-center rounded-button transition-colors',
                darkMode ? 'hover:bg-dark-border text-dark-muted' : 'hover:bg-brand-gray text-text-muted',
              )}
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
