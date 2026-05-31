// ======================== ТЕМА ========================
const themeToggle = document.getElementById('themeToggle');
const body = document.body;

(function initTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'light') {
        body.classList.replace('dark-theme', 'light-theme');
        themeToggle.textContent = '🌑';
    } else {
        body.classList.add('dark-theme');
        themeToggle.textContent = '🌕';
    }
})();

themeToggle.addEventListener('click', () => {
    const isDark = body.classList.contains('dark-theme');
    body.classList.replace(isDark ? 'dark-theme' : 'light-theme', isDark ? 'light-theme' : 'dark-theme');
    themeToggle.textContent = isDark ? '🌑' : '🌕';
    localStorage.setItem('theme', isDark ? 'light' : 'dark');
});

// ======================== АВТОРИЗАЦИЯ ========================
let currentUser = null; // { login, name }

const authModal = document.getElementById('authModal');
const authModalTitle = document.getElementById('authModalTitle');
const regFields = document.getElementById('regFields');
const loginFields = document.getElementById('loginFields');
const authError = document.getElementById('authError');
const regBtn = document.getElementById('regBtn');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const userGreeting = document.getElementById('userGreeting');
let authMode = 'register';

function openAuthModal(mode) {
    authMode = mode;
    const isRegister = mode === 'register';
    authModalTitle.textContent = isRegister ? 'Регистрация' : 'Вход';
    regFields.style.display = isRegister ? 'block' : 'none';
    loginFields.style.display = isRegister ? 'none' : 'block';
    document.getElementById('switchAuthMode').textContent = isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться';
    authError.style.display = 'none';
    authModal.style.display = 'flex';
    document.querySelectorAll('#authFields input').forEach(inp => inp.value = '');
}

function closeAuthModal() { authModal.style.display = 'none'; }

document.getElementById('closeAuthModal').addEventListener('click', closeAuthModal);
window.addEventListener('click', e => { if (e.target === authModal) closeAuthModal(); });
document.getElementById('switchAuthMode').addEventListener('click', () => openAuthModal(authMode === 'register' ? 'login' : 'register'));

regBtn.addEventListener('click', () => openAuthModal('register'));
loginBtn.addEventListener('click', () => openAuthModal('login'));

// Выход
logoutBtn.addEventListener('click', () => {
    currentUser = null;
    updateAuthUI();
    closeAuthModal();
});

// Регистрация
document.getElementById('doRegisterBtn').addEventListener('click', () => {
    const name = document.getElementById('regName').value.trim();
    const login = document.getElementById('regLogin').value.trim();
    const pass = document.getElementById('regPass').value;
    const pass2 = document.getElementById('regPass2').value;

    if (!name || !login || !pass || !pass2) return showAuthError('Все поля обязательны');
    if (pass !== pass2) return showAuthError('Пароли не совпадают');
    if (login.length < 3) return showAuthError('Логин должен быть не менее 3 символов');

    const users = JSON.parse(localStorage.getItem('usersDB') || '{}');
    if (users[login]) return showAuthError('Пользователь с таким логином уже существует');

    users[login] = { password: pass, name };
    localStorage.setItem('usersDB', JSON.stringify(users));
    currentUser = { login, name };
    updateAuthUI();
    closeAuthModal();
});

// Вход
document.getElementById('doLoginBtn').addEventListener('click', () => {
    const login = document.getElementById('loginLogin').value.trim();
    const pass = document.getElementById('loginPass').value;

    if (!login || !pass) return showAuthError('Введите логин и пароль');

    const users = JSON.parse(localStorage.getItem('usersDB') || '{}');
    if (!users[login] || users[login].password !== pass) return showAuthError('Неверный логин или пароль');

    currentUser = { login, name: users[login].name };
    updateAuthUI();
    closeAuthModal();
});

function showAuthError(msg) {
    authError.textContent = msg;
    authError.style.display = 'block';
}

// ======================== ОБЩИЕ ФУНКЦИИ ДАННЫХ ========================
function getUserPrefix() {
    return currentUser ? currentUser.login : 'guest';
}

function escapeHtml(text) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// ======================== ОБНОВЛЕНИЕ UI ПОСЛЕ СМЕНЫ ПОЛЬЗОВАТЕЛЯ ========================
function updateAuthUI() {
    const loggedIn = !!currentUser;
    regBtn.style.display = loggedIn ? 'none' : 'inline-block';
    loginBtn.style.display = loggedIn ? 'none' : 'inline-block';
    logoutBtn.style.display = loggedIn ? 'inline-block' : 'none';
    userGreeting.style.display = loggedIn ? 'inline' : 'none';
    if (loggedIn) userGreeting.textContent = '👤 ' + currentUser.name;

    // Сохраняем/удаляем текущего пользователя
    if (loggedIn) localStorage.setItem('currentUser', JSON.stringify(currentUser));
    else localStorage.removeItem('currentUser');

    refreshAllData();
}

function refreshAllData() {
    loadWords();
    loadCalendarData();
    loadLecturesData();
    loadExamData();
    loadFreelanceData();
    kanbanData = loadKanban();
    loadPasswords();

    // Блокировки
    toggleLockOverlays();
    toggleKanbanLock();
    toggleExamLock();
    toggleFreelanceLock();

    // Перерисовка активной вкладки
    const activeTab = document.querySelector('.tab-content.active')?.id;
    if (activeTab === 'tab-learning') {
        renderDictionary();
        renderCalendar();
        renderLectures();
        renderKanban();
        renderExamChecklist();
    } else if (activeTab === 'tab-statistics') {
        renderStatistics();
    } else if (activeTab === 'tab-passwords') {
        renderPasswordTable();
    }
}

// ======================== ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК ========================
const navBtns = document.querySelectorAll('.nav-btn');
const mobileNavBtns = document.querySelectorAll('.mobile-nav-btn');

function switchToTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    const activeTab = document.getElementById(`tab-${tabId}`);
    if (activeTab) activeTab.classList.add('active');

    [...navBtns, ...mobileNavBtns].forEach(btn => btn.classList.toggle('active', btn.dataset.page === tabId));

    switch (tabId) {
        case 'learning':
            loadWords(); loadCalendarData(); loadLecturesData(); kanbanData = loadKanban(); loadExamData();
            renderLectures(); renderDictionary(); renderCalendar(); renderKanban(); renderExamChecklist();
            toggleKanbanLock(); toggleExamLock();
            break;
        case 'passwords':
            loadPasswords(); renderPasswordTable();
            break;
        case 'statistics':
            loadWords(); loadLecturesData(); loadExamData(); renderStatistics();
            break;
        case 'team':
            renderTeam();
            break;
        case 'freelance':
            loadFreelanceData(); renderFreelance();
            break;
    }
}

