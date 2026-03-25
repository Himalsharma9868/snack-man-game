let upPressed    = false;
let downPressed  = false;
let leftPressed  = false;
let rightPressed = false;

let gameStarted   = false;
let gameRunning   = false;
let isInvincible  = false;
let enemiesFrozen = false;
let freezeTimer   = null;

let score        = 0;
let currentLevel = 1;
let lives        = 3;

let moveInterval   = null;
let enemyData      = [];
let enemyIntervals = [];

let fruitElement       = null;
let fruitRow           = -1;
let fruitCol           = -1;
let fruitActive        = false;
let fruitSpawnTimeout  = null;
let fruitRemoveTimeout = null;

let playerRow = 0;
let playerCol = 0;

const main            = document.querySelector('#main');
const startDiv        = document.getElementById('startDiv');
const startBtn        = document.getElementById('startBtn');
const gameOverDiv     = document.getElementById('gameOverDiv');
const gameOverTitle   = document.getElementById('gameOverTitle');
const gameOverMsg     = document.getElementById('gameOverMsg');
const restartBtn      = document.getElementById('restartBtn');
const scoreDisplay    = document.getElementById('scoreDisplay');
const levelNum        = document.getElementById('levelNum');
const leaderboardList = document.getElementById('leaderboardList');

let maze = [];

const MAZE_LEVEL_1 = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 2, 0, 1, 0, 0, 0, 0, 3, 1],
    [1, 0, 0, 0, 0, 0, 0, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 0, 4, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 1, 1, 1],
    [1, 0, 0, 1, 0, 3, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 1, 0, 1],
    [1, 3, 1, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];

function generateRandomMaze() {
    let grid = [];
    for (let r = 0; r < 10; r++) {
        grid.push(new Array(10).fill(1));
    }

    function carve(r, c) {
        let directions = [[-2, 0], [2, 0], [0, -2], [0, 2]];
        directions.sort(() => Math.random() - 0.5);
        for (let [dr, dc] of directions) {
            let nr = r + dr;
            let nc = c + dc;
            if (nr > 0 && nr < 9 && nc > 0 && nc < 9 && grid[nr][nc] === 1) {
                grid[r + dr / 2][c + dc / 2] = 0;
                grid[nr][nc] = 0;
                carve(nr, nc);
            }
        }
    }

    grid[1][1] = 0;
    carve(1, 1);
    grid[1][1] = 2;

    let openCells = [];
    for (let r = 1; r < 9; r++) {
        for (let c = 1; c < 9; c++) {
            if (grid[r][c] === 0) openCells.push([r, c]);
        }
    }
    openCells.sort(() => Math.random() - 0.5);

    let enemyCount = Math.min(currentLevel, openCells.length - 2);
    for (let i = 0; i < enemyCount; i++) {
        grid[openCells[i][0]][openCells[i][1]] = 3;
    }

    if (openCells.length > enemyCount + 1) {
        grid[openCells[enemyCount][0]][openCells[enemyCount][1]] = 4;
    }

    return grid;
}

function getMazeForLevel() {
    if (currentLevel === 1) {
        return MAZE_LEVEL_1.map(function(row) { return row.slice(); });
    }
    return generateRandomMaze();
}

function buildMaze() {
    main.innerHTML = '';
    enemyData = [];

    for (let row = 0; row < maze.length; row++) {
        for (let col = 0; col < maze[row].length; col++) {
            let cell  = maze[row][col];
            let block = document.createElement('div');
            block.classList.add('block');
            block.dataset.row = row;
            block.dataset.col = col;

            if (cell === 1) {
                block.classList.add('wall');
            } else if (cell === 2) {
                block.id = 'player';
                let mouth = document.createElement('div');
                mouth.classList.add('mouth');
                block.appendChild(mouth);
            } else if (cell === 3) {
                block.classList.add('point');
                block.style.height = '1vh';
                block.style.width  = '1vh';
            } else if (cell === 4) {
                block.classList.add('freezePellet');
            } else if (cell === 0) {
                block.classList.add('point');
                block.style.height = '1vh';
                block.style.width  = '1vh';
            }

            main.appendChild(block);
        }
    }
}

function renderLives() {
    let livesList = document.getElementById('livesList');
    livesList.innerHTML = '';
    for (let i = 0; i < lives; i++) {
        let li = document.createElement('li');
        livesList.appendChild(li);
    }
}

function updateScore(amount) {
    score += amount;
    scoreDisplay.textContent = score;
}

function getLeaderboard() {
    let data = localStorage.getItem('snackManScores');
    if (!data) return [];
    return JSON.parse(data);
}

