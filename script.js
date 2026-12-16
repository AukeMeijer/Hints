(() => {
    const $ = id => document.getElementById(id);

    let words = [];
    let timerDuration = 60;
    let teams = [{ name: 'Team 1', score: 0 }, { name: 'Team 2', score: 0 }];
    let currentTeam = 0;
    let turn = 0;
    let totalRounds = 0;
    let timerInterval = null;
    let timeLeft = 0;
    let activeScreen = 'start-screen';
    let audioCtx = null;

    // --- SCREENS ---

    function showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        $(id).classList.add('active');
        activeScreen = id;
    }

    // --- SCOREBOARD ---

    function updateScoreboard() {
        const round = Math.floor(turn / 2) + 1;
        $('score-name-a').textContent = teams[0].name;
        $('score-name-b').textContent = teams[1].name;
        $('score-a').textContent = teams[0].score;
        $('score-b').textContent = teams[1].score;
        $('round-display').textContent = `Ronde ${round} / ${totalRounds}`;
        $('panel-a').classList.toggle('active-team', currentTeam === 0);
        $('panel-b').classList.toggle('active-team', currentTeam === 1);

        const turnEl = $('turn-indicator');
        turnEl.textContent = `▲ ${teams[currentTeam].name}`;
        turnEl.style.color = currentTeam === 0 ? 'var(--team-a)' : 'var(--team-b)';
    }

    // --- LOAD WORDS ---

    async function loadWords() {
        try {
            const text = await (await fetch('woorden.txt')).text();
            words = [];
            for (const line of text.split('\n')) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                if (trimmed.startsWith('timer=')) {
                    timerDuration = parseInt(trimmed.split('=')[1], 10) || 60;
                } else {
                    words.push(trimmed);
                }
            }
            for (let i = words.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [words[i], words[j]] = [words[j], words[i]];
            }
        } catch {
            words = ['fout bij laden'];
        }
    }

    // --- SOUNDS ---

    function getCtx() {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        return audioCtx;
    }

    function playNote(freq, type, vol, start, dur) {
        const ctx = getCtx();
        const t = ctx.currentTime + start;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
    }

    function playCorrect() {
        [523, 659, 784, 1047].forEach((f, i) => playNote(f, 'sine', 0.15, i * 0.1, 0.4));
    }

    function playBuzzer() {
        const ctx = getCtx();
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.linearRampToValueAtTime(80, t + 0.6);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.6);
    }

    function playTick() { playNote(880, 'sine', 0.08, 0, 0.06); }

    function playVictory() {
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => playNote(f, 'triangle', 0.12, i * 0.15, 0.3));
    }

    // --- WORD DISPLAY ---

    function fitWord(word) {
        const el = $('word-display');
        const container = el.parentElement;
        el.style.fontSize = '';
        el.textContent = word;
        const maxWidth = container.clientWidth;
        if (el.scrollWidth > maxWidth) {
            const ratio = maxWidth / el.scrollWidth;
            el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * ratio) + 'px';
        }
    }

    // --- TIMER ---

    function startTimer() {
        timeLeft = timerDuration;
        const bar = $('timer-bar');
        const text = $('timer-text');

        bar.classList.remove('warning', 'danger');
        bar.style.transition = 'none';
        bar.style.width = '100%';
        text.textContent = timeLeft;
        text.className = 'timer-text';

        void bar.offsetWidth;
        bar.style.transition = `width ${timerDuration}s linear, background 0.3s, box-shadow 0.3s`;
        bar.style.width = '0%';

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
        bar.style.width = getComputedStyle(bar).width;
        bar.style.transition = 'none';
        bar.classList.remove('warning', 'danger');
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
        const el = $('ready-team-name');
        el.textContent = teams[currentTeam].name;
        el.className = 'ready-team ' + (currentTeam === 0 ? 'team-a-color' : 'team-b-color');
        updateScoreboard();
        showScreen('ready-screen');
    }

    function revealWord() {
        if (turn >= words.length) return endGame();
        fitWord(words[turn]);
        showScreen('game-screen');
        startTimer();
    }

    function handleResult(correct) {
        if (activeScreen !== 'game-screen') return;
        stopTimer();

        const content = $('result-content');
        content.className = 'result-content ' + (correct ? 'correct' : 'wrong');

        if (correct) {
            teams[currentTeam].score++;
            $('result-message').textContent = 'GERADEN!';
            playCorrect();
        } else {
            $('result-message').textContent = 'TIJD OP!';
            playBuzzer();
        }

        $('result-word').textContent = `Het woord was: ${words[turn]}`;
        $('result-score').textContent = `${teams[currentTeam].name}: ${teams[currentTeam].score} punten`;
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

        const aEl = document.querySelector('.team-a-final');
        const bEl = document.querySelector('.team-b-final');
        const wEl = $('winner-text');
        aEl.classList.remove('winner');
        bEl.classList.remove('winner');
        wEl.className = 'winner-text';

        const diff = teams[0].score - teams[1].score;
        if (diff > 0) {
            aEl.classList.add('winner');
            wEl.textContent = `${teams[0].name} wint!`;
            wEl.classList.add('team-a-wins');
        } else if (diff < 0) {
            bEl.classList.add('winner');
            wEl.textContent = `${teams[1].name} wint!`;
            wEl.classList.add('team-b-wins');
        } else {
            wEl.textContent = 'Gelijkspel!';
            wEl.classList.add('draw');
        }

        showScreen('end-screen');
        playVictory();
        spawnConfetti();
    }

    // --- CONFETTI ---

    function spawnConfetti() {
        const colors = ['#00e5ff', '#ff2d78', '#ffe600', '#00ff88', '#ff6600'];
        for (let i = 0; i < 50; i++) {
            const el = document.createElement('div');
            el.className = 'confetti';
            const size = 6 + Math.random() * 8;
            Object.assign(el.style, {
                left: Math.random() * 100 + 'vw',
                background: colors[i % colors.length],
                animationDelay: Math.random() * 2 + 's',
                animationDuration: 2 + Math.random() * 2 + 's',
                width: size + 'px',
                height: size + 'px',
                borderRadius: i % 2 ? '50%' : '2px'
            });
            document.body.appendChild(el);
            el.addEventListener('animationend', () => el.remove());
        }
    }

    // --- SAVE ---

    function saveScores() {
        const d = new Date();
        const date = d.toLocaleDateString('nl-NL');
        const time = d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
        const winner = teams[0].score > teams[1].score ? teams[0].name
            : teams[1].score > teams[0].score ? teams[1].name : null;

        const txt = [
            'CODEWOORD - Spelresultaten',
            `Datum: ${date} ${time}`,
            `Rondes: ${totalRounds}`,
            '',
            `${teams[0].name}: ${teams[0].score} punten`,
            `${teams[1].name}: ${teams[1].score} punten`,
            '',
            winner ? `Winnaar: ${winner}!` : 'Gelijkspel!',
            ''
        ].join('\n');

        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
        a.download = `codewoord-scores-${date.replaceAll('/', '-')}.txt`;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    // --- EVENTS ---

    $('btn-start').addEventListener('click', startGame);
    $('btn-reveal').addEventListener('click', revealWord);
    $('btn-correct').addEventListener('click', () => handleResult(true));
    $('btn-pass').addEventListener('click', () => handleResult(false));
    $('btn-next').addEventListener('click', nextTurn);
    $('btn-save').addEventListener('click', saveScores);
    $('btn-restart').addEventListener('click', () => {
        document.querySelectorAll('.confetti').forEach(e => e.remove());
        showScreen('start-screen');
    });

    document.addEventListener('keydown', e => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (activeScreen === 'start-screen') startGame();
            else if (activeScreen === 'ready-screen') revealWord();
            else if (activeScreen === 'game-screen') handleResult(true);
            else if (activeScreen === 'result-screen') nextTurn();
        }
        if ((e.key === 'p' || e.key === 'P') && activeScreen === 'game-screen') {
            e.preventDefault();
            handleResult(false);
        }
    });

    $('input-team-a').addEventListener('keydown', e => { if (e.key === 'Enter') $('input-team-b').focus(); });
    $('input-team-b').addEventListener('keydown', e => { if (e.key === 'Enter') startGame(); });
})();
