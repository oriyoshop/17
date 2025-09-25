// ==================== СИСТЕМА ПОЛЬЗОВАТЕЛЕЙ ====================
let currentUser = null;
let allUsers = {};

// Звуковые эффекты
const sounds = {
    correct: new Audio('sounds/correct.mp3'),
    wrong: new Audio('sounds/wrong.mp3')
};

function playSound(isCorrect) {
    if (isCorrect) {
        sounds.correct.cloneNode(true).play();
    } else {
        sounds.wrong.cloneNode(true).play();
    }
}

// Генерация 7-значного ID
function generateShortUserId() {
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

// Показать форму регистрации
function showRegister() {
    document.getElementById('authForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
}

// Показать форму входа
function showLogin() {
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('authForm').style.display = 'block';
}

// Регистрация
function register() {
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;

    if (username.length < 3) {
        alert('Логин должен быть не менее 3 символов');
        return;
    }
    if (password.length < 4) {
        alert('Пароль должен быть не менее 4 символов');
        return;
    }
    if (password !== confirmPassword) {
        alert('Пароли не совпадают');
        return;
    }

    // Проверка на существующего пользователя
    getAllUsersFromFirebase((users) => {
        allUsers = users;
        for (const userId in allUsers) {
            if (allUsers[userId].username.toLowerCase() === username.toLowerCase()) {
                alert('Этот логин уже занят!');
                return;
            }
        }

        const userId = generateShortUserId();
        const userData = {
            id: userId,
            username: username,
            password: password,
            createdAt: new Date().toISOString(),
            stats: {
                totalSolved: 0,
                totalCorrect: 0,
                totalTime: 0,
                bestStreak: 0,
                level: 1,
                friends: []
            }
        };

        // Сохраняем в Firebase
        saveUserToFirebase(userData).then(() => {
            currentUser = userData;
            localStorage.setItem('currentUser', JSON.stringify(userData));
            
            document.getElementById('authModal').style.display = 'none';
            updateUserInterface();
            alert(`🎉 Добро пожаловать, ${username}!\nВаш ID: ${userId}`);
        });
    });
}

// Вход в аккаунт
function login() {
    const username = document.getElementById('authUsername').value.trim();
    const password = document.getElementById('authPassword').value;

    getAllUsersFromFirebase((users) => {
        allUsers = users;
        let foundUser = null;
        for (const userId in allUsers) {
            const user = allUsers[userId];
            if (user.username.toLowerCase() === username.toLowerCase() && user.password === password) {
                foundUser = user;
                break;
            }
        }

        if (foundUser) {
            currentUser = foundUser;
            localStorage.setItem('currentUser', JSON.stringify(foundUser));
            document.getElementById('authModal').style.display = 'none';
            updateUserInterface();
            alert(`✅ Добро пожаловать назад, ${username}!`);
        } else {
            alert('❌ Неверный логин или пароль');
        }
    });
}

// Выход из аккаунта
function logout() {
    if (confirm('Вы уверены, что хотите выйти?')) {
        currentUser = null;
        localStorage.removeItem('currentUser');
        document.getElementById('authModal').style.display = 'flex';
        updateUserInterface();
    }
}

// Загрузка пользователя при старте
function loadUser() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        
        // Проверяем, что пользователь существует в Firebase
        getUserFromFirebase(currentUser.id).then((snapshot) => {
            if (snapshot.exists()) {
                currentUser = snapshot.val();
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                document.getElementById('authModal').style.display = 'none';
                updateUserInterface();
            } else {
                localStorage.removeItem('currentUser');
                currentUser = null;
            }
        });
    }
    
    // Загружаем всех пользователей
    getAllUsersFromFirebase((users) => {
        allUsers = users;
    });
}

// Обновление интерфейса пользователя
function updateUserInterface() {
    const greeting = document.getElementById('userGreeting');
    if (currentUser) {
        greeting.textContent = `👋 Привет, ${currentUser.username}! (ID: ${currentUser.id})`;
    } else {
        greeting.textContent = 'Гость';
    }
}

