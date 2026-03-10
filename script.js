const game = {
    state: {
        completed: {
            word: false,
            country: false,
            sport: false,
            homophone: false
        },
        guesses: {
            word: 0,
            country: 0,
            sport: 0,
            homophone: 0
        },
        currentScreen: 'menu',
        data: {
            countries: [],
            sports: [],
            homophones: []
        }
    },

    answers: {
        word: "PRAISE",
        country: "France",
        sport: "Cricket",
        homophone: ["LORD'S", "LOURDES", "LAUDS"]
    },

    async init() {
        console.log("Initializing Mother's Day Puzzle...");
        await this.loadData();
        this.updateMenuButtons();
        this.setupKeyboards();
        this.initWordGame();
    },

    async loadData() {
        try {
            // Load Countries
            const countryRes = await fetch('country_distances.csv');
            const countryText = await countryRes.text();
            this.state.data.countries = this.parseCSV(countryText);

            // Load Sports
            const sportRes = await fetch('sportlist.csv');
            const sportText = await sportRes.text();
            this.state.data.sports = this.parseCSV(sportText, false); // No header row in sportlist.csv 

            // Load Homophones from CSV
            const homoRes = await fetch('homophone.csv');
            const homoText = await homoRes.text();
            this.state.data.homophones = homoText.trim().split('\n')
                .map(line => line.trim().toUpperCase())
                .filter(line => line.length > 0);
        } catch (err) {
            console.error("Error loading data:", err);
        }
    },

    parseCSV(text, hasHeader = true) {
        const lines = text.trim().split('\n');
        const start = hasHeader ? 1 : 0;
        return lines.slice(start).map(line => {
            const parts = line.split(',');
            if (hasHeader) {
                return { name: parts[0].trim(), value: parseInt(parts[1]) || 0 };
            } else {
                return { rank: parseInt(parts[0]) || 0, name: parts[1].trim() };
            }
        });
    },

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(`${screenId}-screen`).classList.add('active');
        this.state.currentScreen = screenId;

        if (screenId === 'menu') {
            this.updateMenuButtons();
            this.checkAllCompleted();
        }
    },

    updateMenuButtons() {
        const btnWord = document.getElementById('btn-word');
        const btnCountry = document.getElementById('btn-country');
        const btnSport = document.getElementById('btn-sport');
        const btnHomo = document.getElementById('btn-homophone');

        if (this.state.completed.word) {
            btnWord.classList.add('completed');
            btnWord.querySelector('.btn-score').textContent = `${this.state.guesses.word} guesses`;
        }
        if (this.state.completed.country) {
            btnCountry.classList.add('completed');
            btnCountry.querySelector('.btn-score').textContent = `${this.state.guesses.country} guesses`;
        }
        if (this.state.completed.sport) {
            btnSport.classList.add('completed');
            btnSport.querySelector('.btn-score').textContent = `${this.state.guesses.sport} guesses`;
        }
        if (this.state.completed.homophone) {
            btnHomo.classList.add('completed');
            btnHomo.querySelector('.btn-score').textContent = `${this.state.guesses.homophone} guesses`;
        }

        if (this.state.completed.word && this.state.completed.country && this.state.completed.sport) {
            btnHomo.classList.remove('locked');
            btnHomo.disabled = false;
        }
    },

    setupKeyboards() {
        const layouts = {
            standard: [
                ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
                ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', "'"],
                ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK']
            ]
        };

        const createKeyboard = (containerId, type = 'standard') => {
            const container = document.getElementById(containerId);
            container.innerHTML = '';
            layouts[type].forEach(row => {
                const rowDiv = document.createElement('div');
                rowDiv.className = 'keyboard-row';

                row.forEach(key => {
                    const btn = document.createElement('button');
                    btn.className = 'key';
                    if (key === 'ENTER' || key === 'BACK') btn.classList.add('large');
                    if (key === ' ') btn.classList.add('wide');
                    btn.textContent = key;
                    btn.dataset.key = key;
                    btn.onclick = () => this.handleKeyPress(key);
                    rowDiv.appendChild(btn);
                });
                container.appendChild(rowDiv);
            });
        };

        createKeyboard('word-keyboard');
        createKeyboard('country-keyboard');
        createKeyboard('sport-keyboard');
        createKeyboard('homophone-keyboard');
    },

    handleKeyPress(key) {
        const current = this.state.currentScreen;
        if (current === 'word') this.handleWordKey(key);
        else if (current === 'country') this.handleInputKey(key, 'country');
        else if (current === 'sport') this.handleInputKey(key, 'sport');
        else if (current === 'homophone') this.handleInputKey(key, 'homophone');
    },

    // --- WORD GAME LOGIC ---
    wordInput: "",
    wordAttempts: [],

    initWordGame() {
        const grid = document.getElementById('word-grid');
        grid.innerHTML = '';
        for (let i = 0; i < 6; i++) {
            const row = document.createElement('div');
            row.className = 'word-row';
            for (let j = 0; j < 6; j++) {
                const tile = document.createElement('div');
                tile.className = 'word-tile';
                tile.textContent = '';
                row.appendChild(tile);
            }
            grid.appendChild(row);
        }
    },

    handleWordKey(key) {
        if (this.state.completed.word) return;

        const rowIdx = this.wordAttempts.length;
        // Logic allows infinite guesses (grid will scroll)

        if (key === 'BACK') {
            this.wordInput = this.wordInput.slice(0, -1);
        } else if (key === 'ENTER') {
            if (this.wordInput.length === 6) {
                this.submitWord();
            }
        } else if (this.wordInput.length < 6 && key.length === 1) {
            this.wordInput += key;
        }
        this.updateWordUI();
        const grid = document.getElementById('word-grid');
        grid.scrollTop = grid.scrollHeight;
    },

    updateWordUI() {
        const grid = document.getElementById('word-grid');
        const rowIdx = this.wordAttempts.length;

        // Ensure row exists
        if (!grid.children[rowIdx]) {
            const newRow = document.createElement('div');
            newRow.className = 'word-row';
            for (let j = 0; j < 6; j++) {
                const tile = document.createElement('div');
                tile.className = 'word-tile';
                newRow.appendChild(tile);
            }
            grid.appendChild(newRow);
        }

        const row = grid.children[rowIdx];
        for (let i = 0; i < 6; i++) {
            const tile = row.children[i];
            tile.textContent = this.wordInput[i] || '';
        }
    },

    submitWord() {
        const guess = this.wordInput.toUpperCase();
        const target = this.answers.word.toUpperCase();
        const result = new Array(6).fill('absent');
        const targetArr = target.split('');
        const guessArr = guess.split('');

        this.state.guesses.word++;
        document.getElementById('word-guesses').textContent = this.state.guesses.word;

        // First pass: Green
        for (let i = 0; i < 6; i++) {
            if (guessArr[i] === targetArr[i]) {
                result[i] = 'correct';
                targetArr[i] = null;
            }
        }

        // Second pass: Yellow
        for (let i = 0; i < 6; i++) {
            if (result[i] !== 'correct' && targetArr.includes(guessArr[i])) {
                result[i] = 'present';
                targetArr[targetArr.indexOf(guessArr[i])] = null;
            }
        }

        // Apply UI
        const row = document.getElementById('word-grid').children[this.wordAttempts.length];
        result.forEach((status, i) => {
            row.children[i].classList.add(status);
            // Keyboard update
            const keyBtn = document.querySelector(`#word-keyboard .key[data-key="${guessArr[i]}"]`);
            if (keyBtn) {
                if (status === 'correct') {
                    keyBtn.classList.remove('present', 'absent');
                    keyBtn.classList.add('correct');
                } else if (status === 'present' && !keyBtn.classList.contains('correct')) {
                    keyBtn.classList.remove('absent');
                    keyBtn.classList.add('present');
                } else if (status === 'absent' && !keyBtn.classList.contains('correct') && !keyBtn.classList.contains('present')) {
                    keyBtn.classList.add('absent');
                    // keyBtn.disabled = true; // DO NOT DISABLE KEYS - User reported they become unable to be entered
                }
            }
        });

        this.wordAttempts.push(guess);
        this.wordInput = "";

        if (guess === target) {
            this.state.completed.word = true;
            setTimeout(() => {
                this.showScreen('menu');
            }, 1500);
        }
    },

    // --- INPUT BASED GAMES (Country, Sport, Homophone) ---
    inputs: {
        country: "",
        sport: "",
        homophone: ""
    },

    handleInputKey(key, type) {
        if (this.state.completed[type]) return;

        const inputEl = document.getElementById(`${type}-input`);

        if (key === 'BACK') {
            this.inputs[type] = this.inputs[type].slice(0, -1);
        } else if (key === 'ENTER') {
            if (type === 'homophone') this.submitHomophone();
            // Country/Sport submit handled by separate button as per predictive autofill requirement
        } else if (key.length === 1 || key === ' ') {
            this.inputs[type] += key;
        }

        inputEl.textContent = this.inputs[type];

        if (type === 'country' || type === 'sport') {
            this.updateSuggestions(type);
        }
    },

    updateSuggestions(type) {
        const query = this.inputs[type].toLowerCase();
        const suggestionsBox = document.getElementById(`${type}-suggestions`);
        const submitBtn = document.getElementById(`${type}-submit`);
        const tick = document.getElementById(`${type}-tick`);

        suggestionsBox.innerHTML = '';

        if (!query) {
            submitBtn.disabled = true;
            tick.classList.add('hidden');
            return;
        }

        const matches = this.state.data[type === 'country' ? 'countries' : 'sports']
            .filter(item => item.name.toLowerCase().includes(query))
            .sort((a, b) => a.name.length - b.name.length)
            .slice(0, 3);

        matches.forEach(match => {
            const div = document.createElement('div');
            div.className = 'suggestion-item';
            div.textContent = match.name;
            div.onclick = () => {
                this.inputs[type] = match.name;
                document.getElementById(`${type}-input`).textContent = match.name;
                suggestionsBox.innerHTML = '';
                this.validateExact(type);
            };
            suggestionsBox.appendChild(div);
        });

        this.validateExact(type);
    },

    validateExact(type) {
        const val = this.inputs[type].toLowerCase();
        const list = this.state.data[type === 'country' ? 'countries' : 'sports'];
        const match = list.find(item => item.name.toLowerCase() === val);
        const submitBtn = document.getElementById(`${type}-submit`);
        const tick = document.getElementById(`${type}-tick`);

        if (match) {
            submitBtn.disabled = false;
            tick.classList.remove('hidden');
        } else {
            submitBtn.disabled = true;
            tick.classList.add('hidden');
        }
    },

    submitCountry() {
        const guessName = this.inputs[this.state.currentScreen];
        const country = this.state.data.countries.find(c => c.name.toLowerCase() === guessName.toLowerCase());

        if (!country) return;

        // Check if already guessed
        const history = document.getElementById('country-history');
        if ([...history.querySelectorAll('.name')].some(el => el.textContent === country.name)) {
            alert("Already guessed!");
            return;
        }

        this.state.guesses.country++;
        document.getElementById('country-guesses').textContent = this.state.guesses.country;

        const item = document.createElement('div');
        item.className = 'history-item';
        item.innerHTML = `<span class="name">${country.name}</span> <span>${country.value} km</span>`;
        history.prepend(item);

        this.inputs.country = "";
        document.getElementById('country-input').textContent = "";
        this.updateSuggestions('country');
        history.scrollTop = 0; // Scroll history to top as newly added item is prepended

        if (country.name.toLowerCase() === this.answers.country.toLowerCase()) {
            this.state.completed.country = true;
            setTimeout(() => {
                this.showScreen('menu');
            }, 1000);
        }
    },

    submitSport() {
        const guessName = this.inputs[this.state.currentScreen];
        const sport = this.state.data.sports.find(s => s.name.toLowerCase() === guessName.toLowerCase());

        if (!sport) return;

        const targetSport = this.state.data.sports.find(s => s.name === this.answers.sport);
        const targetRank = targetSport.rank;

        this.state.guesses.sport++;
        document.getElementById('sport-guesses').textContent = this.state.guesses.sport;

        const item = document.createElement('div');
        item.className = 'history-item';
        let hint = "";
        if (sport.rank < targetRank) hint = "More popular than answer";
        else if (sport.rank > targetRank) hint = "Less popular than answer";
        else hint = "Correct!";

        item.innerHTML = `<span>${sport.name}</span> <span class="history-hint">${hint}</span>`;
        document.getElementById('sport-history').prepend(item);

        this.inputs.sport = "";
        document.getElementById('sport-input').textContent = "";
        this.updateSuggestions('sport');
        const sportHistory = document.getElementById('sport-history');
        sportHistory.scrollTop = 0; // Scroll history to top as newly added item is prepended

        if (sport.name.toLowerCase() === this.answers.sport.toLowerCase()) {
            this.state.completed.sport = true;
            setTimeout(() => {
                this.showScreen('menu');
            }, 1000);
        }
    },

    submitHomophone() {
        const guess = this.inputs.homophone.trim().toUpperCase();
        if (!guess) return;

        this.state.guesses.homophone++;
        document.getElementById('homophone-guesses').textContent = this.state.guesses.homophone;

        const feedback = document.getElementById('homophone-feedback');
        const normalizedGuess = guess.replace(/[^A-Z]/g, '');
        const isCorrect = this.state.data.homophones.some(h => h.replace(/[^A-Z]/g, '') === normalizedGuess);

        if (isCorrect) {
            feedback.textContent = "CORRECT!";
            feedback.style.color = "var(--correct)";
            this.state.completed.homophone = true;
            setTimeout(() => {
                this.showScreen('menu');
            }, 1000);
        } else {
            feedback.textContent = "INCORRECT";
            feedback.style.color = "var(--primary)";
            this.inputs.homophone = "";
            document.getElementById('homophone-input').textContent = "";
        }
    },

    checkAllCompleted() {
        if (this.state.completed.homophone) {
            const stats = document.getElementById('final-stats');
            stats.classList.remove('hidden');
            const list = document.getElementById('stats-list');
            list.innerHTML = `
                <li>Word: ${this.state.guesses.word} guesses</li>
                <li>Country: ${this.state.guesses.country} guesses</li>
                <li>Sport: ${this.state.guesses.sport} guesses</li>
                <li>Homophone: ${this.state.guesses.homophone} guesses</li>
            `;
            const total = Object.values(this.state.guesses).reduce((a, b) => a + b, 0);
            document.getElementById('total-guesses').textContent = `Total Guesses: ${total}`;
        }
    }
};

window.onload = () => game.init();
