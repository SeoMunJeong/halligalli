import { useState, useEffect, useCallback } from 'react';
import socket from '../socket';
import { getFruitCounts, hasAnyTableCard } from '../utils/gameLogic';

export function useOnlineGame(roomCode) {
  const [gameState, setGameState] = useState(null);

  useEffect(() => {
    const handler = ({ gameState: gs }) => setGameState(gs);
    socket.on('game-state', handler);
    return () => socket.off('game-state', handler);
  }, []);

  const flipCard = useCallback(() => {
    socket.emit('flip-card', { code: roomCode });
  }, [roomCode]);

  const ringBell = useCallback(() => {
    socket.emit('ring-bell', { code: roomCode });
  }, [roomCode]);

  const continueGame = useCallback(() => {
    socket.emit('continue-game', { code: roomCode });
  }, [roomCode]);

  const fruitCounts = gameState ? getFruitCounts(gameState.players) : null;
  const bellActive = gameState ? hasAnyTableCard(gameState.players) : false;

  return { state: gameState, fruitCounts, bellActive, flipCard, ringBell, continueGame };
}
