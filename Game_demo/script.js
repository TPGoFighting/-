// 游戏常量
const BOARD_SIZE = 15;
const PLAYER1 = 1;
const PLAYER2 = 2;
const EMPTY = 0;
const OBSTACLE = 3;
const FORBIDDEN = 4; // 禁止落子状态（清除技能效果）

// 游戏状态
let board = [];
let currentPlayer = PLAYER1;
let gameRunning = false;
let turnCount = 0;
let selectedSkill = null;
let forbiddenPositions = []; // 记录禁止落子的位置和持续时间

// 技能状态
let skills = {
    block: {
        cooldown: 0,
        maxCooldown: 3,
        available: true
    },
    remove: {
        cooldown: 0,
        maxCooldown: 5,
        available: true
    }
};

// DOM元素
const boardElement = document.getElementById('board');
const statusElement = document.getElementById('status');
const resultElement = document.getElementById('result');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const turnCountElement = document.getElementById('turnCount');
const blockSkillBtn = document.getElementById('blockSkill');
const removeSkillBtn = document.getElementById('removeSkill');
const blockCooldownElement = document.getElementById('blockCooldown');
const removeCooldownElement = document.getElementById('removeCooldown');

// 初始化游戏
function initGame() {
    // 初始化棋盘
    initBoard();
    
    // 绑定事件
    bindEvents();
    
    // 更新UI
    updateStatus();
    updateSkillUI();
}

// 初始化棋盘
function initBoard() {
    board = [];
    forbiddenPositions = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
        board[row] = [];
        for (let col = 0; col < BOARD_SIZE; col++) {
            board[row][col] = EMPTY;
        }
    }
    renderBoard();
}

// 渲染棋盘
function renderBoard() {
    boardElement.innerHTML = '';
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = row;
            cell.dataset.col = col;
            
            // 添加棋子或障碍物
            if (board[row][col] === PLAYER1) {
                const piece = document.createElement('div');
                piece.className = 'piece player1';
                cell.appendChild(piece);
                cell.classList.add('occupied');
            } else if (board[row][col] === PLAYER2) {
                const piece = document.createElement('div');
                piece.className = 'piece player2';
                cell.appendChild(piece);
                cell.classList.add('occupied');
            } else if (board[row][col] === OBSTACLE) {
                const obstacle = document.createElement('div');
                obstacle.className = 'obstacle';
                cell.appendChild(obstacle);
                cell.classList.add('occupied');
            } else if (board[row][col] === FORBIDDEN) {
                const forbidden = document.createElement('div');
                forbidden.className = 'forbidden';
                cell.appendChild(forbidden);
                cell.classList.add('occupied');
            }
            
            // 添加点击事件
            cell.addEventListener('click', () => handleCellClick(row, col));
            
            boardElement.appendChild(cell);
        }
    }
}

// 绑定事件
function bindEvents() {
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', restartGame);
    
    // 技能按钮事件
    blockSkillBtn.addEventListener('click', () => selectSkill('block'));
    removeSkillBtn.addEventListener('click', () => selectSkill('remove'));
}

// 开始游戏
function startGame() {
    initBoard();
    currentPlayer = PLAYER1;
    gameRunning = true;
    turnCount = 0;
    selectedSkill = null;
    
    // 重置技能
    skills = {
        block: {
            cooldown: 0,
            maxCooldown: 3,
            available: true
        },
        remove: {
            cooldown: 0,
            maxCooldown: 5,
            available: true
        }
    };
    
    // 更新UI
    updateStatus();
    updateTurnCount();
    updateSkillUI();
    resultElement.textContent = '';
    startBtn.disabled = true;
    restartBtn.disabled = false;
}

// 重新开始游戏
function restartGame() {
    startGame();
}

// 更新状态
function updateStatus() {
    if (!gameRunning) {
        statusElement.textContent = '游戏未开始';
        return;
    }
    
    if (currentPlayer === PLAYER1) {
        if (selectedSkill) {
            statusElement.textContent = `轮到玩家使用${selectedSkill === 'block' ? '阻挡' : '清除'}技能`;
        } else {
            statusElement.textContent = '轮到玩家落子';
        }
    } else {
        statusElement.textContent = 'AI正在思考...';
    }
}

