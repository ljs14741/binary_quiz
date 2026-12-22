/* "둘 중 뭐가 더?" 효과음. 소리를 못 쓰는 브라우저에서는 조용히 넘어감 */
const VersusSound = (function () {
    'use strict';

    const VOLUME = 0.45;
    const MUTE_KEY = 'versusMuted';
    const button = document.getElementById('versus-mute');
    let audio = null;
    let master = null;
    let muted = false;
    try { muted = localStorage.getItem(MUTE_KEY) === 'Y'; } catch (error) { muted = false; }

    // 브라우저는 손님이 누른 순간에만 소리를 켤 수 있음
    function unlock() {
        const AudioClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioClass) return;
        if (!audio) {
            audio = new AudioClass();
            master = audio.createGain();
            master.gain.value = muted ? 0 : VOLUME;
            master.connect(audio.destination);
        }
        audio.resume();
    }

    // pitch(Hz) 를 seconds 동안 냄. to 를 주면 그 높이로 미끄러짐
    function play(pitch, seconds, { type = 'triangle', volume = 0.4, delay = 0, to = 0 } = {}) {
        if (!audio) return;
        const startAt = audio.currentTime + delay;
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.type = type;
        tone.frequency.setValueAtTime(pitch, startAt);
        if (to) tone.frequency.exponentialRampToValueAtTime(to, startAt + seconds);
        gain.gain.setValueAtTime(volume, startAt);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + seconds);
        tone.connect(gain).connect(master);
        tone.start(startAt);
        tone.stop(startAt + seconds + 0.02);
    }

    function showMuted() {
        button.textContent = muted ? '소리 켜기' : '소리 끄기';
        button.setAttribute('aria-pressed', String(muted));
    }

    button.addEventListener('click', () => {
        muted = !muted;
        if (master) master.gain.value = muted ? 0 : VOLUME;
        try { localStorage.setItem(MUTE_KEY, muted ? 'Y' : 'N'); } catch (error) { /* 저장이 막히면 이번 화면에서만 적용됨 */ }
        showMuted();
    });
    showMuted();

    return { unlock, play };
})();