navBtns.forEach(btn => btn.addEventListener('click', () => switchToTab(btn.dataset.page)));
mobileNavBtns.forEach(btn => btn.addEventListener('click', () => {
    switchToTab(btn.dataset.page);
    closeMobileMenu();
}));

document.querySelectorAll('.feature-card').forEach(card => card.addEventListener('click', () => switchToTab(card.dataset.page)));

// ======================== МОБИЛЬНОЕ МЕНЮ ========================
const burgerBtn = document.getElementById('burgerBtn');
const closeBurgerBtn = document.getElementById('closeBurgerBtn');
const mobileOverlay = document.getElementById('mobileMenuOverlay');

function openMobileMenu() { mobileOverlay.classList.add('show'); document.body.style.overflow = 'hidden'; }
function closeMobileMenu() { mobileOverlay.classList.remove('show'); document.body.style.overflow = ''; }
burgerBtn.addEventListener('click', openMobileMenu);
closeBurgerBtn.addEventListener('click', closeMobileMenu);
mobileOverlay.addEventListener('click', e => { if (e.target === mobileOverlay) closeMobileMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && mobileOverlay.classList.contains('show')) closeMobileMenu(); });

// ======================== ЛЕКЦИИ ========================
const lecturesData = [
    { id: 0, title: "HTML — семантика", subtitle: "Семантические теги, структура документа, accessibility", content: "<p><strong>Семантические теги</strong> помогают поисковым системам и скринридерам понимать структуру страницы.</p><pre><code>&lt;header&gt;Шапка&lt;/header&gt;\n&lt;nav&gt;Навигация&lt;/nav&gt;\n&lt;main&gt;Основной контент&lt;/main&gt;\n&lt;article&gt;Статья&lt;/article&gt;\n&lt;footer&gt;Подвал&lt;/footer&gt;</code></pre>", expanded: false, completed: false },
    { id: 1, title: "CSS Flexbox", subtitle: "flex-контейнер, выравнивание, wrap, gap", content: "<p><strong>Flexbox</strong> — одномерная раскладка.</p><pre><code>.container {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 16px;\n  flex-wrap: wrap;\n}</code></pre>", expanded: false, completed: false },
    { id: 2, title: "CSS Grid", subtitle: "grid-контейнер, контейнер", content: "<p><strong>CSS Grid</strong> — двумерная сетка.</p><pre><code>.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 20px;\n}</code></pre>", expanded: false, completed: false }
];

function loadLecturesData() {
    const saved = localStorage.getItem(`lectures_${getUserPrefix()}`);
    const completedIds = saved ? JSON.parse(saved) : [];
    lecturesData.forEach(lect => lect.completed = completedIds.includes(lect.id));
}
function saveLecturesData() {
    localStorage.setItem(`lectures_${getUserPrefix()}`, JSON.stringify(lecturesData.filter(l => l.completed).map(l => l.id)));
}

function renderLectures() {
    const container = document.getElementById('lecturesList');
    if (!container) return;
    container.innerHTML = lecturesData.map(lect => `
        <div class="lecture-item">
            <div class="lecture-header" data-id="${lect.id}">
                <div class="lecture-title-wrap">
                    <div class="lecture-title">${lect.title}</div>
                    <div class="lecture-subtitle">${lect.subtitle}</div>
                </div>
                <div class="lecture-controls">
                    <button class="lecture-toggle-btn">${lect.expanded ? '▲' : '▼'}</button>
                    <button class="lecture-done-btn ${lect.completed ? 'done' : ''}" ${!currentUser ? 'disabled' : ''}>${lect.completed ? '✅' : '☐'}</button>
                </div>
            </div>
            <div class="lecture-content ${lect.expanded ? 'open' : ''}">${lect.content}</div>
        </div>
    `).join('');

    container.querySelectorAll('.lecture-header').forEach(header => {
        const id = +header.dataset.id;
        const toggleBtn = header.querySelector('.lecture-toggle-btn');
        const doneBtn = header.querySelector('.lecture-done-btn');
        const contentDiv = header.nextElementSibling;

        header.addEventListener('click', (e) => {
            if (e.target === toggleBtn || e.target === doneBtn) return;
            lecturesData[id].expanded = !lecturesData[id].expanded;
            toggleBtn.textContent = lecturesData[id].expanded ? '▲' : '▼';
            contentDiv.classList.toggle('open', lecturesData[id].expanded);
        });

        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            lecturesData[id].expanded = !lecturesData[id].expanded;
            toggleBtn.textContent = lecturesData[id].expanded ? '▲' : '▼';
            contentDiv.classList.toggle('open', lecturesData[id].expanded);
        });

        doneBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!currentUser) { alert('Требуется авторизация'); return; }
            lecturesData[id].completed = !lecturesData[id].completed;
            doneBtn.textContent = lecturesData[id].completed ? '✅' : '☐';
            doneBtn.classList.toggle('done', lecturesData[id].completed);
            saveLecturesData();
        });
    });
}

// ======================== ДНЕВНИК АНГЛИЙСКОГО ========================
let wordsList = [];

function loadWords() {
    const saved = localStorage.getItem(`words_${getUserPrefix()}`);
    wordsList = saved ? JSON.parse(saved) : [
        { en: 'variable', ru: 'переменная', learned: false },
        { en: 'function', ru: 'функция', learned: false },
        { en: 'array', ru: 'массив', learned: false }
    ];
}
function saveWords() { localStorage.setItem(`words_${getUserPrefix()}`, JSON.stringify(wordsList)); }

function updateWordsProgress() {
    const total = wordsList.length;
    const learned = wordsList.filter(w => w.learned).length;
    document.getElementById('learnedCount').textContent = learned;
    document.getElementById('totalWordsCount').textContent = total;
    document.getElementById('wordsProgressFill').style.width = total ? `${Math.round((learned / total) * 100)}%` : '0%';
}

