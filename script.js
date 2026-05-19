const sentences = {
    easy: [
        "Typing daily helps build speed and confidence.",
        "Focus on accuracy before chasing big numbers.",
        "Practice makes every keyboard feel familiar."
    ],
    medium: [
        "Consistent practice turns careful typing into fast and accurate muscle memory.",
        "Small improvements every day can lead to noticeable gains in typing speed.",
        "A calm mind and steady rhythm often beat frantic bursts of speed."
    ],
    hard: [
        "Precision-driven typists balance rhythm, posture, and anticipation while navigating punctuation-heavy sentences.",
        "The quickest typists do not rush blindly; they trust deliberate repetition and measured corrections.",
        "Even with complex vocabulary, a strong typing cadence can keep errors from spiraling out of control."
    ]
};

const storageKey = "typing-game-high-scores";
const themeStorageKey = "typing-game-theme";
const totalHighScores = 5;
const minimumRecordedTimeMs = 500;
const soundContext = window.AudioContext ? new AudioContext() : null;

const state = {
    gameActive: false,
    gameFinished: false,
    timerStarted: false,
    startTime: 0,
    elapsedMs: 0,
    targetSentence: "",
    typedValue: "",
    currentDifficulty: "medium",
    currentTheme: "aurora",
    highScores: []
};

const elements = {
    difficulty: document.getElementById("difficulty"),
    theme: document.getElementById("theme"),
    startBtn: document.getElementById("startBtn"),
    restartBtn: document.getElementById("restartBtn"),
    scoresBtn: document.getElementById("scoresBtn"),
    closeScoresBtn: document.getElementById("closeScoresBtn"),
    leaderboardPanel: document.getElementById("leaderboardPanel"),
    leaderboardList: document.getElementById("leaderboardList"),
    sentenceDisplay: document.getElementById("sentenceDisplay"),
    typingMirror: document.getElementById("typingMirror"),
    typingInput: document.getElementById("typingInput"),
    timerValue: document.getElementById("timerValue"),
    wpmValue: document.getElementById("wpmValue"),
    accuracyValue: document.getElementById("accuracyValue"),
    characterCountValue: document.getElementById("characterCountValue"),
    statusPill: document.getElementById("statusPill"),
    resultsScreen: document.getElementById("resultsScreen"),
    resultBadge: document.getElementById("resultBadge"),
    resultWpm: document.getElementById("resultWpm"),
    resultAccuracy: document.getElementById("resultAccuracy"),
    resultTime: document.getElementById("resultTime"),
    resultDifficulty: document.getElementById("resultDifficulty"),
    resultMessage: document.getElementById("resultMessage")
};

function initializeGame() {
    state.highScores = loadHighScores();
    state.currentTheme = loadTheme();
    applyTheme(state.currentTheme);
    elements.theme.value = state.currentTheme;
    setNewSentence(elements.difficulty.value);
    renderLeaderboard();
    updateStats(0, 0, 100, 0);
    updateTimerDisplay(0);
    updateStatus("idle", "Waiting to start");
}

function setNewSentence(difficulty) {
    state.currentDifficulty = difficulty;
    const pool = sentences[difficulty] || sentences.medium;
    state.targetSentence = pool[Math.floor(Math.random() * pool.length)];
    state.typedValue = "";
    state.timerStarted = false;
    state.gameActive = false;
    state.gameFinished = false;
    state.startTime = 0;
    state.elapsedMs = 0;
    elements.typingInput.value = "";
    elements.typingInput.disabled = true;
    elements.resultsScreen.classList.add("hidden");
    elements.leaderboardPanel.classList.add("hidden");
    elements.scoresBtn.textContent = "View High Scores";
    renderTypingMirror();
    renderSentence();
}

function startGame() {
    setNewSentence(elements.difficulty.value);
    state.gameActive = true;
    elements.typingInput.disabled = false;
    elements.typingInput.value = "";
    elements.typingInput.focus();
    updateStatus("idle", "Ready to type");
    updateStats(0, 0, 100, 0);
}

function restartGame() {
    startGame();
}

function renderSentence() {
    const target = state.targetSentence;
    const chars = [];

    for (let index = 0; index < target.length; index += 1) {
        const character = target[index];
        const classNames = ["char"];

        if (index === state.typedValue.length) {
            classNames.push("current");
        }

        chars.push(`<span class="${classNames.join(" ")}">${escapeHtml(character)}</span>`);
    }

    elements.sentenceDisplay.innerHTML = chars.join("");
}

function renderTypingMirror() {
    const typed = state.typedValue;

    if (!typed) {
        elements.typingMirror.innerHTML = '<span class="mirror-cursor" aria-hidden="true"></span>';
        return;
    }

    const mirrorCharacters = [];
    const target = state.targetSentence;

    for (let index = 0; index < typed.length; index += 1) {
        const typedCharacter = typed[index];
        const targetCharacter = target[index];
        const classNames = ["char"];

        if (typedCharacter === targetCharacter) {
            classNames.push("correct");
        } else {
            classNames.push("incorrect");
        }

        mirrorCharacters.push(`<span class="${classNames.join(" ")}">${escapeHtml(typedCharacter)}</span>`);
    }

    mirrorCharacters.push('<span class="mirror-cursor" aria-hidden="true"></span>');
    elements.typingMirror.innerHTML = mirrorCharacters.join("");
}

