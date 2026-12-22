/*
 * "둘 중 뭐가 더?" 놀이. 항목과 질문은 서버가 VERSUS_DATA 로 넣어 줌.
 * 한 문제 흐름: showPair(질문) → choose(고름) → animate(숫자가 같이 올라감) → reveal(정답) → 다음 또는 결과
 */
(function () {
    'use strict';

    const LIFE_COUNT = 3;
    const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21 3.4 12.6A5.6 5.6 0 0 1 12 5.5a5.6 5.6 0 0 1 8.6 7.1z"/></svg>';
    // 난이도: 두 문제마다 한 칸씩 올라감. 연도는 차이(년), 나머지는 몇 배인지로 봄
    const YEAR_GAPS = [40, 30, 22, 16, 11, 8, 5, 3];
    const MIN_RATIOS = [3.5, 2.6, 2, 1.7, 1.5, 1.35, 1.25, 1.18];
    const LOWEST_RATIO = 1.12;

    const $ = id => document.getElementById(id);
    const part = (side, name) => side.querySelector('.versus-' + name);
    const duel = $('versus-duel');
    const sides = [...duel.querySelectorAll('.versus-side')];
    const nextButton = $('versus-next');
    const { questions, shared } = VERSUS_DATA;
    const pairsByKind = groupPairs(VERSUS_DATA.items);
    const usedItems = new Set();

    let phase, score, life, round, missed, pair, picked, lastKind;
    let playCount = 0;
    const heights = new Map(); // 칸마다 지금 막대 높이 (0~1)

    // ── 짝짓기

    function groupPairs(items) {
        const groups = {};
        items.forEach((a, i) => items.slice(i + 1).forEach(b => {
            if (a.kind === b.kind && a.amount !== b.amount) (groups[a.kind] = groups[a.kind] || []).push([a, b]);
        }));
        return groups;
    }

    const ratioOf = ([a, b]) => Math.max(a.amount, b.amount) / Math.min(a.amount, b.amount);
    const isClear = p => p[0].kind === 'YEAR' || ratioOf(p) >= LOWEST_RATIO;
    const isFresh = p => !usedItems.has(p[0].id) && !usedItems.has(p[1].id);

    // 처음엔 차이가 크고 갈수록 비슷한 것끼리 붙음
    function isRightLevel(p) {
        const level = Math.min(YEAR_GAPS.length - 1, round >> 1);
        if (p[0].kind === 'YEAR') {
            const gap = Math.abs(p[0].amount - p[1].amount);
            return gap >= YEAR_GAPS[level] && gap <= YEAR_GAPS[level] * 4;
        }
        const maxRatio = round < 4 ? 60 : round < 10 ? 14 : 6;
        return ratioOf(p) >= MIN_RATIOS[level] && ratioOf(p) <= maxRatio;
    }

    // 인구와 관객 수를 섞는 짝은 헷갈려서 뒤쪽 문제에만 나옴
    const isSameThing = p => p[0].kind !== 'PEOPLE' || round >= 6 || p[0].hint === p[1].hint;

    // 조건을 다 채운 짝이 없으면 하나씩 풀어 줌. 안 나온 항목이 바닥나면 처음부터 다시 씀
    function pickPair() {
        const kinds = Object.keys(pairsByKind).sort(() => Math.random() - 0.5);
        kinds.sort((a, b) => (a === lastKind) - (b === lastKind));
        const rules = [
            p => isFresh(p) && isRightLevel(p) && isSameThing(p) && isClear(p),
            p => isFresh(p) && isRightLevel(p) && isClear(p),
            p => isRightLevel(p) && isClear(p),
            () => true
        ];
        for (const [step, rule] of rules.entries()) {
            for (const kind of kinds) {
                const candidates = pairsByKind[kind].filter(rule);
                if (!candidates.length) continue;
                if (step >= 2) usedItems.clear();
                const found = candidates[Math.floor(Math.random() * candidates.length)];
                return Math.random() < 0.5 ? found : [found[1], found[0]];
            }
        }
        return null;
    }

    function takeSharedPair() {
        if (!shared || playCount !== 1 || round !== 0) return null;
        const byId = id => VERSUS_DATA.items.find(item => item.id === id);
        return [byId(shared.firstId), byId(shared.secondId)];
    }

    // ── 숫자 표시

    const withComma = value => Math.round(value).toLocaleString('ko-KR');

    // 소수점 자리는 최종 숫자(goal)에 맞춰 올라가는 동안 자릿수가 흔들리지 않게 함
    function withDecimal(value, goal) {
        if (Number.isInteger(goal) || goal >= 100) return withComma(value);
        return value.toFixed(goal < 1 ? 2 : 1);
    }

    function format(item, value) {
        const goal = item.amount;
        switch (item.kind) {
            case 'YEAR': return Math.round(value) + '년';
            case 'HEIGHT': return withDecimal(value, goal) + 'm';
            case 'KCAL': return withComma(value) + 'kcal';
            case 'SPEED': return withDecimal(value, goal) + 'km/h';
            case 'PEOPLE': return goal >= 10000 ? (value / 10000).toFixed(1) + '억 명' : withComma(value) + '만 명';
            default: return formatWeight(value, goal);
        }
    }

    function formatWeight(value, goal) {
        if (goal < 0.01) return (value * 1000).toFixed(1) + 'g';
        if (goal < 1) return withComma(value * 1000) + 'g';
        if (goal >= 1000) return withDecimal(value / 1000, goal / 1000) + '톤';
        return withDecimal(value, goal) + 'kg';
    }

    // ── 한 판

    function startGame() {
        playCount++;
        phase = 'ask';
        score = 0;
        life = LIFE_COUNT;
        round = 0;
        missed = [];
        $('versus-result').hidden = true;
        $('versus-stage').hidden = false;
        showLife();
        showPair();
    }

    function showLife() {
        $('versus-life').innerHTML = HEART.repeat(LIFE_COUNT);
        [...$('versus-life').children].forEach((heart, i) => heart.classList.toggle('off', i >= life));
        $('versus-life').setAttribute('aria-label', '남은 기회 ' + life + '번');
    }

    function showPair() {
        const fromFriend = takeSharedPair();
        pair = fromFriend || pickPair();
        if (!pair) {
            $('versus-question').textContent = '문제를 불러오지 못했습니다';
            nextButton.textContent = '잠시 뒤 다시 열어 주세요';
            return;
        }
        phase = 'ask';
        lastKind = pair[0].kind;
        pair.forEach(item => usedItems.add(item.id));
        $('versus-question').textContent = questions[lastKind];
        $('versus-score').textContent = score + '개 맞힘';
        duel.className = 'versus-duel';
        sides.forEach((side, i) => fillSide(side, pair[i]));
        nextButton.disabled = true;
        nextButton.textContent = fromFriend ? '친구가 틀린 문제입니다. 하나를 누르세요' : '둘 중 하나를 누르세요';
    }

    function fillSide(side, item) {
        side.classList.remove('lose', 'mine');
        part(side, 'pic').textContent = item.emoji;
        part(side, 'name').textContent = item.name;
        part(side, 'hint').textContent = item.hint;
        part(side, 'number').textContent = '';
        part(side, 'number').classList.toggle('long', format(item, item.amount).length > 8);
        part(side, 'explanation').textContent = item.explanation;
        part(side, 'stamp').className = 'versus-stamp';
        lift(side, 0);
    }

    // 그림이 막대 꼭대기를 타고 올라감 (progress 0~1)
    function lift(side, progress) {
        heights.set(side, progress);
        const room = part(side, 'track').clientHeight - part(side, 'pic').offsetHeight - 4;
        const height = Math.max(0, room) * progress + 'px';
        part(side, 'fill').style.height = height;
        part(side, 'pic').style.bottom = height;
    }

    function choose(index) {
        if (phase !== 'ask' || !pair) return;
        VersusSound.unlock();
        if (round === 0) {
            VersusShare.track('versus_start', { play: playCount, shared: takeSharedPair() ? 1 : 0 });
        }
        phase = 'run';
        picked = index;
        round++;
        sides[index].classList.add('mine');
        duel.classList.add('lock');
        nextButton.textContent = '과연…';
        VersusSound.play(420, 0.09, { type: 'square', volume: 0.2 });
        animate();
    }

    // 두 숫자가 같이 올라가다 작은 쪽이 먼저 멈춤. 연도는 옛날에서 출발해 먼저 나온 쪽이 멈춤
    function animate() {
        const isYear = pair[0].kind === 'YEAR';
        const amounts = pair.map(item => item.amount);
        const low = Math.min(...amounts);
        const high = Math.max(...amounts);
        const from = isYear ? low - Math.max(12, (high - low) * 0.9) : 0;
        const isReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const duration = isReducedMotion ? 300 : isYear ? 2300 : high / low < 1.6 ? 2700 : 2000;
        const startAt = performance.now() + 250;
        let lastTick = -1;
        let stopped = false;

        function frame(now) {
            const time = Math.max(0, Math.min(1, (now - startAt) / duration));
            const eased = isYear ? time : 1 - Math.pow(1 - time, 2.2);
            const current = from + (high - from) * eased;
            sides.forEach((side, i) => {
                const value = Math.min(amounts[i], current);
                part(side, 'number').textContent = format(pair[i], value);
                lift(side, (value - from) / (high - from));
            });
            const tick = Math.floor(time * 26);
            if (tick !== lastTick) {
                lastTick = tick;
                VersusSound.play(200 + eased * 620, 0.05, { type: 'square', volume: 0.1 });
            }
            if (!stopped && current >= low) {
                stopped = true;
                stopFirst(sides[amounts.indexOf(low)], isYear);
            }
            if (time < 1) requestAnimationFrame(frame);
            else reveal();
        }
        requestAnimationFrame(frame);
    }

    function stopFirst(side, isYear) {
        if (!isYear) {
            VersusSound.play(110, 0.16, { type: 'sine', volume: 0.7, to: 60 });
            side.classList.add('lose');
            return;
        }
        VersusSound.play(880, 0.2);
        part(side, 'number').animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 260 });
    }

    function findWinner() {
        const [a, b] = pair.map(item => item.amount);
        return (pair[0].kind === 'YEAR' ? a < b : a > b) ? 0 : 1;
    }

    function reveal() {
        phase = 'done';
        const winner = findWinner();
        const isCorrect = picked === winner;
        sides[1 - winner].classList.add('lose');
        duel.classList.add('done');
        stamp(sides[winner], '정답', '');
        if (isCorrect) {
            score++;
            [523, 659, 784].forEach((pitch, i) =>
                VersusSound.play(pitch * (1 + Math.min(score, 12) * 0.03), 0.22, { delay: i * 0.08 }));
        } else {
            life--;
            missed.push({ pair, winner });
            stamp(sides[picked], '땡', 'no');
            VersusSound.play(170, 0.4, { type: 'sawtooth', volume: 0.22, to: 70 });
            showLife();
        }
        $('versus-score').textContent = score + '개 맞힘';
        nextButton.disabled = false;
        nextButton.textContent = life ? '다음' : '결과 보기';
        nextButton.focus({ preventScroll: true });
    }

    // 도장은 숨은 힌트 자리에 찍음
    function stamp(side, text, className) {
        const box = part(side, 'stamp');
        placeStamp(side);
        box.textContent = text;
        box.className = 'versus-stamp on ' + className;
    }

    function placeStamp(side) {
        const hint = part(side, 'hint');
        part(side, 'stamp').style.top = hint.offsetTop + hint.offsetHeight / 2 + 'px';
    }

    // ── 결과

    function showResult() {
        phase = 'result';
        VersusShare.track('versus_finish', { score, play: playCount });
        $('versus-stage').hidden = true;
        $('versus-result').hidden = false;
        $('versus-total').textContent = score;
        const last = missed[missed.length - 1].pair;
        ['a', 'b'].forEach((name, i) => { $('versus-send-' + name).textContent = last[i].shareName; });
        $('versus-send-question').textContent = questions[last[0].kind];
        $('versus-missed').replaceChildren(...missed.map(buildMissedRow));
        window.scrollTo(0, 0);
    }

    function buildMissedRow({ pair: [a, b], winner }) {
        const [right, wrong] = winner === 0 ? [a, b] : [b, a];
        const row = document.createElement('li');
        [['span', questions[a.kind]],
            ['b', right.name + ' ' + format(right, right.amount)],
            ['span', wrong.name + ' ' + format(wrong, wrong.amount)],
            ['p', right.explanation]
        ].forEach(([tag, text]) => {
            const line = document.createElement(tag);
            line.textContent = text;
            row.appendChild(line);
        });
        return row;
    }

    const lastMissedPair = () => missed[missed.length - 1].pair;

    sides.forEach((side, i) => side.addEventListener('click', () => choose(i)));
    nextButton.addEventListener('click', () => {
        if (phase !== 'done') return;
        if (life) showPair();
        else showResult();
    });
    $('versus-restart').addEventListener('click', () => {
        VersusShare.track('versus_restart', { score, play: playCount });
        startGame();
        window.scrollTo(0, 0);
    });
    $('versus-share').addEventListener('click', () => VersusShare.send(lastMissedPair()));
    $('versus-copy').addEventListener('click', () => VersusShare.copy(lastMissedPair()));
    // 폰을 돌리면 칸 높이가 바뀌므로 막대와 도장을 새 크기에 맞춤
    addEventListener('resize', () => sides.forEach(side => {
        lift(side, heights.get(side) || 0);
        placeStamp(side);
    }));
    addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') choose(0);
        if (event.key === 'ArrowRight') choose(1);
    });

    if (shared) VersusShare.track('versus_shared_open');
    startGame();
})();
