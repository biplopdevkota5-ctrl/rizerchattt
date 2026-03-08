"use client";
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RotateCcw } from 'lucide-react';

export function TicTacToe() {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState(true);

  const calculateWinner = (squares: any[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) return squares[a];
    }
    return null;
  };

  const winner = calculateWinner(board);
  const status = winner ? `Winner: ${winner}` : `Next player: ${xIsNext ? 'X' : 'O'}`;

  const handleClick = (i: number) => {
    if (winner || board[i]) return;
    const nextBoard = board.slice();
    nextBoard[i] = xIsNext ? 'X' : 'O';
    setBoard(nextBoard);
    setXIsNext(!xIsNext);
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setXIsNext(true);
  };

  return (
    <Card className="p-6 bg-card max-w-sm mx-auto shadow-2xl border-2">
      <div className="mb-6 text-center">
        <h3 className="font-headline font-bold text-2xl mb-2">Tic Tac Toe</h3>
        <p className={`text-sm font-semibold p-2 rounded-lg ${winner ? 'bg-green-100 text-green-700' : 'bg-muted'}`}>
          {status}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-6">
        {board.map((val, i) => (
          <button
            key={i}
            onClick={() => handleClick(i)}
            className="h-24 w-24 bg-muted hover:bg-muted/80 rounded-2xl text-3xl font-bold flex items-center justify-center transition-all active:scale-95 shadow-inner border-b-4 border-muted-foreground/10"
          >
            <span className={val === 'X' ? 'text-primary' : 'text-accent'}>{val}</span>
          </button>
        ))}
      </div>
      <Button onClick={resetGame} className="w-full gap-2 rounded-xl h-12">
        <RotateCcw size={18} /> Reset Game
      </Button>
    </Card>
  );
}