// Показать профиль
function showProfile() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>👤 Мой профиль</h2>
            <div class="user-id">ID: ${currentUser.id}</div>
            
            <div style="margin: 20px 0;">
                <h3>📊 Статистика</h3>
                <p>🔸 Уровень: ${currentUser.stats.level}</p>
                <p>🔸 Всего решено: ${currentUser.stats.totalSolved}</p>
                <p>🔸 Лучшая серия: ${currentUser.stats.bestStreak}</p>
                <p>🔸 Друзей: ${currentUser.stats.friends.length}</p>
            </div>

            <div style="margin: 20px 0;">
                <h3>✏️ Изменить данные</h3>
                <input type="text" id="profileUsername" value="${currentUser.username}" placeholder="Новый логин" style="width: 100%; margin: 5px 0;">
                <input type="password" id="profilePassword" placeholder="Новый пароль" style="width: 100%; margin: 5px 0;">
                <button onclick="updateProfile()" class="btn primary" style="width: 100%; margin: 10px 0;">💾 Сохранить</button>
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Обновить профиль
function updateProfile() {
    const newUsername = document.getElementById('profileUsername').value.trim();
    const newPassword = document.getElementById('profilePassword').value;

    if (newUsername.length < 3) {
        alert('Логин должен быть не менее 3 символов');
        return;
    }

    // Проверка логина
    for (const userId in allUsers) {
        if (allUsers[userId].username.toLowerCase() === newUsername.toLowerCase() && userId !== currentUser.id) {
            alert('Этот логин уже занят!');
            return;
        }
    }

    currentUser.username = newUsername;
    if (newPassword) {
        if (newPassword.length < 4) {
            alert('Пароль должен быть не менее 4 символов');
            return;
        }
        currentUser.password = newPassword;
    }

    allUsers[currentUser.id] = currentUser;
    saveUserToFirebase(currentUser);
    localStorage.setItem('currentUser', JSON.stringify(currentUser));

    updateUserInterface();
    alert('✅ Профиль обновлен!');
    document.querySelector('.modal')?.remove();
}

// Показать друзей
function showFriends() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>👥 Система друзей</h2>
            
            <div style="margin: 15px 0;">
                <h3>🔍 Найти друга</h3>
                <input type="text" id="searchFriend" placeholder="Введите ID друга (7 цифр)" style="width: 100%; padding: 10px;">
                <button onclick="searchFriend()" class="btn primary" style="width: 100%; margin: 10px 0;">🔎 Найти</button>
                <div id="friendsResults"></div>
            </div>

            <div style="margin: 15px 0;">
                <h3>📞 Мои друзья</h3>
                <div id="myFriendsList"></div>
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    updateFriendsList();
}

// Поиск друга
function searchFriend() {
    const searchId = document.getElementById('searchFriend').value.trim();
    const resultDiv = document.getElementById('friendsResults');
    
    if (searchId === currentUser.id) {
        resultDiv.innerHTML = '<p style="color: #666;">🤔 Это ваш собственный ID</p>';
        return;
    }

    if (allUsers[searchId]) {
        const user = allUsers[searchId];
        const isFriend = currentUser.stats.friends.includes(user.id);
        
        resultDiv.innerHTML = `
            <div style="padding: 15px; margin: 10px 0; border: 1px solid #ddd; border-radius: 10px;">
                <div>
                    <strong>${user.username}</strong><br>
                    <small>ID: ${user.id}</small><br>
                    Уровень: ${user.stats.level}
                </div>
                ${isFriend ? 
                    '<span style="color: green;">✅ В друзьях</span>' : 
                    '<button onclick="addFriend(\'' + user.id + '\')" class="btn primary">➕ Добавить</button>'
                }
            </div>
        `;
    } else {
        resultDiv.innerHTML = '<p style="color: #ef4444;">❌ Пользователь не найден</p>';
    }
}

// Добавить друга
function addFriend(userId) {
    if (!currentUser.stats.friends.includes(userId)) {
        currentUser.stats.friends.push(userId);
        saveUserToFirebase(currentUser);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        alert('✅ Друг добавлен!');
        updateFriendsList();
    } else {
        alert('❌ Этот пользователь уже у вас в друзьях!');
    }
}

