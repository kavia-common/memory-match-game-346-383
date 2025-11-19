import React, { useState, useEffect } from 'react';
import './App.css';

// Card symbols - easily extensible
const CARD_SYMBOLS = ['🐶', '🐱', '🦊', '🐻', '🐼', '🦁', '🐸', '🐵'];

const GRID_SIZE_DESKTOP = 4;
const MOBILE_BREAKPOINT = 600;

// PUBLIC_INTERFACE
function shuffleDeck(pairCount) {
  const pool = CARD_SYMBOLS.slice(0, pairCount);
  const deck = [...pool, ...pool]
    .map((symbol, i) => ({ id: i + '-' + symbol + '-' + Math.random(), symbol, solved: false }))
    .sort(() => Math.random() - 0.5);
  return deck;
}

// PUBLIC_INTERFACE
function useResponsiveGrid() {
  // Returns [numberOfRows, numberOfCols]
  const [isMobile, setIsMobile] = useState(window.innerWidth <= MOBILE_BREAKPOINT);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile ? [4, 4] : [GRID_SIZE_DESKTOP, GRID_SIZE_DESKTOP];
}

function App() {
  // -- Game configuration
  const [rows, cols] = useResponsiveGrid();
  const pairCount = (rows * cols) / 2;

  // -- Game state
  const [cards, setCards] = useState(() => shuffleDeck(pairCount));
  const [flipped, setFlipped] = useState([]); // [{idx, id}]
  const [moveCount, setMoveCount] = useState(0);
  const [matchedCount, setMatchedCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [win, setWin] = useState(false);

  // Reshuffle when grid changes
  useEffect(() => {
    handleReset();
    // eslint-disable-next-line
  }, [rows, cols]);

  // Win logic
  useEffect(() => {
    if (matchedCount === cards.length && cards.length > 0) {
      setWin(true);
    }
  }, [matchedCount, cards.length]);

  // Handle card click
  function handleCardClick(idx) {
    if (busy || win) return;
    if (flipped.find(f => f.idx === idx)) return; // Already flipped
    if (cards[idx].solved) return; // Already matched

    if (flipped.length === 0) {
      setFlipped([{ idx, id: cards[idx].id }]);
    } else if (flipped.length === 1) {
      const prevIdx = flipped[0].idx;
      if (prevIdx === idx) return;

      setFlipped(frm => [...frm, { idx, id: cards[idx].id }]);
      setMoveCount(cnt => cnt + 1);

      // Evaluate match after slight delay to allow UI flip
      setBusy(true);
      setTimeout(() => {
        const first = cards[prevIdx];
        const second = cards[idx];
        if (first.symbol === second.symbol) {
          // Mark as solved
          setCards(curr =>
            curr.map((card, i) =>
              (i === prevIdx || i === idx) ? { ...card, solved: true } : card
            )
          );
          setMatchedCount(count => count + 2);
        }
        setFlipped([]);
        setBusy(false);
      }, 700);
    }
  }

  // PUBLIC_INTERFACE
  function handleReset() {
    setCards(shuffleDeck(pairCount));
    setFlipped([]);
    setMoveCount(0);
    setMatchedCount(0);
    setWin(false);
    setBusy(false);
  }

  return (
    <div className="MM-app-root">
      <header className="MM-header">
        <h1 className="MM-title" tabIndex={0}>Memory Match</h1>
        <div className="MM-moves">Moves: <span>{moveCount}</span></div>
      </header>

      <main className="MM-boardArea">
        <GameBoard
          cards={cards}
          flipped={flipped}
          onCardClick={handleCardClick}
          rows={rows}
          cols={cols}
          busy={busy}
        />
        <div className="MM-controlsArea" aria-live="polite">
          {win ? (
            <div className="MM-win-area">
              <span className="MM-win-message" role="status" aria-live="assertive">
                🎉 Congratulations! All pairs found!
              </span>
              <button className="MM-btn MM-btn-success" onClick={handleReset}>New Game</button>
            </div>
          ) : (
            <button className="MM-btn" onClick={handleReset} disabled={busy}>Reset</button>
          )}
        </div>
      </main>
    </div>
  );
}

// PUBLIC_INTERFACE
function GameBoard({ cards, flipped, onCardClick, rows, cols, busy }) {
  return (
    <div
      className="MM-board"
      style={{
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        gridTemplateColumns: `repeat(${cols}, 1fr)`
      }}
      aria-label="Memory card grid"
      role="grid"
    >
      {cards.map((card, idx) => (
        <Card
          key={card.id}
          symbol={card.symbol}
          flipped={card.solved || !!flipped.find(f => f.idx === idx)}
          solved={card.solved}
          onClick={() => onCardClick(idx)}
          tabIndex={card.solved || busy ? -1 : 0}
        />
      ))}
    </div>
  );
}

// PUBLIC_INTERFACE
function Card({ symbol, flipped, solved, onClick, tabIndex }) {
  return (
    <button
      className={`MM-card${flipped ? ' MM-card-flipped' : ''}${solved ? ' MM-card-solved' : ''}`}
      onClick={onClick}
      disabled={solved || flipped}
      aria-label={flipped ? symbol : 'Hidden card'}
      tabIndex={tabIndex}
      type="button"
    >
      <div className="MM-card-inner">
        <div className="MM-card-front" />
        <div className="MM-card-back">{symbol}</div>
      </div>
    </button>
  );
}

export default App;