function renderDictionary() {
    const container = document.getElementById('dictionaryContainer');
    if (!container) return;
    container.innerHTML = `
        <div class="dictionary-col-header">🇬🇧 Английский</div>
        <div class="dictionary-col-header">🇷🇺 Перевод</div>
        <div class="dictionary-col-header">Выучено</div>
        <div class="dictionary-col-header"></div>
    `;
    if (!currentUser) { updateWordsProgress(); return; }

    wordsList.forEach((word, i) => {
        const row = document.createElement('div');
        row.className = 'dictionary-word-item';
        row.innerHTML = `
            <span>${escapeHtml(word.en)}</span>
            <span>${escapeHtml(word.ru)}</span>
            <input type="checkbox" class="word-learned-checkbox" ${word.learned ? 'checked' : ''} data-index="${i}">
            <button class="delete-word-btn" data-index="${i}" title="Удалить">🗑️</button>
        `;
        container.appendChild(row);
    });

    container.querySelectorAll('.word-learned-checkbox').forEach(cb => {
        cb.addEventListener('change', function() {
            const idx = +this.dataset.index;
            wordsList[idx].learned = this.checked;
            saveWords();
            updateWordsProgress();
        });
    });
    container.querySelectorAll('.delete-word-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            wordsList.splice(+this.dataset.index, 1);
            saveWords();
            renderDictionary();
            updateWordsProgress();
        });
    });
    updateWordsProgress();
}

document.getElementById('addWordBtn').addEventListener('click', () => {
    if (!currentUser) return alert('Добавление слов доступно только авторизованным пользователям.');
    const en = prompt('Введите слово на английском:')?.trim();
    if (!en) return;
    const ru = prompt('Введите перевод:')?.trim();
    if (!ru) return;
    wordsList.push({ en, ru, learned: false });
    saveWords();
    renderDictionary();
});

// ======================== КАЛЕНДАРЬ ========================
let calendarYear = new Date().getFullYear();
let calendarMonth = new Date().getMonth();
let studiedDays = {};

function loadCalendarData() {
    const saved = localStorage.getItem(`calendar_${getUserPrefix()}`);
    studiedDays = saved ? JSON.parse(saved) : {};
}
function saveCalendarData() { localStorage.setItem(`calendar_${getUserPrefix()}`, JSON.stringify(studiedDays)); }

function renderCalendar() {
    const monthNames = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
    document.getElementById('calendarMonthLabel').textContent = `${monthNames[calendarMonth]} ${calendarYear}`;

    const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const shift = firstDay === 0 ? 6 : firstDay - 1;

    const grid = document.getElementById('calendarGrid');
    grid.innerHTML = '';
    ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].forEach(d => {
        const el = document.createElement('div');
        el.className = 'calendar-day-name';
        el.textContent = d;
        grid.appendChild(el);
    });
    for (let i = 0; i < shift; i++) {
        const empty = document.createElement('div');
        empty.className = 'calendar-day empty';
        grid.appendChild(empty);
    }

    let studiedCount = 0;
    for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const isStudied = studiedDays[dateStr];
        if (isStudied) studiedCount++;
        const dayDiv = document.createElement('div');
        dayDiv.className = `calendar-day${isStudied ? ' studied' : ''}`;
        dayDiv.textContent = d;
        if (currentUser) {
            dayDiv.style.cursor = 'pointer';
            dayDiv.addEventListener('click', () => toggleCalendarDay(dateStr, dayDiv));
        } else {
            dayDiv.style.cursor = 'default';
        }
        grid.appendChild(dayDiv);
    }
    document.getElementById('studiedDaysCount').textContent = studiedCount;
}

