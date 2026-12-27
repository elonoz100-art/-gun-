
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const game = new Chess();

const boardElement = document.getElementById("chessboard");
const statusElement = document.getElementById("status");
const turnElement = document.getElementById("turn");
const historyElement = document.getElementById("moveHistory");
const whiteCaptured = document.getElementById("whiteCaptured");
const blackCaptured = document.getElementById("blackCaptured");

const newGameBtn = document.getElementById("newGameBtn");
const undoBtn = document.getElementById("undoBtn");
const winModal = document.getElementById("winModal");
const winLevelText = document.getElementById("winLevelText");
const levelUpBtn = document.getElementById("levelUpBtn");
const winNewGameBtn = document.getElementById("winNewGameBtn");
const drawModal = document.getElementById("drawModal");
const continueDrawBtn = document.getElementById("continueDrawBtn");
const undoDrawBtn = document.getElementById("undoDrawBtn");

const endGameSound = new Audio("מט.mp3");
const drawSound = new Audio("תיקו.wav");
const botThinkingSound = new Audio("בוט.wav");
botThinkingSound.loop = true;
const moveSound = new Audio("משחק.wav");

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

const pieceSymbols = {
    wk: "♔",
    wq: "♕",
    wr: "♖",
    wb: "♗",
    wn: "♘",
    wp: "♙",
    bk: "♚",
    bq: "♛",
    br: "♜",
    bb: "♝",
    bn: "♞",
    bp: "♟"
};

const pieceNames = {
    p: "רגלי",
    n: "פרש",
    b: "רץ",
    r: "צריח",
    q: "מלכה",
    k: "מלך"
};

let selectedSquare = null;
let legalMoves = [];
let thinking = false;
let engineReady = false;
let engine;
let dragState = null;
let botLevel = 1;
let botDepth = 10;
let winModalShown = false;
let drawModalShown = false;
let endGameSoundPlayed = false;

function startBotThinkingSound() {
    botThinkingSound.currentTime = 0;
    botThinkingSound.play().catch(() => {});
}

function stopBotThinkingSound() {
    botThinkingSound.pause();
    botThinkingSound.currentTime = 0;
}

function playMoveSound() {
    moveSound.pause();
    moveSound.currentTime = 0;
    moveSound.play().catch(() => {});
}

function playDrawSound() {
    drawSound.currentTime = 0;
    drawSound.play().catch(() => {});
}

function playEndGameSound() {
    if (endGameSoundPlayed) return;

    endGameSoundPlayed = true;
    endGameSound.currentTime = 0;
    endGameSound.play().catch(() => {});
}

// טעינת הבוט
try {
    engine = new Worker("./engine/stockfish-19-lite-single.js");

    engine.onmessage = function(event) {
        const message = String(event.data);

        if (message === "uciok") {
            engine.postMessage("isready");
        }

        if (message === "readyok") {
            engineReady = true;
            updateGame();
        }

        if (message.startsWith("bestmove")) {
            const bestMove = message.split(" ")[1];

            if (
                !bestMove ||
                bestMove === "(none)" ||
                !thinking
            ) {
                thinking = false;
                stopBotThinkingSound();
                updateGame();
                return;
            }

            try {
                game.move({
                    from: bestMove.substring(0, 2),
                    to: bestMove.substring(2, 4),
                    promotion: bestMove.length > 4
                        ? bestMove[4]
                        : "q"
                });

                playMoveSound();
                thinking = false;
                stopBotThinkingSound();
                selectedSquare = null;
                legalMoves = [];

                updateGame();

            } catch (error) {
                thinking = false;
                stopBotThinkingSound();
                console.error("Bot error:", error);
                updateGame();
            }
        }
    };

    engine.onerror = function(error) {
        console.error("Stockfish error:", error);
        thinking = false;
        stopBotThinkingSound();
        engineReady = true;
        engine = null;
        updateGame();
    };

    engine.postMessage("uci");

} catch (error) {
    console.error(error);
    engineReady = true;
    engine = null;
}