// 更新回合数
function updateTurnCount() {
    turnCountElement.textContent = turnCount;
}

// 更新技能UI
function updateSkillUI() {
    // 阻挡技能
    blockCooldownElement.textContent = skills.block.available ? 
        `冷却: ${skills.block.maxCooldown}回合` : 
        `冷却: ${skills.block.cooldown}回合`;
    blockSkillBtn.disabled = !skills.block.available || !gameRunning || currentPlayer !== PLAYER1;
    
    // 清除技能
    removeCooldownElement.textContent = skills.remove.available ? 
        `冷却: ${skills.remove.maxCooldown}回合` : 
        `冷却: ${skills.remove.cooldown}回合`;
    removeSkillBtn.disabled = !skills.remove.available || !gameRunning || currentPlayer !== PLAYER1;
    
    // 添加/移除选中状态
    blockSkillBtn.classList.toggle('active', selectedSkill === 'block');
    removeSkillBtn.classList.toggle('active', selectedSkill === 'remove');
}

// 选择技能
function selectSkill(skillName) {
    if (!gameRunning || currentPlayer !== PLAYER1 || !skills[skillName].available) {
        return;
    }
    
    selectedSkill = selectedSkill === skillName ? null : skillName;
    updateStatus();
    updateSkillUI();
}

// 处理单元格点击
function handleCellClick(row, col) {
    if (!gameRunning) return;
    
    // 玩家回合
    if (currentPlayer === PLAYER1) {
        if (selectedSkill) {
            // 使用技能
            useSkill(selectedSkill, row, col);
        } else {
            // 落子
            if (placePiece(row, col, PLAYER1)) {
                checkWin(row, col, PLAYER1);
                nextTurn();
            }
        }
    }
}

// 使用技能
function useSkill(skillName, row, col) {
    let success = false;
    
    switch (skillName) {
        case 'block':
            // 增强阻挡技能：阻挡当前位置及其周围8个相邻位置
            if (board[row][col] === EMPTY) {
                // 放置中心障碍物
                board[row][col] = OBSTACLE;
                
                // 阻挡相邻位置
                const directions = [
                    [-1, -1], [-1, 0], [-1, 1],
                    [0, -1],          [0, 1],
                    [1, -1],  [1, 0],  [1, 1]
                ];
                
                directions.forEach(([dx, dy]) => {
                    const newRow = row + dx;
                    const newCol = col + dy;
                    if (newRow >= 0 && newRow < BOARD_SIZE && newCol >= 0 && newCol < BOARD_SIZE) {
                        // 只在空位置放置障碍物
                        if (board[newRow][newCol] === EMPTY) {
                            board[newRow][newCol] = OBSTACLE;
                        }
                    }
                });
                
                success = true;
            }
            break;
        case 'remove':
            // 增强清除技能：清除棋子并使位置暂时禁止落子
            if (board[row][col] !== EMPTY) {
                // 清除棋子
                board[row][col] = FORBIDDEN;
                // 记录禁止落子位置，持续2回合
                forbiddenPositions.push({ row, col, turns: 2 });
                success = true;
            }
            break;
    }
    
    if (success) {
        // 技能使用成功
        skills[skillName].available = false;
        skills[skillName].cooldown = skills[skillName].maxCooldown;
        selectedSkill = null;
        
        renderBoard();
        updateStatus();
        updateSkillUI();
        nextTurn();
    }
}

// 放置棋子
function placePiece(row, col, player) {
    if (board[row][col] !== EMPTY) {
        return false;
    }
    
    board[row][col] = player;
    renderBoard();
    return true;
}

