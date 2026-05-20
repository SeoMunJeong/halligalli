import './HomeScreen.css';

export default function HomeScreen({ onLocal, onOnline }) {
  return (
    <div className="home">
      <div className="home__hero">
        <div className="home__bell">🔔</div>
        <h1 className="home__title">할리갈리</h1>
        <p className="home__sub">Halli Galli</p>
      </div>

      <div className="home__buttons">
        <button className="home__btn home__btn--local" onPointerDown={onLocal}>
          <span className="home__btn-icon">🎮</span>
          <div className="home__btn-text">
            <div className="home__btn-label">로컬 플레이</div>
            <div className="home__btn-desc">같은 기기로 AI 또는 친구와</div>
          </div>
          <span className="home__btn-arrow">→</span>
        </button>

        <button className="home__btn home__btn--online" onPointerDown={onOnline}>
          <span className="home__btn-icon">🌐</span>
          <div className="home__btn-text">
            <div className="home__btn-label">온라인 대전</div>
            <div className="home__btn-desc">방 코드로 친구와 함께</div>
          </div>
          <span className="home__btn-arrow">→</span>
        </button>
      </div>

      <div className="home__rules">
        <details>
          <summary>게임 방법</summary>
          <div className="home__rules-body">
            <p>🃏 56장의 카드를 균등하게 나눕니다.</p>
            <p>▶ 차례대로 카드를 한 장씩 뒤집습니다.</p>
            <p>🔔 테이블에 같은 과일이 <strong>5개</strong>가 되면 종을 빨리 치세요!</p>
            <p>📊 3인 이상은 <strong>5의 배수(10, 15…)</strong>일 때도 칩니다.</p>
            <p>✅ 정답이면 테이블 카드 전부 획득</p>
            <p>❌ 오답이면 각 상대에게 카드 1장씩 지급</p>
            <p>🏆 마지막까지 카드를 가진 사람이 승리!</p>
          </div>
        </details>
      </div>
    </div>
  );
}