// Обновить список друзей
function updateFriendsList() {
    const friendsListDiv = document.getElementById('myFriendsList');
    if (!friendsListDiv) return;
    
    if (currentUser.stats.friends.length === 0) {
        friendsListDiv.innerHTML = '<p style="color: #666;">😔 У вас пока нет друзей</p>';
        return;
    }
    
    let html = '';
    currentUser.stats.friends.forEach(friendId => {
        if (allUsers[friendId]) {
            const friend = allUsers[friendId];
            html += `
                <div style="padding: 15px; margin: 10px 0; border: 1px solid #ddd; border-radius: 10px; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>${friend.username}</strong><br>
                        <small>ID: ${friend.id}</small><br>
                        Уровень: ${friend.stats.level} | Решено: ${friend.stats.totalSolved}
                    </div>
                    <button onclick="removeFriend('${friend.id}')" class="btn danger">🗑️ Удалить</button>
                </div>
            `;
        }
    });
    friendsListDiv.innerHTML = html;
}

// Удалить друга
function removeFriend(userId) {
    currentUser.stats.friends = currentUser.stats.friends.filter(id => id !== userId);
    saveUserToFirebase(currentUser);
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    alert('✅ Друг удален');
    updateFriendsList();
}

// ==================== МУЛЬТИПЛЕЕР ====================
function showMultiplayerMenu() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>🎮 Мультиплеер</h2>
            
            <div style="margin: 20px 0;">
                <button onclick="createMultiplayerRoom()" class="btn primary" style="width: 100%; margin: 10px 0;">
                    🏠 Создать комнату
                </button>
                
                <div style="display: flex; gap: 10px; margin: 10px 0;">
                    <input type="text" id="roomCode" placeholder="Код комнаты" style="flex: 1; padding: 10px;">
                    <button onclick="joinMultiplayerRoom()" class="btn primary">🔗 Присоединиться</button>
                </div>
            </div>

            <div id="multiplayerStatus" style="margin: 15px 0; padding: 10px; background: #f0f0f0; border-radius: 5px;"></div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function createMultiplayerRoom() {
    const settings = {
        difficulty: document.getElementById('difficulty').value,
        operations: Array.from(document.querySelectorAll('.operations input:checked')).map(cb => cb.value),
        duration: parseInt(document.getElementById('duration').value),
        allowNegatives: document.getElementById('negatives').value === 'yes'
    };

    multiplayer.createRoom(settings).then(() => {
        document.getElementById('multiplayerStatus').innerHTML = `
            <strong>🎉 Комната создана!</strong><br>
            <strong>Код: ${multiplayer.roomId}</strong><br>
            Поделись этим кодом с друзьями!<br>
            <button onclick="startMultiplayerGame()" class="btn primary" style="margin-top: 10px;">🎮 Начать игру</button>
        `;
        
        // Показываем панель мультиплеера
        document.getElementById('multiplayerPanel').style.display = 'block';
        
        // Синхронизация с другими игроками
        multiplayer.syncGame((room) => {
            updateMultiplayerUI(room);
        });
    });
}

function joinMultiplayerRoom() {
    const roomCode = document.getElementById('roomCode').value.trim().toUpperCase();
    if (!roomCode) {
        alert('Введите код комнаты!');
        return;
    }

    multiplayer.joinRoom(roomCode).then(() => {
        document.getElementById('multiplayerStatus').innerHTML = `
            <strong>✅ Присоединились к комнате!</strong><br>
            Код: ${multiplayer.roomId}<br>
            Ожидаем начала игры...
        `;
        
        // Показываем панель мультиплеера
        document.getElementById('multiplayerPanel').style.display = 'block';
        
        multiplayer.syncGame((room) => {
            updateMultiplayerUI(room);
        });
    }).catch(() => {
        alert('❌ Комната не найдена!');
    });
}

