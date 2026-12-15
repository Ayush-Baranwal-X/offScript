import { useEffect } from 'react';
import { Layout } from './components/Layout';
import { SocketProvider, useGameSocket } from './context/SocketContext';
import { initAudioGestureUnlock } from './utils/sound';
import { GameOverPage } from './pages/GameOverPage';
import { GamePlayPage } from './pages/GamePlayPage';
import { HomePage } from './pages/HomePage';
import { LobbyPage } from './pages/LobbyPage';
import { OrderRevealPage } from './pages/OrderRevealPage';
import { WordRevealPage } from './pages/WordRevealPage';

function RoomRouter() {
  const { room } = useGameSocket();

  if (!room) {
    return <HomePage />;
  }

  switch (room.phase) {
    case 'LOBBY':
      return <LobbyPage />;
    case 'WORD_REVEAL':
      return <WordRevealPage />;
    case 'ORDER_REVEAL':
      return <OrderRevealPage />;
    case 'GAME_OVER':
      return <GameOverPage />;
    default:
      return <GamePlayPage />;
  }
}

export default function App() {
  useEffect(() => {
    return initAudioGestureUnlock();
  }, []);

  return (
    <SocketProvider>
      <Layout>
        <RoomRouter />
      </Layout>
    </SocketProvider>
  );
}
