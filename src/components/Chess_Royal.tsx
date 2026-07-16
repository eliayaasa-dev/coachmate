import React, { useState, useCallback, useEffect, useMemo } from "react";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import {
  RotateCcw,
  Crown,
  Users,
  Upload,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
} from "lucide-react";

interface GameState {
  game: Chess;
  fen: string;
  selectedSquare: string | null;
  moveHistory: string[];
  gameStatus: string;
  currentPlayer: "white" | "black";
  pgnMoves: string[];
  currentMoveIndex: number;
  tempPgnText: string;
  isPlayingPgn: boolean;
  playbackSpeed: number;
}

export default function Chess_Royal({ onPgnChange }) {
  const [boardWidth, setBoardWidth] = useState(600);

  const [gameState, setGameState] = useState<GameState>(() => {
    const chess = new Chess();
    return {
      game: chess,
      fen: chess.fen(),
      selectedSquare: null,
      moveHistory: [],
      tempPgnText: "",
      gameStatus: "نوبت سفید",
      currentPlayer: "white",
      pgnMoves: [],
      currentMoveIndex: -1,
      isPlayingPgn: false,
      playbackSpeed: 1000,
    };
  });

  useEffect(() => {
    const updateWidth = () => {
      setBoardWidth(Math.min(window.innerWidth * 0.7, 600));
    };
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const getGameStatus = useCallback((game: Chess): string => {
    if (game.isCheckmate())
      return `مات! ${game.turn() === "w" ? "سیاه" : "سفید"} برنده شد!`;
    if (game.isStalemate()) return "تساوی! (استیل‌میت)";
    if (game.isDraw()) return "تساوی!";
    if (game.isCheck())
      return `کیش! نوبت ${game.turn() === "w" ? "سفید" : "سیاه"}`;
    return `نوبت ${game.turn() === "w" ? "سفید" : "سیاه"}`;
  }, []);

  // ... همه importها بدون تغییر ...

   const loadPgn = useCallback((pgnText: string) => {
    try {
      const tempGame = new Chess();
      tempGame.loadPgn(pgnText);
      const moves = tempGame.history();
      const newGame = new Chess();
      setGameState(prev => ({
        ...prev,
        game: newGame,
        fen: newGame.fen(),
        selectedSquare: null,
        moveHistory: [],
        gameStatus: getGameStatus(newGame),
        currentPlayer: 'white',
        pgnMoves: moves,
        currentMoveIndex: -1,
        isPlayingPgn: false
      }));
      return true;
    } catch {
      return false;
    }
  }, [getGameStatus]);

  const handleFileUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const raw = e.target?.result as string;

          if (loadPgn(raw)) {
            alert("PGN با موفقیت بارگذاری شد!");
          } else {
            alert("فایل PGN نامعتبر است!");
            console.log("RAW PGN:", raw);
          }
        };
        reader.readAsText(file);
      }
    },
    [loadPgn]
  );

  const goToMove = useCallback(
    (moveIndex: number) => {
      if (!gameState.pgnMoves.length) return;

      const targetIndex = Math.max(
        -1,
        Math.min(moveIndex, gameState.pgnMoves.length - 1)
      );

      const gameCopy = new Chess();

      for (let i = 0; i <= targetIndex; i++) {
        gameCopy.move(gameState.pgnMoves[i]);
      }

      setGameState((prev) => ({
        ...prev,
        game: gameCopy,
        fen: gameCopy.fen(),
        selectedSquare: null,
        moveHistory: gameState.pgnMoves.slice(0, targetIndex + 1),
        gameStatus: getGameStatus(gameCopy),
        currentPlayer: gameCopy.turn() === "w" ? "white" : "black",
        currentMoveIndex: targetIndex,
      }));
    },
    [gameState.pgnMoves, getGameStatus]
  );

  const [playerPgn, setPlayerPgn] = useState("");

  const playPgn = useCallback(() => {
    if (!gameState.pgnMoves.length) return;
    setGameState((prev) => ({ ...prev, isPlayingPgn: !prev.isPlayingPgn }));
  }, [gameState.pgnMoves.length]);

  useEffect(() => {
    if (
      !gameState.isPlayingPgn ||
      gameState.currentMoveIndex >= gameState.pgnMoves.length - 1
    )
      return;

    const timer = setTimeout(
      () => goToMove(gameState.currentMoveIndex + 1),
      gameState.playbackSpeed
    );

    return () => clearTimeout(timer);
  }, [
    gameState.isPlayingPgn,
    gameState.currentMoveIndex,
    gameState.pgnMoves.length,
    gameState.playbackSpeed,
    goToMove,
  ]);

  useEffect(() => {
    if (gameState.currentMoveIndex >= gameState.pgnMoves.length - 1) {
      setGameState((prev) => ({ ...prev, isPlayingPgn: false }));
    }
  }, [gameState.currentMoveIndex, gameState.pgnMoves.length]);