function updateMultiplayerUI(room) {
    let playersHtml = '';
    for (const playerId in room.players) {
        const player = room.players[playerId];
        const isCurrent = playerId === currentUser.id;
        playersHtml += `
            <div class="player-badge" style="${isCurrent ? 'background: rgba(255,255,255,0.4); font-weight: bold;' : ''}">
                ${player.username}${isCurrent ? ' (Вы)' : ''}: ${player.score} очков
                ${player.streak > 0 ? ` 🔥${player.streak}` : ''}
            </div>
        `;
    }
    
    document.getElementById('multiplayerInfo').innerHTML = playersHtml;
    
    // Если хост начал игру и есть текущая проблема
    if (room.gameStarted && room.currentProblem) {
        document.getElementById('equation').textContent = room.currentProblem.equation;
        currentAnswer = room.currentProblem.answer;
    }
}

function startMultiplayerGame() {
    if (multiplayer.isHost) {
        // Хост начинает игру
        startGame();
        
        // Обновляем статус комнаты
        firebase.database().ref('rooms/' + multiplayer.roomId).update({
            gameStarted: true
        });

        // Синхронизируем проблемы с другими игроками
        setInterval(() => {
            if (multiplayer.roomId && multiplayer.isHost) {
                multiplayer.updateProblem({
                    equation: document.getElementById('equation').textContent,
                    answer: currentAnswer
                });
            }
        }, 1000);
    }
}

// ==================== ИГРОВАЯ ЛОГИКА ====================
let timer = null;
let totalTime = 60;
let timeLeft = 60;
let currentAnswer = 0;
let attempted = 0, solved = 0, wrong = 0, skipped = 0, streak = 0;

// Генерация примера
function genEquation() {
    const diff = multiplayer.roomId ? multiplayer.settings.difficulty : document.getElementById('difficulty').value;
    const ops = multiplayer.roomId ? multiplayer.settings.operations : 
                Array.from(document.querySelectorAll('.operations input:checked')).map(cb => cb.value);
    if (ops.length === 0) ops.push('+');

    let a, b, op, ans;

    do {
        if (diff === 'easy') { 
            a = Math.floor(Math.random() * 12) + 1; 
            b = Math.floor(Math.random() * 12) + 1; 
        } else if (diff === 'medium') { 
            a = Math.floor(Math.random() * 40) + 10; 
            b = Math.floor(Math.random() * 40) + 10; 
        } else { 
            a = Math.floor(Math.random() * 150) + 50; 
            b = Math.floor(Math.random() * 100) + 50; 
        }

        op = ops[Math.floor(Math.random() * ops.length)];

        if (op === '+') ans = a + b;
        else if (op === '-') ans = a - b;
        else if (op === '*') ans = a * b;
        else if (op === '/') {
            b = Math.floor(Math.random() * 12) + 1;
            a = b * (Math.floor(Math.random() * 12) + 1);
            ans = a / b;
        }

        const allowNegatives = multiplayer.roomId ? multiplayer.settings.allowNegatives : 
                              document.getElementById('negatives').value === 'yes';
        if (!allowNegatives && ans < 0) continue;

        currentAnswer = ans;
        break;
    } while (true);

    document.getElementById('equation').textContent = `${a} ${op} ${b} = ?`;
    
    // В мультиплеере синхронизируем проблему
    if (multiplayer.roomId && multiplayer.isHost) {
        multiplayer.updateProblem({
            equation: `${a} ${op} ${b} = ?`,
            answer: ans
        });
    }
}

// Обновление статистики
function updateStats() {
    document.getElementById('score').textContent = solved;
    document.getElementById('streak').textContent = streak;
    const acc = attempted ? Math.round((solved / attempted) * 100) : 0;
    document.getElementById('accuracy').textContent = acc + '%';
    const timePassed = totalTime - timeLeft;
    const speedVal = timePassed > 0 ? ((solved / timePassed) * 60).toFixed(1) : '0.0';
    document.getElementById('speed').textContent = speedVal;
    
    // В мультиплеере обновляем счет
    if (multiplayer.roomId) {
        multiplayer.updatePlayerScore(solved, streak);
    }
}