// הודעת מצב
function setStatus(message) {
    statusElement.textContent = message;
}

function updateStatus() {
    if (thinking) {
        setStatus("🤖 הבוט חושב...");
        return;
    }

    if (!engineReady) {
        setStatus("טוען את הבוט...");
        return;
    }

    if (game.isCheckmate()) {
        playEndGameSound();
        setStatus(
            game.turn() === "w"
                ? "מט! הבוט ניצח"
                : "🏆 כל הכבוד! ניצחת את הבוט"
        );

        if (game.turn() === "b" && !winModalShown) {
            winModalShown = true;
            showWinModal();
        }
        return;
    }

    if (game.isDraw()) {
        setStatus("המשחק הסתיים בתיקו");

        if (!drawModalShown) {
            drawModalShown = true;
            playDrawSound();
            drawModal.classList.add("visible");
            drawModal.setAttribute("aria-hidden", "false");
        }
        return;
    }

    if (game.isCheck()) {
        setStatus("⚠️ שח!");
        return;
    }

    setStatus(
        game.turn() === "w"
            ? "התור שלך - שחק בלבן"
            : "תור הבוט - שחור"
    );
}

// ציור הלוח
function renderBoard() {
    boardElement.innerHTML = "";

    const board = game.board();

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const squareName = files[col] + (8 - row);
            const piece = board[row][col];

            const square = document.createElement("div");

            square.className =
                (row + col) % 2 === 0
                    ? "square light"
                    : "square dark";

            square.dataset.square = squareName;

            if (piece) {
                const symbol = document.createElement("span");
                const key = piece.color + piece.type;
                symbol.textContent = pieceSymbols[key];
                symbol.title = pieceNames[piece.type];
                symbol.className = "piece";
                square.appendChild(symbol);
            }

            if (selectedSquare === squareName) {
                square.classList.add("selected");
            }

            if (
                legalMoves.some(move => move.to === squareName)
            ) {
                square.classList.add(
                    piece ? "legal-capture" : "legal-move"
                );

                const castleMove = legalMoves.find(
                    move => move.to === squareName &&
                        (move.san === "O-O" || move.san === "O-O-O")
                );

                if (castleMove) {
                    square.classList.add("castling");
                    square.title = castleMove.san === "O-O"
                        ? "הצרחה קצרה"
                        : "הצרחה ארוכה";
                }
            }

            square.addEventListener("click", function() {
                handleSquareClick(squareName);
            });

            square.addEventListener("pointerdown", function(event) {
                startPieceDrag(event, squareName);
            });

            boardElement.appendChild(square);
        }
    }
}

// בחירת כלי
function handleSquareClick(squareName) {
    if (
        thinking ||
        !engineReady ||
        game.isGameOver() ||
        game.turn() !== "w"
    ) {
        return;
    }

    const piece = game.get(squareName);

    if (!selectedSquare) {
        if (piece && piece.color === "w") {
            selectSquare(squareName);
        }
        return;
    }

    if (piece && piece.color === "w") {
        selectSquare(squareName);
        return;
    }

    const chosenMove = legalMoves.find(
        move => move.to === squareName
    );

    if (!chosenMove) {
        selectedSquare = null;
        legalMoves = [];
        renderBoard();
        return;
    }

    movePiece(selectedSquare, squareName);
}

function movePiece(from, to) {
    const chosenMove = game.moves({
        square: from,
        verbose: true
    }).find(move => move.to === to);

    if (!chosenMove) {
        selectedSquare = null;
        legalMoves = [];
        updateSelectionHighlights();
        return false;
    }

    let promotion = "q";

    if (chosenMove.promotion) {
        const answer = prompt(
            "בחר קידום: q = מלכה, r = צריח, b = רץ, n = פרש",
            "q"
        );

        const choice = (answer || "q").toLowerCase();

        promotion = ["q", "r", "b", "n"].includes(choice)
            ? choice
            : "q";
    }

    try {
        const move = game.move({
            from,
            to,
            promotion
        });

        if (move) {
            playMoveSound();
            selectedSquare = null;
            legalMoves = [];
            updateGame();

            if (!game.isGameOver()) {
                setTimeout(makeBotMove, 300);
            }
            return true;
        }
    } catch (error) {
        console.error("Move error:", error);
    }

    return false;
}

