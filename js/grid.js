let ROWS = 12, COLS = 10;
let grid = [];
let lives = 5, score = 0, totalBlue = 0, timeLeft = 30;
let timerInterval = null;
let gameActive = false;
let currentPattern = 1;
let flashIntervals = {};

// ── Pattern 1: X / hourglass shape with red, blue in open areas
function generatePattern1(rows, cols) {
  const g = Array.from({ length: rows }, () => Array(cols).fill('black'));

  for (let r = 0; r < rows; r++) {
    const c1 = Math.round((r / (rows - 1)) * (cols - 1));
    const c2 = cols - 1 - c1;
    const spread = Math.max(1, Math.floor(Math.min(rows, cols) * 0.07));
    for (let d = -spread; d <= spread; d++) {
      if (c1 + d >= 0 && c1 + d < cols) g[r][c1 + d] = 'red';
      if (c2 + d >= 0 && c2 + d < cols) g[r][c2 + d] = 'red';
    }
  }

  const midR = rows / 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (g[r][c] !== 'red') {
        const diagL = (r / (rows - 1)) * (cols - 1);
        const diagR = cols - 1 - diagL;
        const inside = c > Math.min(diagL, diagR) && c < Math.max(diagL, diagR);
        if (inside) g[r][c] = 'blue';
      }
    }
  }
  return g;
}

// ── Pattern 2: red core center, green buffer, blue on edges
function generatePattern2(rows, cols) {
  const g = Array.from({ length: rows }, () => Array(cols).fill('black'));

  const coreH = Math.max(3, Math.floor(rows * 0.2));
  const coreW = Math.max(3, Math.floor(cols * 0.2));
  const r0 = Math.floor((rows - coreH) / 2);
  const c0 = Math.floor((cols - coreW) / 2);

  for (let r = r0; r < r0 + coreH; r++)
    for (let c = c0; c < c0 + coreW; c++)
      g[r][c] = 'red';

  const buf = 2;
  for (let r = r0 - buf; r < r0 + coreH + buf; r++)
    for (let c = c0 - buf; c < c0 + coreW + buf; c++)
      if (r >= 0 && r < rows && c >= 0 && c < cols && g[r][c] !== 'red')
        g[r][c] = 'green';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (g[r][c] !== 'black') continue;
      const onEdge = (r === 0 || r === rows - 1 || c === 0 || c === cols - 1);
      const isCorner = (r < Math.floor(rows * 0.25) || r > Math.floor(rows * 0.75)) &&
                       (c < Math.floor(cols * 0.25) || c > Math.floor(cols * 0.75));
      if (onEdge || isCorner) g[r][c] = 'blue';
    }
  }
  return g;
}

function startGame() {
  const ri = parseInt(document.getElementById('rowsInput').value);
  const ci = parseInt(document.getElementById('colsInput').value);
  ROWS = Math.max(10, Math.min(30, ri || 12));
  COLS = Math.max(10, Math.min(30, ci || 10));
  document.getElementById('rowsInput').value = ROWS;
  document.getElementById('colsInput').value = COLS;

  clearAllFlash();
  clearInterval(timerInterval);
  lives = 5; score = 0; timeLeft = 30;
  gameActive = true;

  grid = currentPattern === 1 ? generatePattern1(ROWS, COLS) : generatePattern2(ROWS, COLS);
  totalBlue = grid.flat().filter(t => t === 'blue').length;

  renderGrid();
  updateHUD();
  startTimer();
  document.getElementById('gameOverlay').classList.remove('show');
}

function resetGame() {
  clearAllFlash();
  clearInterval(timerInterval);
  gameActive = false;
  lives = 5; score = 0; timeLeft = 30;
  setPattern(1);   // ← add this — forces back to P1
  updateHUD();
  document.getElementById('gameOverlay').classList.remove('show');
  grid = generatePattern1(ROWS, COLS);
  totalBlue = grid.flat().filter(t => t === 'blue').length;
  renderGrid();
}

function startTimer() {
  updateTimerBar();
  timerInterval = setInterval(() => {
    timeLeft--;
    updateHUD();
    updateTimerBar();
    if (timeLeft <= 0) { clearInterval(timerInterval); triggerLose("Time's up!"); }
  }, 1000);
}