// Старт игры
function startGame() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }

    solved = 0; wrong = 0; skipped = 0; streak = 0; attempted = 0;
    totalTime = multiplayer.roomId ? multiplayer.settings.duration : 
                parseInt(document.getElementById('duration').value) || 60;
    timeLeft = totalTime;

    document.getElementById('answer').disabled = false;
    document.getElementById('submitBtn').disabled = false;
    document.getElementById('skipBtn').disabled = false;
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;

    genEquation();
    document.getElementById('answer').focus();

    timer = setInterval(() => {
        timeLeft -= 0.1;
        if (timeLeft <= 0) {
            stopGame(true);
            return;
        }

        const percent = timeLeft / totalTime;
        document.getElementById('bar').style.transform = `scaleX(${percent})`;

        const minutes = Math.floor(timeLeft / 60);
        const seconds = Math.floor(timeLeft % 60);
        document.getElementById('timeText').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }, 100);
}

// Стоп игры
function stopGame(timeup = false) {
    clearInterval(timer);

    document.getElementById('answer').disabled = true;
    document.getElementById('submitBtn').disabled = true;
    document.getElementById('skipBtn').disabled = true;
    document.getElementById('startBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;

    const acc = attempted ? Math.round((solved / attempted) * 100) : 0;
    const message = timeup ? 
        `⏰ Время вышло! Решено: ${solved}/${attempted} (${acc}%)` : 
        `⏹️ Остановлено. Решено: ${solved}/${attempted} (${acc}%)`;

    document.getElementById('feedback').textContent = message;
    document.getElementById('feedback').className = 'feedback';

    // Сохраняем статистику
    if (currentUser) {
        currentUser.stats.totalSolved += solved;
        currentUser.stats.totalCorrect += solved;
        currentUser.stats.totalTime += totalTime;
        currentUser.stats.bestStreak = Math.max(currentUser.stats.bestStreak, streak);

        // Повышение уровня
        const newLevel = Math.floor(currentUser.stats.totalSolved / 10) + 1;
        if (newLevel > currentUser.stats.level) {
            currentUser.stats.level = newLevel;
            alert(`🎉 Поздравляем! Вы достигли ${newLevel} уровня!`);
        }

        saveUserToFirebase(currentUser);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
}

// Отправить ответ
function submitAnswer() {
    const val = parseInt(document.getElementById('answer').value);
    if (isNaN(val)) return;

    attempted++;
    if (val === currentAnswer) {
        solved++;
        streak++;
        document.getElementById('feedback').textContent = '✅ Верно!';
        document.getElementById('feedback').className = 'feedback ok';
        playSound(true);
    } else {
        wrong++;
        streak = 0;
        document.getElementById('feedback').textContent = `❌ Неверно! Правильно: ${currentAnswer}`;
        document.getElementById('feedback').className = 'feedback bad';
        playSound(false);
    }

    updateStats();
    document.getElementById('answer').value = '';
    genEquation();
    document.getElementById('answer').focus();
}

// Пропустить вопрос
function skipAnswer() {
    skipped++;
    attempted++;
    streak = 0;
    document.getElementById('feedback').textContent = `⏭️ Пропущено! Правильно: ${currentAnswer}`;
    document.getElementById('feedback').className = 'feedback bad';
    playSound(false);

    updateStats();
    document.getElementById('answer').value = '';
    genEquation();
    document.getElementById('answer').focus();
}

// Обработчики клавиш
document.getElementById('answer').addEventListener('keyup', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) submitAnswer();
    else if (e.key === 'Enter' && e.shiftKey) skipAnswer();
});

// Смена темы
function toggleTheme() {
    document.body.classList.toggle('dark');
}

// Секретная комбинация для админки
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        showAdminPanel();
    }
});

// Админ-панель
function showAdminPanel() {
    let usersHtml = '<h2>👨‍💼 Все пользователи</h2>';
    let userCount = 0;
    
    for (const userId in allUsers) {
        const user = allUsers[userId];
        usersHtml += `
            <div style="padding: 10px; margin: 8px 0; border-bottom: 1px solid #eee;">
                <strong>${user.username}</strong> (ID: ${user.id})<br>
                Уровень: ${user.stats.level} | Решено: ${user.stats.totalSolved}<br>
                Друзей: ${user.stats.friends.length} | Дата: ${new Date(user.createdAt).toLocaleDateString()}
            </div>
        `;
        userCount++;
    }
    
    usersHtml += `<p><strong>Всего пользователей: ${userCount}</strong></p>`;
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            ${usersHtml}
            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Загружаем пользователя при старте
loadUser();