function handleTypingInput(event) {
    if (!state.gameActive || state.gameFinished) {
        return;
    }

    state.typedValue = event.target.value;

    if (!state.timerStarted && state.typedValue.length > 0) {
        state.timerStarted = true;
        state.startTime = performance.now();
        updateStatus("running", "Timer running");
        tickTimer();
    }

    renderTypingMirror();
    renderSentence();
    const metrics = calculateMetrics();
    updateStats(metrics.wpm, metrics.correctCharacters, metrics.accuracy, metrics.typedCharacters);

    if (state.typedValue.length > 0 && state.typedValue === state.targetSentence) {
        completeGame();
        return;
    }

    if (state.typedValue.length > state.targetSentence.length) {
        playSound("wrong");
    }
}

function calculateMetrics() {
    const typedCharacters = state.typedValue.length;
    const correctCharacters = getCorrectCharacterCount();
    const elapsedMinutes = Math.max(getElapsedMs() / 60000, 1 / 60000);
    const wpm = Math.round((typedCharacters / 5) / elapsedMinutes);
    const accuracy = typedCharacters === 0 ? 100 : Math.round((correctCharacters / typedCharacters) * 100);

    return {
        wpm,
        accuracy,
        typedCharacters,
        correctCharacters
    };
}

function getCorrectCharacterCount() {
    let correctCount = 0;
    const limit = Math.min(state.typedValue.length, state.targetSentence.length);

    for (let index = 0; index < limit; index += 1) {
        if (state.typedValue[index] === state.targetSentence[index]) {
            correctCount += 1;
        }
    }

    return correctCount;
}

function getElapsedMs() {
    if (state.timerStarted && !state.gameFinished) {
        return performance.now() - state.startTime;
    }
    return state.elapsedMs;
}

function tickTimer() {
    if (!state.timerStarted || state.gameFinished) {
        return;
    }

    const elapsedMs = getElapsedMs();
    state.elapsedMs = elapsedMs;
    updateTimerDisplay(elapsedMs);
    requestAnimationFrame(tickTimer);
}

function completeGame() {
    state.gameFinished = true;
    state.gameActive = false;
    state.elapsedMs = getElapsedMs();
    elements.typingInput.disabled = true;
    updateStatus("finished", "Finished");

    const metrics = calculateMetrics();
    const timeText = formatTime(state.elapsedMs);
    updateStats(metrics.wpm, metrics.correctCharacters, metrics.accuracy, metrics.typedCharacters);
    showResults(metrics, timeText);
    saveHighScore({
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        timeMs: state.elapsedMs,
        difficulty: state.currentDifficulty,
        sentence: state.targetSentence,
        date: new Date().toISOString()
    });
    renderLeaderboard();
    playSound("correct");
}

function showResults(metrics, timeText) {
    elements.resultWpm.textContent = String(metrics.wpm);
    elements.resultAccuracy.textContent = `${metrics.accuracy}%`;
    elements.resultTime.textContent = timeText;
    elements.resultDifficulty.textContent = capitalize(state.currentDifficulty);
    elements.resultMessage.textContent = getResultMessage(metrics);
    elements.resultBadge.textContent = metrics.accuracy >= 95 ? "Excellent" : metrics.accuracy >= 80 ? "Strong" : "Keep going";
    elements.resultsScreen.classList.remove("hidden");
}

function getResultMessage(metrics) {
    if (metrics.wpm >= 80 && metrics.accuracy >= 95) {
        return "Exceptional run. You kept speed and precision in sync.";
    }

    if (metrics.wpm >= 50 && metrics.accuracy >= 90) {
        return "Solid performance. A little more rhythm and you'll move up the board.";
    }

    return "Good start. Aim for smoother accuracy before chasing a higher WPM.";
}

function updateStats(wpm, correctCharacters, accuracy, typedCharacters) {
    elements.wpmValue.textContent = String(wpm);
    elements.accuracyValue.textContent = `${accuracy}%`;
    elements.characterCountValue.textContent = `${typedCharacters} / ${state.targetSentence.length}`;
    void correctCharacters;
}

function updateTimerDisplay(elapsedMs) {
    elements.timerValue.textContent = formatTime(elapsedMs);
}

function updateStatus(stateName, text) {
    elements.statusPill.className = `status-pill ${stateName}`;
    elements.statusPill.textContent = text;
}

function formatTime(elapsedMs) {
    const totalSeconds = elapsedMs / 1000;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const tenths = Math.floor((totalSeconds % 1) * 10);
    return `${padZero(minutes)}:${padZero(seconds)}.${tenths}`;
}

