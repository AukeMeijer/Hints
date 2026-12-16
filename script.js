(() => {
    const $ = id => document.getElementById(id);
    const screens = document.querySelectorAll('.screen');

    let words = [];
    let timerDuration = 60;
    let teams = [
        { name: 'Team 1', score: 0 },
        { name: 'Team 2', score: 0 }
    ];
    let currentTeam = 0;
    let turn = 0;
    let totalRounds = 0;
    let timerInterval = null;
    let timeLeft = 0;
    let audioCtx = null;

    function showScreen(id) {
        screens.forEach(s => s.classList.remove('active'));
        $(id).classList.add('active');
    }

    function updateScoreboard() {
        const round = Math.floor(turn / 2) + 1;
        $('score-name-a').textContent = teams[0].name;
        $('score-name-b').textContent = teams[1].name;
        $('score-a').textContent = teams[0].score;
        $('score-b').textContent = teams[1].score;
        $('round-display').textContent = `Ronde ${round} / ${totalRounds}`;

        const panelA = $('panel-a');
        const panelB = $('panel-b');
        panelA.classList.toggle('active-team', currentTeam === 0);
        panelB.classList.toggle('active-team', currentTeam === 1);

        const turnColor = currentTeam === 0 ? teams[0].name : teams[1].name;
        const turnEl = $('turn-indicator');
        turnEl.textContent = `▲ ${turnColor}`;
        turnEl.style.color = currentTeam === 0
            ? 'var(--team-a)' : 'var(--team-b)';
    }

    // --- LOAD WORDS ---
    async function loadWords() {
        try {
            const resp = await fetch('woorden.txt');
            const text = await resp.text();
            const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

            words = [];
            for (const line of lines) {
                if (line.startsWith('timer=')) {
                    timerDuration = parseInt(line.split('=')[1], 10) || 60;
                } else {
                    words.push(line);
                }
            }

            // Shuffle
            for (let i = words.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [words[i], words[j]] = [words[j], words[i]];
            }

            document.documentElement.style.setProperty(
                '--timer-seconds', timerDuration + 's'
            );
        } catch {
            words = ['fout bij laden'];
        }
    }

    // --- SOUNDS ---
    function getAudioCtx() {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        return audioCtx;
    }

    function playCorrect() {
        const ctx = getAudioCtx();
        const now = ctx.currentTime;
        const notes = [523, 659, 784, 1047];
        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.15, now + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.4);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now + i * 0.1);
            osc.stop(now + i * 0.1 + 0.4);
        });
    }

    function playBuzzer() {
        const ctx = getAudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.6);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.6);
    }

    function playTick() {
        const ctx = getAudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
    }

    function playVictory() {
        const ctx = getAudioCtx();
        const now = ctx.currentTime;
        const melody = [523, 659, 784, 1047, 784, 1047];
        melody.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.12, now + i * 0.15);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.3);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now + i * 0.15);
            osc.stop(now + i * 0.15 + 0.3);
        });
    }

    // --- TIMER ---
    function startTimer() {
        timeLeft = timerDuration;
        const bar = $('timer-bar');
        const text = $('timer-text');

        bar.classList.remove('running', 'warning', 'danger');
        bar.style.width = '100%';
        text.textContent = timeLeft;
        text.classList.remove('warning', 'danger');

        // Force reflow, then start CSS animation
        void bar.offsetWidth;
        bar.classList.add('running');

        timerInterval = setInterval(() => {
            timeLeft--;
            text.textContent = timeLeft;

            if (timeLeft <= 10 && timeLeft > 5) {
                bar.classList.add('warning');
                text.classList.add('warning');
                playTick();
            } else if (timeLeft <= 5) {
                bar.classList.remove('warning');
                bar.classList.add('danger');
                text.classList.remove('warning');
                text.classList.add('danger');
                playTick();
            }

            if (timeLeft <= 0) {
                stopTimer();
                handleResult(false);
            }
        }, 1000);
    }

    function stopTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
        const bar = $('timer-bar');
        bar.classList.remove('running', 'warning', 'danger');
        const computed = getComputedStyle(bar).width;
        bar.style.width = computed;
    }

    // --- GAME FLOW ---
    async function startGame() {
        teams[0].name = $('input-team-a').value.trim() || 'Team 1';
        teams[1].name = $('input-team-b').value.trim() || 'Team 2';
        teams[0].score = 0;
        teams[1].score = 0;
        currentTeam = 0;
        turn = 0;

        await loadWords();
        totalRounds = Math.floor(words.length / 2);

        document.body.classList.add('playing');
        updateScoreboard();
        showReady();
    }

    function showReady() {
        const nameEl = $('ready-team-name');
        nameEl.textContent = teams[currentTeam].name;
        nameEl.className = 'ready-team ' +
            (currentTeam === 0 ? 'team-a-color' : 'team-b-color');
        updateScoreboard();
        showScreen('ready-screen');
    }

    function revealWord() {
        if (turn >= words.length) return endGame();
        $('word-display').textContent = words[turn];
        showScreen('game-screen');
        startTimer();
    }

    function handleResult(correct) {
        stopTimer();
        const content = $('result-content');
        const msg = $('result-message');
        const wordEl = $('result-word');
        const scoreEl = $('result-score');

        content.className = 'result-content ' + (correct ? 'correct' : 'wrong');

        if (correct) {
            teams[currentTeam].score++;
            msg.textContent = 'GERADEN!';
            playCorrect();
        } else {
            msg.textContent = 'TIJD OP!';
            playBuzzer();
        }

        wordEl.textContent = `Het woord was: ${words[turn]}`;
        scoreEl.textContent = `${teams[currentTeam].name}: ${teams[currentTeam].score} punten`;

        updateScoreboard();
        showScreen('result-screen');
    }

    function nextTurn() {
        turn++;
        currentTeam = turn % 2;

        if (Math.floor(turn / 2) >= totalRounds || turn >= words.length) {
            endGame();
        } else {
            showReady();
        }
    }

    function endGame() {
        document.body.classList.remove('playing');

        $('final-name-a').textContent = teams[0].name;
        $('final-name-b').textContent = teams[1].name;
        $('final-score-a').textContent = teams[0].score;
        $('final-score-b').textContent = teams[1].score;

        const aFinal = document.querySelector('.team-a-final');
        const bFinal = document.querySelector('.team-b-final');
        const winnerEl = $('winner-text');

        aFinal.classList.remove('winner');
        bFinal.classList.remove('winner');
        winnerEl.className = 'winner-text';

        if (teams[0].score > teams[1].score) {
            aFinal.classList.add('winner');
            winnerEl.textContent = `${teams[0].name} wint!`;
            winnerEl.classList.add('team-a-wins');
        } else if (teams[1].score > teams[0].score) {
            bFinal.classList.add('winner');
            winnerEl.textContent = `${teams[1].name} wint!`;
            winnerEl.classList.add('team-b-wins');
        } else {
            winnerEl.textContent = 'Gelijkspel!';
            winnerEl.classList.add('draw');
        }

        showScreen('end-screen');
        playVictory();
        spawnConfetti();
    }

    // --- CONFETTI ---
    function spawnConfetti() {
        const colors = ['#00e5ff', '#ff2d78', '#ffe600', '#00ff88', '#ff6600'];
        for (let i = 0; i < 60; i++) {
            const el = document.createElement('div');
            el.classList.add('confetti');
            el.style.left = Math.random() * 100 + 'vw';
            el.style.background = colors[Math.floor(Math.random() * colors.length)];
            el.style.animationDelay = Math.random() * 2 + 's';
            el.style.animationDuration = (2 + Math.random() * 2) + 's';
            el.style.width = (6 + Math.random() * 8) + 'px';
            el.style.height = el.style.width;
            el.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
            document.body.appendChild(el);
            el.addEventListener('animationend', () => el.remove());
        }
    }

    // --- SAVE SCORES ---
    function saveScores() {
        const now = new Date();
        const date = now.toLocaleDateString('nl-NL');
        const time = now.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
        const content = [
            'HINTS - Spelresultaten',
            `Datum: ${date} ${time}`,
            `Rondes: ${totalRounds}`,
            '',
            `${teams[0].name}: ${teams[0].score} punten`,
            `${teams[1].name}: ${teams[1].score} punten`,
            '',
            teams[0].score > teams[1].score
                ? `Winnaar: ${teams[0].name}!`
                : teams[1].score > teams[0].score
                    ? `Winnaar: ${teams[1].name}!`
                    : 'Gelijkspel!',
            ''
        ].join('\n');

        const blob = new Blob([content], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `hints-scores-${date.replace(/\//g, '-')}.txt`;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    // --- EVENT LISTENERS ---
    $('btn-start').addEventListener('click', startGame);
    $('btn-reveal').addEventListener('click', revealWord);
    $('btn-correct').addEventListener('click', () => handleResult(true));
    $('btn-pass').addEventListener('click', () => handleResult(false));
    $('btn-next').addEventListener('click', nextTurn);
    $('btn-save').addEventListener('click', saveScores);
    $('btn-restart').addEventListener('click', () => {
        document.querySelectorAll('.confetti').forEach(el => el.remove());
        showScreen('start-screen');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
        const active = document.querySelector('.screen.active')?.id;

        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (active === 'start-screen') startGame();
            else if (active === 'ready-screen') revealWord();
            else if (active === 'game-screen') handleResult(true);
            else if (active === 'result-screen') nextTurn();
        }

        if ((e.key === 'p' || e.key === 'P') && active === 'game-screen') {
            e.preventDefault();
            handleResult(false);
        }
    });

    // Enter on team name inputs
    $('input-team-a').addEventListener('keydown', e => {
        if (e.key === 'Enter') $('input-team-b').focus();
    });
    $('input-team-b').addEventListener('keydown', e => {
        if (e.key === 'Enter') startGame();
    });
})();