function saveToLeaderboard(name, sc) {
    let scores = getLeaderboard();
    scores.push({ name: name, score: sc });
    scores.sort(function(a, b) { return b.score - a.score; });
    scores = scores.slice(0, 5);
    localStorage.setItem('snackManScores', JSON.stringify(scores));
    renderLeaderboard();
}

function renderLeaderboard() {
    let scores = getLeaderboard();
    leaderboardList.innerHTML = '';
    if (scores.length === 0) {
        let li = document.createElement('li');
        li.textContent = 'No scores yet!';
        leaderboardList.appendChild(li);
        return;
    }
    for (let i = 0; i < scores.length; i++) {
        let li = document.createElement('li');
        li.textContent = scores[i].name + ' ... ' + scores[i].score;
        leaderboardList.appendChild(li);
    }
}

function findPlayerPosition() {
    for (let r = 0; r < maze.length; r++) {
        for (let c = 0; c < maze[r].length; c++) {
            if (maze[r][c] === 2) {
                playerRow = r;
                playerCol = c;
                maze[r][c] = 5;
                return;
            }
        }
    }
}

function getBlock(row, col) {
    return main.querySelector('[data-row="' + row + '"][data-col="' + col + '"]');
}

function movePlayer() {
    if (!gameRunning || isInvincible) return;

    let newRow     = playerRow;
    let newCol     = playerCol;
    let mouthClass = 'right';

    if (upPressed)         { newRow--; mouthClass = 'up'; }
    else if (downPressed)  { newRow++; mouthClass = 'down'; }
    else if (leftPressed)  { newCol--; mouthClass = 'left'; }
    else if (rightPressed) { newCol++; mouthClass = 'right'; }
    else { return; }

    if (newRow < 0 || newRow >= 10 || newCol < 0 || newCol >= 10 || maze[newRow][newCol] === 1) {
        let pEl = document.getElementById('player');
        if (pEl) {
            let m = pEl.querySelector('.mouth');
            if (m) m.className = 'mouth ' + mouthClass;
        }
        return;
    }

    let hadPoint  = (maze[newRow][newCol] === 0);
    let hadFreeze = (maze[newRow][newCol] === 4);

    maze[playerRow][playerCol] = 5;
    maze[newRow][newCol]       = 5;

    let oldBlock = getBlock(playerRow, playerCol);
    let newBlock = getBlock(newRow, newCol);
    if (!oldBlock || !newBlock) return;

    oldBlock.id        = '';
    oldBlock.className = 'block';
    oldBlock.innerHTML = '';
    oldBlock.style.height = '';
    oldBlock.style.width  = '';

    newBlock.id        = 'player';
    newBlock.className = 'block';
    newBlock.innerHTML = '';
    newBlock.style.height = '';
    newBlock.style.width  = '';

    let mouth = document.createElement('div');
    mouth.className = 'mouth ' + mouthClass;
    newBlock.appendChild(mouth);

    playerRow = newRow;
    playerCol = newCol;

    if (hadPoint) {
        updateScore(10);
        checkAllPointsCollected();
    }

    if (hadFreeze) {
        activateFreeze();
        checkAllPointsCollected();
    }

    if (fruitActive && playerRow === fruitRow && playerCol === fruitCol) {
        collectBonusFruit();
    }

    checkPlayerEnemyCollision();
}

function activateFreeze() {
    enemiesFrozen = true;

    for (let en of enemyData) {
        if (en.element) en.element.classList.add('frozen');
    }

    if (freezeTimer) clearTimeout(freezeTimer);

    freezeTimer = setTimeout(function() {
        enemiesFrozen = false;
        for (let en of enemyData) {
            if (en.element) en.element.classList.remove('frozen');
        }
    }, 5000);
}

function checkAllPointsCollected() {
    for (let r = 0; r < maze.length; r++) {
        for (let c = 0; c < maze[r].length; c++) {
            if (maze[r][c] === 0 || maze[r][c] === 4) return;
        }
    }
    levelComplete();
}

function levelComplete() {
    gameRunning = false;
    clearAllIntervals();
    clearFruitTimers();
    if (freezeTimer) { clearTimeout(freezeTimer); freezeTimer = null; }

    currentLevel++;
    levelNum.textContent = currentLevel;

    gameOverTitle.textContent = 'Level ' + (currentLevel - 1) + ' Done!';
    gameOverMsg.textContent   = 'Get ready for Level ' + currentLevel;
    restartBtn.textContent    = 'Next Level';
    gameOverDiv.style.display = 'flex';
}

