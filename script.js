// گرفتن عناصر HTML
const menuScreen = document.getElementById('menu');
const gameScreen = document.getElementById('game-container');
const gameOverScreen = document.getElementById('game-over');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');
const languageSelect = document.getElementById('language');
const loadingMessage = document.getElementById('loading-message');
const gameArea = document.getElementById('game-area');
const wordInput = document.getElementById('word-input');
const scoreDisplay = document.getElementById('score');
const livesDisplay = document.getElementById('lives');
const speedDisplay = document.getElementById('speed');
const finalScoreDisplay = document.getElementById('final-score');

// متغیرهای بازی
let score = 0;
let lives = 3;
let allWords = []; // آرایه بزرگ تمام کلمات
let usedWords = new Set(); // برای جلوگیری از تکرار
let isGameRunning = false;
let gameInterval;
let wordCreationInterval;
let currentLanguage = 'dari';

// متغیرهای برای سختی تطبیق‌پذیر
let gameSpeed = 2; // سرعت اولیه حرکت کلمات
let wordCreationDelay = 2500; // فاصله زمانی اولیه تولید کلمات
let speedMultiplier = 1.0;

// منابع کلمات بزرگ از اینترنت
const wordListUrls = {
    dari: 'https://raw.githubusercontent.com/herkyl/dari-words/master/dari-words.txt',
    pashto: 'https://raw.githubusercontent.com/words/pashto/master/words.txt'
};

// لیست کلمات داخلی برای حالت آفلاین (fallback)
const fallbackWordLists = {
    dari: ['سلام', 'خوبی', 'خانواده', 'ایران', 'کتاب', 'کامپیوتر', 'برنامه', 'موبایل', 'آسمان', 'درخت', 'آب', 'آتش', 'خورشید', 'ماه', 'زمین', 'امید', 'آزادی', 'دوست', 'کار', 'دانش', 'زندگی', 'شادی', 'موفقیت', 'تلاش', 'صبر', 'عشق', 'شعر', 'داستان', 'شهر', 'روستا', 'کوه', 'دریا', 'جنگل', 'گل', 'پرنده', 'آسمان', 'ستاره', 'شب', 'صبح', 'بهار', 'تابستان', 'پاییز', 'زمستان'],
    pashto: ['سلام', 'ښه یی', 'کور', 'پښتونخوا', 'کتاب', 'کمپیوټر', 'برنامه', 'موبایل', 'اسمان', 'وړه', 'اوبه', 'اور', 'لمر', 'ماه', 'ځمکه', 'هیله', 'آزادي', 'ملگري', 'کار', 'پوهنه', 'ژوند', 'خوشحالي', 'برياليتوب', 'هڅه', 'صبر', 'مينه', 'شعر', 'کيسه', 'ښار', 'کلي', 'غره', 'سمندر', 'جنگل', 'گل', 'چښه', 'اسمان', 'ستوره', 'شپه', 'ماښام', 'پسرلي', 'دوبي', 'مني', 'ژمي']
};

// تابع برای بارگذاری کلمات (اول از اینترنت، بعد از حالت آفلاین)
async function loadWords(language) {
    loadingMessage.style.display = 'block';
    loadingMessage.textContent = 'در حال بارگذاری کلمات از اینترنت...';
    startButton.disabled = true;

    try {
        const response = await fetch(wordListUrls[language]);
        if (!response.ok) {
            throw new Error("Network response was not ok");
        }
        const text = await response.text();
        allWords = text.split('\n').filter(word => word.trim() !== '');
        console.log(`Successfully loaded ${allWords.length} words from online for ${language}.`);
        loadingMessage.textContent = 'کلمات با موفقیت بارگذاری شدند!';
    } catch (error) {
        console.error("Failed to fetch online word list, using fallback list:", error);
        // اگر بارگذاری از اینترنت شکست خورد، از لیست داخلی استفاده کن
        allWords = [...fallbackWordLists[language]];
        loadingMessage.textContent = 'خطا در اتصال به اینترنت. بازی در حالت آفلاین شروع می‌شود.';
    } finally {
        // بعد از ۱.۵ ثانیه، پیام را پنهان کن و بازی را شروع کن
        setTimeout(() => {
            loadingMessage.style.display = 'none';
            startButton.disabled = false;
            // فقط اگر بازی در حالت "انتظار برای شروع" است، آن را شروع کن
            if (menuScreen.classList.contains('hidden') === false) {
                 // این تابع توسط startGame فراخوانی می‌شود، پس نیازی به فراخوانی مجدد نیست
            }
        }, 1500);
    }
}