function toggleCalendarDay(dateStr, el) {
    if (!currentUser) return alert('Отметка дней доступна только после авторизации.');
    if (studiedDays[dateStr]) {
        delete studiedDays[dateStr];
        el.classList.remove('studied');
    } else {
        studiedDays[dateStr] = true;
        el.classList.add('studied');
    }
    saveCalendarData();
    const prefix = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}`;
    document.getElementById('studiedDaysCount').textContent = Object.keys(studiedDays).filter(k => k.startsWith(prefix)).length;
}

document.getElementById('prevMonthBtn').addEventListener('click', () => {
    calendarMonth--;
    if (calendarMonth < 0) { calendarMonth = 11; calendarYear--; }
    renderCalendar();
});
document.getElementById('nextMonthBtn').addEventListener('click', () => {
    calendarMonth++;
    if (calendarMonth > 11) { calendarMonth = 0; calendarYear++; }
    renderCalendar();
});

// ======================== БЛОКИРОВКИ ========================
function toggleLockOverlays() {
    const diaryLock = document.getElementById('diaryLockOverlay');
    const calendarLock = document.getElementById('calendarLockOverlay');
    if (!currentUser) {
        if (diaryLock) diaryLock.style.display = 'flex';
        if (calendarLock) calendarLock.style.display = 'flex';
    } else {
        if (diaryLock) diaryLock.style.display = 'none';
        if (calendarLock) calendarLock.style.display = 'none';
    }
}

// ======================== ЭКЗАМЕН ========================
const defaultExamItems = ['Изучить HTML-семантику', 'Освоить CSS Flexbox', 'Разобрать CSS Grid', 'Практика JavaScript (DOM)', 'Повтор материала'];
let examItems = [];
let examCompleted = {};

function loadExamData() {
    const saved = localStorage.getItem(`exam_${getUserPrefix()}`);
    if (saved) {
        const data = JSON.parse(saved);
        examItems = data.items || [...defaultExamItems];
        examCompleted = data.completed || {};
    } else {
        examItems = [...defaultExamItems];
        examCompleted = {};
    }
}
function saveExamData() {
    localStorage.setItem(`exam_${getUserPrefix()}`, JSON.stringify({ items: examItems, completed: examCompleted }));
}

function updateExamProgress() {
    const total = examItems.length;
    const done = Object.values(examCompleted).filter(Boolean).length;
    const percent = total ? Math.round((done / total) * 100) : 0;
    document.getElementById('examPercent').textContent = `${percent}%`;
    document.getElementById('examProgressFill').style.width = `${percent}%`;
}

function renderExamChecklist() {
    const container = document.getElementById('examChecklist');
    if (!container) return;
    container.innerHTML = examItems.map((item, i) => `
        <div class="exam-item">
            <input type="checkbox" ${examCompleted[i] ? 'checked' : ''} data-index="${i}">
            <span>${escapeHtml(item)}</span>
            ${currentUser ? `<button class="delete-exam-btn" data-index="${i}">🗑</button>` : ''}
        </div>
    `).join('');

    if (currentUser) {
        container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.addEventListener('change', function() {
                const idx = +this.dataset.index;
                examCompleted[idx] = this.checked;
                saveExamData();
                updateExamProgress();
            });
        });
        container.querySelectorAll('.delete-exam-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const idx = +this.dataset.index;
                examItems.splice(idx, 1);
                const newCompleted = {};
                Object.keys(examCompleted).forEach(k => {
                    const old = +k;
                    if (old < idx) newCompleted[old] = examCompleted[old];
                    else if (old > idx) newCompleted[old - 1] = examCompleted[old];
                });
                examCompleted = newCompleted;
                saveExamData();
                renderExamChecklist();
                updateExamProgress();
            });
        });
    }
    updateExamProgress();
}

document.getElementById('addExamItemBtn')?.addEventListener('click', () => {
    if (!currentUser) return alert('Добавление пунктов доступно только авторизованным пользователям.');
    const text = prompt('Введите новый пункт:')?.trim();
    if (text) { examItems.push(text); saveExamData(); renderExamChecklist(); }
});

function toggleExamLock() {
    const lock = document.getElementById('examLockOverlay');
    if (lock) lock.style.display = currentUser ? 'none' : 'flex';
}

// ======================== ПОМОДОРО ========================
let timerSeconds = 25 * 60, timerInterval = null, timerRunning = false, timerPaused = false, timerIsBreak = false, timerCycleCount = 0;
let cyclesBeforeLong = 4, workMinutes = 25, shortBreakMinutes = 5, longBreakMinutes = 15;

const timerDisplay = document.getElementById('timerDisplay');
const timerStatus = document.getElementById('timerStatus');
const timerStartBtn = document.getElementById('timerStartBtn');
const timerStopBtn = document.getElementById('timerStopBtn');
const timerPauseBtn = document.getElementById('timerPauseBtn');

function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60), s = timerSeconds % 60;
    timerDisplay.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
function updateSettingsDisplay() {
    document.getElementById('cyclesValue').textContent = cyclesBeforeLong;
    document.getElementById('workValue').textContent = workMinutes;
    document.getElementById('shortValue').textContent = shortBreakMinutes;
    document.getElementById('longValue').textContent = longBreakMinutes;
}

function startTimer() {
    if (timerRunning && !timerPaused) return;
    if (timerPaused) {
        timerPaused = false; timerRunning = true;
        timerStatus.textContent = timerIsBreak ? 'Отдых ☕' : 'Работа 🎯';
        timerStartBtn.textContent = '▶ Старт';
        timerStopBtn.disabled = false; timerPauseBtn.disabled = false;
        timerInterval = setInterval(tick, 1000);
        return;
    }
    timerSeconds = workMinutes * 60; timerIsBreak = false; timerCycleCount = 0;
    timerRunning = true; timerPaused = false;
    updateTimerDisplay();
    timerStatus.textContent = 'Работа 🎯';
    timerStartBtn.textContent = '▶ Старт';
    timerStopBtn.disabled = false; timerPauseBtn.disabled = false;
    timerInterval = setInterval(tick, 1000);
}

function tick() {
    timerSeconds--;
    updateTimerDisplay();
    if (timerSeconds <= 0) {
        clearInterval(timerInterval); timerRunning = false; handleIntervalComplete();
    }
}

function handleIntervalComplete() {
    if (!timerIsBreak) {
        timerCycleCount++;
        if (timerCycleCount >= cyclesBeforeLong) {
            timerSeconds = longBreakMinutes * 60; timerCycleCount = 0; timerStatus.textContent = 'Длинный отдых ☕';
        } else {
            timerSeconds = shortBreakMinutes * 60; timerStatus.textContent = 'Короткий отдых ☕';
        }
        timerIsBreak = true;
    } else {
        timerSeconds = workMinutes * 60; timerIsBreak = false; timerStatus.textContent = 'Работа 🎯';
    }
    updateTimerDisplay();
    if (confirm('Интервал завершён! Начать следующий?')) {
        timerRunning = true; timerInterval = setInterval(tick, 1000);
    } else stopTimer();
}

function pauseTimer() {
    if (!timerRunning || timerPaused) return;
    clearInterval(timerInterval); timerPaused = true; timerRunning = false;
    timerStatus.textContent = 'Пауза ⏸';
    timerStartBtn.textContent = '▶ Продолжить';
    timerPauseBtn.disabled = true;
}

function stopTimer() {
    clearInterval(timerInterval); timerRunning = timerPaused = timerIsBreak = false; timerCycleCount = 0;
    timerSeconds = workMinutes * 60; updateTimerDisplay();
    timerStatus.textContent = 'Готов к работе';
    timerStartBtn.textContent = '▶ Старт';
    timerStopBtn.disabled = true; timerPauseBtn.disabled = true;
}

document.getElementById('cyclesUp').addEventListener('click', () => { cyclesBeforeLong = Math.min(10, cyclesBeforeLong + 1); updateSettingsDisplay(); });
document.getElementById('cyclesDown').addEventListener('click', () => { cyclesBeforeLong = Math.max(1, cyclesBeforeLong - 1); updateSettingsDisplay(); });
document.getElementById('workUp').addEventListener('click', () => { workMinutes = Math.min(120, workMinutes + 1); if (!timerRunning) { timerSeconds = workMinutes * 60; updateTimerDisplay(); } updateSettingsDisplay(); });
document.getElementById('workDown').addEventListener('click', () => { workMinutes = Math.max(1, workMinutes - 1); if (!timerRunning) { timerSeconds = workMinutes * 60; updateTimerDisplay(); } updateSettingsDisplay(); });
document.getElementById('shortUp').addEventListener('click', () => { shortBreakMinutes = Math.min(30, shortBreakMinutes + 1); updateSettingsDisplay(); });
document.getElementById('shortDown').addEventListener('click', () => { shortBreakMinutes = Math.max(1, shortBreakMinutes - 1); updateSettingsDisplay(); });
document.getElementById('longUp').addEventListener('click', () => { longBreakMinutes = Math.min(60, longBreakMinutes + 1); updateSettingsDisplay(); });
document.getElementById('longDown').addEventListener('click', () => { longBreakMinutes = Math.max(1, longBreakMinutes - 1); updateSettingsDisplay(); });

timerStartBtn.addEventListener('click', startTimer);
timerStopBtn.addEventListener('click', stopTimer);
timerPauseBtn.addEventListener('click', pauseTimer);

updateTimerDisplay(); updateSettingsDisplay();

// ======================== СТАТИСТИКА ========================
function getActivityKey() { return `activity_${getUserPrefix()}`; }
function loadActivityData() { return JSON.parse(localStorage.getItem(getActivityKey()) || '{}'); }
function saveActivityData(data) { localStorage.setItem(getActivityKey(), JSON.stringify(data)); }

function getActivityLevel(count) {
    if (!count) return 0;
    if (count <= 1) return 1;
    if (count <= 3) return 2;
    if (count <= 6) return 3;
    return 4;
}

function renderActivityGrid() {
    const cellsContainer = document.getElementById('activityCells');
    const monthsContainer = document.getElementById('activityMonths');
    if (!cellsContainer || !monthsContainer) return;

    const data = loadActivityData();
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - 371);
    const startDay = startDate.getDay();
    startDate.setDate(startDate.getDate() - (startDay === 0 ? 6 : startDay - 1));

    let html = '';
    const current = new Date(startDate);
    for (let i = 0; i < 371; i++) {
        const dateStr = current.toISOString().slice(0, 10);
        const level = getActivityLevel(data[dateStr] || 0);
        html += `<div class="activity-cell level-${level}" data-date="${dateStr}" title="${dateStr}: ${data[dateStr] || 0}"></div>`;
        current.setDate(current.getDate() + 1);
    }
    cellsContainer.innerHTML = html;

    monthsContainer.innerHTML = '';
    const monthNames = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
    const temp = new Date(startDate);
    let lastMonth = -1;
    const positions = [];
    for (let i = 0; i < 371; i++) {
        const m = temp.getMonth();
        if (m !== lastMonth) {
            positions.push({ name: monthNames[m], col: Math.floor(i / 7) });
            lastMonth = m;
        }
        temp.setDate(temp.getDate() + 1);
    }
    positions.forEach(mp => {
        const span = document.createElement('span');
        span.textContent = mp.name;
        span.style.cssText = `position:absolute; left:${mp.col * 18}px;`;
        monthsContainer.appendChild(span);
    });
}

document.getElementById('addManualActivityBtn')?.addEventListener('click', () => {
    const dateStr = prompt('Введите дату (ГГГГ-ММ-ДД):');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
    const count = parseInt(prompt('Количество активностей:', '1'));
    if (isNaN(count) || count < 0) return;
    const data = loadActivityData();
    data[dateStr] = count;
    saveActivityData(data);
    renderActivityGrid();
    updateStatsProgress();
});

function getWordDataKey() { return `wordData_${getUserPrefix()}`; }
function loadWordData() { return JSON.parse(localStorage.getItem(getWordDataKey()) || '{}'); }
function saveWordData(data) { localStorage.setItem(getWordDataKey(), JSON.stringify(data)); }

document.getElementById('addWordDataBtn')?.addEventListener('click', () => {
    const day = parseInt(prompt('Введите день месяца (1–31):'));
    if (isNaN(day) || day < 1 || day > 31) return;
    const count = parseInt(prompt('Сколько слов изучено:', '0'));
    if (isNaN(count) || count < 0) return;
    const data = loadWordData();
    data[day] = count;
    saveWordData(data);
    renderWordChart();
});

function renderWordChart() {
    const canvas = document.getElementById('wordChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = 300 * dpr;
    ctx.scale(dpr, dpr);
    const w = rect.width, h = 300;
    ctx.clearRect(0, 0, w, h);

    const data = loadWordData();
    const padding = { top: 20, right: 20, bottom: 40, left: 45 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    let maxVal = 1;
    for (let d = 1; d <= 31; d++) maxVal = Math.max(maxVal, data[d] || 0);
    maxVal = Math.ceil(maxVal / 5) * 5 || 5;

    ctx.strokeStyle = '#dde0e6'; ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = padding.top + (chartH / 5) * i;
        ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(w - padding.right, y); ctx.stroke();
        ctx.fillStyle = body.classList.contains('dark-theme') ? '#b0b5c0' : '#555';
        ctx.font = '11px "Segoe UI", sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(Math.round(maxVal - (maxVal / 5) * i), padding.left - 8, y + 4);
    }

    ctx.strokeStyle = '#5b6cf0'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    let first = true;
    for (let d = 1; d <= 31; d++) {
        const x = padding.left + ((d - 1) / 30) * chartW;
        const y = padding.top + chartH - ((data[d] || 0) / maxVal) * chartH;
        if (first) { ctx.moveTo(x, y); first = false; }
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#5b6cf0';
    for (let d = 1; d <= 31; d++) {
        const x = padding.left + ((d - 1) / 30) * chartW;
        const y = padding.top + chartH - ((data[d] || 0) / maxVal) * chartH;
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = body.classList.contains('dark-theme') ? '#e8eaf0' : '#1a1d28';
    ctx.font = 'bold 11px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Дни месяца', w / 2, h - 6);
}

function updateStatsProgress() {
    const lecturesDone = lecturesData.filter(l => l.completed).length;
    const lecturesPct = lecturesData.length ? Math.round((lecturesDone / lecturesData.length) * 100) : 0;
    document.getElementById('lecturesPercent').textContent = `${lecturesPct}%`;
    document.getElementById('lecturesBar').style.width = `${lecturesPct}%`;

    const totalWords = wordsList.length;
    const learnedWords = wordsList.filter(w => w.learned).length;
    const wordsPct = totalWords ? Math.round((learnedWords / totalWords) * 100) : 0;
    document.getElementById('wordsPercent').textContent = `${wordsPct}%`;
    document.getElementById('wordsBar').style.width = `${wordsPct}%`;

    const examTotal = examItems.length;
    const examDone = Object.values(examCompleted).filter(Boolean).length;
    const examPct = examTotal ? Math.round((examDone / examTotal) * 100) : 0;
    document.getElementById('examPercent2').textContent = `${examPct}%`;
    document.getElementById('examBar').style.width = `${examPct}%`;

    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const actData = loadActivityData();
    let activeDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
        const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (actData[ds] > 0) activeDays++;
    }
    const activePct = Math.round((activeDays / daysInMonth) * 100);
    document.getElementById('activeDaysPercent').textContent = `${activePct}%`;
    document.getElementById('activeDaysBar').style.width = `${activePct}%`;
}

function renderStatistics() {
    renderActivityGrid();
    renderWordChart();
    updateStatsProgress();
}

// ======================== КАЛЬКУЛЯТОР ДЕДЛАЙНА ========================
let deadlineHoursPerDay = 4, deadlineDays = 7, deadlineTotalHours = 40;

function updateDeadlineDisplay() {
    document.getElementById('hoursPerDayValue').textContent = deadlineHoursPerDay;
    document.getElementById('daysValue').textContent = deadlineDays;
    document.getElementById('totalHoursValue').textContent = deadlineTotalHours;
}

document.getElementById('hoursPerDayUp').addEventListener('click', () => { deadlineHoursPerDay = Math.min(24, deadlineHoursPerDay + 1); updateDeadlineDisplay(); });
document.getElementById('hoursPerDayDown').addEventListener('click', () => { deadlineHoursPerDay = Math.max(1, deadlineHoursPerDay - 1); updateDeadlineDisplay(); });
document.getElementById('daysUp').addEventListener('click', () => { deadlineDays = Math.min(365, deadlineDays + 1); updateDeadlineDisplay(); });
document.getElementById('daysDown').addEventListener('click', () => { deadlineDays = Math.max(1, deadlineDays - 1); updateDeadlineDisplay(); });
document.getElementById('totalHoursUp').addEventListener('click', () => { deadlineTotalHours = Math.min(1000, deadlineTotalHours + 1); updateDeadlineDisplay(); });
document.getElementById('totalHoursDown').addEventListener('click', () => { deadlineTotalHours = Math.max(1, deadlineTotalHours - 1); updateDeadlineDisplay(); });

document.getElementById('calcDeadlineBtn').addEventListener('click', () => {
    const available = deadlineHoursPerDay * deadlineDays;
    const resultDiv = document.getElementById('deadlineResult');
    const needed = deadlineTotalHours;
    if (available >= needed) {
        resultDiv.textContent = `✅ Вы успеваете! Запас времени: ${available - needed} ч.`;
        resultDiv.className = 'deadline-result success';
    } else {
        resultDiv.textContent = `❌ Вы не успеваете. Не хватает: ${needed - available} ч.`;
        resultDiv.className = 'deadline-result fail';
    }
    resultDiv.style.display = 'block';
});
updateDeadlineDisplay();

// ======================== КОМАНДА ========================
const teamMembers = [
    { name: 'Drew', role: 'Дизайнер', photo: 'image/drew.png', skills: { design: 80, programming: 40, web: 67 } },
    { name: 'Vak', role: 'Дизайнер', photo: 'image/vak.png', skills: { design: 90, programming: 60, web: 69 } },
    { name: 'Detalor', role: 'Веб-разработчик', photo: 'image/detalor.png', skills: { design: 16, programming: 85, web: 90 } }
];

function renderTeam() {
    const row = document.getElementById('teamRow');
    if (!row) return;
    row.innerHTML = teamMembers.map(m => `
        <div class="team-card">
            <img src="${m.photo}" alt="${m.name}" class="team-photo" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22%3E%3Crect fill=%22%235b6cf0%22 width=%22120%22 height=%22120%22/%3E%3Ctext x=%2260%22 y=%2270%22 text-anchor=%22middle%22 fill=%22white%22 font-size=%2230%22%3E👤%3C/text%3E%3C/svg%3E'">
            <div class="team-name">${m.name}</div>
            <div class="team-role">${m.role}</div>
            <div class="team-skills">
                ${['design','programming','web'].map(skill => `
                <div class="skill-item">
                    <div class="skill-label"><span>${skill==='design'?'Дизайн':skill==='programming'?'Программирование':'Веб-разработка'}</span><span>${m.skills[skill]}%</span></div>
                    <div class="progress-bar-bg skill-bar ${skill}">
                        <div class="progress-bar-fill" style="width:${m.skills[skill]}%"></div>
                    </div>
                </div>`).join('')}
            </div>
        </div>
    `).join('');
}

// ======================== МЕНЕДЖЕР ПАРОЛЕЙ ========================
let passwords = [];

function loadPasswords() {
    try {
        const saved = localStorage.getItem(`passwords_${getUserPrefix()}`);
        passwords = saved ? JSON.parse(saved) : [
            { service: 'GitHub', login: 'student@github.com', password: 'secret123' },
            { service: 'Figma', login: 'designer@figma.com', password: 'design!pass' }
        ];
    } catch { passwords = []; }
}
function savePasswords() { localStorage.setItem(`passwords_${getUserPrefix()}`, JSON.stringify(passwords)); }

function renderPasswordTable() {
    const tbody = document.getElementById('passwordTableBody');
    if (!tbody) return;
    tbody.innerHTML = passwords.map((p, i) => `
        <tr>
            <td><input type="text" value="${escapeHtml(p.service)}" data-index="${i}" data-field="service" class="pw-input"></td>
            <td><input type="text" value="${escapeHtml(p.login)}" data-index="${i}" data-field="login" class="pw-input"></td>
            <td style="display:flex;align-items:center;gap:4px">
                <input type="password" value="${escapeHtml(p.password)}" data-index="${i}" data-field="password" class="pw-input pwd-field" id="pwdField_${i}">
                <button class="toggle-pwd-btn" data-index="${i}">👁️</button>
            </td>
            <td><button class="delete-row-btn" data-index="${i}">🗑️</button></td>
        </tr>`).join('');

    tbody.querySelectorAll('.pw-input').forEach(inp => inp.addEventListener('change', function() {
        const idx = +this.dataset.index;
        if (passwords[idx]) { passwords[idx][this.dataset.field] = this.value; savePasswords(); }
    }));
    tbody.querySelectorAll('.toggle-pwd-btn').forEach(btn => btn.addEventListener('click', function() {
        const idx = +this.dataset.index;
        const inp = document.getElementById(`pwdField_${idx}`);
        if (inp) {
            const isPass = inp.type === 'password';
            inp.type = isPass ? 'text' : 'password';
            this.textContent = isPass ? '🙈' : '👁️';
        }
    }));
    tbody.querySelectorAll('.delete-row-btn').forEach(btn => btn.addEventListener('click', function() {
        const idx = +this.dataset.index;
        if (confirm('Удалить эту запись?')) { passwords.splice(idx, 1); savePasswords(); renderPasswordTable(); }
    }));
}

document.getElementById('addPasswordBtn').addEventListener('click', () => {
    const service = prompt('Название сервиса:')?.trim();
    if (!service) return;
    const login = prompt('Логин:')?.trim();
    const password = prompt('Пароль:') || '';
    passwords.push({ service, login, password });
    savePasswords(); renderPasswordTable();
});

// Генератор паролей
document.getElementById('openPwdGenBtn').addEventListener('click', () => {
    document.getElementById('pwdGenModal').style.display = 'flex';
    document.getElementById('generatedPwdField').value = '';
    document.getElementById('generatedPwdDisplay').style.display = 'none';
});
document.getElementById('closePwdGenModal').addEventListener('click', () => document.getElementById('pwdGenModal').style.display = 'none');
document.getElementById('generatePwdBtn').addEventListener('click', () => {
    const length = Math.min(32, Math.max(5, parseInt(document.getElementById('pwdGenLength').value) || 16));
    const upper = document.getElementById('pwdGenUpper').checked;
    const digits = document.getElementById('pwdGenDigits').checked;
    const special = document.getElementById('pwdGenSpecial').checked;
    let chars = 'abcdefghijklmnopqrstuvwxyz';
    if (upper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (digits) chars += '0123456789';
    if (special) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
    const arr = new Uint32Array(length); crypto.getRandomValues(arr);
    const pwd = Array.from(arr, x => chars[x % chars.length]).join('');
    document.getElementById('generatedPwdField').value = pwd;
    document.getElementById('generatedPwdDisplay').style.display = 'flex';
});
document.getElementById('copyPwdBtn').addEventListener('click', () => {
    const field = document.getElementById('generatedPwdField');
    field.select();
    navigator.clipboard.writeText(field.value).then(() => alert('Пароль скопирован!'));
});
window.addEventListener('click', (e) => { if (e.target === document.getElementById('pwdGenModal')) document.getElementById('pwdGenModal').style.display = 'none'; });

// ======================== ФРИЛАНС ========================
let freelanceOrders = [];
function loadFreelanceData() {
    const saved = localStorage.getItem(`freelance_${getUserPrefix()}`);
    freelanceOrders = saved ? JSON.parse(saved) : [
        { id: 'fo1', text: 'Лендинг для стартапа', done: false },
        { id: 'fo2', text: 'Доработка интернет-магазина', done: false },
        { id: 'fo3', text: 'SEO-аудит сайта', done: true }
    ];
}
function saveFreelanceData() { if (currentUser) localStorage.setItem(`freelance_${getUserPrefix()}`, JSON.stringify(freelanceOrders)); }

function renderFreelanceChecklist() {
    const container = document.getElementById('freelanceChecklist');
    if (!container) return;
    container.innerHTML = freelanceOrders.map((order, i) => `
        <div class="freelance-order-item">
            <input type="checkbox" ${order.done ? 'checked' : ''} data-index="${i}">
            <span class="order-text ${order.done ? 'done' : ''}">${escapeHtml(order.text)}</span>
            <button class="delete-order-btn" data-index="${i}">🗑️</button>
        </div>`).join('');

    container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', function() {
            const idx = +this.dataset.index;
            freelanceOrders[idx].done = this.checked;
            saveFreelanceData();
            document.getElementById('freelanceDoneCount').textContent = freelanceOrders.filter(o => o.done).length;
            this.nextElementSibling.classList.toggle('done', this.checked);
        });
    });
    container.querySelectorAll('.delete-order-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            freelanceOrders.splice(+this.dataset.index, 1);
            saveFreelanceData();
            renderFreelanceChecklist();
        });
    });
    document.getElementById('freelanceDoneCount').textContent = freelanceOrders.filter(o => o.done).length;
}

document.getElementById('addFreelanceOrderBtn').addEventListener('click', () => {
    if (!currentUser) return alert('Добавление доступно только авторизованным пользователям.');
    const text = prompt('Введите название задания:')?.trim();
    if (text) {
        freelanceOrders.push({ id: 'fo_' + Date.now(), text, done: false });
        saveFreelanceData(); renderFreelanceChecklist();
    }
});

const galleryColors = ['#e05555','#ff6b6b','#f0a050','#feca57','#48dbfb','#54a0ff','#5b6cf0','#6c5ce7','#a29bfe','#fd79a8','#e84393','#d63031','#00b894','#00cec9','#0984e3','#6c5ce7','#fab1a0','#81ecec','#dfe6e9','#636e72'];

function copyColor(hex) {
    navigator.clipboard.writeText(hex).then(() => alert('Скопировано: ' + hex)).catch(() => prompt('Скопируйте вручную:', hex));
}

function renderColorGallery() {
    const grid = document.getElementById('colorGrid');
    if (!grid) return;
    grid.innerHTML = galleryColors.map(hex => `<div class="color-swatch" style="background:${hex}" onclick="copyColor('${hex}')">${hex}</div>`).join('');
}

const referencesData = [
    { label: 'Дашборд', img: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect fill="#5b6cf0" width="400" height="200"/><text x="200" y="110" text-anchor="middle" fill="white" font-size="20" font-family="sans-serif">Dashboard UI</text></svg>') },
    { label: 'Магазин', img: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect fill="#3cb371" width="400" height="200"/><text x="200" y="110" text-anchor="middle" fill="white" font-size="20" font-family="sans-serif">E-Commerce</text></svg>') },
    { label: 'Портфолио', img: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect fill="#f0a050" width="400" height="200"/><text x="200" y="110" text-anchor="middle" fill="white" font-size="20" font-family="sans-serif">Portfolio</text></svg>') }
];

function renderReferences() {
    const grid = document.getElementById('referencesGrid');
    if (!grid) return;
    grid.innerHTML = referencesData.map(ref => `<div class="reference-item"><img src="${ref.img}" alt="${ref.label}"></div>`).join('');
}

function renderFreelance() {
    renderFreelanceChecklist();
    renderColorGallery();
    renderReferences();
}

function toggleFreelanceLock() {
    const lock = document.getElementById('freelanceLockOverlay');
    const addBtn = document.getElementById('addFreelanceOrderBtn');
    if (!currentUser) {
        if (lock) lock.style.display = 'flex';
        if (addBtn) addBtn.style.display = 'none';
    } else {
        if (lock) lock.style.display = 'none';
        if (addBtn) addBtn.style.display = 'inline-block';
    }
}

// ======================== КАНБАН ========================
const defaultKanban = {
    columns: [
        { id: 'col1', name: 'To Do', cards: [{ id: 'card1', title: 'Доделать сайт полностью', assignee: 'Detalor', priority: 'high', status: 'active' }] },
        { id: 'col2', name: 'In Progress', cards: [{ id: 'card2', title: 'Сделать рекламный банер', assignee: 'vak, drew', priority: 'medium', status: 'active' }] },
        { id: 'col3', name: 'Done', cards: [{ id: 'card3', title: 'Система авторизации', assignee: 'Detalor', priority: 'low', status: 'done' }] }
    ]
};
let kanbanData;

function loadKanban() {
    if (!currentUser) return JSON.parse(JSON.stringify(defaultKanban));
    const saved = localStorage.getItem(`kanban_${getUserPrefix()}`);
    return saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(defaultKanban));
}
function saveKanban(data) { if (currentUser) localStorage.setItem(`kanban_${getUserPrefix()}`, JSON.stringify(data)); }

let draggedCard = null;

function renderKanban() {
    const board = document.getElementById('kanbanBoard');
    if (!board) return;
    board.innerHTML = kanbanData.columns.map((col, colIdx) => `
        <div class="kanban-col" data-col-idx="${colIdx}">
            <div class="kanban-col-header">
                <span class="col-name">${escapeHtml(col.name)}</span>
                ${currentUser ? '<button class="remove-col-btn">✕</button>' : ''}
            </div>
            ${col.cards.map((card, cardIdx) => `
                <div class="kanban-card priority-${card.priority} ${card.status==='done'?'status-done':''}"
                     draggable="${currentUser?'true':'false'}"
                     data-col-idx="${colIdx}" data-card-idx="${cardIdx}">
                    <div class="card-title">
                        <span>${escapeHtml(card.title)}</span>
                        ${currentUser ? `<button class="edit-card-btn" data-col="${colIdx}" data-card="${cardIdx}">✏️</button>` : ''}
                    </div>
                    <div class="card-assignee">👤 ${escapeHtml(card.assignee||'—')} | ${({high:'Высокий',medium:'Средний',low:'Низкий'}[card.priority]||'Средний')}</div>
                    ${currentUser ? `
                    <div class="card-actions">
                        <button class="cycle-priority-btn">🔄</button>
                        <button class="delete-card-btn">🗑</button>
                    </div>` : ''}
                </div>
            `).join('')}
            ${currentUser ? '<button class="add-card-btn">+ Карточка</button>' : ''}
        </div>
    `).join('');

    // обработчики drag & drop и кнопок через делегирование
    board.querySelectorAll('.kanban-col').forEach(colDiv => {
        colDiv.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; colDiv.classList.add('kanban-drag-over'); });
        colDiv.addEventListener('dragleave', () => colDiv.classList.remove('kanban-drag-over'));
        colDiv.addEventListener('drop', handleDrop);
    });

    board.querySelectorAll('.kanban-card').forEach(card => {
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
    });

    board.querySelectorAll('.add-card-btn').forEach(btn => btn.addEventListener('click', function() {
        const colIdx = +this.closest('.kanban-col').dataset.colIdx;
        addCard(colIdx);
    }));
    board.querySelectorAll('.remove-col-btn').forEach(btn => btn.addEventListener('click', function() {
        const colIdx = +this.closest('.kanban-col').dataset.colIdx;
        if (confirm('Удалить колонку и все её карточки?')) {
            kanbanData.columns.splice(colIdx, 1);
            saveKanban(kanbanData); renderKanban();
        }
    }));
    board.querySelectorAll('.edit-card-btn').forEach(btn => btn.addEventListener('click', function(e) {
        e.stopPropagation();
        const colIdx = +this.dataset.col;
        const cardIdx = +this.dataset.card;
        const newTitle = prompt('Название задачи:', kanbanData.columns[colIdx].cards[cardIdx].title);
        if (newTitle) { kanbanData.columns[colIdx].cards[cardIdx].title = newTitle; saveKanban(kanbanData); renderKanban(); }
    }));
    board.querySelectorAll('.cycle-priority-btn').forEach(btn => btn.addEventListener('click', function() {
        const cardDiv = this.closest('.kanban-card');
        const colIdx = +cardDiv.dataset.colIdx;
        const cardIdx = +cardDiv.dataset.cardIdx;
        cyclePriority(colIdx, cardIdx);
    }));
    board.querySelectorAll('.delete-card-btn').forEach(btn => btn.addEventListener('click', function() {
        const cardDiv = this.closest('.kanban-card');
        const colIdx = +cardDiv.dataset.colIdx;
        const cardIdx = +cardDiv.dataset.cardIdx;
        deleteCard(colIdx, cardIdx);
    }));
}

function handleDragStart(e) {
    if (!currentUser) { e.preventDefault(); return; }
    const card = e.target.closest('.kanban-card');
    draggedCard = { colIdx: +card.dataset.colIdx, cardIdx: +card.dataset.cardIdx };
    e.dataTransfer.setData('text/plain', '');
    card.style.opacity = '0.4';
}
function handleDragEnd(e) {
    if (draggedCard) { e.target.closest('.kanban-card').style.opacity = '1'; draggedCard = null; }
}
function handleDrop(e) {
    e.preventDefault();
    const colDiv = e.target.closest('.kanban-col');
    colDiv.classList.remove('kanban-drag-over');
    if (!draggedCard) return;
    const targetColIdx = +colDiv.dataset.colIdx;
    if (draggedCard.colIdx === targetColIdx) return;
    const card = kanbanData.columns[draggedCard.colIdx].cards.splice(draggedCard.cardIdx, 1)[0];
    kanbanData.columns[targetColIdx].cards.push(card);
    card.status = kanbanData.columns[targetColIdx].name === 'Done' ? 'done' : 'active';
    saveKanban(kanbanData); renderKanban(); draggedCard = null;
}

function addCard(colIdx) {
    if (!currentUser) return;
    const title = prompt('Название задачи:')?.trim();
    if (!title) return;
    const assignee = prompt('Исполнитель:') || '—';
    const priority = prompt('Приоритет (high/medium/low):', 'medium') || 'medium';
    kanbanData.columns[colIdx].cards.push({ id: 'card' + Date.now(), title, assignee, priority, status: 'active' });
    saveKanban(kanbanData); renderKanban();
}
function deleteCard(colIdx, cardIdx) {
    if (confirm('Удалить карточку?')) {
        kanbanData.columns[colIdx].cards.splice(cardIdx, 1);
        saveKanban(kanbanData); renderKanban();
    }
}
function cyclePriority(colIdx, cardIdx) {
    const card = kanbanData.columns[colIdx].cards[cardIdx];
    const order = ['high','medium','low'];
    const idx = order.indexOf(card.priority);
    card.priority = order[(idx + 1) % 3];
    saveKanban(kanbanData); renderKanban();
}

function toggleKanbanLock() {
    const lock = document.getElementById('kanbanLockOverlay');
    if (lock) lock.style.display = currentUser ? 'none' : 'flex';
}

// ======================== ИНИЦИАЛИЗАЦИЯ ========================
function init() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        try { currentUser = JSON.parse(savedUser); } catch { currentUser = null; }
    }
    updateAuthUI(); // Это также вызовет refreshAllData и перерисовку активной вкладки
    switchToTab('home');
}

window.addEventListener('load', init);