const FRUIT_TYPES = [
    { emoji: '🍒', points: 100 },
    { emoji: '🍓', points: 150 },
    { emoji: '🍊', points: 200 },
    { emoji: '🍋', points: 250 },
    { emoji: '🍇', points: 300 },
];

function spawnBonusFruit() {
    if (!gameRunning) return;

    let openCells = [];
    for (let r = 1; r < 9; r++) {
        for (let c = 1; c < 9; c++) {
            if ((maze[r][c] === 0 || maze[r][c] === 5) && !(r === playerRow && c === playerCol)) {
                openCells.push([r, c]);
            }
        }
    }

    if (openCells.length === 0) {
        scheduleFruitSpawn();
        return;
    }

    openCells.sort(() => Math.random() - 0.5);
    let fr = openCells[0][0];
    let fc = openCells[0][1];

    let fruitType = FRUIT_TYPES[Math.min(currentLevel - 1, FRUIT_TYPES.length - 1)];

    fruitElement = document.createElement('div');
    fruitElement.classList.add('bonusFruit');
    fruitElement.textContent    = fruitType.emoji;
    fruitElement.style.top      = (fr * 10) + '%';
    fruitElement.style.left     = (fc * 10) + '%';
    fruitElement.dataset.points = fruitType.points;
    main.appendChild(fruitElement);

    fruitRow    = fr;
    fruitCol    = fc;
    fruitActive = true;

    fruitRemoveTimeout = setTimeout(function() {
        removeBonusFruit();
        scheduleFruitSpawn();
    }, 7000);
}

function removeBonusFruit() {
    if (fruitElement) {
        fruitElement.remove();
        fruitElement = null;
    }
    fruitActive = false;
    fruitRow    = -1;
    fruitCol    = -1;
}

function collectBonusFruit() {
    if (!fruitActive) return;
    let points = parseInt(fruitElement.dataset.points);
    if (fruitRemoveTimeout) {
        clearTimeout(fruitRemoveTimeout);
        fruitRemoveTimeout = null;
    }
    removeBonusFruit();
    updateScore(points);
    scheduleFruitSpawn();
}

function scheduleFruitSpawn() {
    if (!gameRunning) return;
    let delay = 8000 + Math.random() * 7000;
    fruitSpawnTimeout = setTimeout(function() {
        spawnBonusFruit();
    }, delay);
}

function clearFruitTimers() {
    if (fruitSpawnTimeout)  { clearTimeout(fruitSpawnTimeout);  fruitSpawnTimeout  = null; }
    if (fruitRemoveTimeout) { clearTimeout(fruitRemoveTimeout); fruitRemoveTimeout = null; }
    removeBonusFruit();
}

const ENEMY_DIRECTIONS = [
    { row: -1, col:  0 },
    { row:  1, col:  0 },
    { row:  0, col: -1 },
    { row:  0, col:  1 },
];

function randomDirection() {
    return ENEMY_DIRECTIONS[Math.floor(Math.random() * ENEMY_DIRECTIONS.length)];
}

function spawnEnemies() {
    for (let row = 0; row < maze.length; row++) {
        for (let col = 0; col < maze[row].length; col++) {
            if (maze[row][col] === 3) {
                createEnemy(row, col);
                maze[row][col] = 0;
            }
        }
    }
}

function createEnemy(row, col) {
    let enemyEl = document.createElement('div');
    enemyEl.classList.add('enemy');
    enemyEl.style.position        = 'absolute';
    enemyEl.style.width           = '8vh';
    enemyEl.style.height          = '8vh';
    enemyEl.style.top             = (row * 10) + '%';
    enemyEl.style.left            = (col * 10) + '%';
    enemyEl.style.borderRadius    = '100%';
    enemyEl.style.backgroundColor = 'green';
    enemyEl.style.boxSizing       = 'border-box';
    main.appendChild(enemyEl);

    let enemy = { element: enemyEl, row: row, col: col, direction: randomDirection() };
    enemyData.push(enemy);

    let speed    = Math.max(150, 400 - currentLevel * 25);
    let interval = setInterval(function() { moveEnemy(enemy); }, speed);
    enemyIntervals.push(interval);
}

function moveEnemy(enemy) {
    if (!gameRunning || enemiesFrozen) return;

    let newRow = enemy.row + enemy.direction.row;
    let newCol = enemy.col + enemy.direction.col;

    if (newRow < 0 || newRow >= 10 || newCol < 0 || newCol >= 10 || maze[newRow][newCol] === 1) {
        enemy.direction = randomDirection();
        return;
    }

    enemy.row = newRow;
    enemy.col = newCol;
    enemy.element.style.top  = (newRow * 10) + '%';
    enemy.element.style.left = (newCol * 10) + '%';

    checkPlayerEnemyCollision();
}

