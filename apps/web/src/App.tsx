import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CardZoomOverlay } from './components/CardZoomOverlay';
import { DuelBoard } from './components/DuelBoard';
import { MainShell } from './components/MainShell';
import { OnboardingFlow } from './components/OnboardingFlow';
import { SplashScreen } from './components/SplashScreen';
import { useDuelStore } from './stores/duelStore';
import { useSettingsStore } from './stores/settingsStore';

export function App() {
  const gameState = useDuelStore((s) => s.gameState);
  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);
  const [showTitle, setShowTitle] = useState(true);
  const [forceOnboarding, setForceOnboarding] = useState(false);

  const handleReplayOnboarding = () => {
    setShowTitle(false);
    setForceOnboarding(true);
  };

  return (
    <>
      {gameState ? (
        <DuelBoard />
      ) : (
        <>
          <AnimatePresence>
            {showTitle && (
              <SplashScreen
                onPlay={() => {
                  completeOnboarding();
                  setShowTitle(false);
                }}
              />
            )}
          </AnimatePresence>

          {!showTitle && forceOnboarding ? (
            <OnboardingFlow onComplete={() => setForceOnboarding(false)} />
          ) : (
            <MainShell onReplayOnboarding={handleReplayOnboarding} />
          )}
        </>
      )}

      {/* Global Press-and-Hold Zoom Preview for any face-up card */}
      <CardZoomOverlay />
    </>
  );
}

export default App;
