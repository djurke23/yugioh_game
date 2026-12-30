import { DuelBoard } from './components/DuelBoard';
import { StartMenu } from './components/StartMenu';
import { useDuelStore } from './stores/duelStore';

export function App() {
  const gameState = useDuelStore((s) => s.gameState);
  return gameState ? <DuelBoard /> : <StartMenu />;
}

export default App;