function padZero(value) {
    return String(value).padStart(2, "0");
}

function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function escapeHtml(character) {
    return character
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function loadHighScores() {
    try {
        const rawScores = localStorage.getItem(storageKey);
        if (!rawScores) {
            return [];
        }

        const parsedScores = JSON.parse(rawScores);
        if (!Array.isArray(parsedScores)) {
            return [];
        }

        const filteredScores = parsedScores.filter((entry) => {
            return entry
                && typeof entry.wpm === "number"
                && typeof entry.accuracy === "number"
                && typeof entry.timeMs === "number"
                && entry.timeMs >= minimumRecordedTimeMs;
        });

        if (filteredScores.length !== parsedScores.length) {
            localStorage.setItem(storageKey, JSON.stringify(filteredScores));
        }

        return filteredScores;
    } catch (error) {
        console.error("Unable to load high scores:", error);
        return [];
    }
}

function loadTheme() {
    try {
        const savedTheme = localStorage.getItem(themeStorageKey);
        return savedTheme || "aurora";
    } catch (error) {
        console.error("Unable to load theme:", error);
        return "aurora";
    }
}

function applyTheme(themeName) {
    const availableThemes = ["aurora", "midnight", "ember", "mono"];
    const nextTheme = availableThemes.includes(themeName) ? themeName : "aurora";
    document.body.dataset.theme = nextTheme;
    state.currentTheme = nextTheme;

    try {
        localStorage.setItem(themeStorageKey, nextTheme);
    } catch (error) {
        console.error("Unable to save theme:", error);
    }
}

function saveHighScore(score) {
    try {
        if (score.timeMs < minimumRecordedTimeMs) {
            return;
        }

        const nextScores = [...state.highScores, score]
            .sort((left, right) => {
                if (right.wpm !== left.wpm) {
                    return right.wpm - left.wpm;
                }

                if (right.accuracy !== left.accuracy) {
                    return right.accuracy - left.accuracy;
                }

                return left.timeMs - right.timeMs;
            })
            .slice(0, totalHighScores);

        state.highScores = nextScores;
        localStorage.setItem(storageKey, JSON.stringify(nextScores));
    } catch (error) {
        console.error("Unable to save high score:", error);
    }
}

function renderLeaderboard() {
    const scores = state.highScores.slice(0, totalHighScores);
    if (scores.length === 0) {
        elements.leaderboardList.innerHTML = '<li>No scores yet. Finish a round to populate the leaderboard.</li>';
        return;
    }

    elements.leaderboardList.innerHTML = scores.map((score, index) => {
        const timeLabel = formatTime(score.timeMs);
        const dateLabel = new Date(score.date).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric"
        });

        return `
      <li>
        <strong>#${index + 1} ${score.wpm} WPM</strong><br>
        Accuracy ${score.accuracy}% · ${capitalize(score.difficulty)} · ${timeLabel} · ${dateLabel}
      </li>
    `;
    }).join("");
}

function toggleLeaderboard() {
    const hidden = elements.leaderboardPanel.classList.toggle("hidden");
    elements.scoresBtn.textContent = hidden ? "View High Scores" : "Hide High Scores";
}

function handleKeyDown(event) {
    if (event.key === "Tab" || event.key === "Enter") {
        event.preventDefault();
    }
}

function playSound(type) {
    if (!soundContext) {
        return;
    }

    const oscillator = soundContext.createOscillator();
    const gainNode = soundContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = type === "correct" ? 660 : 220;
    gainNode.gain.value = 0.0015;
    oscillator.connect(gainNode);
    gainNode.connect(soundContext.destination);

    const now = soundContext.currentTime;
    gainNode.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    oscillator.start();
    oscillator.stop(now + 0.13);
}

function wireEvents() {
    elements.startBtn.addEventListener("click", startGame);
    elements.restartBtn.addEventListener("click", restartGame);
    elements.scoresBtn.addEventListener("click", toggleLeaderboard);
    elements.closeScoresBtn.addEventListener("click", () => {
        elements.leaderboardPanel.classList.add("hidden");
        elements.scoresBtn.textContent = "View High Scores";
    });

    elements.difficulty.addEventListener("change", () => {
        if (!state.gameActive && !state.gameFinished) {
            setNewSentence(elements.difficulty.value);
            updateStats(0, 0, 100, 0);
        }
    });

    elements.theme.addEventListener("change", () => {
        applyTheme(elements.theme.value);
    });

    elements.typingInput.addEventListener("input", handleTypingInput);
    elements.typingInput.addEventListener("keydown", handleKeyDown);
    elements.typingInput.addEventListener("paste", (event) => {
        event.preventDefault();
        if (state.gameActive) {
            updateStatus("running", "Paste disabled");
        }
    });

    document.addEventListener("visibilitychange", () => {
        if (document.hidden && state.gameActive && state.timerStarted) {
            state.elapsedMs = getElapsedMs();
        }
    });
}

wireEvents();
initializeGame();