function updateSelectionHighlights() {
    boardElement.querySelectorAll(".square").forEach(square => {
        const squareName = square.dataset.square;
        const piece = game.get(squareName);

        square.classList.toggle("selected", selectedSquare === squareName);
        square.classList.remove("legal-move", "legal-capture");

        if (legalMoves.some(move => move.to === squareName)) {
            square.classList.add(piece ? "legal-capture" : "legal-move");
        }
    });
}

function startPieceDrag(event, squareName) {
    if (
        thinking ||
        !engineReady ||
        game.isGameOver() ||
        game.turn() !== "w"
    ) {
        return;
    }

    const piece = game.get(squareName);

    if (!piece || piece.color !== "w") {
        return;
    }

    event.preventDefault();

    selectedSquare = squareName;
    legalMoves = game.moves({
        square: squareName,
        verbose: true
    });
    updateSelectionHighlights();

    const sourceSquare = event.currentTarget;
    const ghost = sourceSquare.querySelector(".piece").cloneNode(true);
    ghost.className = "piece drag-piece";
    ghost.style.left = `${event.clientX}px`;
    ghost.style.top = `${event.clientY}px`;
    document.body.appendChild(ghost);

    dragState = {
        from: squareName,
        ghost,
        moved: false
    };

    const onMove = pointerEvent => {
        if (!dragState) return;

        dragState.moved = true;
        dragState.ghost.style.left = `${pointerEvent.clientX}px`;
        dragState.ghost.style.top = `${pointerEvent.clientY}px`;
    };

    const onEnd = pointerEvent => {
        if (!dragState) return;

        const target = document.elementFromPoint(
            pointerEvent.clientX,
            pointerEvent.clientY
        );
        const targetSquare = target
            ? target.closest(".square")
            : null;

        dragState.ghost.remove();
        const wasMoved = dragState.moved;
        dragState = null;

        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onEnd);
        document.removeEventListener("pointercancel", onEnd);

        if (targetSquare) {
            const targetName = targetSquare.dataset.square;

            if (wasMoved && targetName !== squareName) {
                movePiece(squareName, targetName);
            } else {
                selectSquare(squareName);
            }
        } else {
            selectedSquare = null;
            legalMoves = [];
            updateSelectionHighlights();
        }
    };

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onEnd);
    document.addEventListener("pointercancel", onEnd);
}

function selectSquare(squareName) {
    selectedSquare = squareName;

    legalMoves = game.moves({
        square: squareName,
        verbose: true
    });

    renderBoard();
}

// מהלך הבוט
function makeBotMove() {
    if (
        !engineReady ||
        game.isGameOver() ||
        game.turn() !== "b"
    ) {
        return;
    }

    thinking = true;
    startBotThinkingSound();
    updateStatus();

    if (engine) {
        engine.postMessage("position fen " + game.fen());
        engine.postMessage("go depth " + botDepth);
        return;
    }

    setTimeout(function() {
        const botMoves = game.moves();
        let botMove;

        if (botLevel === 1) {
            botMove = botMoves[
                Math.floor(Math.random() * botMoves.length)
            ];
        } else {
            const rankedMoves = game.moves({ verbose: true })
                .map(move => {
                    let score = 0;
                    if (move.captured) score += 5;
                    if (move.promotion) score += 8;
                    if (move.san.includes("+")) score += 6;
                    if (move.san.includes("#")) score += 100;
                    score += botLevel;
                    return { move: move.san, score };
                })
                .sort((a, b) => b.score - a.score);

            const bestScore = rankedMoves[0]?.score || 0;
            const candidates = rankedMoves.filter(
                item => item.score >= bestScore - botLevel
            );
            botMove = candidates[
                Math.floor(Math.random() * candidates.length)
            ]?.move;
        }

        if (botMove && game.turn() === "b") {
            game.move(botMove);
            playMoveSound();
        }

        thinking = false;
        stopBotThinkingSound();
        selectedSquare = null;
        legalMoves = [];
        updateGame();
    }, 300);
}