function updateTimerBar() {
  const bar = document.getElementById('timerBar');
  bar.style.width = (timeLeft / 30 * 100) + '%';
  bar.classList.toggle('danger', timeLeft <= 10);
}

function renderGrid() {
  const gridEl = document.getElementById('gameGrid');
  gridEl.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
  gridEl.innerHTML = '';

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile ' + grid[r][c];
      tile.addEventListener('mouseenter', () => onTileEnter(r, c, tile));
      gridEl.appendChild(tile);
    }
  }
}

function onTileEnter(r, c, el) {
  if (!gameActive) return;
  const type = grid[r][c];

  if (type === 'blue') {
    grid[r][c] = 'black';
    el.className = 'tile black';
    score++;
    updateHUD();
    if (score >= totalBlue) {
      clearInterval(timerInterval);
      if (currentPattern === 1) {
        setTimeout(() => { setPattern(2); startGame(); }, 700);
      } else {
        triggerWin();
      }
    }
  } else if (type === 'red') {
    if (flashIntervals[`${r}-${c}`]) return;
    flashTile(r, c, el);
    lives--;
    updateHUD();
    if (lives <= 0) {
      clearInterval(timerInterval);
      setTimeout(() => triggerLose('No lives left!'), 500);
    }
  }
}

function flashTile(r, c, el) {
  const key = `${r}-${c}`;
  let toggle = true;
  flashIntervals[key] = setInterval(() => {
    el.classList.toggle('flash-white', toggle);
    toggle = !toggle;
  }, 100);
  setTimeout(() => {
    clearInterval(flashIntervals[key]);
    delete flashIntervals[key];
    el.classList.remove('flash-white');
  }, 800);
}

function clearAllFlash() {
  Object.values(flashIntervals).forEach(clearInterval);
  flashIntervals = {};
  document.querySelectorAll('.tile.flash-white').forEach(t => t.classList.remove('flash-white'));
}

function setPattern(n) {
  currentPattern = n;
  document.getElementById('pat1Btn').classList.toggle('active', n === 1);
  document.getElementById('pat2Btn').classList.toggle('active', n === 2);
  document.getElementById('levelDisplay').textContent = 'P' + n;
  // re-render grid with new pattern immediately
  grid = n === 1 ? generatePattern1(ROWS, COLS) : generatePattern2(ROWS, COLS);
  totalBlue = grid.flat().filter(t => t === 'blue').length;
  renderGrid();
}

function triggerWin() {
  gameActive = false;
  document.getElementById('overlayIcon').textContent = '🏆';
  document.getElementById('overlayTitle').className = 'overlay-title win';
  document.getElementById('overlayTitle').textContent = 'YOU WIN!';
  document.getElementById('overlaySub').textContent = 'All tiles collected!';
  document.getElementById('overlayScore').textContent = `Score: ${score}  •  Time left: ${timeLeft}s`;
  document.getElementById('gameOverlay').classList.add('show');
}

function triggerLose(reason) {
  gameActive = false;
  document.getElementById('overlayIcon').textContent = '💀';
  document.getElementById('overlayTitle').className = 'overlay-title lose';
  document.getElementById('overlayTitle').textContent = 'YOU LOSE';
  document.getElementById('overlaySub').textContent = reason;
  document.getElementById('overlayScore').textContent = `Score: ${score}`;
  document.getElementById('gameOverlay').classList.add('show');
}

function playAgain() {
  document.getElementById('gameOverlay').classList.remove('show');
  setPattern(1);   // ← reset to P1 first
  startGame();
}

function updateHUD() {
  document.getElementById('timerDisplay').textContent = timeLeft;
  document.getElementById('scoreDisplay').textContent = score;
  const hearts = document.getElementById('heartsDisplay');
  hearts.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const h = document.createElement('span');
    h.className = 'heart' + (i >= lives ? ' lost' : '');
    h.textContent = '❤️';
    hearts.appendChild(h);
  }
}

function stopGame() {
  clearAllFlash();
  clearInterval(timerInterval);
  gameActive = false;
  timeLeft = 30;
  updateHUD();
  updateTimerBar();
}

function closeOverlay() {
  document.getElementById('gameOverlay').classList.remove('show');
  resetGame();
}

// Init
setPattern(1);
grid = generatePattern1(ROWS, COLS);
totalBlue = grid.flat().filter(t => t === 'blue').length;
updateHUD();
renderGrid();