// شروع بازی
async function startGame() {
    score = 0;
    lives = 3;
    usedWords.clear();
    isGameRunning = true;
    currentLanguage = languageSelect.value;
    gameSpeed = 2;
    wordCreationDelay = 2500;
    speedMultiplier = 1.0;
    
    wordInput.value = '';
    
    updateDisplay();
    menuScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    wordInput.focus();

    // ابتدا کلمات را بارگذاری کن و صبر کن تا تمام شود
    await loadWords(currentLanguage);

    // حالا که کلمات آماده هستند، بازی را شروع کن
    wordCreationInterval = setInterval(createWord, wordCreationDelay);
    gameInterval = setInterval(gameLoop, 50);
}

// پایان بازی
function endGame() {
    isGameRunning = false;
    clearInterval(gameInterval);
    clearInterval(wordCreationInterval);
    
    document.querySelectorAll('.falling-word').forEach(word => word.remove());
    
    finalScoreDisplay.textContent = score;
    gameScreen.classList.add('hidden');
    gameOverScreen.classList.remove('hidden');
}

// حلقه اصلی بازی
function gameLoop() {
    const allWordsOnScreen = document.querySelectorAll('.falling-word');
    allWordsOnScreen.forEach(wordElement => {
        const currentTop = parseFloat(wordElement.style.top);
        const newTop = currentTop + gameSpeed;
        
        if (newTop > gameArea.offsetHeight) {
            lives--;
            updateDisplay();
            wordElement.remove();
            if (lives <= 0) {
                endGame();
            }
        } else {
            wordElement.style.top = newTop + 'px';
        }
    });
}

// ایجاد یک کلمه جدید (هوشمند و بدون تکرار)
function createWord() {
    if (!isGameRunning || allWords.length === 0) return;
    
    let randomWord;
    let attempts = 0;
    const maxAttempts = 20;

    do {
        const randomIndex = Math.floor(Math.random() * allWords.length);
        randomWord = allWords[randomIndex].trim();
        attempts++;
    } while (usedWords.has(randomWord) && attempts < maxAttempts);

    if (attempts >= maxAttempts) {
        usedWords.clear();
        console.log("All words used, resetting the list.");
        const randomIndex = Math.floor(Math.random() * allWords.length);
        randomWord = allWords[randomIndex].trim();
    }
    
    usedWords.add(randomWord);

    const wordElement = document.createElement('div');
    wordElement.classList.add('falling-word');
    wordElement.textContent = randomWord;
    
    const maxLeft = gameArea.offsetWidth - 150;
    wordElement.style.left = Math.random() * maxLeft + 'px';
    wordElement.style.top = '0px';
    
    gameArea.appendChild(wordElement);
}

// بررسی ورودی کاربر و افزایش سختی
wordInput.addEventListener('input', (e) => {
    const typedText = e.target.value.trim();
    const allWordsOnScreen = document.querySelectorAll('.falling-word');
    
    for (const wordElement of allWordsOnScreen) {
        if (wordElement.textContent === typedText) {
            score += 10;
            updateDisplay();
            wordElement.remove();
            wordInput.value = '';
            
            if (score % 50 === 0 && score > 0) {
                gameSpeed += 0.5;
                speedMultiplier += 0.2;
                wordCreationDelay = Math.max(800, wordCreationDelay - 150);
                
                clearInterval(wordCreationInterval);
                wordCreationInterval = setInterval(createWord, wordCreationDelay);
                
                console.log(`Difficulty increased! Speed: ${gameSpeed}, Delay: ${wordCreationDelay}ms`);
            }
            break;
        }
    }
});

// به‌روزرسانی نمایش امتیاز، جان و سرعت
function updateDisplay() {
    scoreDisplay.textContent = score;
    livesDisplay.textContent = '❤️'.repeat(Math.max(0, lives));
    speedDisplay.textContent = speedMultiplier.toFixed(1) + 'x';
}

// رویدادهای کلیک دکمه‌ها
startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', startGame);