// 下一个回合
function nextTurn() {
    // 切换玩家
    currentPlayer = currentPlayer === PLAYER1 ? PLAYER2 : PLAYER1;
    updateStatus();
    
    // 如果是玩家回合开始，更新回合数和技能冷却
    if (currentPlayer === PLAYER1) {
        // 更新回合数
        turnCount++;
        updateTurnCount();
        
        // 更新技能冷却 - 每完整回合（玩家→AI）减1
        updateSkillCooldowns();
        
        // 更新禁止落子状态
        updateForbiddenPositions();
    }
    
    // 如果是AI回合，延迟执行
    if (currentPlayer === PLAYER2 && gameRunning) {
        setTimeout(() => aiTurn(), 1000);
    }
}

// 更新禁止落子位置
function updateForbiddenPositions() {
    // 遍历所有禁止落子位置
    for (let i = forbiddenPositions.length - 1; i >= 0; i--) {
        const pos = forbiddenPositions[i];
        pos.turns--;
        
        if (pos.turns <= 0) {
            // 恢复为空位
            board[pos.row][pos.col] = EMPTY;
            // 从数组中移除
            forbiddenPositions.splice(i, 1);
        }
    }
    
    // 重新渲染棋盘
    renderBoard();
}

// 更新技能冷却
function updateSkillCooldowns() {
    for (const skillName in skills) {
        const skill = skills[skillName];
        if (!skill.available) {
            skill.cooldown--;
            if (skill.cooldown <= 0) {
                skill.available = true;
                skill.cooldown = 0;
            }
        }
    }
    updateSkillUI();
}

// AI回合
function aiTurn() {
    if (!gameRunning || currentPlayer !== PLAYER2) return;
    
    // 简单AI：寻找最佳位置落子
    const bestMove = findBestMove();
    if (bestMove) {
        placePiece(bestMove.row, bestMove.col, PLAYER2);
        checkWin(bestMove.row, bestMove.col, PLAYER2);
        nextTurn();
    }
}

// 寻找最佳落子位置（智能AI）
function findBestMove() {
    let bestScore = -Infinity;
    let bestMove = null;
    let moves = [];
    
    // 生成所有可能的落子位置
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (board[row][col] === EMPTY) {
                // 计算每个位置的得分
                const score = evaluatePosition(row, col);
                moves.push({ row, col, score });
            }
        }
    }
    
    // 排序找到最佳位置
    moves.sort((a, b) => b.score - a.score);
    
    // 如果有多个高分位置，随机选择一个，增加AI的不可预测性
    const topMoves = moves.filter(move => move.score === moves[0].score);
    bestMove = topMoves[Math.floor(Math.random() * topMoves.length)];
    
    return bestMove;
}

// 评估位置得分
function evaluatePosition(row, col) {
    // 模拟AI落子
    board[row][col] = PLAYER2;
    
    // 检查AI是否能赢
    if (checkWinCondition(row, col, PLAYER2)) {
        board[row][col] = EMPTY;
        return 1000; // 极高分
    }
    
    // 模拟撤销AI落子
    board[row][col] = EMPTY;
    
    // 模拟玩家落子
    board[row][col] = PLAYER1;
    
    // 检查玩家是否能赢
    if (checkWinCondition(row, col, PLAYER1)) {
        board[row][col] = EMPTY;
        return 900; // 高分，需要阻挡
    }
    
    // 模拟撤销玩家落子
    board[row][col] = EMPTY;
    
    // 计算AI在此位置的得分
    let aiScore = calculateLineScore(row, col, PLAYER2);
    // 计算玩家在此位置的威胁得分
    let playerScore = calculateLineScore(row, col, PLAYER1);
    
    // 综合得分：AI得分 + 阻挡玩家得分 + 中心位置奖励
    let totalScore = aiScore * 1.2 + playerScore + getCenterBonus(row, col);
    
    return totalScore;
}

