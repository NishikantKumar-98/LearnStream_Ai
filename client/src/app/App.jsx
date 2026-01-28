import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import { ToastProvider } from './components/ui/Toast';
import { AuthPage } from './components/auth/AuthPage';
import { Header } from './components/Header';
import { InputStep } from './components/InputStep';
import { ProcessingStep } from './components/ProcessingStep';
import { LearningDashboard } from './components/LearningDashboard';
import { Profile } from './components/Profile';
import { AnimatedBackground } from './components/AnimatedBackground';

function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();
  const { currentStep, currentView, setCurrentView } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center relative">
        <AnimatedBackground />
        <div className="text-center relative z-10">
          <div className="w-16 h-16 border-4 border-indigo-200 dark:border-indigo-900 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-neutral-600 dark:text-neutral-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <AnimatedBackground />
        <AuthPage />
      </>
    );
  }

  return (
    <div className="min-h-screen transition-colors relative">
      <AnimatedBackground />
      <Header onNavigate={setCurrentView} />
      
      <div className="relative z-10">
        {currentView === 'profile' ? (
          <Profile />
        ) : (
          <>
            {currentStep === 'input' && <InputStep />}
            {currentStep === 'processing' && <ProcessingStep />}
            {currentStep === 'learning' && <LearningDashboard />}
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <ToastProvider>
          <AppContent />
        </ToastProvider>
      </AppProvider>
    </AuthProvider>
  );
}
