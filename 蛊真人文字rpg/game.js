// 游戏主逻辑 - 盗天梦境文字RPG
document.addEventListener('DOMContentLoaded', function() {
    // 开场动画控制
    const introScreen = document.getElementById('intro-screen');
    const introText = document.getElementById('intro-text');
    const skipIntroBtn = document.getElementById('skip-intro');
    const gameContainer = document.querySelector('.game-container');
    
    // 开始播放开场动画
    setTimeout(() => {
        introText.style.animation = 'scrollUp 45s linear forwards';
    }, 500);
    
    // 跳过开场动画
    skipIntroBtn.addEventListener('click', function() {
        introScreen.classList.add('hide-intro');
        gameContainer.classList.add('show-game');
        initGame();
    });
    
    // 开场动画结束后自动进入游戏
    setTimeout(() => {
        introScreen.classList.add('hide-intro');
        gameContainer.classList.add('show-game');
        initGame();
    }, 46000); // 45秒动画 + 1秒缓冲
    
    // 游戏状态变量
    const gameState = {
        currentScene: 'init', // init, first
        player: {
            x: 5,
            y: 8,
            hp: 100,
            maxHp: 100,
            mp: 100,
            maxMp: 100,
            hunger: 100,
            maxHunger: 100,
            thirst: 100,
            maxThirst: 100,
            attack: 1,
            meat: 0,
            water: 0,
            items: [],
            gu: []
        },
        gameTime: {
            day: 1,
            period: '午时',
            minute: 0,
            timer: null
        },
        visibleMap: {
            width: 20,
            height: 20,
            offsetX: 0,
            offsetY: 0
        },
        map: [],
        enemies: [],
        mapObjects: {
            water: null,
            well: {x: 0, y: 0, discovered: false, entered: false},
            pits: [], // 改为数组，存储多个坑洞
            trees: [],
            rocks: [],
            checkedObjects: [] // 已检查过的对象
        },
        quests: {
            findWater: false,
            killBeasts: 0,
            findWell: false,
            getParchment: false
        },
        inCombat: false,
        currentEnemy: null,
        inDialog: false,
        inInventory: false,
        inChase: false,
        chaseStep: 0,
        chaseTimeLeft: 30,
        chaseTimer: null,
        initMoves: 0,
        beastsKilled: 0,
        hasParchment: false,
        day1Completed: false,
        hungerTimer: null,
        thirstTimer: null,
        mpRegenTimer: null, // 新增：真元恢复计时器
        waterFound: false,
        gotWindGu: false, // 是否已获得凉风蛊
        // 新增：记录对话状态
        dialogState: {
            showInitialThirst: true,
            showHungerAfterWater: true,
            showDesertWarning: true // 新增：沙漠危险提示
        }
    };

    // DOM元素引用 - 改为在initGame中初始化，避免未定义
    let gameMap, mapName, dialogBox, dialogContent, dialogChoices, dialogTitle, closeDialog;
    let combatContainer, combatLog, playerCombatHp, playerHpText, enemyCombatHp, enemyHpText;
    let attackBtn, useGuBtn, escapeBtn;
    let inventoryContainer, closeInventory, sleepBtn, eatBtn, drinkBtn;
    let invHp, invMp, invHunger, invThirst, invAttack, invTime, itemsList;
    let chaseContainer, chaseTimer, chaseLog, useSandpitBtn, useWaterBtn, useSmokeBtn;
    let hpBar, mpBar, hungerBar, thirstBar, hpText, mpText, hungerText, thirstText, attackText, meatText, waterText, guText, parchmentText, gameTimeElement, playerPosition, playerState, enemyList;

    // 初始化游戏
    function initGame() {
        // 初始化DOM元素引用
        initDOMReferences();
        
        createInitMap();
        updateUI();
        
        // 初始对话
        setTimeout(() => {
            showDialog("内心独白", "这是哪里？我好像被困在一个房间里...四周都是墙壁，只有上方似乎有什么东西。", []);
        }, 500);
        
        // 事件监听
        document.addEventListener('keydown', handleKeyPress);
        closeDialog.addEventListener('click', closeDialogBox);
        attackBtn.addEventListener('click', playerAttack);
        useGuBtn.addEventListener('click', useGu);
        escapeBtn.addEventListener('click', tryEscape);
        closeInventory.addEventListener('click', closeInventoryBox);
        sleepBtn.addEventListener('click', sleep);
        eatBtn.addEventListener('click', eatMeat);
        drinkBtn.addEventListener('click', drinkWater);
        useSandpitBtn.addEventListener('click', () => useChaseGu('sandpit'));
        useWaterBtn.addEventListener('click', () => useChaseGu('water'));
        useSmokeBtn.addEventListener('click', () => useChaseGu('smoke'));
        
        // 游戏时间推进（现实5分钟=游戏1天）
        gameState.gameTime.timer = setInterval(advanceGameTime, 300000); // 5分钟
        
        // UI更新
        setInterval(updateUI, 1000);
        
        // 饥饿和口渴计时器（改为每2秒扣1点）
        startHungerThirstTimers();
        
        // 真元恢复计时器（每2秒恢复1点）
        startMpRegenTimer();
        
        // 野兽刷新（每45秒）
        setInterval(() => {
            if (gameState.currentScene === 'first') {
                spawnEnemy();
            }
        }, 45000);
        
        console.log("游戏初始化完成");
    }

    // 初始化DOM元素引用
    function initDOMReferences() {
        gameMap = document.getElementById('game-map');
        mapName = document.getElementById('map-name');
        dialogBox = document.getElementById('dialog-box');
        dialogContent = document.getElementById('dialog-content');
        dialogChoices = document.getElementById('dialog-choices');
        dialogTitle = document.getElementById('dialog-title');
        closeDialog = document.getElementById('close-dialog');
        combatContainer = document.getElementById('combat-container');
        combatLog = document.getElementById('combat-log');
        playerCombatHp = document.getElementById('player-combat-hp');
        playerHpText = document.getElementById('player-hp-text');
        enemyCombatHp = document.getElementById('enemy-combat-hp');
        enemyHpText = document.getElementById('enemy-hp-text');
        attackBtn = document.getElementById('attack-btn');
        useGuBtn = document.getElementById('use-gu-btn');
        escapeBtn = document.getElementById('escape-btn');
        inventoryContainer = document.getElementById('inventory-container');
        closeInventory = document.getElementById('close-inventory');
        sleepBtn = document.getElementById('sleep-btn');
        eatBtn = document.getElementById('eat-btn');
        drinkBtn = document.getElementById('drink-btn');
        invHp = document.getElementById('inv-hp');
        invMp = document.getElementById('inv-mp');
        invHunger = document.getElementById('inv-hunger');
        invThirst = document.getElementById('inv-thirst');
        invAttack = document.getElementById('inv-attack');
        invTime = document.getElementById('inv-time');
        itemsList = document.getElementById('items-list');
        chaseContainer = document.getElementById('chase-container');
        chaseTimer = document.getElementById('chase-timer');
        chaseLog = document.getElementById('chase-log');
        useSandpitBtn = document.getElementById('use-sandpit-btn');
        useWaterBtn = document.getElementById('use-water-btn');
        useSmokeBtn = document.getElementById('use-smoke-btn');
        
        // 状态显示元素
        hpBar = document.getElementById('hp-bar');
        mpBar = document.getElementById('mp-bar');
        hungerBar = document.getElementById('hunger-bar');
        thirstBar = document.getElementById('thirst-bar');
        hpText = document.getElementById('hp-text');
        mpText = document.getElementById('mp-text');
        hungerText = document.getElementById('hunger-text');
        thirstText = document.getElementById('thirst-text');
        attackText = document.getElementById('attack-text');
        meatText = document.getElementById('meat-text');
        waterText = document.getElementById('water-text');
        guText = document.getElementById('gu-text');
        parchmentText = document.getElementById('parchment-text');
        gameTimeElement = document.getElementById('game-time');
        playerPosition = document.getElementById('player-position');
        playerState = document.getElementById('player-state');
        enemyList = document.getElementById('enemy-list');
    }

    // 开始饥饿口渴计时器（改为每2秒扣1点）
    function startHungerThirstTimers() {
        gameState.hungerTimer = setInterval(() => {
            if (gameState.currentScene === 'first') {
                gameState.player.hunger = Math.max(0, gameState.player.hunger - 1);
                
                // 饥饿值为0时扣血
                if (gameState.player.hunger <= 0) {
                    gameState.player.hp = Math.max(1, gameState.player.hp - 1);
                    if (gameState.player.hp <= 10) {
                        showDialog("饥饿", "你饿得头昏眼花，必须尽快找到食物！", [], true);
                    }
                }
                
                updateUI();
            }
        }, 2000); // 改为2000ms
        
        gameState.thirstTimer = setInterval(() => {
            if (gameState.currentScene === 'first') {
                gameState.player.thirst = Math.max(0, gameState.player.thirst - 1);
                
                // 口渴值为0时扣血
                if (gameState.player.thirst <= 0) {
                    gameState.player.hp = Math.max(1, gameState.player.hp - 1);
                    if (gameState.player.thirst === 0 && gameState.dialogState.showInitialThirst) {
                        showDialog("口渴", "好渴，得赶紧找到水源不然一天都坚持不了...", [], true);
                        gameState.dialogState.showInitialThirst = false;
                    }
                }
                
                updateUI();
            }
        }, 2000); // 改为2000ms
    }

    // 开始真元恢复计时器（每2秒恢复1点）
    function startMpRegenTimer() {
        gameState.mpRegenTimer = setInterval(() => {
            if (gameState.currentScene === 'first' || gameState.currentScene === 'init') {
                gameState.player.mp = Math.min(gameState.player.maxMp, gameState.player.mp + 1);
                updateUI();
            }
        }, 2000);
    }

    // 创建初始房间（10x10）
    function createInitMap() {
        if (!gameMap) return;
        
        gameMap.innerHTML = '';
        gameMap.style.gridTemplateColumns = `repeat(10, 1fr)`;
        gameMap.style.gridTemplateRows = `repeat(10, 1fr)`;
        mapName.textContent = "- 初始房间";
        
        // 创建10x10的初始房间
        for (let y = 0; y < 10; y++) {
            const row = [];
            for (let x = 0; x < 10; x++) {
                const cell = document.createElement('div');
                cell.id = `cell-${x}-${y}`;
                cell.dataset.x = x;
                cell.dataset.y = y;
                
                // 墙壁
                if (x === 0 || x === 9 || y === 0 || y === 9) {
                    cell.className = 'map-cell wall-cell';
                    cell.textContent = '█';
                } 
                // 梦境入口（顶部中间）
                else if (y === 0 && x === 5) {
                    cell.className = 'map-cell dream-cell';
                    cell.textContent = '梦';
                }
                // 空地
                else {
                    cell.className = 'map-cell ground-cell';
                    cell.textContent = '·';
                }
                
                gameMap.appendChild(cell);
                row.push(cell);
            }
            gameState.map.push(row);
        }
        
        // 设置玩家初始位置
        gameState.player.x = 5;
        gameState.player.y = 8;
        
        updateVisibleMap();
    }

    // 创建第一幕沙漠地图（70x70）
    function createFirstSceneMap() {
        console.log("创建第一幕沙漠地图");
        gameState.currentScene = 'first';
        gameState.map = [];
        
        if (!gameMap) return;
        
        gameMap.innerHTML = '';
        gameMap.style.gridTemplateColumns = `repeat(${gameState.visibleMap.width}, 1fr)`;
        gameMap.style.gridTemplateRows = `repeat(${gameState.visibleMap.height}, 1fr)`;
        mapName.textContent = "- 西漠沙漠";
        
        // 生成70x70沙漠地图
        const mapSize = 70;
        for (let y = 0; y < mapSize; y++) {
            const row = [];
            for (let x = 0; x < mapSize; x++) {
                row.push({
                    type: 'sand',
                    content: '·',
                    checked: false
                });
            }
            gameState.map.push(row);
        }
        
        // 随机生成地形特征
        generateMapFeatures();
        
        // 生成水坑（4x4）
        generateWaterPit();
        
        // 生成井（左上角区域）
        generateWell();
        
        // 生成3个坑洞
        generateGuPits(3);
        
        // 生成树和石头
        generateTreesAndRocks();
        
        // 设置玩家起始位置
        gameState.player.x = Math.floor(mapSize / 2);
        gameState.player.y = Math.floor(mapSize / 2);
        
        // 更新可见地图偏移
        updateMapOffset();
        
        // 显示第一幕提示和内心独白
        showDialog("进入梦境", "意识逐渐模糊...当你再次清醒时，发现自己身处一片广袤的沙漠中。", [
            {text: "继续", action: () => {
                // 显示沙漠危险的内心独白
                setTimeout(() => {
                    showDialog("内心独白", "沙漠十分危险，我赤手空拳完全不是野兽的对手，听说沙坑里盛产蛊虫...", [
                        {text: "开始探索", action: updateVisibleMap}
                    ]);
                }, 300);
            }}
        ]);
    }

    // 生成地图特征
    function generateMapFeatures() {
        const mapSize = 70;
        
        // 生成一些沙丘
        for (let i = 0; i < 15; i++) {
            const x = Math.floor(Math.random() * mapSize);
            const y = Math.floor(Math.random() * mapSize);
            const size = Math.floor(Math.random() * 3) + 2;
            
            for (let dy = -size; dy <= size; dy++) {
                for (let dx = -size; dx <= size; dx++) {
                    const nx = x + dx;
                    const ny = y + dy;
                    
                    if (nx >= 0 && nx < mapSize && ny >= 0 && ny < mapSize) {
                        if (Math.random() > 0.7) {
                            gameState.map[ny][nx].content = '~';
                        }
                    }
                }
            }
        }
    }

    // 生成水坑
    function generateWaterPit() {
        const mapSize = 70;
        const waterSize = 4;
        
        // 确保水坑不会生成在边界上
        const waterX = Math.floor(Math.random() * (mapSize - waterSize - 10)) + 5;
        const waterY = Math.floor(Math.random() * (mapSize - waterSize - 10)) + 5;
        
        gameState.mapObjects.water = {
            x: waterX,
            y: waterY,
            size: waterSize
        };
        
        for (let y = waterY; y < waterY + waterSize; y++) {
            for (let x = waterX; x < waterX + waterSize; x++) {
                if (y < mapSize && x < mapSize) {
                    gameState.map[y][x].type = 'water';
                    gameState.map[y][x].content = '≈';
                }
            }
        }
    }

    // 生成井
    function generateWell() {
        const wellX = Math.floor(Math.random() * 15) + 5;
        const wellY = Math.floor(Math.random() * 15) + 5;
        
        gameState.mapObjects.well = {
            x: wellX,
            y: wellY,
            discovered: false,
            entered: false
        };
        
        gameState.map[wellY][wellX].type = 'well';
        gameState.map[wellY][wellX].content = '井';
    }

    // 生成多个坑洞（凉风蛊）
    function generateGuPits(count) {
        const mapSize = 70;
        gameState.mapObjects.pits = [];
        
        for (let i = 0; i < count; i++) {
            let pitX, pitY;
            let attempts = 0;
            
            // 确保坑洞不重叠
            do {
                pitX = Math.floor(Math.random() * 35) + 35; // 右半部分
                pitY = Math.floor(Math.random() * 35) + 35;
                attempts++;
                
                // 避免无限循环
                if (attempts > 100) {
                    pitX = 35 + i * 10;
                    pitY = 35 + i * 10;
                    break;
                }
            } while (gameState.mapObjects.pits.some(pit => 
                Math.abs(pit.x - pitX) < 5 && Math.abs(pit.y - pitY) < 5
            ));
            
            const pit = {
                x: pitX,
                y: pitY,
                hasGu: true,
                explored: false
            };
            
            gameState.mapObjects.pits.push(pit);
            gameState.map[pitY][pitX].type = 'pit';
            gameState.map[pitY][pitX].content = '坑';
        }
    }

    // 生成树和石头
    function generateTreesAndRocks() {
        const mapSize = 70;
        gameState.mapObjects.trees = [];
        gameState.mapObjects.rocks = [];
        
        // 生成树
        for (let i = 0; i < 20; i++) {
            const x = Math.floor(Math.random() * mapSize);
            const y = Math.floor(Math.random() * mapSize);
            
            // 确保不生成在水坑、井、坑上
            if (gameState.map[y][x].type === 'sand') {
                gameState.map[y][x].type = 'tree';
                gameState.map[y][x].content = '♣';
                gameState.mapObjects.trees.push({x, y, checked: false});
            }
        }
        
        // 生成石头
        for (let i = 0; i < 15; i++) {
            const x = Math.floor(Math.random() * mapSize);
            const y = Math.floor(Math.random() * mapSize);
            
            if (gameState.map[y][x].type === 'sand') {
                gameState.map[y][x].type = 'rock';
                gameState.map[y][x].content = '■';
                gameState.mapObjects.rocks.push({x, y, checked: false});
            }
        }
    }

    // 更新可见地图（20x20范围）
    function updateVisibleMap() {
        if (!gameMap) return;
        
        gameMap.innerHTML = '';
        
        if (gameState.currentScene === 'init') {
            // 初始房间显示全部
            for (let y = 0; y < 10; y++) {
                for (let x = 0; x < 10; x++) {
                    const cell = document.createElement('div');
                    cell.id = `cell-${x}-${y}`;
                    cell.dataset.x = x;
                    cell.dataset.y = y;
                    
                    // 墙壁
                    if (x === 0 || x === 9 || y === 0 || y === 9) {
                        cell.className = 'map-cell wall-cell';
                        cell.textContent = '█';
                    } 
                    // 梦境入口
                    else if (y === 0 && x === 5) {
                        cell.className = 'map-cell dream-cell';
                        cell.textContent = '梦';
                    }
                    // 空地
                    else {
                        cell.className = 'map-cell ground-cell';
                        cell.textContent = '·';
                    }
                    
                    // 玩家
                    if (x === gameState.player.x && y === gameState.player.y) {
                        cell.className = 'map-cell player-cell';
                        cell.textContent = '我';
                    }
                    
                    gameMap.appendChild(cell);
                }
            }
        } 
        else if (gameState.currentScene === 'first') {
            // 沙漠地图显示20x20范围
            const {offsetX, offsetY, width, height} = gameState.visibleMap;
            
            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const mapX = offsetX + x;
                    const mapY = offsetY + y;
                    
                    const cell = document.createElement('div');
                    cell.id = `cell-${x}-${y}`;
                    cell.dataset.x = mapX;
                    cell.dataset.y = mapY;
                    
                    // 检查是否在有效地图范围内
                    if (mapX >= 0 && mapX < 70 && mapY >= 0 && mapY < 70) {
                        const mapCell = gameState.map[mapY][mapX];
                        
                        // 根据类型设置样式
                        switch(mapCell.type) {
                            case 'water':
                                cell.className = 'map-cell water-cell';
                                break;
                            case 'well':
                                cell.className = 'map-cell well-cell';
                                break;
                            case 'pit':
                                cell.className = 'map-cell pit-cell';
                                break;
                            case 'tree':
                                cell.className = 'map-cell tree-cell';
                                break;
                            case 'rock':
                                cell.className = 'map-cell rock-cell';
                                break;
                            default:
                                cell.className = 'map-cell sand-cell';
                        }
                        
                        cell.textContent = mapCell.content;
                        
                        // 检查是否有敌人
                        const enemy = gameState.enemies.find(e => 
                            e.x === mapX && e.y === mapY && e.hp > 0
                        );
                        
                        if (enemy) {
                            cell.className = 'map-cell enemy-cell';
                            cell.textContent = enemy.type === 'wolf' ? '狼' : 
                                             enemy.type === 'fox' ? '狐' : 
                                             enemy.type === 'scorpion' ? '蝎' : '兽';
                        }
                    } else {
                        // 地图边界外
                        cell.className = 'map-cell wall-cell';
                        cell.textContent = '█';
                    }
                    
                    // 玩家
                    if (mapX === gameState.player.x && mapY === gameState.player.y) {
                        cell.className = 'map-cell player-cell';
                        cell.textContent = '我';
                    }
                    
                    gameMap.appendChild(cell);
                }
            }
        }
        
        // 更新位置显示
        if (playerPosition) {
            playerPosition.textContent = `(${gameState.player.x}, ${gameState.player.y})`;
        }
    }

    // 更新地图偏移（确保玩家在视野中心）
    function updateMapOffset() {
        const {width, height} = gameState.visibleMap;
        gameState.visibleMap.offsetX = Math.max(0, gameState.player.x - Math.floor(width / 2));
        gameState.visibleMap.offsetY = Math.max(0, gameState.player.y - Math.floor(height / 2));
        
        // 确保不超出地图边界
        if (gameState.visibleMap.offsetX + width > 70) {
            gameState.visibleMap.offsetX = 70 - width;
        }
        if (gameState.visibleMap.offsetY + height > 70) {
            gameState.visibleMap.offsetY = 70 - height;
        }
    }

    // 处理按键 - 修复版
    function handleKeyPress(e) {
        console.log("按键:", e.key);
        
        // ESC键处理 - 修复版
        if (e.key.toLowerCase() === 'escape' || e.key === 'Escape') {
            console.log("ESC键按下，当前状态:", {
                inInventory: gameState.inInventory,
                inDialog: gameState.inDialog,
                inCombat: gameState.inCombat,
                inChase: gameState.inChase
            });
            
            if (gameState.inInventory) {
                closeInventoryBox();
            } else if (!gameState.inDialog && !gameState.inCombat && !gameState.inChase) {
                openInventory();
            }
            e.preventDefault();
            return;
        }
        
        // 如果正在对话、战斗、追逐或背包界面，则不允许移动
        if (gameState.inDialog || gameState.inCombat || gameState.inChase || gameState.inInventory) {
            return;
        }
        
        const key = e.key.toLowerCase();
        let moved = false;
        
        // 空格键交互
        if (key === ' ' && gameState.currentScene === 'first') {
            interactWithObject();
            return;
        }
        
        // 初始化场景：移动到"梦"的位置进入第一幕
        if (gameState.currentScene === 'init') {
            if (key === 'w' && gameState.player.y > 0) {
                gameState.player.y--;
                moved = true;
            } else if (key === 's' && gameState.player.y < 9) {
                gameState.player.y++;
                moved = true;
            } else if (key === 'a' && gameState.player.x > 0) {
                gameState.player.x--;
                moved = true;
            } else if (key === 'd' && gameState.player.x < 9) {
                gameState.player.x++;
                moved = true;
            }
            
            if (moved) {
                updateVisibleMap();
                
                // 检查是否到达"梦"的位置
                if (gameState.player.x === 5 && gameState.player.y === 0) {
                    showDialog("梦境入口", "你触摸到了'梦'字，一股强大的吸力将你卷入其中...", [
                        {text: "进入梦境", action: createFirstSceneMap}
                    ]);
                }
            }
            return;
        }
        
        // 第一幕场景移动
        if (gameState.currentScene === 'first') {
            const mapSize = 70;
            
            if (key === 'w' && gameState.player.y > 0) {
                gameState.player.y--;
                moved = true;
            } else if (key === 's' && gameState.player.y < mapSize - 1) {
                gameState.player.y++;
                moved = true;
            } else if (key === 'a' && gameState.player.x > 0) {
                gameState.player.x--;
                moved = true;
            } else if (key === 'd' && gameState.player.x < mapSize - 1) {
                gameState.player.x++;
                moved = true;
            }
            
            if (moved) {
                updateMapOffset();
                updateVisibleMap();
                checkForEnemy();
                checkForSpecialObjects();
                
                // 更新玩家状态
                if (playerState) {
                    playerState.textContent = "探索中";
                }
            }
        }
    }

    // 检查是否遇到敌人
    function checkForEnemy() {
        for (let i = 0; i < gameState.enemies.length; i++) {
            const enemy = gameState.enemies[i];
            if (enemy.hp > 0 && enemy.x === gameState.player.x && enemy.y === gameState.player.y) {
                startCombat(enemy);
                break;
            }
        }
    }

    // 检查是否遇到特殊物体
    function checkForSpecialObjects() {
        const {x, y} = gameState.player;
        const {water, well, pits, trees, rocks} = gameState.mapObjects;
        
        // 检查水坑 - 修复：每次进入都回满口渴值
        if (water && x >= water.x && x < water.x + water.size && 
            y >= water.y && y < water.y + water.size) {
            if (!gameState.waterFound) {
                gameState.player.water = 3; // 获得3单位清水
                gameState.waterFound = true;
                gameState.player.thirst = gameState.player.maxThirst; // 喝饱水
                
                // 显示内心独白
                setTimeout(() => {
                    showDialog("内心独白", "肚子好饿，得找点吃的...", [], true);
                }, 1000);
                
                showDialog("发现水坑", "你找到了一个小水坑！获得了3单位清水，并解除了口渴。", [], true);
                updateUI();
            } else {
                // 已经发现过水坑，只回满口渴值
                gameState.player.thirst = gameState.player.maxThirst;
                showDialog("水坑", "你喝了些水，解除了口渴。", [], true);
                updateUI();
            }
        }
        
        // 检查井
        if (well && x === well.x && y === well.y) {
            if (!well.discovered) {
                gameState.mapObjects.well.discovered = true;
                showDialog("发现枯井", "你发现了一口枯井。", [
                    {text: "进入查看", action: enterWell}
                ]);
            } else if (!well.entered) {
                showDialog("枯井", "这里有一口枯井。", [
                    {text: "进入查看", action: enterWell}
                ]);
            } else {
                showDialog("枯井", "这口井你已经探索过了。", [], true);
            }
        }
        
        // 检查坑洞
        const pit = pits.find(p => p.x === x && p.y === y);
        if (pit && pit.hasGu && !pit.explored) {
            showDialog("发现坑洞", "你发现了一个流沙坑，里面似乎有东西在闪光。", [
                {text: "探索坑洞", action: () => explorePit(pit)}
            ]);
        } else if (pit && pit.explored) {
            showDialog("坑洞", "这个坑洞你已经探索过了。", [], true);
        }
        
        // 检查树
        const tree = trees.find(t => t.x === x && t.y === y);
        if (tree) {
            if (!tree.checked) {
                // 50%概率发现野兽
                if (Math.random() < 0.5) {
                    spawnEnemyAt(x, y);
                    showDialog("检查树木", "你检查了这棵树，突然一只野兽从后面窜了出来！", [], true);
                } else {
                    showDialog("检查树木", "你仔细检查了这棵树，但什么也没发现。", [], true);
                }
                tree.checked = true;
            } else {
                showDialog("树木", "这棵树你已经检查过了。", [], true);
            }
        }
        
        // 检查石头
        const rock = rocks.find(r => r.x === x && r.y === y);
        if (rock) {
            if (!rock.checked) {
                // 50%概率发现野兽
                if (Math.random() < 0.5) {
                    spawnEnemyAt(x, y);
                    showDialog("检查石头", "你搬开石头，下面突然窜出一只野兽！", [], true);
                } else {
                    showDialog("检查石头", "你检查了这块石头，但什么也没发现。", [], true);
                }
                rock.checked = true;
            } else {
                showDialog("石头", "这块石头你已经检查过了。", [], true);
            }
        }
    }

    // 在指定位置生成敌人
    function spawnEnemyAt(x, y) {
        const enemyTypes = ['wolf', 'fox', 'scorpion'];
        const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
        
        const enemy = {
            id: gameState.enemies.length,
            type: type,
            x: x,
            y: y,
            hp: Math.floor(Math.random() * 10) + 10,
            maxHp: 0,
            attack: Math.floor(Math.random() * 3) + 2,
            name: type === 'wolf' ? '沙狼' : type === 'fox' ? '沙狐' : '沙蝎'
        };
        enemy.maxHp = enemy.hp;
        
        gameState.enemies.push(enemy);
        updateEnemyList();
        updateVisibleMap();
        
        // 立即开始战斗
        setTimeout(() => {
            startCombat(enemy);
        }, 500);
    }

    // 与物体互动
    function interactWithObject() {
        const {x, y} = gameState.player;
        const {well, pits} = gameState.mapObjects;
        
        // 检查井
        if (well && x === well.x && y === well.y) {
            if (!well.entered) {
                showDialog("枯井", "这里有一口枯井。", [
                    {text: "进入查看", action: enterWell}
                ]);
            } else {
                showDialog("枯井", "这口井你已经探索过了。", [], true);
            }
        }
        
        // 检查坑洞
        const pit = pits.find(p => p.x === x && p.y === y);
        if (pit && pit.hasGu && !pit.explored) {
            showDialog("坑洞", "这里有一个流沙坑。", [
                {text: "探索坑洞", action: () => explorePit(pit)}
            ]);
        }
    }

    // 进入井
    function enterWell() {
        const well = gameState.mapObjects.well;
        
        // 检查前置条件
        if (gameState.player.water < 1 || gameState.beastsKilled < 3) {
            showDialog("无法进入", "井很深，需要准备清水和食物才能安全探索。\n需要: 至少1单位清水，击败3只野兽", [], true);
            return;
        }
        
        well.entered = true;
        showDialog("进入枯井", "你进入了枯井，在井底发现了一具干尸和一张羊皮纸。", [
            {text: "拾取羊皮纸", action: getParchment}
        ]);
    }

    // 获取羊皮纸
    function getParchment() {
        gameState.hasParchment = true;
        gameState.player.items.push('羊皮纸');
        updateUI();
        
        showDialog("获得羊皮纸", "你获得了神秘的羊皮纸，上面似乎记载着某个地点。", [
            {text: "离开枯井", action: () => {
                showDialog("离开枯井", "你离开了枯井，现在是时候休息了。", [
                    {text: "打开背包睡觉", action: () => {
                        closeDialogBox();
                        openInventory();
                    }}
                ]);
            }}
        ]);
    }

    // 探索坑洞
    function explorePit(pit) {
        pit.explored = true;
        
        // 如果还没有获得凉风蛊，则获得
        if (!gameState.gotWindGu) {
            gameState.gotWindGu = true;
            gameState.player.gu.push('凉风蛊');
            updateUI();
            
            showDialog("获得凉风蛊", "你在坑洞中发现了一只凉风蛊！\n效果: 伤害10，消耗5点真元", [
                {text: "继续", action: () => closeDialogBox()}
            ]);
        } else {
            // 已经获得过凉风蛊，这个坑洞没有东西
            showDialog("探索坑洞", "这个坑洞里什么也没有。", [
                {text: "继续", action: () => closeDialogBox()}
            ]);
        }
    }

    // 生成敌人（定时刷新）
    function spawnEnemy() {
        if (gameState.currentScene !== 'first' || gameState.enemies.length >= 10) return;
        
        const enemyTypes = ['wolf', 'fox', 'scorpion'];
        const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
        
        // 在玩家10格外生成
        let x, y;
        do {
            x = gameState.player.x + (Math.random() > 0.5 ? 10 : -10) + Math.floor(Math.random() * 10) - 5;
            y = gameState.player.y + (Math.random() > 0.5 ? 10 : -10) + Math.floor(Math.random() * 10) - 5;
            
            // 确保在边界内
            x = Math.max(0, Math.min(69, x));
            y = Math.max(0, Math.min(69, y));
        } while (Math.abs(x - gameState.player.x) < 10 && Math.abs(y - gameState.player.y) < 10);
        
        const enemy = {
            id: gameState.enemies.length,
            type: type,
            x: x,
            y: y,
            hp: Math.floor(Math.random() * 10) + 10,
            maxHp: 0,
            attack: Math.floor(Math.random() * 3) + 2,
            name: type === 'wolf' ? '沙狼' : type === 'fox' ? '沙狐' : '沙蝎'
        };
        enemy.maxHp = enemy.hp;
        
        gameState.enemies.push(enemy);
        updateEnemyList();
        updateVisibleMap();
        
        // 敌人移动（每2秒移动一次）
        const enemyMoveInterval = setInterval(() => moveEnemy(enemy), 2000);
        // 存储interval ID以便清理
        enemy.moveInterval = enemyMoveInterval;
    }

    // 敌人移动
    function moveEnemy(enemy) {
        if (gameState.inCombat || enemy.hp <= 0 || gameState.currentScene !== 'first') return;
        
        // 向玩家移动
        const dx = gameState.player.x - enemy.x;
        const dy = gameState.player.y - enemy.y;
        
        let moveX = 0, moveY = 0;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            moveX = dx > 0 ? 1 : -1;
        } else {
            moveY = dy > 0 ? 1 : -1;
        }
        
        const newX = enemy.x + moveX;
        const newY = enemy.y + moveY;
        
        if (newX >= 0 && newX < 70 && newY >= 0 && newY < 70) {
            enemy.x = newX;
            enemy.y = newY;
            
            // 检查是否遇到玩家
            if (enemy.x === gameState.player.x && enemy.y === gameState.player.y) {
                startCombat(enemy);
            }
            
            updateVisibleMap();
        }
    }

    // 更新敌人列表显示
    function updateEnemyList() {
        const aliveEnemies = gameState.enemies.filter(e => e.hp > 0);
        
        if (!enemyList) return;
        
        if (aliveEnemies.length === 0) {
            enemyList.textContent = "暂无";
        } else {
            enemyList.innerHTML = aliveEnemies.map(enemy => 
                `${enemy.name} (${enemy.hp}HP)`
            ).join('<br>');
        }
    }

    // 开始战斗
    function startCombat(enemy) {
        gameState.inCombat = true;
        gameState.currentEnemy = enemy;
        if (playerState) playerState.textContent = "战斗中";
        
        // 更新战斗界面
        if (playerCombatHp && playerHpText && enemyCombatHp && enemyHpText && combatLog) {
            playerCombatHp.style.width = `${(gameState.player.hp / gameState.player.maxHp) * 100}%`;
            playerHpText.textContent = `${gameState.player.hp}/${gameState.player.maxHp}`;
            enemyCombatHp.style.width = `${(enemy.hp / enemy.maxHp) * 100}%`;
            enemyHpText.textContent = `${enemy.hp}/${enemy.maxHp}`;
            
            combatLog.innerHTML = `你遇到了${enemy.name}！`;
        }
        
        if (combatContainer) combatContainer.style.display = 'block';
    }

    // 玩家攻击
    function playerAttack() {
        if (!gameState.inCombat || !gameState.currentEnemy) return;
        
        const damage = gameState.player.attack;
        gameState.currentEnemy.hp -= damage;
        
        if (combatLog) combatLog.innerHTML += `<br>你对${gameState.currentEnemy.name}造成了${damage}点伤害！`;
        
        // 检查敌人是否死亡
        if (gameState.currentEnemy.hp <= 0) {
            gameState.currentEnemy.hp = 0;
            if (combatLog) combatLog.innerHTML += `<br>你击败了${gameState.currentEnemy.name}！`;
            gameState.beastsKilled++;
            
            // 33%几率获得兽肉
            if (Math.random() < 0.33) {
                gameState.player.meat++;
                if (combatLog) combatLog.innerHTML += `<br>获得了兽肉 x1`;
            }
            
            updateUI();
            
            // 结束战斗
            setTimeout(endCombat, 1500);
        } else {
            // 敌人反击
            setTimeout(enemyAttack, 1000);
        }
        
        // 更新战斗界面
        if (enemyCombatHp && enemyHpText) {
            enemyCombatHp.style.width = `${(gameState.currentEnemy.hp / gameState.currentEnemy.maxHp) * 100}%`;
            enemyHpText.textContent = `${gameState.currentEnemy.hp}/${gameState.currentEnemy.maxHp}`;
        }
    }

    // 使用蛊虫
    function useGu() {
        if (!gameState.inCombat || !gameState.currentEnemy) return;
        
        // 检查是否有凉风蛊
        const hasGu = gameState.player.gu.includes('凉风蛊');
        if (!hasGu || gameState.player.mp < 5) {
            if (combatLog) combatLog.innerHTML += `<br>没有可用的蛊虫或真元不足！`;
            return;
        }
        
        gameState.player.mp -= 5;
        const damage = 10;
        gameState.currentEnemy.hp -= damage;
        
        if (combatLog) combatLog.innerHTML += `<br>你使用了凉风蛊，对${gameState.currentEnemy.name}造成了${damage}点伤害！`;
        
        // 检查敌人是否死亡
        if (gameState.currentEnemy.hp <= 0) {
            gameState.currentEnemy.hp = 0;
            if (combatLog) combatLog.innerHTML += `<br>你击败了${gameState.currentEnemy.name}！`;
            gameState.beastsKilled++;
            
            // 33%几率获得兽肉
            if (Math.random() < 0.33) {
                gameState.player.meat++;
                if (combatLog) combatLog.innerHTML += `<br>获得了兽肉 x1`;
            }
            
            updateUI();
            
            // 结束战斗
            setTimeout(endCombat, 1500);
        } else {
            // 敌人反击
            setTimeout(enemyAttack, 1000);
        }
        
        // 更新战斗界面
        if (enemyCombatHp && enemyHpText) {
            enemyCombatHp.style.width = `${(gameState.currentEnemy.hp / gameState.currentEnemy.maxHp) * 100}%`;
            enemyHpText.textContent = `${gameState.currentEnemy.hp}/${gameState.currentEnemy.maxHp}`;
        }
        updateUI();
    }

    // 敌人攻击
    function enemyAttack() {
        if (!gameState.inCombat || !gameState.currentEnemy || gameState.currentEnemy.hp <= 0) return;
        
        const damage = gameState.currentEnemy.attack;
        gameState.player.hp -= damage;
        
        if (combatLog) combatLog.innerHTML += `<br>${gameState.currentEnemy.name}对你造成了${damage}点伤害！`;
        
        // 检查玩家是否死亡
        if (gameState.player.hp <= 0) {
            gameState.player.hp = 0;
            if (combatLog) combatLog.innerHTML += `<br>你被${gameState.currentEnemy.name}击败了！游戏结束。`;
            
            // 游戏结束
            setTimeout(() => {
                if (combatContainer) combatContainer.style.display = 'none';
                gameState.inCombat = false;
                showDialog("游戏结束", "你被野兽击败，盗天梦境探索失败。", [
                    {text: "重新开始", action: () => location.reload()}
                ]);
            }, 2000);
        }
        
        // 更新战斗界面
        if (playerCombatHp && playerHpText) {
            playerCombatHp.style.width = `${(gameState.player.hp / gameState.player.maxHp) * 100}%`;
            playerHpText.textContent = `${gameState.player.hp}/${gameState.player.maxHp}`;
        }
        updateUI();
    }

    // 尝试逃跑
    function tryEscape() {
        if (!gameState.inCombat || !gameState.currentEnemy) return;
        
        const escapeChance = 0.5; // 50%逃跑几率
        if (Math.random() < escapeChance) {
            if (combatLog) combatLog.innerHTML += `<br>你成功逃跑了！`;
            setTimeout(endCombat, 1000);
        } else {
            if (combatLog) combatLog.innerHTML += `<br>逃跑失败！`;
            setTimeout(enemyAttack, 1000);
        }
    }

    // 结束战斗
    function endCombat() {
        gameState.inCombat = false;
        gameState.currentEnemy = null;
        if (playerState) playerState.textContent = "探索中";
        if (combatContainer) combatContainer.style.display = 'none';
        updateEnemyList();
        updateVisibleMap();
        updateUI();
    }

    // 显示对话框
    function showDialog(title, content, choices, autoClose = false) {
        gameState.inDialog = true;
        
        if (dialogTitle && dialogContent && dialogChoices) {
            dialogTitle.textContent = title;
            dialogContent.textContent = content;
            
            // 清空选择项
            dialogChoices.innerHTML = '';
            
            // 添加选择项
            choices.forEach(choice => {
                const choiceBtn = document.createElement('button');
                choiceBtn.className = 'dialog-choice';
                choiceBtn.textContent = choice.text;
                choiceBtn.addEventListener('click', () => {
                    if (choice.action) {
                        choice.action();
                    }
                    closeDialogBox();
                });
                dialogChoices.appendChild(choiceBtn);
            });
            
            // 如果没有选择项，添加默认关闭按钮
            if (choices.length === 0) {
                const closeBtn = document.createElement('button');
                closeBtn.className = 'dialog-choice';
                closeBtn.textContent = '继续';
                closeBtn.addEventListener('click', closeDialogBox);
                dialogChoices.appendChild(closeBtn);
            }
            
            dialogBox.style.display = 'block';
        }
        
        // 如果autoClose为true，3秒后自动关闭
        if (autoClose && choices.length === 0) {
            setTimeout(() => {
                if (gameState.inDialog) {
                    closeDialogBox();
                }
            }, 3000);
        }
    }

    // 关闭对话框
    function closeDialogBox() {
        if (dialogBox) dialogBox.style.display = 'none';
        gameState.inDialog = false;
    }

    // 打开背包 - 修复版
    function openInventory() {
        console.log("打开背包");
        gameState.inInventory = true;
        if (playerState) playerState.textContent = "背包中";
        
        // 确保DOM元素已初始化
        if (!inventoryContainer || !invHp || !invMp || !invHunger || !invThirst || !invAttack || !invTime) {
            console.error("背包相关DOM元素未找到，重新初始化");
            initDOMReferences();
        }
        
        // 更新背包信息
        if (invHp) invHp.textContent = `${gameState.player.hp}/${gameState.player.maxHp}`;
        if (invMp) invMp.textContent = `${gameState.player.mp}/${gameState.player.maxMp}`;
        if (invHunger) invHunger.textContent = `${gameState.player.hunger}/${gameState.player.maxHunger}`;
        if (invThirst) invThirst.textContent = `${gameState.player.thirst}/${gameState.player.maxThirst}`;
        if (invAttack) invAttack.textContent = gameState.player.attack;
        if (invTime) invTime.textContent = `第${gameState.gameTime.day}天 ${gameState.gameTime.period}`;
        
        // 更新物品列表
        updateInventoryItems();
        
        if (inventoryContainer) inventoryContainer.style.display = 'block';
    }

    // 更新背包物品列表
    function updateInventoryItems() {
        if (!itemsList) return;
        
        itemsList.innerHTML = '';
        
        const allItems = [
            {name: '兽肉', count: gameState.player.meat, icon: 'fa-drumstick-bite'},
            {name: '清水', count: gameState.player.water, icon: 'fa-tint'},
            ...gameState.player.gu.map(gu => ({name: gu, count: 1, icon: 'fa-spider'})),
            ...gameState.player.items.map(item => ({name: item, count: 1, icon: 'fa-scroll'}))
        ].filter(item => item.count > 0);
        
        if (allItems.length === 0) {
            const emptyItem = document.createElement('div');
            emptyItem.className = 'item-empty';
            emptyItem.textContent = '空空如也';
            itemsList.appendChild(emptyItem);
        } else {
            allItems.forEach(item => {
                const itemElement = document.createElement('div');
                itemElement.className = 'inv-item';
                itemElement.innerHTML = `
                    <span><i class="fas ${item.icon}"></i> ${item.name}</span>
                    <span>${item.count}</span>
                `;
                itemsList.appendChild(itemElement);
            });
        }
    }

    // 关闭背包
    function closeInventoryBox() {
        if (inventoryContainer) inventoryContainer.style.display = 'none';
        gameState.inInventory = false;
        if (playerState) playerState.textContent = "探索中";
    }

    // 吃兽肉
    function eatMeat() {
        if (gameState.player.meat > 0) {
            gameState.player.meat--;
            gameState.player.hunger = Math.min(gameState.player.maxHunger, gameState.player.hunger + 30);
            updateUI();
            updateInventoryItems();
            showDialog("食用兽肉", "你食用了一块兽肉，饥饿感减轻了。", [], true);
        } else {
            showDialog("没有兽肉", "你没有兽肉可以食用。", [], true);
        }
    }

    // 喝清水
    function drinkWater() {
        if (gameState.player.water > 0) {
            gameState.player.water--;
            gameState.player.thirst = Math.min(gameState.player.maxThirst, gameState.player.thirst + 50);
            updateUI();
            updateInventoryItems();
            showDialog("饮用清水", "你饮用了一单位清水，口渴感减轻了。", [], true);
        } else {
            showDialog("没有清水", "你没有清水可以饮用。", [], true);
        }
    }

    // 睡觉（推进时间）
    function sleep() {
        // 检查是否可以睡觉（需要羊皮纸）
        if (gameState.hasParchment) {
            gameState.gameTime.day = 2;
            gameState.gameTime.period = '子时';
            gameState.day1Completed = true;
            updateUI();
            
            closeInventoryBox();
            
            // 恢复生命值和真元
            gameState.player.hp = Math.min(gameState.player.maxHp, gameState.player.hp + 30);
            gameState.player.mp = Math.min(gameState.player.maxMp, gameState.player.mp + 50);
            
            // 触发沙枭剧情
            setTimeout(() => {
                showShaXiaoScene();
            }, 1000);
        } else {
            showDialog("无法睡觉", "你还没有找到羊皮纸，不能睡觉。", [], true);
        }
    }

    // 沙枭剧情
    function showShaXiaoScene() {
        showDialog("沙枭", "你应该庆幸，我沙枭没有杀了你，你还有命在。", [
            {text: "继续", action: showShaXiaoScene2}
        ]);
    }

    function showShaXiaoScene2() {
        showDialog("沙枭", "小子，你是一达部族的人？", [
            {text: "沉默", action: showShaXiaoScene3},
            {text: "喊爷爷", action: showShaXiaoScene4}
        ]);
    }

    function showShaXiaoScene3() {
        // 玩家受到伤害
        gameState.player.hp -= 30;
        if (gameState.player.hp < 0) gameState.player.hp = 1;
        
        showDialog("沙枭攻击", "沙枭狠狠踢中你的心口，你感到剧痛难忍。", [
            {text: "继续", action: showShaXiaoScene5}
        ]);
        updateUI();
    }

    function showShaXiaoScene5() {
        showDialog("沙枭折磨", "沙枭继续折磨你，你感到酸麻痛痒，各种感觉轮番强袭而来。", [
            {text: "继续", action: showShaXiaoScene6}
        ]);
    }

    function showShaXiaoScene6() {
        showDialog("沙枭", "吃够苦头了吧？居然敢顽抗我沙枭，哼，小子你就算是铁打的傲骨，也得给我趴下来。求饶吧，只要你叫我一声沙爷爷，爷爷我就绕过你这个孙子，啊哈哈哈！", [
            {text: "坚持沉默", action: showShaXiaoScene7},
            {text: "喊爷爷", action: showShaXiaoScene4}
        ]);
    }

    function showShaXiaoScene7() {
        // 坚持不喊爷爷，游戏失败
        showDialog("游戏结束", "你坚持不屈服，沙枭失去了耐心，直接将你杀死。盗天梦境探索失败。", [
            {text: "重新开始", action: () => location.reload()}
        ]);
    }

    function showShaXiaoScene4() {
        // 喊爷爷，获得蛊虫
        showDialog("屈服", "爷...爷爷...", [
            {text: "继续", action: showShaXiaoScene8}
        ]);
    }

    function showShaXiaoScene8() {
        // 玩家获得蛊虫
        gameState.player.gu.push('沙坑蛊', '炊烟蛊', '清水蛊');
        
        showDialog("获得蛊虫", "沙枭满意地笑了，给了你三只蛊虫：沙坑蛊、炊烟蛊、清水蛊。", [
            {text: "继续", action: showShaXiaoScene9}
        ]);
        updateUI();
    }

    function showShaXiaoScene9() {
        showDialog("沙枭的计划", "沙枭告诉你，他会放出沙狼追击你，实则是将你赶回部族。", [
            {text: "开始逃脱", action: startChaseScene}
        ]);
    }

    // 开始追逐战
    function startChaseScene() {
        gameState.inChase = true;
        gameState.chaseStep = 0;
        gameState.chaseTimeLeft = 30;
        
        // 重置追逐步骤
        document.querySelectorAll('.chase-step').forEach(step => {
            step.classList.remove('active', 'completed');
        });
        
        // 激活第一步
        document.getElementById('step1').classList.add('active');
        
        if (chaseLog) chaseLog.textContent = "沙枭引来了三只沙狼！快使用蛊虫逃脱！";
        if (chaseContainer) chaseContainer.style.display = 'block';
        
        // 开始计时
        gameState.chaseTimer = setInterval(() => {
            gameState.chaseTimeLeft--;
            if (chaseTimer) chaseTimer.textContent = gameState.chaseTimeLeft;
            
            if (gameState.chaseTimeLeft <= 0) {
                // 时间到，追逐失败
                chaseFailed();
            }
        }, 1000);
    }

    // 使用蛊虫（追逐战）
    function useChaseGu(type) {
        if (!gameState.inChase) return;
        
        const correctOrder = ['sandpit', 'water', 'smoke'];
        
        if (type === correctOrder[gameState.chaseStep]) {
            // 正确使用蛊虫
            document.querySelectorAll('.chase-step')[gameState.chaseStep].classList.remove('active');
            document.querySelectorAll('.chase-step')[gameState.chaseStep].classList.add('completed');
            
            gameState.chaseStep++;
            
            if (gameState.chaseStep < 3) {
                document.querySelectorAll('.chase-step')[gameState.chaseStep].classList.add('active');
                if (chaseLog) chaseLog.textContent = `正确使用了${type === 'sandpit' ? '沙坑蛊' : type === 'water' ? '清水蛊' : '炊烟蛊'}！继续下一步。`;
            } else {
                // 所有步骤完成，追逐成功
                chaseSuccess();
            }
        } else {
            // 错误使用蛊虫
            if (chaseLog) chaseLog.textContent = `错误！应该使用${gameState.chaseStep === 0 ? '沙坑蛊' : gameState.chaseStep === 1 ? '清水蛊' : '炊烟蛊'}！`;
            // 错误使用扣减时间
            gameState.chaseTimeLeft = Math.max(0, gameState.chaseTimeLeft - 5);
            if (chaseTimer) chaseTimer.textContent = gameState.chaseTimeLeft;
        }
    }

    // 追逐成功
    function chaseSuccess() {
        if (gameState.chaseTimer) {
            clearInterval(gameState.chaseTimer);
        }
        gameState.inChase = false;
        if (chaseContainer) chaseContainer.style.display = 'none';
        
        showDialog("逃脱成功", "你成功使用蛊虫击退了沙狼，被赶回了部族。第一幕完成！", [
            {text: "进入第二幕", action: () => {
                showDialog("第一幕完成", "恭喜完成第一幕！第二幕（族内大比）开发中...", [
                    {text: "重新开始", action: () => location.reload()}
                ]);
            }}
        ]);
    }

    // 追逐失败
    function chaseFailed() {
        if (gameState.chaseTimer) {
            clearInterval(gameState.chaseTimer);
        }
        gameState.inChase = false;
        if (chaseContainer) chaseContainer.style.display = 'none';
        
        showDialog("追逐失败", "你没有在规定时间内正确使用蛊虫，被沙狼追上并杀死。", [
            {text: "重新开始", action: () => location.reload()}
        ]);
    }

    // 推进游戏时间
    function advanceGameTime() {
        gameState.gameTime.day++;
        gameState.gameTime.period = '子时';
        updateUI();
    }

    // 更新UI
    function updateUI() {
        // 更新状态条
        if (hpBar) hpBar.style.width = `${(gameState.player.hp / gameState.player.maxHp) * 100}%`;
        if (mpBar) mpBar.style.width = `${(gameState.player.mp / gameState.player.maxMp) * 100}%`;
        if (hungerBar) hungerBar.style.width = `${(gameState.player.hunger / gameState.player.maxHunger) * 100}%`;
        if (thirstBar) thirstBar.style.width = `${(gameState.player.thirst / gameState.player.maxThirst) * 100}%`;
        
        // 更新状态文本
        if (hpText) hpText.textContent = `${gameState.player.hp}/${gameState.player.maxHp}`;
        if (mpText) mpText.textContent = `${gameState.player.mp}/${gameState.player.maxMp}`;
        if (hungerText) hungerText.textContent = `${gameState.player.hunger}/${gameState.player.maxHunger}`;
        if (thirstText) thirstText.textContent = `${gameState.player.thirst}/${gameState.player.maxThirst}`;
        if (attackText) attackText.textContent = gameState.player.attack;
        
        // 更新物品文本
        if (meatText) meatText.textContent = gameState.player.meat;
        if (waterText) waterText.textContent = gameState.player.water;
        if (guText) guText.textContent = gameState.player.gu.length > 0 ? gameState.player.gu.join(', ') : '无';
        if (parchmentText) parchmentText.textContent = gameState.hasParchment ? '有' : '无';
        
        // 更新时间
        if (gameTimeElement) gameTimeElement.textContent = `第${gameState.gameTime.day}天 ${gameState.gameTime.period}`;
        
        // 更新敌人列表
        updateEnemyList();
    }
});