// 计算线上得分
function calculateLineScore(row, col, player) {
    let totalScore = 0;
    
    // 检查所有四个方向
    const directions = [
        [0, 1], // 水平
        [1, 0], // 垂直
        [1, 1], // 对角线1
        [1, -1] // 对角线2
    ];
    
    for (let [dx, dy] of directions) {
        let score = 0;
        let count = 1;
        let blocked = 0;
        
        // 检查正方向
        for (let i = 1; i < 5; i++) {
            const r = row + dx * i;
            const c = col + dy * i;
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
                if (board[r][c] === player) {
                    count++;
                } else if (board[r][c] === EMPTY) {
                    break;
                } else {
                    blocked++;
                    break;
                }
            } else {
                blocked++;
                break;
            }
        }
        
        // 检查反方向
        for (let i = 1; i < 5; i++) {
            const r = row - dx * i;
            const c = col - dy * i;
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
                if (board[r][c] === player) {
                    count++;
                } else if (board[r][c] === EMPTY) {
                    break;
                } else {
                    blocked++;
                    break;
                }
            } else {
                blocked++;
                break;
            }
        }
        
        // 根据连子数量和阻挡情况计算得分
        if (count >= 5) {
            score = 1000;
        } else if (count === 4 && blocked === 0) {
            score = 100;
        } else if (count === 4 && blocked === 1) {
            score = 50;
        } else if (count === 3 && blocked === 0) {
            score = 30;
        } else if (count === 3 && blocked === 1) {
            score = 15;
        } else if (count === 2 && blocked === 0) {
            score = 10;
        } else if (count === 2 && blocked === 1) {
            score = 5;
        } else if (count === 1) {
            score = 1;
        }
        
        totalScore += score;
    }
    
    return totalScore;
}

// 获取中心位置奖励
function getCenterBonus(row, col) {
    const centerRow = Math.floor(BOARD_SIZE / 2);
    const centerCol = Math.floor(BOARD_SIZE / 2);
    
    // 计算到中心的距离
    const distance = Math.max(Math.abs(row - centerRow), Math.abs(col - centerCol));
    
    // 距离中心越近，奖励越高
    const bonus = Math.max(0, 10 - distance);
    
    return bonus;
}

// 检查获胜
function checkWin(row, col, player) {
    if (checkWinCondition(row, col, player)) {
        endGame(player);
    }
}

// 检查获胜条件
function checkWinCondition(row, col, player) {
    // 检查水平方向
    let count = 1;
    // 向左
    for (let c = col - 1; c >= 0 && board[row][c] === player; c--) {
        count++;
    }
    // 向右
    for (let c = col + 1; c < BOARD_SIZE && board[row][c] === player; c++) {
        count++;
    }
    if (count >= 5) return true;
    
    // 检查垂直方向
    count = 1;
    // 向上
    for (let r = row - 1; r >= 0 && board[r][col] === player; r--) {
        count++;
    }
    // 向下
    for (let r = row + 1; r < BOARD_SIZE && board[r][col] === player; r++) {
        count++;
    }
    if (count >= 5) return true;
    
    // 检查对角线1（左上到右下）
    count = 1;
    // 左上
    for (let r = row - 1, c = col - 1; r >= 0 && c >= 0 && board[r][c] === player; r--, c--) {
        count++;
    }
    // 右下
    for (let r = row + 1, c = col + 1; r < BOARD_SIZE && c < BOARD_SIZE && board[r][c] === player; r++, c++) {
        count++;
    }
    if (count >= 5) return true;
    
    // 检查对角线2（右上到左下）
    count = 1;
    // 右上
    for (let r = row - 1, c = col + 1; r >= 0 && c < BOARD_SIZE && board[r][c] === player; r--, c++) {
        count++;
    }
    // 左下
    for (let r = row + 1, c = col - 1; r < BOARD_SIZE && c >= 0 && board[r][c] === player; r++, c--) {
        count++;
    }
    if (count >= 5) return true;
    
    return false;
}

// 结束游戏
function endGame(winner) {
    gameRunning = false;
    
    if (winner === PLAYER1) {
        resultElement.textContent = '玩家获胜！';
    } else {
        resultElement.textContent = 'AI获胜！';
    }
    
    statusElement.textContent = '游戏结束';
    startBtn.disabled = false;
    restartBtn.disabled = false;
}

// 初始化游戏
initGame();