/*
 * "둘 중 뭐가 더?" 공유와 GA 이벤트.
 * 틀린 문제의 항목 id 두 개를 주소에 담아 보냄. 카톡 → 휴대폰 공유 창 → 링크 복사 순서로 되는 것을 씀
 */
const VersusShare = (function () {
    'use strict';

    const PAGE_URL = 'https://quiz.binaryworld.kr/versus';
    // 카톡 카드는 정사각형이라 가로로 긴 그림을 주면 양옆이 잘림
    const KAKAO_IMAGE = { imageUrl: 'https://quiz.binaryworld.kr/img/versus-kakao.png', imageWidth: 800, imageHeight: 800 };
    const KAKAO_KEY = VERSUS_DATA.kakaoJsKey;
    const toastBox = document.getElementById('versus-toast');
    let toastTimer = 0;

    function track(name, params) {
        if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    }

    function toast(text) {
        toastBox.textContent = text;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toastBox.textContent = ''; }, 4000);
    }

    // 정답을 드러내지 않는 제목. 카톡 미리보기 제목(VersusService.findShared)과 같은 모양
    function buildTitle([first, second]) {
        return first.shareName + first.josa + ' ' + second.shareName + ', ' + VERSUS_DATA.questions[first.kind];
    }

    function buildUrl([first, second], source) {
        return PAGE_URL + '?a=' + first.id + '&b=' + second.id
            + '&utm_source=' + source + '&utm_medium=share&utm_campaign=versus';
    }

    function send(pair) {
        if (sendKakao(pair)) {
            track('versus_share', { method: 'kakao' });
            return;
        }
        if (navigator.share) {
            track('versus_share', { method: 'sheet' });
            navigator.share({ text: buildTitle(pair), url: buildUrl(pair, 'sheet') }).catch(error => {
                if (error.name !== 'AbortError') copyLink(pair);
            });
            return;
        }
        copy(pair);
    }

    function sendKakao(pair) {
        if (!KAKAO_KEY || !window.Kakao) return false;
        const url = buildUrl(pair, 'kakao');
        const link = { mobileWebUrl: url, webUrl: url };
        try {
            if (!Kakao.isInitialized()) Kakao.init(KAKAO_KEY);
            Kakao.Share.sendDefault({
                objectType: 'feed',
                content: { title: buildTitle(pair), description: '나는 틀렸어. 너는?', ...KAKAO_IMAGE, link },
                buttons: [{ title: '답 고르기', link }]
            });
            return true;
        } catch (error) {
            return false;
        }
    }

    function copy(pair) {
        track('versus_share', { method: 'copy' });
        copyLink(pair);
    }

    function copyLink(pair) {
        const url = buildUrl(pair, 'copy');
        const done = () => toast('링크를 복사했습니다. 카톡에 붙여 넣으세요');
        const fail = () => { copyWithSelection(url) ? done() : toast(url); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, fail);
        else fail();
    }

    // 클립보드 API 가 막힌 앱 안 브라우저용
    function copyWithSelection(text) {
        const area = document.createElement('textarea');
        area.value = text;
        area.readOnly = true;
        area.style.cssText = 'position:fixed;top:0;opacity:0';
        document.body.appendChild(area);
        area.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch (error) { copied = false; }
        area.remove();
        return copied;
    }

    if (KAKAO_KEY) document.getElementById('versus-share').textContent = '카톡으로 보내기';

    return { send, copy, track };
})();
