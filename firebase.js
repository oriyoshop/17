// ==================== FIREBASE КОНФИГУРАЦИЯ ====================
const firebaseConfig = {
    apiKey: "AIzaSyBcRGT2OJGI_FLVq3eziP2nbcUU-7en5gA",
    authDomain: "math-game-online-5c592.firebaseapp.com",
    databaseURL: "https://math-game-online-5c592-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "math-game-online-5c592",
    storageBucket: "math-game-online-5c592.firebasestorage.app",
    messagingSenderId: "321229381821",
    appId: "1:321229381821:web:f586db140179bc17c5d7d4"
};

// Инициализация Firebase
firebase.initializeApp(firebaseConfig);

// ==================== FIREBASE ФУНКЦИИ ====================
function saveUserToFirebase(userData) {
    return firebase.database().ref('users/' + userData.id).set(userData);
}

function getUserFromFirebase(userId) {
    return firebase.database().ref('users/' + userId).once('value');
}

function getAllUsersFromFirebase(callback) {
    firebase.database().ref('users/').on('value', (snapshot) => {
        callback(snapshot.val() || {});
    });
}

// Система комнат для мультиплеера
class MultiplayerGame {
    constructor() {
        this.roomId = null;
        this.isHost = false;
        this.players = {};
        this.currentProblem = null;
    }
    
    // Создание комнаты
    createRoom(settings) {
        this.roomId = this.generateRoomId();
        this.isHost = true;
        this.settings = settings;
        
        const roomData = {
            host: currentUser.id,
            settings: settings,
            players: {
                [currentUser.id]: {
                    username: currentUser.username,
                    score: 0,
                    streak: 0,
                    isReady: true
                }
            },
            currentProblem: null,
            gameStarted: false,
            createdAt: new Date().toISOString()
        };
        
        return firebase.database().ref('rooms/' + this.roomId).set(roomData);
    }
    
    // Присоединение к комнате
    joinRoom(roomId) {
        this.roomId = roomId;
        this.isHost = false;
        
        return firebase.database().ref('rooms/' + roomId).once('value').then((snapshot) => {
            if (snapshot.exists()) {
                const room = snapshot.val();
                this.settings = room.settings;
                
                // Добавляем игрока в комнату
                return firebase.database().ref('rooms/' + roomId + '/players/' + currentUser.id).set({
                    username: currentUser.username,
                    score: 0,
                    streak: 0,
                    isReady: true
                });
            }
        });
    }
    
    // Генерация ID комнаты
    generateRoomId() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }
    
    // Синхронизация состояния игры
    syncGame(callback) {
        return firebase.database().ref('rooms/' + this.roomId).on('value', (snapshot) => {
            if (snapshot.exists()) {
                const room = snapshot.val();
                callback(room);
            }
        });
    }
    
    // Обновление проблемы для всех игроков
    updateProblem(problem) {
        return firebase.database().ref('rooms/' + this.roomId + '/currentProblem').set(problem);
    }
    
    // Обновление счета игрока
    updatePlayerScore(score, streak) {
        return firebase.database().ref('rooms/' + this.roomId + '/players/' + currentUser.id).update({
            score: score,
            streak: streak
        });
    }
}

const multiplayer = new MultiplayerGame();