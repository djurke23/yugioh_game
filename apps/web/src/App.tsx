import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { DuelBoard } from './components/DuelBoard';
import { MainShell } from './components/MainShell';
import { OnboardingFlow } from './components/OnboardingFlow';
import { SplashScreen } from './components/SplashScreen';
import { useDuelStore } from './stores/duelStore';
import { useSettingsStore } from './stores/settingsStore';

export function App() {
  const gameState = useDuelStore((s) => s.gameState);
  const hasCompletedOnboarding = useSettingsStore(
    (s) => s.hasCompletedOnboarding,
  );
  const [showSplash, setShowSplash] = useState(true);
  const [forceOnboarding, setForceOnboarding] = useState(false);

  const handleReplayOnboarding = () => {
    setShowSplash(true);
    setForceOnboarding(true);
  };

  if (gameState) {
    return <DuelBoard />;
  }

  return (
    <>
      <AnimatePresence>
        {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
      </AnimatePresence>

      {!showSplash && (!hasCompletedOnboarding || forceOnboarding) ? (
        <OnboardingFlow onComplete={() => setForceOnboarding(false)} />
      ) : (
        <MainShell onReplayOnboarding={handleReplayOnboarding} />
      )}
    </>
  );
}

export default App;
