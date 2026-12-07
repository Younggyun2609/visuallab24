/* =========================================================
   비주얼랩24 (VISUAL LAB 24) — site behaviour
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- header ---------------- */
  var header = document.getElementById('siteHeader');
  var onScroll = function () {
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- mobile nav ---------------- */
  var nav = document.getElementById('primaryNav');
  var menuToggle = document.getElementById('menuToggle');

  function closeNav() {
    nav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', '메뉴 열기');
  }

  menuToggle.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  });

  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeNav();
  });

  document.addEventListener('click', function (e) {
    if (!nav.classList.contains('is-open')) return;
    if (nav.contains(e.target) || menuToggle.contains(e.target)) return;
    closeNav();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeNav();
    closeLightbox();
  });

  /* ---------------- hero video ---------------- */
  var video = document.getElementById('heroVideo');
  var soundBtn = document.getElementById('soundToggle');
  var soundLabel = soundBtn.querySelector('.sound-label');
  var playBtn = document.getElementById('heroPlay');

  function setSound(on) {
    video.muted = !on;
    if (on) {
      video.volume = 1;
      var p = video.play();
      if (p && p.catch) { p.catch(function () {}); }
    }
    soundBtn.classList.toggle('is-on', on);
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.setAttribute('aria-label', on ? '영상 소리 끄기' : '영상 소리 켜기');
    soundLabel.textContent = on ? '소리 끄기' : '소리 켜기';
  }

  soundBtn.addEventListener('click', function () {
    setSound(video.muted);
  });

  function tryPlay() {
    var p = video.play();
    if (p && p.then) {
      p.then(function () {
        playBtn.hidden = true;
      }).catch(function () {
        playBtn.hidden = false;
      });
    }
  }

  playBtn.addEventListener('click', function () {
    playBtn.hidden = true;
    tryPlay();
  });

  if (reduceMotion) {
    video.autoplay = false;
    video.pause();
    playBtn.hidden = false;
  } else if (video.paused) {
    tryPlay();
  }

  video.addEventListener('playing', function () {
    playBtn.hidden = true;
  });
  video.addEventListener('error', function () {
    playBtn.hidden = true;
  });

  /* ---------------- scroll reveal ---------------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------- lightbox ---------------- */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCaption = document.getElementById('lightboxCaption');
  var lightboxClose = document.getElementById('lightboxClose');
  var lastFocus = null;

  function openLightbox(src, caption, alt) {
    lastFocus = document.activeElement;
    lightboxImg.src = src;
    lightboxImg.alt = alt || caption || '';
    lightboxCaption.textContent = caption || '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();
    closeNav();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.querySelectorAll('.shot').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var img = btn.querySelector('img');
      openLightbox(btn.dataset.full, btn.dataset.caption, img ? img.alt : '');
    });
  });

  var contactSheetBtn = document.getElementById('openContactSheet');
  if (contactSheetBtn) {
    contactSheetBtn.addEventListener('click', function () {
      openLightbox(
        'assets/sample-preview.png',
        '콘택트시트 · CUT 1–4 + ENDING (1080×1920, 18초)',
        '비주얼랩24 콜드브루 CF 샘플 4컷과 엔딩을 모은 콘택트시트'
      );
    });
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  /* ---------------- brief builder ---------------- */
  var PACKAGES = {
    standard: { name: 'STANDARD', pieces: '1편', price: '5,000원', length: '30초 이내', days: '1일', rev: '1회', first: '24시간 이내' },
    deluxe: { name: 'DELUXE', pieces: '5편', price: '22,000원', length: '30초 이내', days: '3일', rev: '2회', first: '24시간 이내' },
    premium: { name: 'PREMIUM', pieces: '20편', price: '79,000원', length: '60초 이내', days: '7일', rev: '2회', first: '착수 후 우선 전달' }
  };

  var form = document.getElementById('briefForm');
  var briefBox = document.getElementById('briefBox');
  var copyBtn = document.getElementById('copyBrief');
  var copyLabel = document.getElementById('copyLabel');
  var topicInput = document.getElementById('topic');

  function picked(name, fallback) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : fallback;
  }

  function buildBrief() {
    var p = PACKAGES[picked('pkg', 'deluxe')];
    var topic = (topicInput.value || '').trim().replace(/\s+/g, ' ');
    var channel = picked('channel', '유튜브 쇼츠');
    var mood = picked('mood', '브랜드 CF 감성');
    var voice = picked('voice', '차분한 남성');

    var lines = [
      '[비주얼랩24 작업 의뢰서]',
      '',
      '■ 패키지 : ' + p.name + ' · ' + p.pieces + ' (' + p.price + ')',
      '■ 업종/주제 : ' + (topic || '(업종과 홍보할 제품을 적어주세요)'),
      '■ 업로드 채널 : ' + channel + ' (9:16 세로형)',
      '■ 원하는 분위기 : ' + mood,
      '■ 성우 톤 : ' + voice,
      '',
      '· 영상 길이 : 편당 ' + p.length,
      '· 해상도 : 1080×1920 (9:16)',
      '· 작업 기간 : ' + p.days + ' (1차 시안 ' + p.first + ')',
      '· 수정 : ' + p.rev,
      '· 전달물 : MP4 + 제목·태그 세트',
      '',
      '위 조건으로 제작 가능한지 확인 부탁드립니다.'
    ];

    return lines.join('\n');
  }

  function render() {
    briefBox.textContent = buildBrief();
  }

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  var copyTimer = null;
  function flashCopied(ok) {
    copyBtn.classList.toggle('is-copied', ok);
    copyLabel.textContent = ok ? '복사 완료!' : '복사 실패 — 직접 선택해 주세요';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () {
      copyBtn.classList.remove('is-copied');
      copyLabel.textContent = '의뢰서 복사하기';
    }, 2200);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  copyBtn.addEventListener('click', function () {
    var text = buildBrief();
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        flashCopied(true);
      }).catch(function () {
        flashCopied(fallbackCopy(text));
      });
    } else {
      flashCopied(fallbackCopy(text));
    }
  });

  render();
})();
