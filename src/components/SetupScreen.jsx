import { useState } from 'react';
import './SetupScreen.css';

const DIFFICULTIES = [
  { id: 'easy', label: '쉬움', emoji: '😊' },
  { id: 'medium', label: '보통', emoji: '😐' },
  { id: 'hard', label: '어려움', emoji: '😤' },
];

const DEFAULT_NAMES = ['플레이어 1', '플레이어 2', '플레이어 3', '플레이어 4'];
const AI_NAMES = ['AI 쉬움', 'AI 보통', 'AI 강함'];

function PlayerConfig({ index, config, onChange }) {
  return (
    <div className="player-config">
      <div className="player-config__row">
        <span className="player-config__num">{index + 1}P</span>
        <input
          className="player-config__name"
          value={config.name}
          onChange={e => onChange({ ...config, name: e.target.value })}
          maxLength={10}
          placeholder={`플레이어 ${index + 1}`}
        />
        <div className="player-config__type">
          <button
            className={`type-btn ${!config.isAI ? 'type-btn--active' : ''}`}
            onPointerDown={() => onChange({ ...config, isAI: false })}
          >
            👤 인간
          </button>
          <button
            className={`type-btn ${config.isAI ? 'type-btn--active' : ''}`}
            onPointerDown={() => onChange({ ...config, isAI: true })}
          >
            🤖 AI
          </button>
        </div>
      </div>
      {config.isAI && (
        <div className="player-config__difficulty">
          {DIFFICULTIES.map(d => (
            <button
              key={d.id}
              className={`diff-btn ${config.aiDifficulty === d.id ? 'diff-btn--active' : ''}`}
              onPointerDown={() => onChange({ ...config, aiDifficulty: d.id })}
            >
              {d.emoji} {d.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SetupScreen({ onStart, onBack }) {
  const [numPlayers, setNumPlayers] = useState(2);
  const [players, setPlayers] = useState([
    { name: '나', isAI: false, aiDifficulty: 'medium' },
    { name: 'AI', isAI: true, aiDifficulty: 'medium' },
    { name: '플레이어 3', isAI: false, aiDifficulty: 'medium' },
    { name: '플레이어 4', isAI: false, aiDifficulty: 'medium' },
  ]);

  function updatePlayer(i, config) {
    setPlayers(prev => prev.map((p, j) => j === i ? config : p));
  }

  function handleStart() {
    const setups = players.slice(0, numPlayers);
    const hasHuman = setups.some(p => !p.isAI);
    if (!hasHuman) {
      alert('최소 1명의 인간 플레이어가 필요합니다!');
      return;
    }
    onStart(setups);
  }

  return (
    <div className="setup">
      {onBack && (
        <button className="setup__back" onPointerDown={onBack}>← 뒤로</button>
      )}
      <div className="setup__hero">
        <div className="setup__bell">🔔</div>
        <h1 className="setup__title">할리갈리</h1>
        <p className="setup__sub">Halli Galli</p>
      </div>

      <div className="setup__section">
        <div className="setup__section-title">플레이어 수</div>
        <div className="setup__num-buttons">
          {[2, 3, 4].map(n => (
            <button
              key={n}
              className={`num-btn ${numPlayers === n ? 'num-btn--active' : ''}`}
              onPointerDown={() => setNumPlayers(n)}
            >
              {n}명
            </button>
          ))}
        </div>
      </div>

      <div className="setup__section">
        <div className="setup__section-title">플레이어 설정</div>
        {Array.from({ length: numPlayers }).map((_, i) => (
          <PlayerConfig
            key={i}
            index={i}
            config={players[i]}
            onChange={cfg => updatePlayer(i, cfg)}
          />
        ))}
      </div>

      <div className="setup__rules">
        <details>
          <summary>게임 방법 보기</summary>
          <div className="setup__rules-body">
            <p>🃏 56장의 카드를 나눠 뒤집어 놓습니다.</p>
            <p>▶ 차례대로 카드를 한 장씩 뒤집습니다.</p>
            <p>🔔 같은 과일의 합이 <strong>5개 (3인 이상: 5의 배수)</strong>가 되면 종을 빨리 칩니다!</p>
            <p>✅ 정답이면 테이블의 카드 전부 획득</p>
            <p>❌ 오답이면 각 상대에게 카드 1장씩 지급</p>
            <p>🏆 카드를 모두 모으면 승리!</p>
          </div>
        </details>
      </div>

      <button className="setup__start" onPointerDown={handleStart}>
        게임 시작! 🔔
      </button>
    </div>
  );
}
