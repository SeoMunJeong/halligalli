import { useState } from 'react';
import HomeScreen from './components/HomeScreen';
import SetupScreen from './components/SetupScreen';
import RoomScreen from './components/RoomScreen';
import LobbyScreen from './components/LobbyScreen';
import GameBoard from './components/GameBoard';
import './App.css';

export default function App() {
  const [screen, setScreen] = useState('home');
  // local game
  const [gameConfig, setGameConfig] = useState(null);
  // online game
  const [roomInfo, setRoomInfo] = useState(null);
  const [onlineGameState, setOnlineGameState] = useState(null);

  function goHome() {
    setScreen('home');
    setGameConfig(null);
    setRoomInfo(null);
    setOnlineGameState(null);
  }

  if (screen === 'home') {
    return (
      <div className="app">
        <HomeScreen
          onLocal={() => setScreen('setup')}
          onOnline={() => setScreen('room')}
        />
      </div>
    );
  }

  if (screen === 'setup') {
    return (
      <div className="app">
        <SetupScreen
          onStart={config => {
            setGameConfig(config);
            setScreen('game-local');
          }}
          onBack={() => setScreen('home')}
        />
      </div>
    );
  }

  if (screen === 'room') {
    return (
      <div className="app">
        <RoomScreen
          onRoomReady={info => {
            setRoomInfo(info);
            setScreen('lobby');
          }}
          onBack={() => setScreen('home')}
        />
      </div>
    );
  }

  if (screen === 'lobby') {
    return (
      <div className="app">
        <LobbyScreen
          roomInfo={roomInfo}
          onGameStart={gs => {
            setOnlineGameState(gs);
            setScreen('game-online');
          }}
          onBack={goHome}
        />
      </div>
    );
  }

  if (screen === 'game-local') {
    return (
      <div className="app">
        <GameBoard
          key={JSON.stringify(gameConfig)}
          config={gameConfig}
          onHome={goHome}
        />
      </div>
    );
  }

  if (screen === 'game-online') {
    return (
      <div className="app">
        <GameBoard
          roomCode={roomInfo.code}
          myPlayerId={roomInfo.playerId}
          initialGameState={onlineGameState}
          onHome={() => setScreen('lobby')}
        />
      </div>
    );
  }

  return null;
}
