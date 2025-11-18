// === DOM Элементы ===
const mainMenu = document.getElementById("main-menu");
const gameScreen = document.getElementById("game-screen");
const gameOverScreen = document.getElementById("game-over-screen");
const gameField = document.getElementById("game-field");
const scoreDisplay = document.getElementById("score-display");
const timerDisplay = document.getElementById("timer-display");
const meltsDisplay = document.getElementById("melts-display");
const finalScoreDisplay = document.getElementById("final-score-display");
const rulesModal = document.getElementById("rules-modal");

// === Переменные Игры ===
let score = 0;
let melts = 0;
let timer = 90; // Время игры в секундах
const MELT_LIMIT = 5;
let gameInterval;
let spawnInterval;
let snowmen = []; // Массив для отслеживания активных снеговиков
let snowFallInterval; // Для снежинок

// === Настройки Снеговиков ===
const SNOWMAN_MELT_TIME = 2000; // 2 секунды
const BONUS_MELT_TIME = 3000; // 3 секунды
const SNOWMAN_SIZE = 150; // Размер снеговиков

// === Настройки Снега ===
const MAX_SNOWFLAKES = 50; // Максимальное количество снежинок
const SNOWFLAKE_SPAWN_INTERVAL = 300; // Спавн новой снежинки каждые 0.3 секунды