function checkPlayerEnemyCollision() {
    if (enemiesFrozen) return;
    for (let i = 0; i < enemyData.length; i++) {
        let enemy = enemyData[i];
        if (enemy.row === playerRow && enemy.col === playerCol) {
            playerHit();
            return;
        }
    }
}

function playerHit() {
    if (isInvincible) return;

    lives--;
    renderLives();

    let playerEl = document.getElementById('player');

    if (lives <= 0) {
        gameRunning = false;
        clearAllIntervals();
        if (playerEl) {
            playerEl.classList.remove('hit');
            void playerEl.offsetWidth;
            playerEl.classList.add('dead');
        }
        setTimeout(function() { triggerGameOver(); }, 1500);
        return;
    }

    isInvincible = true;
    if (playerEl) playerEl.classList.add('hit');

    setTimeout(function() {
        let pEl = document.getElementById('player');
        if (pEl) pEl.classList.remove('hit');
        isInvincible = false;
    }, 1500);
}

function triggerGameOver() {
    gameRunning = false;
    clearAllIntervals();
    clearFruitTimers();
    if (freezeTimer) { clearTimeout(freezeTimer); freezeTimer = null; }

    let playerName = prompt('Game Over! Your score: ' + score + '\nEnter your name:');
    if (!playerName || playerName.trim() === '') playerName = 'Anonymous';

    saveToLeaderboard(playerName, score);

    gameOverTitle.textContent = 'Game Over!';
    gameOverMsg.textContent   = playerName + ' scored ' + score + ' points';
    restartBtn.textContent    = 'Restart?';
    gameOverDiv.style.display = 'flex';
}

function clearAllIntervals() {
    if (moveInterval) { clearInterval(moveInterval); moveInterval = null; }
    for (let interval of enemyIntervals) clearInterval(interval);
    enemyIntervals = [];
}

function initGame(resetScore) {
    if (resetScore) score = 0;
    lives         = 3;
    gameRunning   = true;
    isInvincible  = false;
    enemiesFrozen = false;
    fruitActive   = false;
    fruitRow      = -1;
    fruitCol      = -1;
    enemyData     = [];

    scoreDisplay.textContent = score;
    levelNum.textContent     = currentLevel;

    clearAllIntervals();
    clearFruitTimers();
    if (freezeTimer) { clearTimeout(freezeTimer); freezeTimer = null; }

    maze = getMazeForLevel();
    buildMaze();
    renderLives();
    findPlayerPosition();
    spawnEnemies();
    renderLeaderboard();

    fruitSpawnTimeout = setTimeout(function() {
        spawnBonusFruit();
    }, 10000);

    moveInterval = setInterval(movePlayer, 150);
}

startBtn.addEventListener('click', function() {
    startDiv.style.display = 'none';
    gameStarted  = true;
    currentLevel = 1;
    initGame(true);
});

restartBtn.addEventListener('click', function() {
    gameOverDiv.style.display = 'none';
    if (restartBtn.textContent === 'Restart?') {
        currentLevel = 1;
        score        = 0;
        scoreDisplay.textContent = score;
        initGame(true);
    } else {
        initGame(false);
    }
});

function keyDown(event) {
    if (!gameStarted) return;
    if (event.key === 'ArrowUp')    { upPressed = true;    downPressed = false; leftPressed = false;  rightPressed = false; }
    if (event.key === 'ArrowDown')  { downPressed = true;  upPressed = false;   leftPressed = false;  rightPressed = false; }
    if (event.key === 'ArrowLeft')  { leftPressed = true;  upPressed = false;   downPressed = false;  rightPressed = false; }
    if (event.key === 'ArrowRight') { rightPressed = true; upPressed = false;   downPressed = false;  leftPressed = false; }
}

function keyUp(event) {}

document.addEventListener('keydown', keyDown);
document.addEventListener('keyup', keyUp);

function setDirection(dir) {
    if (!gameStarted) return;
    upPressed    = dir === 'up';
    downPressed  = dir === 'down';
    leftPressed  = dir === 'left';
    rightPressed = dir === 'right';
}

document.getElementById('ubttn').addEventListener('click', function() { setDirection('up');    });
document.getElementById('dbttn').addEventListener('click', function() { setDirection('down');  });
document.getElementById('lbttn').addEventListener('click', function() { setDirection('left');  });
document.getElementById('rbttn').addEventListener('click', function() { setDirection('right'); });

window.addEventListener('keydown', function(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
});

renderLeaderboard();