// עדכון המשחק
function updateGame() {
    renderBoard();
    updateStatus();
    updateTurn();
    updateHistory();
    updateCaptured();
}

function updateTurn() {
    turnElement.textContent =
        game.turn() === "w"
            ? "לבן - אתה"
            : "שחור - הבוט";
}

// היסטוריית מהלכים
function updateHistory() {
    historyElement.innerHTML = "";

    const history = game.history();

    if (history.length === 0) {
        historyElement.textContent = "עדיין אין מהלכים";
        return;
    }

    for (let i = 0; i < history.length; i += 2) {
        const row = document.createElement("div");
        row.className = "history-row";

        const number = document.createElement("span");
        number.textContent = `${Math.floor(i / 2) + 1}.`;

        const whiteMove = document.createElement("span");
        whiteMove.textContent = history[i];

        const blackMove = document.createElement("span");
        blackMove.textContent = history[i + 1] || "";

        row.append(number, whiteMove, blackMove);
        historyElement.appendChild(row);
    }
}

// כלים שנאכלו
function updateCaptured() {
    whiteCaptured.innerHTML = "";
    blackCaptured.innerHTML = "";

    const history = game.history({ verbose: true });

    history.forEach(move => {
        if (!move.captured) return;

        const capturedColor = move.color === "w" ? "b" : "w";
        const key = capturedColor + move.captured;

        const symbol = document.createElement("span");
        symbol.textContent = pieceSymbols[key];
        symbol.title = pieceNames[move.captured];
        symbol.className = "captured-piece";

        if (capturedColor === "b") {
            whiteCaptured.appendChild(symbol);
        } else {
            blackCaptured.appendChild(symbol);
        }
    });
}

// משחק חדש
function newGame() {
    game.reset();

    selectedSquare = null;
    legalMoves = [];
    thinking = false;
    winModalShown = false;
    drawModalShown = false;
    endGameSoundPlayed = false;
    winModal.classList.remove("visible");
    winModal.setAttribute("aria-hidden", "true");
    drawModal.classList.remove("visible");
    drawModal.setAttribute("aria-hidden", "true");

    if (engine) {
        engine.postMessage("stop");
    }

    stopBotThinkingSound();
    updateGame();
}

newGameBtn.addEventListener("click", newGame);

// ביטול מהלך
function undoMove() {
    if (thinking || game.history().length === 0) {
        return;
    }

    // אם תור הלבן הגיע, הבוט כבר השיב:
    // מבטלים את מהלך הבוט ואת מהלך הלבן.
    if (game.turn() === "w") {
        game.undo();

        if (game.history().length > 0) {
            game.undo();
        }
    } else {
        game.undo();
    }

    selectedSquare = null;
    legalMoves = [];
    thinking = false;
    endGameSoundPlayed = false;
    stopBotThinkingSound();

    updateGame();
}

undoBtn.addEventListener("click", undoMove);

continueDrawBtn.addEventListener("click", function() {
    drawModal.classList.remove("visible");
    drawModal.setAttribute("aria-hidden", "true");
});

undoDrawBtn.addEventListener("click", function() {
    drawModal.classList.remove("visible");
    drawModal.setAttribute("aria-hidden", "true");
    drawModalShown = false;
    undoMove();
});

function showWinModal() {
    winLevelText.textContent =
        `ניצחון נגד רמה ${botLevel}! מוכן לרמה הבאה?`;
    winModal.classList.add("visible");
    winModal.setAttribute("aria-hidden", "false");
}

winNewGameBtn.addEventListener("click", newGame);

levelUpBtn.addEventListener("click", function() {
    botLevel++;
    botDepth = Math.min(10 + (botLevel - 1) * 3, 30);
    newGame();
});

// הפעלה ראשונית
renderBoard();
updateGame();