const onPieceDrop = useCallback(
  (sourceSquare: string, targetSquare: string) => {
    const game = gameState.game; // از همان شیء اصلی استفاده می‌کنیم
    const move = game.move({
      from: sourceSquare,
      to: targetSquare,
      promotion: "q",
    });

    if (!move) return false;

    const newMoveHistory = [...gameState.moveHistory, move.san];
    const newPGN = game.pgn(); // PGN با تمام حرکات

    setGameState((prev) => ({
      ...prev,
      game,                     // همان شیء بازی اصلی
      fen: game.fen(),
      selectedSquare: null,
      moveHistory: newMoveHistory,
      gameStatus: getGameStatus(game),
      currentPlayer: game.turn() === "w" ? "white" : "black",
    }));

    setPlayerPgn(newPGN);       // PGN کامل
    onPgnChange?.(newPGN);      // اطلاع به والد / تحلیل مربی

    return true;
  },
  [gameState.game, gameState.moveHistory, getGameStatus, onPgnChange]
);

const onSquareClick = useCallback(
  (square: string) => {
    const game = gameState.game; // استفاده از همان شیء اصلی
    const { selectedSquare, moveHistory } = gameState;

    if (!selectedSquare) {
      const piece = game.get(square as any);
      if (piece && piece.color === game.turn())
        return setGameState(prev => ({ ...prev, selectedSquare: square }));
      return;
    }

    if (selectedSquare === square) {
      return setGameState(prev => ({ ...prev, selectedSquare: null }));
    }

    const move = game.move({
      from: selectedSquare,
      to: square,
      promotion: "q",
    });

    if (move) {
      const newMoveHistory = [...moveHistory, move.san];
      const newPGN = game.pgn();

      setGameState(prev => ({
        ...prev,
        game, 
        fen: game.fen(),
        selectedSquare: null,
        moveHistory: newMoveHistory,
        gameStatus: getGameStatus(game),
        currentPlayer: game.turn() === "w" ? "white" : "black",
      }));

      setPlayerPgn(newPGN);
      onPgnChange?.(newPGN);
      return;
    }

    const piece = game.get(square as any);
    if (piece && piece.color === game.turn()) {
      setGameState(prev => ({ ...prev, selectedSquare: square }));
    } else {
      setGameState(prev => ({ ...prev, selectedSquare: null }));
    }
  },
  [gameState, getGameStatus, onPgnChange]
);


  const resetGame = useCallback(() => {
    const newGame = new Chess();
    setGameState({
      game: newGame,
      fen: newGame.fen(),
      selectedSquare: null,
      moveHistory: [],
      tempPgnText: "",
      gameStatus: "نوبت سفید",
      currentPlayer: "white",
      pgnMoves: [],
      currentMoveIndex: -1,
      isPlayingPgn: false,
      playbackSpeed: 1000,
    });
    onPgnChange?.("");
  }, [onPgnChange]);

  const customSquareStyles = useMemo(() => {
    if (!gameState.selectedSquare) return {};
    const styles: { [key: string]: React.CSSProperties } = {};
    styles[gameState.selectedSquare] = {
      backgroundColor: "rgba(255,255,0,0.4)",
      boxShadow: "inset 0 0 0 3px rgba(255,193,7,0.8)",
    };

    const moves = gameState.game.moves({
      square: gameState.selectedSquare,
      verbose: true,
    });

    moves.forEach((move) => {
      styles[move.to] = {
        backgroundColor: "rgba(34,197,94,0.3)",
        borderRadius: "50%",
        boxShadow: "inset 0 0 0 2px rgba(34,197,94,0.6)",
      };
    });

    return styles;
  }, [gameState.selectedSquare, gameState.game]);
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <Crown className="w-10 h-10 text-yellow-400" />
            صفحه بازی
            <Crown className="w-10 h-10 text-yellow-400" />
          </h1>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          <div className="flex-1 flex justify-center w-full lg:w-[70%]">
            <Chessboard
              position={gameState.fen}
              onSquareClick={onSquareClick}
              onPieceDrop={onPieceDrop}
              boardWidth={boardWidth}
              customSquareStyles={customSquareStyles}
              boardOrientation="white"
              areArrowsAllowed={false}
              animationDuration={0}
              customBoardStyle={{
                borderRadius: "12px",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
                width: "100%",
                maxWidth: "600px",
              }}
            />
          </div>

          <div className="flex-1 w-full lg:w-[30%] flex flex-col space-y-6 text-right">
                      {/* Game Status */}
                      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 shadow-2xl border border-white/20">
                        <div className="flex items-center gap-3 mb-4 justify-end">
                          <Users className="w-6 h-6 text-blue-400" />
                          <h2 className="text-xl font-semibold text-white">وضعیت بازی</h2>
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-300">نوبت:</span>
                            <span className={`font-medium px-3 py-1 rounded-full text-sm ${
                              gameState.currentPlayer === 'white' 
                                ? 'bg-white/20 text-white' 
                                : 'bg-slate-800 text-slate-200'
                            }`}>
                              {gameState.currentPlayer === 'white' ? 'سفید' : 'سیاه'}
                            </span>
                          </div>
                          <p className="text-white font-medium bg-blue-500/20 rounded-lg p-3 border border-blue-400/30">
                            {gameState.gameStatus}
                          </p>
                        </div>
                      </div>
          
                      {/* Controls */}
                      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 shadow-2xl border border-white/20 space-y-3">
                        <button
                          onClick={resetGame}
                          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-medium py-3 px-4 rounded-xl transition-all duration-200 hover:scale-105 shadow-lg"
                        >
                          <RotateCcw className="w-5 h-5" />
                          بازی جدید
                        </button>
                        <div className="relative">
                          <input
                            type="file"
                            accept=".pgn"
                            onChange={handleFileUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          <button className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-medium py-3 px-4 rounded-xl transition-all duration-200 hover:scale-105 shadow-lg">
                            <Upload className="w-5 h-5" />
                            بارگذاری PGN
                          </button>
                        </div>
                      </div>
                      
                      {/* Manual PGN Input */}
                        <div className="bg-slate-800/40 rounded-xl p-4 space-y-3">
                          <textarea
                            placeholder="PGN خود را اینجا وارد کنید..."
                            className="w-full h-24 bg-slate-900/60 text-white rounded-lg p-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={gameState.tempPgnText}   // 🔹 اضافه شد
                            onChange={(e) =>
                            setGameState((prev) => ({ ...prev, tempPgnText: e.target.value }))
                                }
                          />
                          <button
                            onClick={() => {
                              if (gameState.tempPgnText && loadPgn(gameState.tempPgnText)) {
                                alert("PGN با موفقیت بارگذاری شد!");
                              } else {
                                alert("PGN وارد شده نامعتبر است!");
                              }
                            }}
                            className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white py-2 px-3 rounded-lg font-medium transition-all duration-200"
                          >
                            لود PGN دستی
                         </button>
                          <button
                            onClick={() => setGameState((prev) => ({ ...prev, tempPgnText: "" }))}
                            className="w-full bg-gradient-to-r from-indigo-500 to-red-600 hover:from-indigo-600 hover:to-red-700 text-white py-2 px-3 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2"
                            >
                            <Trash2 className="w-4 h-4" />
                              پاک کردن باکس 
                          </button>
                          <button
            onClick={() => {
              const pgn = gameState.game.pgn();  // حالا کل تاریخچه را می‌دهد
              const blob = new Blob([pgn], { type: "text/plain;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = "game.pgn";
              link.click();
              URL.revokeObjectURL(url);
            }}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white font-medium py-3 px-4 rounded-xl transition-all duration-200 hover:scale-105 shadow-lg"
          >
            ذخیره حرکات من
          </button>
          
                        </div>
                      
                      {/* PGN Playback */}
                      {gameState.pgnMoves.length > 0 && (
                        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 shadow-2xl border border-white/20 space-y-4">
                          <h3 className="text-lg font-semibold text-white mb-2">پخش PGN</h3>
                          <div className="flex justify-between text-sm text-slate-300">
                            <span>حرکت: {gameState.currentMoveIndex + 1} / {gameState.pgnMoves.length}</span>
                            <span>سرعت: {gameState.playbackSpeed}ms</span>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => goToMove(-1)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2 px-3 rounded-lg flex items-center justify-center gap-1">
                              <SkipBack className="w-4 h-4" />
                            </button>
                            <button onClick={() => goToMove(gameState.currentMoveIndex - 1)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2 px-3 rounded-lg flex items-center justify-center gap-1">
                              <Square className="w-4 h-4" />
                            </button>
                            <button onClick={playPgn} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-3 rounded-lg flex items-center justify-center gap-1">
                              {gameState.isPlayingPgn ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                            </button>
                            <button onClick={() => goToMove(gameState.currentMoveIndex + 1)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2 px-3 rounded-lg flex items-center justify-center gap-1">
                              <Square className="w-4 h-4" />
                            </button>
                            <button onClick={() => goToMove(gameState.pgnMoves.length - 1)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2 px-3 rounded-lg flex items-center justify-center gap-1">
                              <SkipForward className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm text-slate-300">سرعت پخش:</label>
                            <input
                              type="range"
                              min="200"
                              max="3000"
                              step="200"
                              value={gameState.playbackSpeed}
                              onChange={(e) => setGameState(prev => ({ ...prev, playbackSpeed: parseInt(e.target.value) }))}
                              className="w-full"
                            />
                          </div>
                        </div>
                      )}
          
                      {/* Move History */}
                      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 shadow-2xl border border-white/20">
                        <h3 className="text-lg font-semibold text-white mb-4">تاریخچه حرکات</h3>
                        <div className="max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-slate-800">
                          {gameState.moveHistory.length === 0 ? (
                            <p className="text-slate-400 text-sm">هنوز حرکتی ثبت نشده</p>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {gameState.moveHistory.map((move, index) => (
                                <div
                                  key={index}
                                  className={`flex items-center gap-2 text-sm cursor-pointer hover:bg-slate-700/50 rounded p-1 ${
                                    gameState.pgnMoves.length > 0 && index === gameState.currentMoveIndex 
                                      ? 'bg-blue-600/30 border border-blue-400/50' 
                                      : ''
                                  }`}
                                  onClick={() => gameState.pgnMoves.length > 0 && goToMove(index)}
                                >
                                  <span className="text-slate-400 w-8">
                                    {Math.floor(index / 2) + 1}{index % 2 === 0 ? '.' : '...'}
                                  </span>
                                  <span className="text-white font-mono bg-slate-800/50 px-2 py-1 rounded">{move}</span>
                                </div>
                              ))}
                            </div>
                          )}
                      
      
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>    
  );
}