// === Утилиты ===
function getRandom(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// === ЛОГИКА ИГРОВОГО ЦИКЛА ===

function startGame() {
  // 1. Сброс состояния
  score = 0;
  melts = 0;
  timer = 90;
  snowmen.forEach((s) => s.element.remove());
  snowmen = [];

  // Удаляем все старые снежинки перед стартом новой игры
  document.querySelectorAll(".snowflake").forEach((sf) => sf.remove());

  // 2. Обновление HUD
  scoreDisplay.textContent = score;
  meltsDisplay.textContent = melts;
  timerDisplay.textContent = timer;

  // 3. Запуск интервалов
  gameInterval = setInterval(updateGame, 1000);
  spawnInterval = setInterval(spawnSnowman, 1000); // Спавн каждую секунду
  snowFallInterval = setInterval(spawnSnowflake, SNOWFLAKE_SPAWN_INTERVAL); // Запуск снегопада

  // 4. Переключение экрана
  mainMenu.classList.remove("active");
  gameOverScreen.classList.remove("active");
  gameScreen.classList.add("active");
}

function endGame() {
  clearInterval(gameInterval);
  clearInterval(spawnInterval);
  clearInterval(snowFallInterval); // Останавливаем снегопад

  // Остановить все таяния снеговиков
  snowmen.forEach((s) => clearTimeout(s.meltTimer));

  // Удаляем всех оставшихся снеговиков
  snowmen.forEach((s) => s.element.remove());
  snowmen = [];

  // Обновление экрана проигрыша
  finalScoreDisplay.textContent = score;

  // Переключение экрана
  gameScreen.classList.remove("active");
  gameOverScreen.classList.add("active");
}

function updateGame() {
  timer--;
  timerDisplay.textContent = timer;

  if (timer <= 0) {
    endGame();
  }
}

function handleMelt(snowman) {
  // 1. Увеличиваем счетчик растаявших
  melts++;
  meltsDisplay.textContent = melts;

  // 2. Удаляем снеговика из DOM и массива
  // Добавляем класс для плавного исчезания перед полным удалением
  snowman.element.classList.add("melting");
  setTimeout(() => {
    snowman.element.remove();
    snowmen = snowmen.filter((s) => s.id !== snowman.id);
  }, 2000); // Время должно соответствовать transition в CSS

  // 3. Проверка на Game Over
  if (melts >= MELT_LIMIT) {
    endGame();
  }
}

function handleHit(event, snowman) {
  event.stopPropagation(); // Предотвратить касание родительских элементов

  // 1. Снеговик-Злюка
  if (snowman.type === "zlyuka") {
    score = Math.max(0, score - 10); // Штраф
  } else {
    // Обычный или Бонусный снеговик
    score += snowman.type === "bonus" ? 30 : 10;
  }
  scoreDisplay.textContent = score;

  // 2. Очищаем таймер таяния и удаляем
  clearTimeout(snowman.meltTimer);
  snowman.element.remove();
  snowmen = snowmen.filter((s) => s.id !== snowman.id);

  // (Опционально) Добавить быстрый эффект "замерзания"
}

// === ЛОГИКА СПАВНА ===

function spawnSnowman() {
  const fieldWidth = gameField.clientWidth;
  const fieldHeight = gameField.clientHeight;

  // Вычисляем случайную позицию, чтобы снеговик не выходил за границы
  const x = getRandom(0, fieldWidth - SNOWMAN_SIZE);
  const y = getRandom(0, fieldHeight - SNOWMAN_SIZE);

  // Случайный выбор типа: 10% Бонус, 15% Злюка, 75% Обычный
  let type = "normal";
  const rand = Math.random();
  if (rand < 0.1) {
    type = "bonus";
  } else if (rand < 0.25) {
    // 10% + 15%
    type = "zlyuka";
  }

  const meltTime = type === "bonus" ? BONUS_MELT_TIME : SNOWMAN_MELT_TIME;

  // Создание DOM элемента
  const snowmanElement = document.createElement("div");
  snowmanElement.className = "snowman " + type; // Добавляем класс для типа
  snowmanElement.style.left = `${x}px`;
  snowmanElement.style.top = `${y}px`;

  // Объект с данными снеговика
  const newSnowman = {
    id: Date.now() + Math.random(),
    element: snowmanElement,
    type: type,
    meltTimer: null,
  };

  // Настройка таяния
  newSnowman.meltTimer = setTimeout(() => {
    handleMelt(newSnowman);
  }, meltTime);

  // Обработчик касания (поддержка тачпанели)
  snowmanElement.addEventListener("touchstart", (event) =>
    handleHit(event, newSnowman)
  );
  // Добавляем элемент и объект
  gameField.appendChild(snowmanElement);
  snowmen.push(newSnowman);
}

// === ЛОГИКА СНЕГОПАДА ===

function spawnSnowflake() {
  // Не спавним, если уже много снежинок
  if (document.querySelectorAll(".snowflake").length >= MAX_SNOWFLAKES) {
    return;
  }

  const snowflake = document.createElement("div");
  snowflake.classList.add("snowflake");

  // Случайная позиция по X
  snowflake.style.left = `${getRandom(0, gameField.clientWidth)}px`;
  // Случайный размер снежинки
  const size = getRandom(10, 30); // От 10 до 30 пикселей
  snowflake.style.width = `${size}px`;
  snowflake.style.height = `${size}px`;

  // Устанавливаем случайную задержку анимации для разнообразия
  snowflake.style.animationDelay = `${getRandom(0, 5000) / 1000}s`; // От 0 до 5 секунд
  // Устанавливаем случайную продолжительность анимации
  snowflake.style.animationDuration = `${getRandom(8, 15)}s`; // От 8 до 15 секунд

  gameField.appendChild(snowflake);

  // Удаляем снежинку после завершения анимации, чтобы не накапливались DOM-элементы
  snowflake.addEventListener("animationend", () => {
    snowflake.remove();
  });
}

// === ИНИЦИАЛИЗАЦИЯ И ОБРАБОТЧИКИ КНОПОК ===

// 1. Кнопка "Начать Игру"
document.getElementById("start-button").addEventListener("click", startGame);

// 2. Кнопка "Сыграть Снова"
document.getElementById("restart-button").addEventListener("click", startGame);

// 3. Кнопка "В Главное Меню"
document.getElementById("menu-return-button").addEventListener("click", () => {
  gameOverScreen.classList.remove("active");
  mainMenu.classList.add("active");
});

// 4. Правила
document.getElementById("rules-button").addEventListener("click", () => {
  rulesModal.style.display = "flex";
});

document.getElementById("close-rules-button").addEventListener("click", () => {
  rulesModal.style.display = "none";
});

// Инициализация при загрузке (показ меню)
document.addEventListener("DOMContentLoaded", () => {
  mainMenu.classList.add("active");
});

// Добавляем начальный фон меню
document.addEventListener("DOMContentLoaded", () => {
  const mainMenuBg = document.createElement("div");
  mainMenuBg.style.cssText = `
        position: absolute;
        width: 100%;
        height: 100%;
        background: url('images/main_menu_bg.jpg') no-repeat center center / cover;
        z-index: -1;
    `;
  mainMenu.prepend(mainMenuBg); // Добавляем фон в начало меню
});
