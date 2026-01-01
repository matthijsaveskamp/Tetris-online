class TetrisGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        this.linesElement = document.getElementById('lines');
        
        this.ROWS = 21;
        this.COLS = 12;
        this.BLOCK_SIZE = 24;
        
        this.board = [];
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.lines = 0;
        this.gameRunning = false;
        this.isPaused = false;
        this.gameLoop = null;
        
        this.tetrominoes = {
            I: {
                shape: [
                    [1, 1, 1, 1]
                ],
                color: '#00d4ff',
                gradient: ['#00d4ff', '#0099cc']
            },
            O: {
                shape: [
                    [1, 1],
                    [1, 1]
                ],
                color: '#ffd700',
                gradient: ['#ffd700', '#ffb300']
            },
            T: {
                shape: [
                    [0, 1, 0],
                    [1, 1, 1]
                ],
                color: '#b833ff',
                gradient: ['#b833ff', '#8a2be2']
            },
            S: {
                shape: [
                    [0, 1, 1],
                    [1, 1, 0]
                ],
                color: '#32ff32',
                gradient: ['#32ff32', '#228b22']
            },
            Z: {
                shape: [
                    [1, 1, 0],
                    [0, 1, 1]
                ],
                color: '#ff4444',
                gradient: ['#ff4444', '#cc0000']
            },
            J: {
                shape: [
                    [1, 0, 0],
                    [1, 1, 1]
                ],
                color: '#4169ff',
                gradient: ['#4169ff', '#0000cd']
            },
            L: {
                shape: [
                    [0, 0, 1],
                    [1, 1, 1]
                ],
                color: '#ff8c00',
                gradient: ['#ff8c00', '#ff4500']
            }
        };
        
        this.init();
        this.initAudio();
    }
    
    initAudio() {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.soundEnabled = true;
    }
    
    playSound(type) {
        if (!this.soundEnabled || !this.audioContext) return;
        
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        
        switch(type) {
            case 'rotate':
                this.playRotateSound();
                break;
            case 'land':
                this.playLandSound();
                break;
            case 'clearLine':
                this.playClearLineSound();
                break;
            case 'move':
                this.playMoveSound();
                break;
        }
    }
    
    playRotateSound() {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, this.audioContext.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.15);
    }
    
    playLandSound() {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0.15, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.2);
    }
    
    playClearLineSound() {
        const frequencies = [523, 659, 784, 1047];
        
        frequencies.forEach((freq, index) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);
            
            const startTime = this.audioContext.currentTime + (index * 0.05);
            const duration = 0.4;
            
            gainNode.gain.setValueAtTime(0, startTime);
            gainNode.gain.linearRampToValueAtTime(0.1, startTime + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
            
            oscillator.start(startTime);
            oscillator.stop(startTime + duration);
        });
    }
    
    playMoveSound() {
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(0.05, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.05);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.05);
    }
    
    init() {
        this.initializeBoard();
        this.setupEventListeners();
        this.updateDisplay();
        this.startBackgroundAnimation();
        this.initializeVisitorTracking();
    }
    
    async initializeVisitorTracking() {
        try {
            await this.registerVisit();
            
            setInterval(() => {
                this.registerVisit();
            }, 30000);
            
            setInterval(() => {
                this.updateVisitorStats();
            }, 10000);
        } catch (error) {
            console.log('Visitor tracking niet beschikbaar (lokale server vereist)');
            document.getElementById('onlineCount').textContent = '1';
            document.getElementById('totalVisits').textContent = '1';
        }
    }
    
    async registerVisit() {
        try {
            const response = await fetch('visitor-tracker.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.updateVisitorDisplay(data);
            }
        } catch (error) {
        }
    }
    
    async updateVisitorStats() {
        try {
            const response = await fetch('visitor-tracker.php');
            if (response.ok) {
                const data = await response.json();
                this.updateVisitorDisplay(data);
            }
        } catch (error) {
        }
    }
    
    updateVisitorDisplay(data) {
        document.getElementById('onlineCount').textContent = data.online_visitors || 0;
        document.getElementById('totalVisits').textContent = data.total_visits || 0;
    }
    
    initializeBoard() {
        this.board = [];
        for (let row = 0; row < this.ROWS; row++) {
            this.board[row] = [];
            for (let col = 0; col < this.COLS; col++) {
                this.board[row][col] = 0;
            }
        }
    }
    
    setupEventListeners() {
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetGame());
        document.getElementById('audioBtn').addEventListener('click', () => this.toggleAudio());
        document.getElementById('highscoreBtn').addEventListener('click', () => this.showHighscores());
        
        this.setupModalListeners();
        document.addEventListener('keydown', (e) => {
            if (!this.gameRunning || this.isPaused) return;
            
            e.preventDefault();
            
            switch(e.key.toLowerCase()) {
                case 'a':
                    this.movePiece(-1, 0);
                    break;
                case 'd':
                    this.movePiece(1, 0);
                    break;
                case ' ':
                    this.rotatePiece();
                    break;
                case 's':
                    this.movePiece(0, 1);
                    break;
            }
        });
        
        this.setupTouchControls();
    }
    
    setupTouchControls() {
        let touchStartX = 0;
        let touchStartY = 0;
        let touchStartTime = 0;
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (!this.gameRunning || this.isPaused) return;
            
            const touch = e.touches[0];
            touchStartX = touch.clientX;
            touchStartY = touch.clientY;
            touchStartTime = Date.now();
            
            this.highlightTouchZone(touch);
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (!this.gameRunning || this.isPaused) return;
            
            const touch = e.changedTouches[0];
            const touchEndX = touch.clientX;
            const touchEndY = touch.clientY;
            const touchDuration = Date.now() - touchStartTime;
            
            const deltaX = touchEndX - touchStartX;
            const deltaY = touchEndY - touchStartY;
            const canvasRect = this.canvas.getBoundingClientRect();
            const canvasWidth = canvasRect.width;
            const touchX = touchStartX - canvasRect.left;
            
            if (touchDuration < 300 && Math.abs(deltaX) < 30 && Math.abs(deltaY) < 30) {
                if (touchX < canvasWidth * 0.33) {
                    this.movePiece(-1, 0);
                } else if (touchX > canvasWidth * 0.66) {
                    this.movePiece(1, 0);
                } else {
                    this.rotatePiece();
                }
            } else if (Math.abs(deltaY) > Math.abs(deltaX) && deltaY > 50) {
                this.showSwipeEffect();
                this.hardDrop();
            } else if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 40) {
                if (deltaX > 0) {
                    this.showSwipeDirectionEffect('right');
                    this.movePiece(1, 0);
                } else {
                    this.showSwipeDirectionEffect('left');
                    this.movePiece(-1, 0);
                }
            }
            
            this.clearTouchZoneHighlight();
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
        });
    }
    
    highlightTouchZone(touch) {
        const canvasRect = this.canvas.getBoundingClientRect();
        const touchX = touch.clientX - canvasRect.left;
        const canvasWidth = canvasRect.width;
        
        document.querySelectorAll('.touch-zone').forEach(zone => {
            zone.style.background = 'rgba(255, 255, 255, 0.05)';
            zone.style.color = 'rgba(255, 255, 255, 0.3)';
        });
        
        if (touchX < canvasWidth * 0.33) {
            document.querySelector('.left-zone').style.background = 'rgba(255, 255, 255, 0.2)';
            document.querySelector('.left-zone').style.color = 'rgba(255, 255, 255, 0.8)';
        } else if (touchX > canvasWidth * 0.66) {
            document.querySelector('.right-zone').style.background = 'rgba(255, 255, 255, 0.2)';
            document.querySelector('.right-zone').style.color = 'rgba(255, 255, 255, 0.8)';
        } else {
            document.querySelector('.center-zone').style.background = 'rgba(255, 255, 255, 0.2)';
            document.querySelector('.center-zone').style.color = 'rgba(255, 255, 255, 0.8)';
        }
    }
    
    clearTouchZoneHighlight() {
        setTimeout(() => {
            document.querySelectorAll('.touch-zone').forEach(zone => {
                zone.style.background = 'rgba(255, 255, 255, 0.05)';
                zone.style.color = 'rgba(255, 255, 255, 0.3)';
            });
        }, 150);
    }
    
    showSwipeEffect() {
        document.querySelectorAll('.touch-zone').forEach(zone => {
            zone.style.background = 'rgba(255, 215, 0, 0.3)';
            zone.style.color = 'rgba(255, 215, 0, 0.9)';
        });
        
        setTimeout(() => {
            document.querySelectorAll('.touch-zone').forEach(zone => {
                zone.style.background = 'rgba(255, 255, 255, 0.05)';
                zone.style.color = 'rgba(255, 255, 255, 0.3)';
            });
        }, 200);
    }
    
    showSwipeDirectionEffect(direction) {
        document.querySelectorAll('.touch-zone').forEach(zone => {
            zone.style.background = 'rgba(255, 255, 255, 0.05)';
            zone.style.color = 'rgba(255, 255, 255, 0.3)';
        });
        
        if (direction === 'left') {
            document.querySelector('.left-zone').style.background = 'rgba(135, 206, 235, 0.4)';
            document.querySelector('.left-zone').style.color = 'rgba(135, 206, 235, 1)';
        } else if (direction === 'right') {
            document.querySelector('.right-zone').style.background = 'rgba(135, 206, 235, 0.4)';
            document.querySelector('.right-zone').style.color = 'rgba(135, 206, 235, 1)';
        }
        
        setTimeout(() => {
            document.querySelectorAll('.touch-zone').forEach(zone => {
                zone.style.background = 'rgba(255, 255, 255, 0.05)';
                zone.style.color = 'rgba(255, 255, 255, 0.3)';
            });
        }, 200);
    }
    
    setupModalListeners() {
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });
        
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        });
        document.getElementById('playAgainBtn').addEventListener('click', () => {
            document.getElementById('gameOverModal').style.display = 'none';
            this.resetGame();
            this.startGame();
        });
        
        document.getElementById('viewHighscoresBtn').addEventListener('click', () => {
            document.getElementById('gameOverModal').style.display = 'none';
            this.showHighscores();
        });
        
        document.getElementById('submitScore').addEventListener('click', () => {
            this.submitHighscore();
        });
        
        document.getElementById('playerName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.submitHighscore();
            }
        });
    }
    
    startGame() {
        this.gameRunning = true;
        this.isPaused = false;
        this.score = 0;
        this.lines = 0;
        this.initializeBoard();
        this.spawnNewPiece();
        this.updateDisplay();
        
        document.getElementById('startBtn').disabled = true;
        document.getElementById('pauseBtn').disabled = false;
        
        this.gameLoop = setInterval(() => {
            if (!this.isPaused) {
                this.update();
            }
        }, 500); 
        
        this.startBackgroundAnimation();
    }
    
    togglePause() {
        this.isPaused = !this.isPaused;
        document.getElementById('pauseBtn').textContent = this.isPaused ? 'Resume' : 'Pause';
    }
    
    toggleAudio() {
        this.soundEnabled = !this.soundEnabled;
        const audioBtn = document.getElementById('audioBtn');
        
        if (this.soundEnabled) {
            audioBtn.textContent = '🔊 Geluid aan';
            audioBtn.classList.remove('muted');
            this.playSound('rotate');
        } else {
            audioBtn.textContent = '🔇 Geluid uit';
            audioBtn.classList.add('muted');
        }
    }
    
    startBackgroundAnimation() {
        let lastTime = 0;
        const targetFPS = 30;
        const interval = 1000 / targetFPS;
        
        const animate = (currentTime) => {
            if (currentTime - lastTime >= interval) {
                this.draw();
                lastTime = currentTime;
            }
            this.backgroundAnimationId = requestAnimationFrame(animate);
        };
        animate();
    }
    
    stopBackgroundAnimation() {
        if (this.backgroundAnimationId) {
            cancelAnimationFrame(this.backgroundAnimationId);
        }
    }
    
    resetGame() {
        this.gameRunning = false;
        this.isPaused = false;
        clearInterval(this.gameLoop);
        this.stopBackgroundAnimation();
        
        this.score = 0;
        this.lines = 0;
        this.initializeBoard();
        this.currentPiece = null;
        this.nextPiece = null;
        
        if (this.nextCtx) {
            this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        }
        
        document.getElementById('startBtn').disabled = false;
        document.getElementById('pauseBtn').disabled = true;
        document.getElementById('pauseBtn').textContent = 'Pause';
        
        this.updateDisplay();
        this.draw();
    }
    
    spawnNewPiece() {
        if (this.nextPiece) {
            this.currentPiece = {
                shape: JSON.parse(JSON.stringify(this.nextPiece.shape)),
                color: this.nextPiece.color,
                gradient: this.nextPiece.gradient,
                x: Math.floor(this.COLS / 2) - Math.floor(this.nextPiece.shape[0].length / 2),
                y: 0
            };
        } else {
            const types = Object.keys(this.tetrominoes);
            const randomType = types[Math.floor(Math.random() * types.length)];
            const tetromino = this.tetrominoes[randomType];
            
            this.currentPiece = {
                shape: JSON.parse(JSON.stringify(tetromino.shape)),
                color: tetromino.color,
                gradient: tetromino.gradient,
                x: Math.floor(this.COLS / 2) - Math.floor(tetromino.shape[0].length / 2),
                y: 0
            };
        }
        
        const types = Object.keys(this.tetrominoes);
        const randomType = types[Math.floor(Math.random() * types.length)];
        const tetromino = this.tetrominoes[randomType];
        
        this.nextPiece = {
            shape: JSON.parse(JSON.stringify(tetromino.shape)),
            color: tetromino.color,
            gradient: tetromino.gradient
        };
        
        this.drawNextPiece();
        
        if (this.checkCollision(this.currentPiece, 0, 0)) {
            this.gameOver();
        }
    }
    
    update() {
        if (!this.movePiece(0, 1)) {
            this.playSound('land');
            this.placePiece();
            this.clearLines();
            this.spawnNewPiece();
        }
        this.draw();
    }
    
    movePiece(dx, dy) {
        if (!this.currentPiece) return false;
        
        if (!this.checkCollision(this.currentPiece, dx, dy)) {
            this.currentPiece.x += dx;
            this.currentPiece.y += dy;
            
            if (dx !== 0) {
                this.playSound('move');
            }
            
            this.draw();
            return true;
        }
        return false;
    }
    
    hardDrop() {
        if (!this.currentPiece) return;
        
        while (!this.checkCollision(this.currentPiece, 0, 1)) {
            this.currentPiece.y++;
        }
        
        this.playSound('land');
        this.placePiece();
        this.clearLines();
        this.spawnNewPiece();
        this.draw();
    }
    
    rotatePiece() {
        if (!this.currentPiece) return;
        
        const rotated = this.rotateMatrix(this.currentPiece.shape);
        const originalShape = this.currentPiece.shape;
        
        this.currentPiece.shape = rotated;
        
        if (this.checkCollision(this.currentPiece, 0, 0)) {
            const kicks = [[-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]];
            let rotationValid = false;
            
            for (let kick of kicks) {
                if (!this.checkCollision(this.currentPiece, kick[0], kick[1])) {
                    this.currentPiece.x += kick[0];
                    this.currentPiece.y += kick[1];
                    rotationValid = true;
                    break;
                }
            }
            
            if (!rotationValid) {
                this.currentPiece.shape = originalShape; 
            } else {
                this.playSound('rotate');
            }
        } else {
            this.playSound('rotate');
        }
        
        this.draw();
    }
    
    rotateMatrix(matrix) {
        const rows = matrix.length;
        const cols = matrix[0].length;
        const rotated = [];
        
        for (let col = 0; col < cols; col++) {
            rotated[col] = [];
            for (let row = rows - 1; row >= 0; row--) {
                rotated[col][rows - 1 - row] = matrix[row][col];
            }
        }
        
        return rotated;
    }
    
    checkCollision(piece, dx, dy) {
        const newX = piece.x + dx;
        const newY = piece.y + dy;
        
        for (let row = 0; row < piece.shape.length; row++) {
            for (let col = 0; col < piece.shape[row].length; col++) {
                if (piece.shape[row][col]) {
                    const boardX = newX + col;
                    const boardY = newY + row;
                    
                    if (boardX < 0 || boardX >= this.COLS || boardY >= this.ROWS) {
                        return true;
                    }
                    
                    if (boardY >= 0 && this.board[boardY][boardX]) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }
    
    placePiece() {
        if (!this.currentPiece) return;
        
        for (let row = 0; row < this.currentPiece.shape.length; row++) {
            for (let col = 0; col < this.currentPiece.shape[row].length; col++) {
                if (this.currentPiece.shape[row][col]) {
                    const boardX = this.currentPiece.x + col;
                    const boardY = this.currentPiece.y + row;
                    
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = {
                            color: this.currentPiece.color,
                            gradient: this.currentPiece.gradient
                        };
                    }
                }
            }
        }
    }
    
    clearLines() {
        let linesCleared = 0;
        
        for (let row = this.ROWS - 1; row >= 0; row--) {
            if (this.board[row].every(cell => cell !== 0)) {
                this.board.splice(row, 1);
                this.board.unshift(new Array(this.COLS).fill(0));
                linesCleared++;
                row++; 
            }
        }
        
        if (linesCleared > 0) {
            this.lines += linesCleared;
            
            if (linesCleared === 1) {
                this.score += 100;
            } else {
                this.score += 100 + ((linesCleared - 1) * 200);
            }
            
            this.playSound('clearLine');
            this.animateScoreBoard(linesCleared);
            
            this.updateDisplay();
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        clearInterval(this.gameLoop);
        
        document.getElementById('startBtn').disabled = false;
        document.getElementById('pauseBtn').disabled = true;
        document.getElementById('pauseBtn').textContent = 'Pause';
        
        setTimeout(() => {
            this.showGameOverModal();
        }, 100);
    }
    
    showGameOverModal() {
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalLines').textContent = this.lines;
        
        document.getElementById('nameInputSection').style.display = 'none';
        document.getElementById('gameOverMessage').innerHTML = '';
        
        this.checkHighscoreQualification();
        this.checkHighscoreQualification();
        
        document.getElementById('gameOverModal').style.display = 'block';
    }
    
    async checkHighscoreQualification() {
        try {
            const response = await fetch('highscores.php');
            if (response.ok) {
                const data = await response.json();
                if (data.success && data.highscores) {
                    const highscores = data.highscores;
                    const qualifies = highscores.length < 5 || this.score > Math.min(...highscores.map(hs => hs.score));
                    
                    if (qualifies) {
                        document.getElementById('nameInputSection').style.display = 'block';
                        document.getElementById('playerName').focus();
                    } else {
                        const minScore = highscores.length > 0 ? Math.min(...highscores.map(hs => hs.score)) : 0;
                        document.getElementById('gameOverMessage').innerHTML = 
                            `<p style="color: #87ceeb;">Goede poging! Je hebt ${minScore + 1} punten nodig voor de top 5.</p>`;
                    }
                }
            }
        } catch (error) {
            if (this.score > 0) {
                document.getElementById('nameInputSection').style.display = 'block';
                document.getElementById('playerName').focus();
            }
        }
    }
    
    draw() {
        this.drawAnimatedRainbowBackground();
        
        this.drawSparklePattern();
        
        this.drawAnimatedCenterText();
        
        this.drawGrid();
        
        this.drawBoard();
        
        if (this.currentPiece) {
            this.drawPiece(this.currentPiece);
        }
    }
    
    async submitHighscore() {
        const playerName = document.getElementById('playerName').value.trim() || 'Anoniem';
        
        try {
            const response = await fetch('highscores.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    player_name: playerName,
                    score: this.score,
                    lines: this.lines
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    if (data.qualified) {
                        document.getElementById('gameOverMessage').innerHTML = 
                            `<p style="color: #4caf50;">${data.message}</p>`;
                    } else {
                        document.getElementById('gameOverMessage').innerHTML = 
                            `<p style="color: #87ceeb;">${data.message}</p>`;
                    }
                    document.getElementById('nameInputSection').style.display = 'none';
                } else {
                    alert('Er ging iets mis bij het opslaan van je score: ' + data.error);
                }
            }
        } catch (error) {
            alert('Kon score niet opslaan. Controleer je internetverbinding.');
        }
    }
    
    async showHighscores() {
        document.getElementById('highscoreList').innerHTML = '<div class="loading">Laden...</div>';
        document.getElementById('highscoreModal').style.display = 'block';
        
        try {
            const response = await fetch('highscores.php');
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    this.displayHighscores(data.highscores);
                } else {
                    document.getElementById('highscoreList').innerHTML = 
                        '<div class="loading">Fout bij laden: ' + data.error + '</div>';
                }
            }
        } catch (error) {
            document.getElementById('highscoreList').innerHTML = 
                '<div class="loading">Kon highscores niet laden. Controleer je internetverbinding.</div>';
        }
    }
    
    displayHighscores(highscores) {
        const container = document.getElementById('highscoreList');
        
        if (highscores.length === 0) {
            container.innerHTML = '<div class="loading">Nog geen scores! Speel een spel om de eerste te zijn!</div>';
            return;
        }
        
        let html = '';
        highscores.forEach((score, index) => {
            const rank = index + 1;
            const rankClass = `rank-${rank <= 3 ? rank : 'other'}`;
            const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}.`;
            
            html += `
                <div class="highscore-item ${rankClass}">
                    <div class="rank-number">${medal}</div>
                    <div class="player-info">
                        <div class="player-name">${score.player_name}</div>
                        <div class="score-info">${score.score} punten • ${score.lines_cleared} lijnen</div>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }
    
    drawBoard() {
        for (let row = 0; row < this.ROWS; row++) {
            for (let col = 0; col < this.COLS; col++) {
                if (this.board[row][col]) {
                    this.drawBlock(col * this.BLOCK_SIZE, row * this.BLOCK_SIZE, this.board[row][col]);
                }
            }
        }
    }
    
    drawBlock(x, y, colorInfo) {
        let fillStyle;
        if (typeof colorInfo === 'object' && colorInfo.gradient) {
            const gradient = this.ctx.createLinearGradient(x, y, x + this.BLOCK_SIZE, y + this.BLOCK_SIZE);
            gradient.addColorStop(0, colorInfo.gradient[0]);
            gradient.addColorStop(1, colorInfo.gradient[1]);
            fillStyle = gradient;
        } else if (typeof colorInfo === 'string') {
            fillStyle = colorInfo;
        } else {
            fillStyle = '#666';
        }
        
        const bevelSize = 5;
        const centerSize = this.BLOCK_SIZE - (bevelSize * 2);
        this.ctx.fillStyle = fillStyle;
        this.ctx.beginPath();
        
        this.ctx.moveTo(x + bevelSize, y);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize, y);
        this.ctx.lineTo(x + this.BLOCK_SIZE, y + bevelSize);
        this.ctx.lineTo(x + this.BLOCK_SIZE, y + this.BLOCK_SIZE - bevelSize);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize, y + this.BLOCK_SIZE);
        this.ctx.lineTo(x + bevelSize, y + this.BLOCK_SIZE);
        this.ctx.lineTo(x, y + this.BLOCK_SIZE - bevelSize);
        this.ctx.lineTo(x, y + bevelSize);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.beginPath();
        this.ctx.moveTo(x + bevelSize, y);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize, y);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize - 2, y + 3);
        this.ctx.lineTo(x + bevelSize + 2, y + 3);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.moveTo(x, y + bevelSize);
        this.ctx.lineTo(x + bevelSize, y);
        this.ctx.lineTo(x + bevelSize - 1, y + bevelSize + 1);
        this.ctx.lineTo(x + 3, y + bevelSize + 2);
        this.ctx.lineTo(x + 3, y + this.BLOCK_SIZE - bevelSize - 2);
        this.ctx.lineTo(x, y + this.BLOCK_SIZE - bevelSize);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        
        this.ctx.beginPath();
        this.ctx.moveTo(x + bevelSize, y + this.BLOCK_SIZE);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize, y + this.BLOCK_SIZE);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize - 2, y + this.BLOCK_SIZE - 3);
        this.ctx.lineTo(x + bevelSize + 2, y + this.BLOCK_SIZE - 3);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.moveTo(x + this.BLOCK_SIZE, y + bevelSize);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize, y);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize + 1, y + bevelSize - 1);
        this.ctx.lineTo(x + this.BLOCK_SIZE - 3, y + bevelSize - 2);
        this.ctx.lineTo(x + this.BLOCK_SIZE - 3, y + this.BLOCK_SIZE - bevelSize + 2);
        this.ctx.lineTo(x + this.BLOCK_SIZE, y + this.BLOCK_SIZE - bevelSize);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(x + bevelSize, y);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize, y);
        this.ctx.lineTo(x + this.BLOCK_SIZE, y + bevelSize);
        this.ctx.lineTo(x + this.BLOCK_SIZE, y + this.BLOCK_SIZE - bevelSize);
        this.ctx.lineTo(x + this.BLOCK_SIZE - bevelSize, y + this.BLOCK_SIZE);
        this.ctx.lineTo(x + bevelSize, y + this.BLOCK_SIZE);
        this.ctx.lineTo(x, y + this.BLOCK_SIZE - bevelSize);
        this.ctx.lineTo(x, y + bevelSize);
        this.ctx.closePath();
        this.ctx.stroke();
    }
    
    drawPiece(piece) {
        for (let row = 0; row < piece.shape.length; row++) {
            for (let col = 0; col < piece.shape[row].length; col++) {
                if (piece.shape[row][col]) {
                    const x = (piece.x + col) * this.BLOCK_SIZE;
                    const y = (piece.y + row) * this.BLOCK_SIZE;
                    
                    this.drawBlock(x, y, {
                        color: piece.color,
                        gradient: piece.gradient
                    });
                }
            }
        }
    }
    
    drawNextPiece() {
        if (!this.nextPiece) return;
        
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        const previewBlockSize = 16;
        const shape = this.nextPiece.shape;
        
        const pieceWidth = shape[0].length * previewBlockSize;
        const pieceHeight = shape.length * previewBlockSize;
        const offsetX = (this.nextCanvas.width - pieceWidth) / 2;
        const offsetY = (this.nextCanvas.height - pieceHeight) / 2;
        
        for (let row = 0; row < shape.length; row++) {
            for (let col = 0; col < shape[row].length; col++) {
                if (shape[row][col]) {
                    const x = offsetX + col * previewBlockSize;
                    const y = offsetY + row * previewBlockSize;
                    
                    const gradient = this.nextCtx.createLinearGradient(x, y, x + previewBlockSize, y + previewBlockSize);
                    gradient.addColorStop(0, this.nextPiece.gradient[0]);
                    gradient.addColorStop(1, this.nextPiece.gradient[1]);
                    
                    this.nextCtx.fillStyle = gradient;
                    this.nextCtx.fillRect(x + 1, y + 1, previewBlockSize - 2, previewBlockSize - 2);
                    
                    this.nextCtx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                    this.nextCtx.lineWidth = 1;
                    this.nextCtx.strokeRect(x + 1, y + 1, previewBlockSize - 2, previewBlockSize - 2);
                }
            }
        }
    }
    
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        this.ctx.lineWidth = 1;
        
        for (let col = 0; col <= this.COLS; col++) {
            this.ctx.beginPath();
            this.ctx.moveTo(col * this.BLOCK_SIZE, 0);
            this.ctx.lineTo(col * this.BLOCK_SIZE, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let row = 0; row <= this.ROWS; row++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, row * this.BLOCK_SIZE);
            this.ctx.lineTo(this.canvas.width, row * this.BLOCK_SIZE);
            this.ctx.stroke();
        }
    }
    
    drawAnimatedRainbowBackground() {
        const time = Date.now() * 0.001; 
        
        const gradient1 = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
        
        const hueOffset1 = (time * 15) % 360; 
        
        gradient1.addColorStop(0, `hsla(${(hueOffset1) % 360}, 60%, 20%, 0.6)`);
        gradient1.addColorStop(0.33, `hsla(${(hueOffset1 + 120) % 360}, 60%, 25%, 0.5)`);
        gradient1.addColorStop(0.66, `hsla(${(hueOffset1 + 240) % 360}, 60%, 20%, 0.6)`);
        gradient1.addColorStop(1, `hsla(${(hueOffset1 + 360) % 360}, 60%, 25%, 0.5)`);
        
        this.ctx.fillStyle = gradient1;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawAnimatedWaves(time);
    }
    
    drawAnimatedWaves(time) {
        this.ctx.save();
        
        for (let wave = 0; wave < 2; wave++) {
            const amplitude = 20 + wave * 10;
            const frequency = 0.02 + wave * 0.01;
            const speed = 0.5 + wave * 0.3;
            const hue = (time * 60 + wave * 120) % 360;
            
            this.ctx.strokeStyle = `hsla(${hue}, 80%, 50%, ${0.2 - wave * 0.05})`;
            this.ctx.lineWidth = 2 + wave;
            this.ctx.beginPath();
            
            for (let x = 0; x <= this.canvas.width; x += 4) {
                const y = this.canvas.height / 2 + 
                    Math.sin((x * frequency) + (time * speed)) * amplitude +
                    Math.sin((x * frequency * 2) + (time * speed * 1.5)) * amplitude * 0.5;
                
                if (x === 0) {
                    this.ctx.moveTo(x, y);
                } else {
                    this.ctx.lineTo(x, y);
                }
            }
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    }
    
    drawSparklePattern() {
        const time = Date.now() * 0.002;
        
        for (let i = 0; i < 15; i++) {
            const x = (i * 47) % this.canvas.width;
            const y = (i * 73) % this.canvas.height;
            const sparkleTime = time + i * 0.1;
            const intensity = (Math.sin(sparkleTime) + 1) / 2;
            const hue = (time * 100 + i * 7) % 360;
            
            if (intensity > 0.7) {
                this.ctx.fillStyle = `hsla(${hue}, 90%, 80%, ${intensity * 0.3})`;
                this.ctx.beginPath();
                this.ctx.arc(x, y, 1 + intensity, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.fillStyle = `hsla(${hue}, 70%, 60%, ${intensity * 0.1})`;
                this.ctx.beginPath();
                this.ctx.arc(x, y, 3 + intensity * 2, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    }
    
    drawAnimatedCenterText() {
        const time = Date.now() * 0.001;
        
        this.ctx.save();
        
        this.ctx.font = 'bold 24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        this.ctx.filter = 'blur(2px)';
        
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const text = 'matthijs 2025';
        
        const letters = text.split('');
        const letterSpacing = 14;
        const totalWidth = letters.length * letterSpacing;
        const startX = centerX - totalWidth / 2;
        
        letters.forEach((letter, index) => {
            const waveOffset = Math.sin(time * 2 + index * 0.3) * 15;
            const verticalWave = Math.sin(time * 1.5 + index * 0.4) * 8;
            
            const hue = (time * 80 + index * 30) % 360;
            
            const x = startX + index * letterSpacing + waveOffset;
            const y = centerY + verticalWave;
            
            const letterGradient = this.ctx.createLinearGradient(x - 10, y - 10, x + 10, y + 10);
            letterGradient.addColorStop(0, `hsla(${hue}, 90%, 70%, 0.8)`);
            letterGradient.addColorStop(0.5, `hsla(${(hue + 60) % 360}, 85%, 60%, 0.7)`);
            letterGradient.addColorStop(1, `hsla(${(hue + 120) % 360}, 80%, 50%, 0.6)`);
            
            this.ctx.fillStyle = letterGradient;
            this.ctx.fillText(letter, x, y);
            
            this.ctx.fillStyle = `hsla(${hue}, 70%, 60%, 0.1)`;
            this.ctx.fillText(letter, x, y);
        });
        
        
        const auraRadius = 60 + Math.sin(time * 3) * 20;
        const auraGradient = this.ctx.createRadialGradient(
            centerX, centerY, 0,
            centerX, centerY, auraRadius
        );
        auraGradient.addColorStop(0, `hsla(${(time * 100) % 360}, 70%, 50%, 0.1)`);
        auraGradient.addColorStop(0.7, `hsla(${(time * 100 + 180) % 360}, 60%, 40%, 0.05)`);
        auraGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        this.ctx.fillStyle = auraGradient;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, auraRadius, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.restore();
    }
    
    updateDisplay() {
        this.scoreElement.textContent = this.score;
        this.linesElement.textContent = this.lines;
    }
    
    animateScoreBoard(linesCleared) {
        const scoreElement = document.querySelector('.score');
        const linesElement = document.querySelector('.lines');
        
        scoreElement.classList.remove('score-flash');
        linesElement.classList.remove('lines-flash');
        
        scoreElement.offsetHeight;
        linesElement.offsetHeight;
        
        scoreElement.classList.add('score-flash');
        linesElement.classList.add('lines-flash');
        
        setTimeout(() => {
            scoreElement.classList.remove('score-flash');
            linesElement.classList.remove('lines-flash');
        }, 800);
        
        this.createFloatingScore(linesCleared);
    }
    
    createFloatingScore(linesCleared) {
        const canvas = this.canvas;
        const rect = canvas.getBoundingClientRect();
        
        let points;
        if (linesCleared === 1) {
            points = 100;
        } else {
            points = 100 + ((linesCleared - 1) * 200);
        }
        
        const floatingText = document.createElement('div');
        floatingText.style.position = 'absolute';
        floatingText.style.left = (rect.left + rect.width / 2) + 'px';
        floatingText.style.top = (rect.top + rect.height / 2) + 'px';
        floatingText.style.transform = 'translate(-50%, -50%)';
        floatingText.style.color = '#ffd700';
        floatingText.style.fontSize = '1.5rem';
        floatingText.style.fontWeight = 'bold';
        floatingText.style.textShadow = '0 0 10px rgba(255, 215, 0, 0.8)';
        floatingText.style.pointerEvents = 'none';
        floatingText.style.zIndex = '1000';
        floatingText.textContent = `+${points}`;
        
        document.body.appendChild(floatingText);
        
        let startTime = null;
        const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = elapsed / 1500; 
            
            if (progress < 1) {
                const y = rect.top + rect.height / 2 - (progress * 100);
                const opacity = 1 - progress;
                const scale = 1 + (progress * 0.5);
                
                floatingText.style.top = y + 'px';
                floatingText.style.opacity = opacity;
                floatingText.style.transform = `translate(-50%, -50%) scale(${scale})`;
                
                requestAnimationFrame(animate);
            } else {
                document.body.removeChild(floatingText);
            }
        };
        
        requestAnimationFrame(animate);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const game = new TetrisGame();
});