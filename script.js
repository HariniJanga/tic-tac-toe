class TicTacToe {
    constructor() {
        this.board = Array(9).fill("");
        this.currentPlayer = "X";
        this.gameActive = false;
        this.scores = { X: 0, O: 0 };
        this.winningLine = null;
        this.playerNames = { X: "Player X", O: "Player O" };
        this.gameMode = "player"; // 'player' or 'ai'
        this.aiDifficulty = "medium"; // 'easy', 'medium', 'hard'
        this.soundEnabled = true;
        this.isAIThinking = false;

        // DOM elements
        this.boardEl = document.getElementById("gameBoard");
        this.statusEl = document.getElementById("status");
        this.tokenXEl = document.getElementById("tokenX");
        this.tokenOEl = document.getElementById("tokenO");
        this.toastEl = document.getElementById("toast");
        this.playersLineEl = document.getElementById("playersLine");

        this.nameOverlay = document.getElementById("nameOverlay");
        this.nameXInput = document.getElementById("nameX");
        this.nameOInput = document.getElementById("nameO");
        this.btnStart = document.getElementById("btnStart");
        this.nameORow = document.getElementById("nameORow");
        this.difficultyRow = document.getElementById("difficultyRow");

        this.btnModeVsPlayer = document.getElementById("btnModeVsPlayer");
        this.btnModeVsAI = document.getElementById("btnModeVsAI");

        this.winnerPopup = document.getElementById("winnerPopup");
        this.winnerTextEl = document.getElementById("winnerText");
        this.winnerEmojiEl = document.getElementById("winnerEmoji");
        this.btnCloseWinner = document.getElementById("btnCloseWinner");

        this.btnNew = document.getElementById("btnNew");
        this.btnResetScores = document.getElementById("btnResetScores");
        this.soundToggle = document.getElementById("soundToggle");

        // Initialize audio context
        this.initAudio();
        
        this.initBoard();
        this.attachEvents();
        this.updateStatus(true);
        this.updateScores();
    }

    initAudio() {
        // Create AudioContext for sound effects
        this.audioContext = null;
        
        // Initialize on first user interaction
        const initContext = () => {
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
        };
        document.addEventListener('click', initContext, { once: true });
    }

    playSound(type) {
        if (!this.soundEnabled || !this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        switch(type) {
            case 'click':
                this.createClickSound(ctx, now);
                break;
            case 'win':
                this.createWinSound(ctx, now);
                break;
            case 'draw':
                this.createDrawSound(ctx, now);
                break;
            case 'button':
                this.createButtonSound(ctx, now);
                break;
        }
    }

    createClickSound(ctx, now) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.1);
        
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        
        osc.start(now);
        osc.stop(now + 0.1);
    }

    createWinSound(ctx, now) {
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C, E, G, C (major chord)
        
        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.frequency.setValueAtTime(freq, now + i * 0.1);
            gain.gain.setValueAtTime(0.2, now + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.3);
            
            osc.start(now + i * 0.1);
            osc.stop(now + i * 0.1 + 0.3);
        });
    }

    createDrawSound(ctx, now) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(200, now + 0.3);
        
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        
        osc.start(now);
        osc.stop(now + 0.3);
    }

    createButtonSound(ctx, now) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.frequency.setValueAtTime(600, now);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        
        osc.start(now);
        osc.stop(now + 0.05);
    }

    initBoard() {
        this.boardEl.innerHTML = "";
        this.boardEl.style.position = "relative";

        this.board.forEach((_, index) => {
            const cell = document.createElement("div");
            cell.classList.add("cell");
            cell.dataset.index = index;
            cell.addEventListener("click", () => this.handleCellClick(index));
            this.boardEl.appendChild(cell);
        });
    }

    attachEvents() {
        this.btnNew.addEventListener("click", () => {
            this.playSound('button');
            this.restartGame();
        });
        
        this.btnResetScores.addEventListener("click", () => {
            this.playSound('button');
            this.resetScores();
        });
        
        this.btnStart.addEventListener("click", () => this.handleStart());
        this.btnCloseWinner.addEventListener("click", () => {
            this.playSound('button');
            this.hideWinnerPopup();
        });
        
        this.nameOInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                this.handleStart();
            }
        });

        // Mode selection
        this.btnModeVsPlayer.addEventListener("click", () => this.selectMode("player"));
        this.btnModeVsAI.addEventListener("click", () => this.selectMode("ai"));

        // Difficulty selection
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.aiDifficulty = e.target.dataset.difficulty;
            });
        });

        // Sound toggle
        this.soundToggle.addEventListener('click', () => {
            this.soundEnabled = !this.soundEnabled;
            this.soundToggle.classList.toggle('muted', !this.soundEnabled);
            this.playSound('button');
        });
    }

    selectMode(mode) {
        this.gameMode = mode;
        this.playSound('button');
        
        document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
        if (mode === "player") {
            this.btnModeVsPlayer.classList.add('active');
            this.nameORow.classList.remove('hidden');
            this.difficultyRow.classList.add('hidden');
        } else {
            this.btnModeVsAI.classList.add('active');
            this.nameORow.classList.add('hidden');
            this.difficultyRow.classList.remove('hidden');
        }
    }

    handleStart() {
        const nameX = this.nameXInput.value.trim() !== "" 
            ? this.nameXInput.value.trim() 
            : "Player X";
        
        let nameO;
        if (this.gameMode === "ai") {
            nameO = "AI";
        } else {
            nameO = this.nameOInput.value.trim() !== ""
                ? this.nameOInput.value.trim()
                : "Player O";
        }

        this.playerNames = { X: nameX, O: nameO };
        this.playersLineEl.textContent = `${nameX} (X) vs ${nameO} (O)`;

        this.gameActive = true;
        this.currentPlayer = "X";
        this.tokenXEl.classList.add("active");
        this.tokenOEl.classList.remove("active");
        this.updateStatus(true);

        this.playSound('button');
        this.nameOverlay.classList.add("hidden");
    }

    handleCellClick(index) {
        if (!this.gameActive || this.board[index] !== "" || this.isAIThinking) {
            return;
        }

        this.btnNew.classList.remove("btn-attention");
        this.makeMove(index);
    }

    makeMove(index) {
        this.board[index] = this.currentPlayer;
        this.updateCellDisplay(index);
        this.playSound('click');

        if (this.checkWin()) {
            const winnerName = this.playerNames[this.currentPlayer];
            this.endGame(`${winnerName} wins!`);
            this.scores[this.currentPlayer]++;
            this.updateScores();
            this.highlightWinningCells();
            this.animateWinningLine();
            this.winnerCelebrate();
            this.playSound('win');
            this.btnNew.classList.add("btn-attention");
            return;
        }

        if (this.board.every((c) => c !== "")) {
            this.gameActive = false;
            this.statusEl.textContent = "It's a draw!";
            this.playSound('draw');
            this.showWinnerPopup("It's a Draw! 🤝", "🤝");
            this.btnNew.classList.add("btn-attention");
            return;
        }

        this.switchPlayer();
        this.updateStatus();

        // AI move
        if (this.gameMode === "ai" && this.currentPlayer === "O" && this.gameActive) {
            this.isAIThinking = true;
            this.statusEl.textContent = "AI is thinking...";
            
            setTimeout(() => {
                const aiMove = this.getAIMove();
                if (aiMove !== -1) {
                    this.makeMove(aiMove);
                }
                this.isAIThinking = false;
            }, 500);
        }
    }

    getAIMove() {
        const emptyIndices = this.board
            .map((val, idx) => val === "" ? idx : null)
            .filter(val => val !== null);

        if (emptyIndices.length === 0) return -1;

        if (this.aiDifficulty === "easy") {
            // Random move
            return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        } else if (this.aiDifficulty === "medium") {
            // 50% optimal, 50% random
            if (Math.random() < 0.5) {
                return this.minimax(this.board, "O").index;
            } else {
                return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
            }
        } else {
            // Hard - always optimal
            return this.minimax(this.board, "O").index;
        }
    }

    minimax(boardState, player) {
        const emptyIndices = boardState
            .map((val, idx) => val === "" ? idx : null)
            .filter(val => val !== null);

        // Check terminal states
        if (this.checkWinForBoard(boardState, "X")) {
            return { score: -10 };
        } else if (this.checkWinForBoard(boardState, "O")) {
            return { score: 10 };
        } else if (emptyIndices.length === 0) {
            return { score: 0 };
        }

        const moves = [];

        for (let i = 0; i < emptyIndices.length; i++) {
            const move = {};
            move.index = emptyIndices[i];

            boardState[emptyIndices[i]] = player;

            if (player === "O") {
                const result = this.minimax(boardState, "X");
                move.score = result.score;
            } else {
                const result = this.minimax(boardState, "O");
                move.score = result.score;
            }

            boardState[emptyIndices[i]] = "";
            moves.push(move);
        }

        let bestMove;
        if (player === "O") {
            let bestScore = -Infinity;
            for (let i = 0; i < moves.length; i++) {
                if (moves[i].score > bestScore) {
                    bestScore = moves[i].score;
                    bestMove = i;
                }
            }
        } else {
            let bestScore = Infinity;
            for (let i = 0; i < moves.length; i++) {
                if (moves[i].score < bestScore) {
                    bestScore = moves[i].score;
                    bestMove = i;
                }
            }
        }

        return moves[bestMove];
    }

    checkWinForBoard(boardState, player) {
        const winPatterns = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];

        return winPatterns.some(pattern => {
            const [a, b, c] = pattern;
            return boardState[a] === player && 
                   boardState[b] === player && 
                   boardState[c] === player;
        });
    }

    updateCellDisplay(index) {
        const cell = this.boardEl.querySelector(`[data-index="${index}"]`);
        cell.textContent = this.currentPlayer;
        cell.classList.add(this.currentPlayer.toLowerCase());
        cell.style.pointerEvents = "none";
    }

    switchPlayer() {
        this.currentPlayer = this.currentPlayer === "X" ? "O" : "X";
        this.tokenXEl.classList.toggle("active", this.currentPlayer === "X");
        this.tokenOEl.classList.toggle("active", this.currentPlayer === "O");
    }

    updateStatus(initial = false) {
        if (!this.gameActive) {
            this.statusEl.textContent = "Waiting for players…";
            this.statusEl.style.color = "#ffffff";
            return;
        }

        const name = this.playerNames[this.currentPlayer];
        this.statusEl.textContent = `${name}'s turn (${this.currentPlayer})`;
        this.statusEl.style.color =
            this.currentPlayer === "X" ? "#ffb3b3" : "#a7f3eb";

        if (!initial) {
            this.statusEl.classList.remove("status-bounce");
            void this.statusEl.offsetWidth;
            this.statusEl.classList.add("status-bounce");
        }
    }

    checkWin() {
        const winPatterns = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];

        for (const pattern of winPatterns) {
            const [a, b, c] = pattern;
            if (
                this.board[a] &&
                this.board[a] === this.board[b] &&
                this.board[a] === this.board[c]
            ) {
                this.winningLine = pattern;
                return true;
            }
        }
        return false;
    }

    highlightWinningCells() {
        if (!this.winningLine) return;
        this.winningLine.forEach((i) => {
            const cell = this.boardEl.querySelector(`[data-index="${i}"]`);
            if (cell) cell.classList.add("win");
        });
    }

    animateWinningLine() {
        if (!this.winningLine) return;

        const [start, middle, end] = this.winningLine;
        const cells = this.boardEl.children;
        const startRect = cells[start].getBoundingClientRect();
        const endRect = cells[end].getBoundingClientRect();
        const boardRect = this.boardEl.getBoundingClientRect();

        const centerStart = {
            x: startRect.left + startRect.width / 2 - boardRect.left,
            y: startRect.top + startRect.height / 2 - boardRect.top
        };
        const centerEnd = {
            x: endRect.left + endRect.width / 2 - boardRect.left,
            y: endRect.top + endRect.height / 2 - boardRect.top
        };

        const deltaX = centerEnd.x - centerStart.x;
        const deltaY = centerEnd.y - centerStart.y;
        const length = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

        const line = document.createElement("div");
        line.classList.add("winning-line");
        
        line.style.position = "absolute";
        line.style.left = `${centerStart.x}px`;
        line.style.top = `${centerStart.y}px`;
        line.style.width = `${length}px`;
        line.style.height = "6px";
        line.style.transform = `rotate(${angle}deg) scaleX(0)`;
        line.style.transformOrigin = "left center";

        this.boardEl.appendChild(line);

        setTimeout(() => {
            line.style.transform = `rotate(${angle}deg) scaleX(1)`;
        }, 100);
    }

    winnerCelebrate() {
        const winnerName = this.playerNames[this.currentPlayer];
        this.showWinnerPopup(`${winnerName} wins! 🎉`, "🎉");
    }

    showWinnerPopup(message, emoji = "🎉") {
        this.winnerTextEl.textContent = message;
        this.winnerEmojiEl.textContent = emoji;
        this.winnerPopup.classList.add("show");
    }

    hideWinnerPopup() {
        this.winnerPopup.classList.remove("show");
    }

    endGame(message) {
        this.gameActive = false;
        this.statusEl.textContent = message;
        this.statusEl.style.color = "#ffffff";
    }

    updateScores() {
        document.getElementById("scoreX").textContent = this.scores.X;
        document.getElementById("scoreO").textContent = this.scores.O;
    }

    restartGame() {
        this.board = Array(9).fill("");
        this.gameActive = true;
        this.currentPlayer = "X";
        this.winningLine = null;
        this.isAIThinking = false;

        this.boardEl.querySelectorAll(".cell").forEach((cell) => {
            cell.textContent = "";
            cell.className = "cell";
            cell.style.pointerEvents = "auto";
        });

        const oldLine = this.boardEl.querySelector(".winning-line");
        if (oldLine) oldLine.remove();

        this.tokenXEl.classList.add("active");
        this.tokenOEl.classList.remove("active");

        this.hideWinnerPopup();
        this.btnNew.classList.remove("btn-attention");
        this.updateStatus(true);
        this.showToast("New round started");
    }

    resetScores() {
        this.scores = { X: 0, O: 0 };
        this.updateScores();
        this.showToast("Scores reset");
    }

    showToast(msg) {
        this.toastEl.textContent = msg;
        this.toastEl.classList.add("show");
        clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            this.toastEl.classList.remove("show");
        }, 2000);
    }
}

window.addEventListener("DOMContentLoaded", () => {
    new TicTacToe();
});
