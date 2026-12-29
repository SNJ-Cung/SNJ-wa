(function () {
  if (window.__duawaMobileInit) {
    if (window.__duawaUpdateMobileLayout) {
      window.__duawaUpdateMobileLayout(true);
    }
    return;
  }
  window.__duawaMobileInit = true;

  // Pastikan viewport mengikuti lebar asli layar ponsel agar proporsi seperti aplikasi mobile
  var viewport = document.querySelector('meta[name="viewport"]');
  if (!viewport) {
    viewport = document.createElement('meta');
    viewport.name = 'viewport';
    document.head.appendChild(viewport);
  }
  viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes';

  // Gaya CSS ala WhatsApp Android: satu panel aktif penuh 100% lebar + scroll ringan tanpa terhambat gambar
  var styleId = 'duawa-mobile-style';
  if (!document.getElementById(styleId)) {
    var style = document.createElement('style');
    style.id = styleId;
    style.textContent = [
      'html, body, #app {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  overflow-x: hidden !important;',
      '  overscroll-behavior-y: contain !important;',
      '  -webkit-overflow-scrolling: touch !important;',
      '  scroll-behavior: auto !important;',
      '}',
      'button, a, [role="listitem"], [role="row"], [role="gridcell"], [role="tab"] {',
      '  touch-action: manipulation !important;',
      '}',
      '*, *::before, *::after {',
      '  backdrop-filter: none !important;',
      '  -webkit-backdrop-filter: none !important;',
      '}',
      '#pane-side, #main [role="application"], #main [data-testid="conversation-panel-messages"] {',
      '  -webkit-overflow-scrolling: touch !important;',
      '  scroll-behavior: auto !important;',
      '  overscroll-behavior: contain !important;',
      '  will-change: scroll-position !important;',
      '  transform: translateZ(0) !important;',
      '  contain: strict !important;',
      '}',
      '#pane-side [role="listitem"], #pane-side [role="row"] {',
      '  contain: layout style paint !important;',
      '}',
      '#main [role="row"], #main .message-in, #main .message-out {',
      '  contain: layout style !important;',
      '}',
      '#side img, #main img {',
      '  content-visibility: auto !important;',
      '  contain: layout paint !important;',
      '  transition: none !important;',
      '}',
      'body.duawa-scrolling #pane-side *, body.duawa-scrolling #main * {',
      '  transition: none !important;',
      '  animation: none !important;',
      '}',
      'body.duawa-scrolling #side img, body.duawa-scrolling #main img, body.duawa-scrolling #main video {',
      '  pointer-events: none !important;',
      '}',
      '[data-duawa-root="1"] {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  height: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-flex-root="1"] {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  grid-template-columns: 100% !important;',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  overflow-x: hidden !important;',
      '}',
      '[data-duawa-pane="hidden"], [data-duawa-rail="1"] {',
      '  display: none !important;',
      '  width: 0 !important;',
      '  min-width: 0 !important;',
      '  max-width: 0 !important;',
      '  flex: 0 0 0% !important;',
      '}',
      '[data-duawa-pane="active"], [data-duawa-active-chain="1"] {',
      '  display: flex !important;',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  flex: 1 0 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-search-drawer="1"][data-duawa-pane="active"] {',
      '  display: flex !important;',
      '  visibility: visible !important;',
      '  opacity: 1 !important;',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  flex: 1 0 100% !important;',
      '  z-index: 20 !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-search-drawer="1"][data-duawa-pane="hidden"] {',
      '  display: none !important;',
      '}',
      '#duawa-profile-backdrop {',
      '  display: none !important;',
      '  position: fixed !important;',
      '  inset: 0 !important;',
      '  background: rgba(0, 0, 0, 0.42) !important;',
      '  z-index: 9990 !important;',
      '  pointer-events: auto !important;',
      '  touch-action: none !important;',
      '}',
      'body.duawa-profile-open #duawa-profile-backdrop,',
      'body.duawa-newchat-open #duawa-profile-backdrop {',
      '  display: block !important;',
      '}',
      'body.duawa-profile-open #side,',
      'body.duawa-profile-open #pane-side,',
      'body.duawa-profile-open [data-duawa-pane="active"]:not([data-duawa-profile-drawer="1"]),',
      'body.duawa-newchat-open #side,',
      'body.duawa-newchat-open #pane-side,',
      'body.duawa-newchat-open [data-duawa-pane="active"]:not([data-duawa-newchat-drawer="1"]) {',
      '  pointer-events: none !important;',
      '}',
      '[data-duawa-profile-drawer="1"],',
      '[data-duawa-profile-drawer="1"][data-duawa-pane="active"] {',
      '  display: block !important;',
      '  visibility: visible !important;',
      '  opacity: 1 !important;',
      '  pointer-events: auto !important;',
      '  position: fixed !important;',
      '  top: 0 !important;',
      '  right: 0 !important;',
      '  bottom: 0 !important;',
      '  left: auto !important;',
      '  width: 50vw !important;',
      '  max-width: 50vw !important;',
      '  min-width: 0 !important;',
      '  flex: none !important;',
      '  z-index: 9995 !important;',
      '  margin: 0 !important;',
      '  padding: 0 0 56px 0 !important;',
      '  transform: none !important;',
      '  background-color: var(--duawa-panel-bg, #111b21) !important;',
      '  overflow-y: auto !important;',
      '  overflow-x: hidden !important;',
      '  -webkit-overflow-scrolling: touch !important;',
      '  box-shadow: -8px 0 24px rgba(0, 0, 0, 0.35) !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-newchat-drawer="1"],',
      '[data-duawa-newchat-drawer="1"][data-duawa-pane="active"] {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  visibility: visible !important;',
      '  opacity: 1 !important;',
      '  pointer-events: auto !important;',
      '  position: fixed !important;',
      '  top: 0 !important;',
      '  left: 0 !important;',
      '  bottom: 0 !important;',
      '  right: auto !important;',
      '  width: 50vw !important;',
      '  max-width: 50vw !important;',
      '  min-width: 0 !important;',
      '  flex: none !important;',
      '  z-index: 9995 !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '  transform: none !important;',
      '  background-color: var(--duawa-panel-bg, #111b21) !important;',
      '  overflow: hidden !important;',
      '  box-shadow: 8px 0 24px rgba(0, 0, 0, 0.35) !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-newchat-drawer="1"][data-duawa-nc-fallback-scroll="1"] {',
      '  overflow-y: auto !important;',
      '  -webkit-overflow-scrolling: touch !important;',
      '  padding-bottom: 56px !important;',
      '}',
      '[data-duawa-promo-hidden="1"] {',
      '  display: none !important;',
      '}',
      '[data-duawa-profile-drawer="1"] > div,',
      '[data-duawa-profile-drawer="1"] > section,',
      '[data-duawa-profile-drawer="1"] > span,',
      '[data-duawa-profile-drawer="1"] > div > div,',
      '[data-duawa-profile-drawer="1"] > span > div {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  height: auto !important;',
      '  max-height: none !important;',
      '  overflow-y: visible !important;',
      '  overflow-x: hidden !important;',
      '  flex: none !important;',
      '  left: 0 !important;',
      '  right: 0 !important;',
      '  margin-left: 0 !important;',
      '  margin-right: 0 !important;',
      '  transform: none !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-profile-drawer="1"] [data-duawa-profile-flow="1"] {',
      '  height: auto !important;',
      '  max-height: none !important;',
      '  overflow-y: visible !important;',
      '  flex: none !important;',
      '}',
      '[data-duawa-newchat-drawer="1"] > div,',
      '[data-duawa-newchat-drawer="1"] > section,',
      '[data-duawa-newchat-drawer="1"] > span {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  left: 0 !important;',
      '  right: 0 !important;',
      '  margin-left: 0 !important;',
      '  margin-right: 0 !important;',
      '  transform: none !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-newchat-drawer="1"] [data-duawa-nc-flex="1"] {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  flex: 1 1 auto !important;',
      '  min-height: 0 !important;',
      '  height: 100% !important;',
      '  max-height: 100% !important;',
      '  overflow: hidden !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-newchat-drawer="1"] [data-duawa-nc-scroll="1"] {',
      '  flex: 1 1 0% !important;',
      '  min-height: 0 !important;',
      '  height: auto !important;',
      '  max-height: none !important;',
      '  overflow-y: auto !important;',
      '  overflow-x: hidden !important;',
      '  -webkit-overflow-scrolling: touch !important;',
      '  padding-bottom: 56px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-profile-drawer="1"] header,',
      '[data-duawa-newchat-drawer="1"] header {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  flex-shrink: 0 !important;',
      '  gap: 6px !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-profile-drawer="1"] header {',
      '  padding-left: 28px !important;',
      '  padding-right: 8px !important;',
      '}',
      '[data-duawa-newchat-drawer="1"] header {',
      '  padding-left: 8px !important;',
      '  padding-right: 28px !important;',
      '}',
      '[data-duawa-profile-drawer="1"] *,',
      '[data-duawa-newchat-drawer="1"] * {',
      '  min-width: 0 !important;',
      '  max-width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-profile-drawer="1"] img,',
      '[data-duawa-newchat-drawer="1"] img {',
      '  max-width: 100% !important;',
      '  object-fit: cover !important;',
      '}',
      '[data-duawa-profile-drawer="1"] span,',
      '[data-duawa-profile-drawer="1"] p,',
      '[data-duawa-profile-drawer="1"] h1,',
      '[data-duawa-profile-drawer="1"] h2,',
      '[data-duawa-profile-drawer="1"] h3,',
      '[data-duawa-newchat-drawer="1"] span,',
      '[data-duawa-newchat-drawer="1"] p {',
      '  overflow-wrap: anywhere !important;',
      '  word-break: break-word !important;',
      '}',
      '[data-duawa-profile-drawer="1"] [data-duawa-fit-avatar="1"] {',
      '  width: min(104px, calc(50vw - 36px)) !important;',
      '  height: min(104px, calc(50vw - 36px)) !important;',
      '  min-width: 0 !important;',
      '  min-height: 0 !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '#side, #main {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  flex: 1 0 100% !important;',
      '  overflow-x: hidden !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#side ::-webkit-scrollbar, #main ::-webkit-scrollbar {',
      '  width: 0px !important;',
      '  height: 0px !important;',
      '  display: none !important;',
      '}',
      '#side header, #main header {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-height: 48px !important;',
      '  padding-left: 12px !important;',
      '  padding-right: 12px !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#side [role="listitem"], #side [role="row"] {',
      '  padding-left: 4px !important;',
      '  padding-right: 6px !important;',
      '}',
      '#main .copyable-text, #main [data-pre-plain-text] {',
      '  overflow-wrap: anywhere !important;',
      '  word-break: break-word !important;',
      '}',
      'body.duawa-in-chat #main footer {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  padding: 4px 6px !important;',
      '  box-sizing: border-box !important;',
      '}',
      'body.duawa-login-mode #app > div,',
      'body.duawa-login-mode .landing-wrapper,',
      'body.duawa-login-mode .landing-main {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  box-sizing: border-box !important;',
      '  overflow-x: hidden !important;',
      '}',
      'body.duawa-login-mode [class*="landing"] {',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  padding-left: 12px !important;',
      '  padding-right: 12px !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#duawa-profile-btn {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  width: 34px !important;',
      '  height: 34px !important;',
      '  min-width: 34px !important;',
      '  min-height: 34px !important;',
      '  margin-left: 4px !important;',
      '  margin-right: 6px !important;',
      '  padding: 0 !important;',
      '  border: 1.5px solid rgba(134,150,160,0.55) !important;',
      '  border-radius: 50% !important;',
      '  background: rgba(134,150,160,0.22) !important;',
      '  color: #aebac1 !important;',
      '  overflow: hidden !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  visibility: visible !important;',
      '  opacity: 1 !important;',
      '  position: relative !important;',
      '  z-index: 30 !important;',
      '  -webkit-tap-highlight-color: rgba(128,128,128,0.22) !important;',
      '}',
      '#duawa-profile-btn.duawa-profile-fixed {',
      '  position: fixed !important;',
      '  top: 7px !important;',
      '  right: 98px !important;',
      '  margin: 0 !important;',
      '  z-index: 9999 !important;',
      '}',
      'body.duawa-in-chat #duawa-profile-btn,',
      'body.duawa-login-mode #duawa-profile-btn,',
      'body.duawa-profile-open #duawa-profile-btn,',
      'body.duawa-newchat-open #duawa-profile-btn {',
      '  display: none !important;',
      '}',
      '#duawa-profile-btn:active {',
      '  opacity: 0.72 !important;',
      '}',
      '#duawa-profile-btn img {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  object-fit: cover !important;',
      '  display: block !important;',
      '}',
      '#duawa-mobile-back {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  width: 32px !important;',
      '  height: 32px !important;',
      '  min-width: 32px !important;',
      '  margin-right: 6px !important;',
      '  margin-left: -4px !important;',
      '  padding: 0 !important;',
      '  border: none !important;',
      '  border-radius: 50% !important;',
      '  background: transparent !important;',
      '  color: inherit !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  -webkit-tap-highlight-color: rgba(128,128,128,0.22) !important;',
      '}',
      '#duawa-mobile-back:active {',
      '  background: rgba(128,128,128,0.22) !important;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  var forceList = false;
  var profileOpen = false;
  var profileOpenedAt = 0;
  var newChatOpen = false;
  var newChatOpenedAt = 0;
  var suppressClickUntil = 0;
  var searchOpen = false;
  var searchSuppressed = false;
  var searchAutoFocused = false;
  var isScrolling = false;
  var scrollIdleTimer = null;
  var mutationTimer = null;
  var pendingForce = false;
  var lastLayoutKey = '';
  var savedRailEl = null;

  function markImageAttrs(img) {
    if (!img || img.nodeType !== 1 || img.tagName !== 'IMG') return;
    if (img.getAttribute('data-duawa-opt') === '1') return;
    img.setAttribute('data-duawa-opt', '1');
    img.setAttribute('decoding', 'async');
    img.setAttribute('loading', 'lazy');
    img.setAttribute('fetchpriority', 'low');
  }

  function optimizeImagesInNode(root) {
    if (!root) return;
    if (root.nodeType === 1 && root.tagName === 'IMG') {
      markImageAttrs(root);
      return;
    }
    if (!root.querySelectorAll) return;
    var imgs = root.querySelectorAll('img:not([data-duawa-opt="1"])');
    for (var i = 0; i < imgs.length; i++) {
      markImageAttrs(imgs[i]);
    }
  }

  // Tandai state scrolling aktif agar layout/observer tidak menghambat gerak scroll & pemuatan gambar
  function onAnyScroll() {
    if (!isScrolling) {
      isScrolling = true;
      document.body.classList.add('duawa-scrolling');
    }
    if (scrollIdleTimer) {
      clearTimeout(scrollIdleTimer);
    }
    scrollIdleTimer = setTimeout(function () {
      isScrolling = false;
      document.body.classList.remove('duawa-scrolling');
      optimizeImagesInNode(document);
      if (pendingForce) {
        updateLayout(true);
      }
    }, 150);
  }

  document.addEventListener('scroll', onAnyScroll, { capture: true, passive: true });
  document.addEventListener('touchmove', onAnyScroll, { capture: true, passive: true });

  function clearMarkers() {
    var marked = document.querySelectorAll('[data-duawa-pane], [data-duawa-root], [data-duawa-flex-root], [data-duawa-rail], [data-duawa-active-chain], [data-duawa-search-drawer], [data-duawa-profile-drawer], [data-duawa-newchat-drawer], [data-duawa-fit-avatar], [data-duawa-promo-hidden], [data-duawa-profile-flow], [data-duawa-nc-flex], [data-duawa-nc-scroll], [data-duawa-nc-fallback-scroll]');
    for (var i = 0; i < marked.length; i++) {
      marked[i].removeAttribute('data-duawa-pane');
      marked[i].removeAttribute('data-duawa-root');
      marked[i].removeAttribute('data-duawa-flex-root');
      marked[i].removeAttribute('data-duawa-rail');
      marked[i].removeAttribute('data-duawa-active-chain');
      marked[i].removeAttribute('data-duawa-search-drawer');
      marked[i].removeAttribute('data-duawa-profile-drawer');
      marked[i].removeAttribute('data-duawa-newchat-drawer');
      marked[i].removeAttribute('data-duawa-fit-avatar');
      marked[i].removeAttribute('data-duawa-promo-hidden');
      marked[i].removeAttribute('data-duawa-profile-flow');
      marked[i].removeAttribute('data-duawa-nc-flex');
      marked[i].removeAttribute('data-duawa-nc-scroll');
      marked[i].removeAttribute('data-duawa-nc-fallback-scroll');
    }
  }

  function isOverlay(el) {
    if (!el || el.nodeType !== 1) return true;
    var role = el.getAttribute('role');
    if (role === 'dialog' || role === 'menu' || role === 'tooltip') return true;
    if (el.getAttribute('data-duawa-search-drawer') === '1' || el.getAttribute('data-duawa-profile-drawer') === '1' || el.getAttribute('data-duawa-newchat-drawer') === '1') return false;
    var testId = el.getAttribute('data-testid') || '';
    if (testId.indexOf('drawer-right') !== -1 || testId.indexOf('drawer-left') !== -1 || testId.indexOf('search-messages') !== -1) return false;
    if (el.querySelector && el.querySelector('[data-testid*="drawer-right"], [data-testid*="drawer-left"], [data-testid*="search-messages"], [role="search"]')) return false;
    var pos = window.getComputedStyle(el).position;
    if (pos === 'fixed' || pos === 'absolute') return true;
    return false;
  }

  function isExplicitDrawerCloseBtn(btn, drawerEl) {
    if (!btn || !drawerEl || !drawerEl.contains(btn)) return false;
    var hdr = btn.closest('header');
    if (!hdr || !drawerEl.contains(hdr)) return false;
    var txt = (btn.textContent || '').trim();
    if (txt.length > 10) return false;
    var lbl = ((btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '')).trim().toLowerCase();
    if (/^(tutup|close|kembali|back|tutup pencarian|close search|tutup panel|close panel|kembali ke chat|back to chat)$/.test(lbl)) {
      return true;
    }
    var nonCloseHint = /(cari|search|hapus|clear|kalender|calendar|tanggal|date|atas|bawah|prev|next|sebelumnya|berikutnya|up|down|filter|menu|lainnya|more)/i;
    if (txt === '' && !nonCloseHint.test(lbl)) {
      var firstHdrBtn = hdr.querySelector('button, [role="button"]');
      if (firstHdrBtn === btn) return true;
    }
    return false;
  }

  function isEmptyPane(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.id === 'main' || el.id === 'side') return false;
    if (el.querySelector('#main, #side')) return false;
    var txt = (el.textContent || '').trim();
    if (txt.length > 0) return false;
    if (el.querySelector('button, input, textarea, [contenteditable="true"], img, video, canvas, svg')) {
      return false;
    }
    return true;
  }

  function findLayoutRootAndPanes(sideEl, mainEl) {
    var node = sideEl;
    while (node && node.parentElement && node.parentElement !== document.body && node.parentElement.id !== 'app') {
      var parent = node.parentElement;
      if (mainEl && parent.contains(mainEl)) {
        return { root: parent, sidePane: node };
      }
      var kids = [];
      for (var i = 0; i < parent.children.length; i++) {
        var c = parent.children[i];
        if (!isOverlay(c)) kids.push(c);
      }
      if (!mainEl && kids.length >= 2) {
        var hasSubstantialSibling = false;
        for (var j = 0; j < kids.length; j++) {
          if (kids[j] !== node && kids[j].tagName !== 'HEADER') {
            var rect = kids[j].getBoundingClientRect();
            if (rect.width >= 100 || kids[j].children.length > 0) {
              hasSubstantialSibling = true;
              break;
            }
          }
        }
        if (hasSubstantialSibling) {
          return { root: parent, sidePane: node };
        }
      }
      node = parent;
    }
    return null;
  }

  function isTransparentColor(c) {
    if (!c || c === 'transparent') return true;
    return /^rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0(?:\.0+)?\s*\)$/i.test(c.trim());
  }

  function syncPanelThemeBg(sideEl) {
    var sources = [];
    if (sideEl) {
      sources.push(sideEl);
      var sideHdr = sideEl.querySelector('header');
      if (sideHdr) sources.push(sideHdr);
    }
    var appEl = document.getElementById('app');
    if (appEl) sources.push(appEl);
    sources.push(document.body);
    for (var i = 0; i < sources.length; i++) {
      var bg = window.getComputedStyle(sources[i]).backgroundColor;
      if (!isTransparentColor(bg)) {
        document.documentElement.style.setProperty('--duawa-panel-bg', bg);
        return;
      }
    }
    document.documentElement.style.setProperty('--duawa-panel-bg', '#111b21');
  }

  function findOutermostDrawerBox(cand, sideEl, sidePane, root) {
    if (!cand) return null;
    var cur = cand;
    var best = null;
    while (cur && cur !== document.body && cur.id !== 'app') {
      if (cur === sideEl || cur === sidePane || cur === root) break;
      if (cur.contains(sideEl) || (cur.querySelector && cur.querySelector('#pane-side, #main'))) break;
      if (cur.tagName !== 'HEADER' && cur.tagName !== 'BUTTON' && cur.tagName !== 'IMG' && cur.tagName !== 'SVG') {
        best = cur;
      }
      cur = cur.parentElement;
    }
    return best || cand;
  }

  function hidePromoCardsInDrawer(drawerEl) {
    if (!drawerEl || !drawerEl.querySelectorAll) return;
    var candidates = drawerEl.querySelectorAll('div, section, aside');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el === drawerEl) continue;
      if (el.getAttribute('data-duawa-promo-hidden') === '1') continue;
      var txt = (el.textContent || '').trim();
      if (txt.length < 15 || txt.length > 800) continue;
      if (!/(unduh whatsapp|download whatsapp|get whatsapp for)/i.test(txt)) continue;
      if (el.querySelector('header, input, textarea, [contenteditable="true"], [role="listitem"], [role="row"], img[src*="pps.whatsapp.net"], img[src*="blob:"]')) continue;
      var card = el;
      while (card.parentElement && card.parentElement !== drawerEl) {
        var parent = card.parentElement;
        if (parent.querySelector('header, input, textarea, [contenteditable="true"], [role="listitem"], [role="row"], img[src*="pps.whatsapp.net"], img[src*="blob:"]')) break;
        if ((parent.textContent || '').trim().length > 900) break;
        card = parent;
      }
      card.setAttribute('data-duawa-promo-hidden', '1');
    }
  }

  function relaxProfileInnerClipping(drawerEl) {
    if (!drawerEl || !drawerEl.querySelectorAll) return;
    // Lepas overflow:hidden / height tetap pada pembungkus isi profil agar foto & detail bawah tidak pernah terpotong
    var els = drawerEl.querySelectorAll('div, section, span');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-duawa-fit-avatar') === '1' || el.getAttribute('data-duawa-promo-hidden') === '1') continue;
      if (el.closest('[data-duawa-fit-avatar="1"]') || el.closest('header') || el.closest('button')) continue;
      var cs = window.getComputedStyle(el);
      if (cs.overflowY === 'hidden' || cs.overflowY === 'clip' || cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
        var rect = el.getBoundingClientRect();
        if (rect.width >= 100 && (el.scrollHeight > el.clientHeight + 8 || rect.height >= 120)) {
          if (el.querySelector('img[src*="pps.whatsapp.net"], img[src*="blob:"], [data-duawa-fit-avatar="1"]') || /what's happening|info|nama|about|name/i.test((el.textContent || '').slice(0, 260))) {
            el.setAttribute('data-duawa-profile-flow', '1');
          }
        }
      }
    }
  }

  function fixNewChatScrollLayout(drawerEl) {
    if (!drawerEl || !drawerEl.querySelectorAll) return;
    var scrollEl = null;
    var all = drawerEl.querySelectorAll('div, section, ul');
    var bestScore = -1;
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el === drawerEl || el.closest('header')) continue;
      var cs = window.getComputedStyle(el);
      var isScrollable = cs.overflowY === 'auto' || cs.overflowY === 'scroll' || el.getAttribute('role') === 'list';
      if (!isScrollable) continue;
      var hasRows = el.querySelectorAll('[role="listitem"], [role="row"], [role="option"], [data-testid*="cell-frame"]').length;
      var score = hasRows * 10 + (el.scrollHeight > 120 ? 5 : 0);
      if (score > bestScore) {
        bestScore = score;
        scrollEl = el;
      }
    }
    if (scrollEl) {
      drawerEl.removeAttribute('data-duawa-nc-fallback-scroll');
      scrollEl.setAttribute('data-duawa-nc-scroll', '1');
      var cur = scrollEl.parentElement;
      while (cur && cur !== drawerEl) {
        cur.setAttribute('data-duawa-nc-flex', '1');
        cur = cur.parentElement;
      }
      try {
        scrollEl.dispatchEvent(new Event('scroll'));
      } catch (e) {}
    } else {
      drawerEl.setAttribute('data-duawa-nc-fallback-scroll', '1');
    }
  }

  function refreshOpenSidePanelHelpers() {
    if (profileOpen) {
      var pDrawer = document.querySelector('[data-duawa-profile-drawer="1"]');
      if (pDrawer) {
        hidePromoCardsInDrawer(pDrawer);
        fitDrawerAvatars(pDrawer);
        relaxProfileInnerClipping(pDrawer);
      }
    }
    if (newChatOpen) {
      var ncDrawer = document.querySelector('[data-duawa-newchat-drawer="1"]');
      if (ncDrawer) {
        fixNewChatScrollLayout(ncDrawer);
      }
    }
  }

  function fitDrawerAvatars(drawerEl) {
    if (!drawerEl || !drawerEl.querySelectorAll) return;
    var maxW = Math.max(110, Math.round(window.innerWidth * 0.5) - 24);
    var imgs = drawerEl.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      var r = img.getBoundingClientRect();
      if (r.width >= 96 && r.height >= 96 && Math.abs(r.width - r.height) <= 24) {
        img.setAttribute('data-duawa-fit-avatar', '1');
        var wrap = img.parentElement;
        while (wrap && wrap !== drawerEl) {
          var wr = wrap.getBoundingClientRect();
          if (wr.width >= 96 && wr.width <= maxW + 120 && Math.abs(wr.width - wr.height) <= 28) {
            wrap.setAttribute('data-duawa-fit-avatar', '1');
            wrap = wrap.parentElement;
          } else {
            break;
          }
        }
      }
    }
  }

  function findRailProfileButton() {
    var scope = savedRailEl || document.querySelector('[data-duawa-rail="1"]');
    var candidates = [];
    if (scope) {
      candidates = scope.querySelectorAll('button, [role="button"]');
    }
    if (!candidates || candidates.length === 0) {
      var headers = document.querySelectorAll('header');
      for (var h = 0; h < headers.length; h++) {
        var hdr = headers[h];
        if (!hdr.closest('#side') && !hdr.closest('#main')) {
          candidates = hdr.querySelectorAll('button, [role="button"]');
          if (candidates.length > 0) break;
        }
      }
    }
    if (!candidates || candidates.length === 0) return null;

    for (var i = 0; i < candidates.length; i++) {
      var b = candidates[i];
      var lbl = ((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')).toLowerCase();
      if (lbl.indexOf('profil') !== -1 || lbl.indexOf('profile') !== -1) {
        return b;
      }
    }
    for (var j = candidates.length - 1; j >= 0; j--) {
      if (candidates[j].querySelector('img')) {
        return candidates[j];
      }
    }
    return null;
  }

  function syncProfileButtonAvatar(btn) {
    var railBtn = findRailProfileButton();
    var railImg = railBtn ? railBtn.querySelector('img') : null;
    var src = railImg && railImg.getAttribute('src');
    var existingImg = btn.querySelector('img');
    if (src) {
      if (!existingImg || existingImg.getAttribute('src') !== src) {
        btn.innerHTML = '';
        var im = document.createElement('img');
        im.src = src;
        im.alt = 'Profil';
        im.setAttribute('decoding', 'async');
        btn.appendChild(im);
      }
    } else if (!btn.querySelector('svg')) {
      btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"></path></svg>';
    }
  }

  function isVisibleElement(el) {
    if (!el || !el.getBoundingClientRect) return false;
    if (el.closest && el.closest('[data-duawa-rail="1"], [data-duawa-pane="hidden"]')) return false;
    var r = el.getBoundingClientRect();
    return r.width >= 16 && r.height >= 16;
  }

  function findChatsHeader(sideEl, sidePane) {
    var scopes = [];
    if (sideEl) scopes.push(sideEl);
    if (sidePane && sidePane !== sideEl) scopes.push(sidePane);
    scopes.push(document);

    for (var s = 0; s < scopes.length; s++) {
      var sc = scopes[s];
      var hdrs = sc.querySelectorAll('header, [role="banner"]');
      for (var i = 0; i < hdrs.length; i++) {
        var h = hdrs[i];
        if (h.closest('#main') || h.closest('[data-duawa-rail="1"]')) continue;
        if (isVisibleElement(h)) {
          var hr = h.getBoundingClientRect();
          if (hr.top >= -4 && hr.top <= 120 && hr.width >= 180) {
            return h;
          }
        }
      }
    }
    return null;
  }

  function findVisibleTopButtons(scope) {
    if (!scope || !scope.querySelectorAll) return [];
    var all = scope.querySelectorAll('button, [role="button"]');
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      if (b.id === 'duawa-profile-btn' || b.id === 'duawa-mobile-back') continue;
      if (b.closest('#main') || b.closest('[data-duawa-rail="1"]')) continue;
      var r = b.getBoundingClientRect();
      if (r.width >= 20 && r.height >= 20 && r.top >= -4 && r.top <= 96 && r.right > window.innerWidth * 0.45) {
        out.push(b);
      }
    }
    out.sort(function (a, b) {
      return b.getBoundingClientRect().right - a.getBoundingClientRect().right;
    });
    return out;
  }

  function findNewChatButton(sideEl, sidePane, header) {
    var searchScope = header || sidePane || sideEl || document;
    var hdrButtons = searchScope.querySelectorAll('button, [role="button"]');
    for (var i = 0; i < hdrButtons.length; i++) {
      var b = hdrButtons[i];
      if (b.id === 'duawa-profile-btn') continue;
      if (b.closest('#main') || b.closest('[data-duawa-rail="1"]')) continue;
      var lbl = ((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')).toLowerCase();
      var hasNewChatIcon = !!b.querySelector('[data-icon*="new-chat"], [data-icon="chat"], [data-icon*="plus"]');
      if (
        lbl.indexOf('chat baru') !== -1 ||
        lbl.indexOf('obrolan baru') !== -1 ||
        lbl.indexOf('pesan baru') !== -1 ||
        lbl.indexOf('new chat') !== -1 ||
        lbl.indexOf('new message') !== -1 ||
        hasNewChatIcon
      ) {
        if (isVisibleElement(b)) return b;
      }
    }
    // Fallback: tombol paling kanan yang terlihat di baris atas layar daftar chat (tombol hijau [+])
    var topBtns = findVisibleTopButtons(sidePane || sideEl || document);
    return topBtns.length > 0 ? topBtns[0] : null;
  }

  function positionFixedProfileButton(btn, newChatBtn, header) {
    btn.classList.add('duawa-profile-fixed');
    if (btn.parentElement !== document.body) {
      document.body.appendChild(btn);
    }
    var refBtn = newChatBtn && isVisibleElement(newChatBtn) ? newChatBtn : null;
    if (refBtn) {
      var r = refBtn.getBoundingClientRect();
      var topPx = Math.max(4, Math.round(r.top + (r.height - 34) / 2));
      var rightPx = Math.max(44, Math.round(window.innerWidth - r.left + 8));
      // Hindari tabrakan dengan tombol menu titik tiga (⋮) di sebelah kiri tombol hijau [+]
      var topBtns = findVisibleTopButtons(header || document);
      for (var i = 0; i < topBtns.length; i++) {
        var br = topBtns[i].getBoundingClientRect();
        if (topBtns[i] !== refBtn && br.left < r.left && Math.abs(br.top - r.top) < 24) {
          var candidateRight = Math.round(window.innerWidth - br.left + 8);
          if (candidateRight > rightPx) rightPx = candidateRight;
        }
      }
      btn.style.top = topPx + 'px';
      btn.style.right = rightPx + 'px';
    } else {
      btn.style.top = '7px';
      btn.style.right = '98px';
    }
  }

  function placeProfileButtonNextToNewChat(btn, sideEl, sidePane) {
    var header = findChatsHeader(sideEl, sidePane);
    var newChatBtn = findNewChatButton(sideEl, sidePane, header);

    // Pastikan tombol berada tepat di sebelah kiri klaster tombol kanan atas (sebelah Chat Baru)
    if (newChatBtn && newChatBtn.parentElement && header && header.contains(newChatBtn)) {
      var anchor = newChatBtn;
      while (
        anchor.parentElement &&
        anchor.parentElement !== header &&
        anchor.parentElement.children.length === 1
      ) {
        anchor = anchor.parentElement;
      }
      var parent = anchor.parentElement;
      if (parent) {
        btn.classList.remove('duawa-profile-fixed');
        btn.style.top = '';
        btn.style.right = '';
        if (parent.style && parent.style.display !== 'flex') {
          parent.style.display = 'flex';
          parent.style.flexDirection = 'row';
          parent.style.alignItems = 'center';
        }
        if (btn.parentElement !== parent || btn.nextSibling !== anchor) {
          parent.insertBefore(btn, anchor);
        }
        var checkRect = btn.getBoundingClientRect();
        if (checkRect.width >= 20 && checkRect.height >= 20 && checkRect.right <= window.innerWidth + 2 && checkRect.left >= 0) {
          return;
        }
      }
    }

    // Fallback kuat: selalu tampil di pojok kanan atas sejajar dengan tombol Chat Baru
    positionFixedProfileButton(btn, newChatBtn, header);
  }

  function ensureProfileButton(sideEl, sidePane) {
    if (!sideEl) {
      var oldBtn = document.getElementById('duawa-profile-btn');
      if (oldBtn && oldBtn.parentElement) oldBtn.parentElement.removeChild(oldBtn);
      return;
    }

    var existing = document.getElementById('duawa-profile-btn');
    if (existing) {
      syncProfileButtonAvatar(existing);
      placeProfileButtonNextToNewChat(existing, sideEl, sidePane);
      return;
    }

    var btn = document.createElement('button');
    btn.id = 'duawa-profile-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Buka halaman profil');
    btn.title = 'Profil';
    syncProfileButtonAvatar(btn);

    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var target = findRailProfileButton();
      if (target) {
        profileOpen = true;
        profileOpenedAt = Date.now();
        forceList = true;
        ensureProfileBackdrop();
        document.body.classList.add('duawa-profile-open');
        try { target.click(); } catch (err) {}
        setTimeout(function () { updateLayout(true); }, 60);
        setTimeout(function () { updateLayout(true); }, 220);
        setTimeout(function () { updateLayout(true); }, 450);
        setTimeout(function () { refreshOpenSidePanelHelpers(); }, 950);
        setTimeout(function () { refreshOpenSidePanelHelpers(); }, 1600);
      } else {
        var hdr = findChatsHeader(document.getElementById('side'), null) || document;
        var hdrBtns = hdr.querySelectorAll('button, [role="button"]');
        for (var i = 0; i < hdrBtns.length; i++) {
          var lbl = ((hdrBtns[i].getAttribute('aria-label') || '') + ' ' + (hdrBtns[i].getAttribute('title') || '')).toLowerCase();
          if (lbl.indexOf('menu') !== -1 || lbl.indexOf('lainnya') !== -1 || lbl.indexOf('more') !== -1) {
            hdrBtns[i].click();
            break;
          }
        }
      }
    }, true);

    placeProfileButtonNextToNewChat(btn, sideEl, sidePane);
  }

  function ensureBackButton(mainEl) {
    if (!mainEl) return;
    var header = mainEl.querySelector('header');
    if (!header) return;
    if (document.getElementById('duawa-mobile-back')) return;

    var btn = document.createElement('button');
    btn.id = 'duawa-mobile-back';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Kembali ke daftar chat');
    btn.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"></path><path d="M12 19l-7-7 7-7"></path></svg>';
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      window.__duawaCloseChat();
    }, true);
    header.insertBefore(btn, header.firstChild);
  }

  function updateLayout(force) {
    if (isScrolling && !force) {
      pendingForce = true;
      return;
    }
    pendingForce = false;

    var sideEl = document.getElementById('side');
    var mainEl = document.getElementById('main');

    // Mode layar QR / login
    if (!sideEl && !mainEl) {
      var loginKey = 'login';
      if (!force && lastLayoutKey === loginKey) return;
      lastLayoutKey = loginKey;
      clearMarkers();
      document.body.classList.remove('duawa-in-chat');
      document.body.classList.remove('duawa-profile-open');
      document.body.classList.remove('duawa-newchat-open');
      document.body.classList.add('duawa-login-mode');
      forceList = false;
      profileOpen = false;
      newChatOpen = false;
      return;
    }

    var inChat = !forceList && !!mainEl;
    if (!mainEl) {
      forceList = false;
      inChat = false;
    }

    // Lewati reflow penuh jika struktur utama belum berubah (kunci kelancaran scroll saat gambar dimuat)
    var hasFlexRoot = !!document.querySelector('[data-duawa-flex-root="1"]');
    var hasBack = !inChat || !!document.getElementById('duawa-mobile-back');
    var hasProfile = !sideEl || !!document.getElementById('duawa-profile-btn');
    var drawerHint = inChat ? (document.querySelector('[data-testid*="search-messages"], [aria-label*="Cari pesan" i], [aria-label*="Search messages" i], [data-testid*="drawer-right"]') ? 'D' : '-') : '-';
    var nextKey = (sideEl ? 'S' : '-') + (mainEl ? 'M' : '-') + (inChat ? 'C' : 'L') + (profileOpen ? 'P' : '-') + (newChatOpen ? 'N' : '-') + (searchOpen ? 'F' : '-') + (searchSuppressed ? 'X' : '-') + drawerHint + '|' + (mainEl && mainEl.parentElement ? mainEl.parentElement.children.length : 0);

    if (!force && nextKey === lastLayoutKey && hasFlexRoot && hasBack && hasProfile) {
      if (profileOpen || newChatOpen) {
        refreshOpenSidePanelHelpers();
      }
      return;
    }
    lastLayoutKey = nextKey;

    document.body.classList.remove('duawa-login-mode');
    clearMarkers();

    if (inChat) {
      document.body.classList.add('duawa-in-chat');
      document.body.classList.remove('duawa-profile-open');
      document.body.classList.remove('duawa-newchat-open');
      ensureBackButton(mainEl);
      profileOpen = false;
      newChatOpen = false;
    } else {
      document.body.classList.remove('duawa-in-chat');
      if (profileOpen) {
        document.body.classList.add('duawa-profile-open');
      } else {
        document.body.classList.remove('duawa-profile-open');
      }
      if (newChatOpen) {
        document.body.classList.add('duawa-newchat-open');
      } else {
        document.body.classList.remove('duawa-newchat-open');
      }
    }

    if (sideEl) {
      var info = findLayoutRootAndPanes(sideEl, mainEl);
      if (info && info.root && info.sidePane) {
        var root = info.root;
        root.setAttribute('data-duawa-root', '1');
        root.setAttribute('data-duawa-flex-root', '1');

        var anc = root.parentElement;
        while (anc && anc !== document.body) {
          anc.setAttribute('data-duawa-root', '1');
          anc = anc.parentElement;
        }

        var activeMainChild = null;
        var profileDrawerChild = null;
        var newChatDrawerChild = null;
        var chatDrawerChild = null;
        for (var i = 0; i < root.children.length; i++) {
          var child = root.children[i];
          if (isOverlay(child)) continue;

          if (child === info.sidePane) {
            child.setAttribute('data-duawa-pane', inChat ? 'hidden' : 'active');
          } else if (mainEl && child.contains(mainEl)) {
            activeMainChild = child;
            child.setAttribute('data-duawa-pane', inChat ? 'active' : 'hidden');
          } else if (child.tagName === 'HEADER') {
            savedRailEl = child;
            child.setAttribute('data-duawa-rail', '1');
          } else {
            var w = child.getBoundingClientRect().width;
            var looksLikeRail = w > 0 && w <= 88 && child.querySelectorAll('button').length >= 2;
            var looksLikeChatDrawer = inChat && !isEmptyPane(child) && (
              !!child.querySelector('input, textarea, [contenteditable="true"], [role="search"], [data-testid*="search"], [aria-label*="Cari" i], [aria-label*="Search" i]') ||
              (searchOpen && !!child.querySelector('button, [role="button"]'))
            );
            var childHeadText = (child.textContent || '').slice(0, 180);
            if (looksLikeRail) {
              savedRailEl = child;
              child.setAttribute('data-duawa-rail', '1');
            } else if (!inChat && newChatOpen && !isEmptyPane(child) && (
              /(chat baru|obrolan baru|pesan baru|new chat|new message|kontak|contacts)/i.test(childHeadText) ||
              child.querySelector('[aria-label*="Kembali" i], [aria-label*="Back" i], [data-testid*="drawer-left"]')
            )) {
              newChatDrawerChild = child;
              child.setAttribute('data-duawa-newchat-drawer', '1');
              child.setAttribute('data-duawa-pane', 'active');
            } else if (!inChat && profileOpen && !isEmptyPane(child) && (
              child.querySelector('[aria-label*="Kembali" i], [aria-label*="Back" i], [aria-label*="Profil" i], [aria-label*="Profile" i]') ||
              /(profil|profile|info|nama)/i.test(childHeadText)
            )) {
              profileDrawerChild = child;
              child.setAttribute('data-duawa-profile-drawer', '1');
              child.setAttribute('data-duawa-pane', 'active');
            } else if (looksLikeChatDrawer) {
              chatDrawerChild = child;
              child.setAttribute('data-duawa-search-drawer', '1');
              child.setAttribute('data-duawa-pane', searchSuppressed ? 'hidden' : 'active');
            } else {
              child.setAttribute('data-duawa-pane', 'hidden');
            }
          }
        }

        // Biarkan daftar chat tetap terlihat redup di belakang panel profil (kanan 1/2) atau chat baru (kiri 1/2)
        if (!inChat && (profileOpen || newChatOpen)) {
          syncPanelThemeBg(sideEl);
          ensureProfileBackdrop();
        }
        if (profileDrawerChild) {
          info.sidePane.setAttribute('data-duawa-pane', 'active');
          hidePromoCardsInDrawer(profileDrawerChild);
          fitDrawerAvatars(profileDrawerChild);
          relaxProfileInnerClipping(profileDrawerChild);
        } else if (!inChat && profileOpen) {
          // Fallback: telusuri ke wadah terluar drawer profil (bukan inner div[style] kecil yang membuat tampilan terpotong)
          info.sidePane.setAttribute('data-duawa-pane', 'active');
          var profileSelectors = [
            '[data-testid*="drawer-left"], [aria-label*="Profil" i], [aria-label*="Profile" i]',
            'button[aria-label*="Kembali" i], button[aria-label*="Back" i], [role="button"][aria-label*="Kembali" i], [role="button"][aria-label*="Back" i]'
          ];
          for (var ps = 0; ps < profileSelectors.length && !profileDrawerChild; ps++) {
            var allPossible = document.querySelectorAll(profileSelectors[ps]);
            for (var pf = 0; pf < allPossible.length; pf++) {
              var cand = allPossible[pf];
              if (cand.id === 'duawa-profile-btn' || cand.id === 'duawa-mobile-back' || cand.closest('#duawa-profile-btn') || cand.closest('[data-duawa-rail="1"]') || cand.closest('#main') || cand.closest('#pane-side')) continue;
              var box = findOutermostDrawerBox(cand, sideEl, info.sidePane, root);
              if (box && box !== info.sidePane && box !== sideEl && box !== root && box !== document.body && box.id !== 'app' && !box.contains(sideEl) && !box.querySelector('#pane-side, #main')) {
                var boxRect = box.getBoundingClientRect();
                if (boxRect.height >= 160 || (box.getAttribute('data-testid') || '').indexOf('drawer-left') !== -1 || box.querySelector('header')) {
                  box.setAttribute('data-duawa-profile-drawer', '1');
                  profileDrawerChild = box;
                  hidePromoCardsInDrawer(box);
                  fitDrawerAvatars(box);
                  relaxProfileInnerClipping(box);
                  break;
                }
              }
            }
          }
        }

        if (newChatDrawerChild) {
          info.sidePane.setAttribute('data-duawa-pane', 'active');
          fixNewChatScrollLayout(newChatDrawerChild);
        } else if (!inChat && newChatOpen) {
          // Fallback: telusuri ke wadah terluar drawer Chat Baru di dalam sidePane atau root
          info.sidePane.setAttribute('data-duawa-pane', 'active');
          var ncPossible = document.querySelectorAll('[data-testid*="drawer-left"], [aria-label*="Kembali" i], [aria-label*="Back" i], [aria-label*="Chat baru" i], [aria-label*="New chat" i], [aria-label*="Obrolan baru" i]');
          for (var nc = 0; nc < ncPossible.length; nc++) {
            var ncCand = ncPossible[nc];
            if (ncCand.id === 'duawa-mobile-back' || ncCand.id === 'duawa-profile-btn' || ncCand.closest('#duawa-profile-btn') || ncCand.closest('[data-duawa-rail="1"]') || ncCand.closest('#main') || ncCand.closest('#pane-side')) continue;
            var ncBox = findOutermostDrawerBox(ncCand, sideEl, info.sidePane, root);
            if (ncBox && ncBox !== info.sidePane && ncBox !== sideEl && ncBox !== root && ncBox !== document.body && ncBox.id !== 'app' && !ncBox.contains(sideEl) && !ncBox.querySelector('#pane-side, #main')) {
              var ncRect = ncBox.getBoundingClientRect();
              if (ncRect.height >= 160 || (ncBox.getAttribute('data-testid') || '').indexOf('drawer-left') !== -1 || ncBox.querySelector('header')) {
                ncBox.setAttribute('data-duawa-newchat-drawer', '1');
                newChatDrawerChild = ncBox;
                fixNewChatScrollLayout(ncBox);
                break;
              }
            }
          }
        }

        var foundAnyDrawer = !!chatDrawerChild;

        // Jika bar/panel pencarian chat terbuka sebagai panel samping root, tampilkan penuh agar input langsung terlihat
        if (chatDrawerChild && activeMainChild) {
          if (searchSuppressed) {
            chatDrawerChild.setAttribute('data-duawa-pane', 'hidden');
            activeMainChild.setAttribute('data-duawa-pane', 'active');
            searchOpen = false;
          } else {
            activeMainChild.setAttribute('data-duawa-pane', 'hidden');
            searchOpen = true;
            if (!searchAutoFocused) {
              var dInput = chatDrawerChild.querySelector('input, [contenteditable="true"]');
              if (dInput) {
                searchAutoFocused = true;
                if (document.activeElement !== dInput) {
                  try { dInput.focus(); } catch (e) {}
                }
              }
            }
          }
        } else if (inChat && mainEl && activeMainChild) {
          var nestedDrawer = null;
          var nestedDrawerOwner = null;
          var cur = mainEl;
          while (cur && cur !== root) {
            cur.setAttribute('data-duawa-active-chain', '1');
            var p = cur.parentElement;
            if (p && p !== root) {
              for (var k = 0; k < p.children.length; k++) {
                var sib = p.children[k];
                if (sib !== cur && !isOverlay(sib)) {
                  if (isEmptyPane(sib)) {
                    sib.setAttribute('data-duawa-pane', 'hidden');
                  } else if (
                    !!sib.querySelector('input, textarea, [contenteditable="true"], [role="search"], [data-testid*="search"], [aria-label*="Cari" i], [aria-label*="Search" i]') ||
                    (searchOpen && !!sib.querySelector('button, [role="button"]'))
                  ) {
                    nestedDrawer = sib;
                    nestedDrawerOwner = cur;
                    sib.setAttribute('data-duawa-search-drawer', '1');
                    sib.setAttribute('data-duawa-pane', searchSuppressed ? 'hidden' : 'active');
                  }
                }
              }
            }
            cur = p;
          }
          if (nestedDrawer) {
            foundAnyDrawer = true;
            if (searchSuppressed) {
              nestedDrawer.setAttribute('data-duawa-pane', 'hidden');
              searchOpen = false;
            } else {
              searchOpen = true;
              if (nestedDrawerOwner) {
                nestedDrawerOwner.setAttribute('data-duawa-pane', 'hidden');
                nestedDrawerOwner.removeAttribute('data-duawa-active-chain');
              }
              mainEl.setAttribute('data-duawa-pane', 'hidden');
              mainEl.removeAttribute('data-duawa-active-chain');
              if (!searchAutoFocused) {
                var nInput = nestedDrawer.querySelector('input, [contenteditable="true"]');
                if (nInput) {
                  searchAutoFocused = true;
                  if (document.activeElement !== nInput) {
                    try { nInput.focus(); } catch (e) {}
                  }
                }
              }
            }
          } else if (searchOpen) {
            var inlineSearch = mainEl.querySelector('[role="search"] input, [data-testid*="search"] input, header input');
            if (!inlineSearch) {
              searchOpen = false;
              searchAutoFocused = false;
            }
          }
        }

        if (!foundAnyDrawer) {
          searchAutoFocused = false;
          if (searchSuppressed) {
            searchSuppressed = false;
          }
        }

        // Posisikan tombol profil setelah info.sidePane & savedRailEl tersedia agar selalu terlihat & sinkron avatar
        ensureProfileButton(sideEl, info.sidePane);
      } else {
        ensureProfileButton(sideEl, null);
      }
    }
  }

  function ensureProfileBackdrop() {
    var existing = document.getElementById('duawa-profile-backdrop');
    if (existing) return existing;
    var bd = document.createElement('div');
    bd.id = 'duawa-profile-backdrop';
    var swallow = function (ev) {
      if (!ev.isTrusted) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
    };
    bd.addEventListener('touchstart', swallow, { capture: true, passive: false });
    bd.addEventListener('mousedown', swallow, true);
    bd.addEventListener('pointerdown', swallow, true);
    bd.addEventListener('touchend', function (ev) {
      if (!ev.isTrusted) return;
      swallow(ev);
      if (profileOpen && Date.now() - profileOpenedAt < 250) return;
      if (newChatOpen && Date.now() - newChatOpenedAt < 250) return;
      suppressClickUntil = Date.now() + 450;
      if (newChatOpen) {
        closeNewChatPanel();
      } else {
        closeProfilePanel();
      }
    }, { capture: true, passive: false });
    bd.addEventListener('click', function (ev) {
      if (!ev.isTrusted) return;
      swallow(ev);
      if (profileOpen && Date.now() - profileOpenedAt < 250) return;
      if (newChatOpen && Date.now() - newChatOpenedAt < 250) return;
      suppressClickUntil = Date.now() + 450;
      if (newChatOpen) {
        closeNewChatPanel();
      } else {
        closeProfilePanel();
      }
    }, true);
    document.body.appendChild(bd);
    return bd;
  }

  function closeNewChatPanel() {
    if (!newChatOpen && !document.body.classList.contains('duawa-newchat-open')) return;
    newChatOpen = false;
    suppressClickUntil = Math.max(suppressClickUntil, Date.now() + 450);
    lastLayoutKey = '';
    document.body.classList.remove('duawa-newchat-open');
    var ncDrawer = document.querySelector('[data-duawa-newchat-drawer="1"]');
    var activeEl = document.activeElement;
    if (activeEl && ncDrawer && ncDrawer.contains(activeEl) && typeof activeEl.blur === 'function') {
      try { activeEl.blur(); } catch (e) {}
    }
    var backBtn = null;
    if (ncDrawer) {
      backBtn = ncDrawer.querySelector('button[aria-label*="Kembali" i], button[aria-label*="Back" i], [role="button"][aria-label*="Kembali" i], [role="button"][aria-label*="Back" i]');
    }
    if (!backBtn) {
      var allBacks = document.querySelectorAll('button[aria-label*="Kembali" i], button[aria-label*="Back" i], [role="button"][aria-label*="Kembali" i], [role="button"][aria-label*="Back" i]');
      for (var i = 0; i < allBacks.length; i++) {
        var b = allBacks[i];
        if (b.id === 'duawa-mobile-back' || b.closest('#main') || b.closest('[data-duawa-rail="1"]') || b.closest('#pane-side')) continue;
        backBtn = b;
        break;
      }
    }
    if (backBtn) {
      try { backBtn.click(); } catch (e) {}
    } else if (ncDrawer) {
      try {
        ncDrawer.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
    } else {
      try {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
    }
    setTimeout(function () { updateLayout(true); }, 50);
  }

  function closeProfilePanel() {
    if (!profileOpen && !document.body.classList.contains('duawa-profile-open')) return;
    profileOpen = false;
    suppressClickUntil = Math.max(suppressClickUntil, Date.now() + 450);
    lastLayoutKey = '';
    document.body.classList.remove('duawa-profile-open');
    var pDrawer = document.querySelector('[data-duawa-profile-drawer="1"]');
    var backBtn = null;
    if (pDrawer) {
      backBtn = pDrawer.querySelector('button[aria-label*="Kembali" i], button[aria-label*="Back" i], [role="button"][aria-label*="Kembali" i], [role="button"][aria-label*="Back" i]');
    }
    if (!backBtn) {
      var allBacks = document.querySelectorAll('button[aria-label*="Kembali" i], button[aria-label*="Back" i], [role="button"][aria-label*="Kembali" i], [role="button"][aria-label*="Back" i]');
      for (var i = 0; i < allBacks.length; i++) {
        var b = allBacks[i];
        if (b.id === 'duawa-mobile-back' || b.closest('#main') || b.closest('[data-duawa-rail="1"]')) continue;
        backBtn = b;
        break;
      }
    }
    if (backBtn) {
      try { backBtn.click(); } catch (e) {}
    } else if (pDrawer) {
      try {
        pDrawer.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
    } else {
      try {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
    }
    setTimeout(function () { updateLayout(true); }, 50);
  }

  function closeSearchDrawerElement(drawerEl) {
    var scope = drawerEl || document.querySelector('[data-duawa-search-drawer="1"]');
    if (!scope || !scope.isConnected) return;
    var active = document.activeElement;
    if (active && scope.contains(active) && typeof active.blur === 'function') {
      try { active.blur(); } catch (e) {}
    }
    var hdr = scope.querySelector('header');
    var closeBtn = null;
    if (hdr) {
      var hdrBtns = hdr.querySelectorAll('button, [role="button"]');
      for (var i = 0; i < hdrBtns.length; i++) {
        if (isExplicitDrawerCloseBtn(hdrBtns[i], scope)) {
          closeBtn = hdrBtns[i];
          break;
        }
      }
      if (!closeBtn && hdrBtns.length > 0) {
        closeBtn = hdrBtns[0];
      }
    }
    if (closeBtn) {
      try { closeBtn.click(); } catch (e) {}
    } else {
      try {
        scope.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
    }
  }

  function scheduleUpdate(force) {
    if (isScrolling && !force) {
      pendingForce = true;
      return;
    }
    if (mutationTimer) return;
    mutationTimer = setTimeout(function () {
      mutationTimer = null;
      updateLayout(!!force);
    }, 90);
  }

  window.__duawaUpdateMobileLayout = function (force) {
    updateLayout(!!force);
  };

  window.__duawaCloseChat = function () {
    if (searchOpen) {
      searchOpen = false;
      searchSuppressed = true;
      searchAutoFocused = false;
      var sDrawer = document.querySelector('[data-duawa-search-drawer="1"]');
      if (sDrawer) {
        closeSearchDrawerElement(sDrawer);
      } else {
        try {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
        } catch (e) {}
      }
      setTimeout(function () { updateLayout(true); }, 60);
      return true;
    }
    if (newChatOpen) {
      closeNewChatPanel();
      return true;
    }
    if (profileOpen) {
      closeProfilePanel();
      return true;
    }
    var mainEl = document.getElementById('main');
    if (document.body.classList.contains('duawa-in-chat') || (mainEl && !forceList)) {
      forceList = true;
      searchSuppressed = false;
      try {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
      updateLayout(true);
      return true;
    }
    return false;
  };

  document.addEventListener('click', function (e) {
    // Jangan pernah cegat klik sintetis dari skrip internal (seperti target.click() tombol profil rail)
    if (!e.isTrusted) return;
    if (Date.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      return;
    }
    var target = e.target;
    if (!target || !target.closest) return;

    // Deteksi klik tombol Cari / Search di dalam header chat
    var clickedBtn = target.closest('button, [role="button"]');
    if (clickedBtn) {
      var lbl = ((clickedBtn.getAttribute('aria-label') || '') + ' ' + (clickedBtn.getAttribute('title') || '')).toLowerCase();
      var mainCheck = document.getElementById('main');
      if (mainCheck && mainCheck.contains(clickedBtn) && (lbl.indexOf('cari') !== -1 || lbl.indexOf('search') !== -1)) {
        searchSuppressed = false;
        searchAutoFocused = false;
        searchOpen = true;
        setTimeout(function () { updateLayout(true); }, 60);
        setTimeout(function () { updateLayout(true); }, 200);
        setTimeout(function () { updateLayout(true); }, 420);
        return;
      }

      // Hanya tutup panel pencarian jika tombol Tutup/Kembali asli di header panel pencarian ditekan
      var drawerNow = document.querySelector('[data-duawa-search-drawer="1"]');
      if (drawerNow && drawerNow.contains(clickedBtn)) {
        if (searchOpen && isExplicitDrawerCloseBtn(clickedBtn, drawerNow)) {
          searchOpen = false;
          searchSuppressed = true;
          searchAutoFocused = false;
          setTimeout(function () { updateLayout(true); }, 60);
          return;
        }
        // Klik pada hasil/area di bawah header panel pencarian tidak boleh menutup atau menyembunyikan panel
        if (!searchSuppressed) {
          searchOpen = true;
        }
        return;
      }
      // Deteksi klik tombol Chat Baru ([+]) di daftar chat untuk menjadikannya panel 1/2 sebelah kiri
      if (!document.body.classList.contains('duawa-in-chat') && clickedBtn.id !== 'duawa-profile-btn' && clickedBtn.id !== 'duawa-mobile-back' && !clickedBtn.closest('#main') && !clickedBtn.closest('[data-duawa-rail="1"]') && !clickedBtn.closest('#pane-side')) {
        var hasNewChatIcon = !!clickedBtn.querySelector('[data-icon*="new-chat"], [data-icon="chat"], [data-icon*="plus"]');
        var sideForBtn = document.getElementById('side');
        var hdrForBtn = sideForBtn ? findChatsHeader(sideForBtn, null) : null;
        var matchedNewChatBtn = sideForBtn ? findNewChatButton(sideForBtn, null, hdrForBtn) : null;
        var btnRect = clickedBtn.getBoundingClientRect();
        var isTopRightBtn = btnRect.top >= -4 && btnRect.top <= 110 && btnRect.right > window.innerWidth * 0.45;
        if (
          lbl.indexOf('chat baru') !== -1 ||
          lbl.indexOf('obrolan baru') !== -1 ||
          lbl.indexOf('pesan baru') !== -1 ||
          lbl.indexOf('new chat') !== -1 ||
          lbl.indexOf('new message') !== -1 ||
          (isTopRightBtn && hasNewChatIcon) ||
          (matchedNewChatBtn && matchedNewChatBtn === clickedBtn)
        ) {
          profileOpen = false;
          document.body.classList.remove('duawa-profile-open');
          newChatOpen = true;
          newChatOpenedAt = Date.now();
          forceList = true;
          ensureProfileBackdrop();
          document.body.classList.add('duawa-newchat-open');
          setTimeout(function () { updateLayout(true); }, 60);
          setTimeout(function () { updateLayout(true); }, 220);
          setTimeout(function () { updateLayout(true); }, 450);
          setTimeout(function () { refreshOpenSidePanelHelpers(); }, 950);
          setTimeout(function () { refreshOpenSidePanelHelpers(); }, 1600);
          return;
        }
      }
    }

    // Klik non-tombol di dalam hasil pencarian tetap mempertahankan panel pencarian terbuka
    var activeSearchDrawer = document.querySelector('[data-duawa-search-drawer="1"]');
    if (activeSearchDrawer && activeSearchDrawer.contains(target) && !searchSuppressed) {
      searchOpen = true;
      return;
    }

    if (newChatOpen) {
      if (Date.now() - newChatOpenedAt < 250) return;
      var ncDrawerNow = document.querySelector('[data-duawa-newchat-drawer="1"]');
      var clickedBackInNewChat = target.closest('[aria-label*="Kembali" i], [aria-label*="Back" i]');
      if (clickedBackInNewChat && (!ncDrawerNow || ncDrawerNow.contains(target))) {
        closeNewChatPanel();
        return;
      }
      var outsideNewChat = ncDrawerNow
        ? !ncDrawerNow.contains(target)
        : (typeof e.clientX === 'number' && e.clientX > window.innerWidth * 0.5);
      if (outsideNewChat) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        suppressClickUntil = Date.now() + 450;
        closeNewChatPanel();
        return;
      }
      // Jika pengguna memilih kontak di dalam panel Chat Baru, biarkan masuk ke ruang chat lalu tutup panel
      var ncRow = target.closest('[role="listitem"], [role="row"], [role="gridcell"], [role="option"], [data-testid*="cell-frame"]');
      if (ncRow && !target.closest('header, input, textarea, [contenteditable="true"]')) {
        var ncRowText = (ncRow.textContent || '').trim().toLowerCase();
        var isSubAction = /(grup baru|new group|komunitas baru|new community|kontak baru|new contact)/.test(ncRowText);
        if (!isSubAction) {
          forceList = false;
          newChatOpen = false;
          document.body.classList.remove('duawa-newchat-open');
          setTimeout(function () { updateLayout(true); }, 80);
          setTimeout(function () { updateLayout(true); }, 260);
          setTimeout(function () { updateLayout(true); }, 500);
        }
      }
      return;
    }

    if (profileOpen) {
      if (Date.now() - profileOpenedAt < 250) return;
      var pDrawerNow = document.querySelector('[data-duawa-profile-drawer="1"]');
      var pBtnNow = document.getElementById('duawa-profile-btn');
      var clickedBackInProfile = target.closest('[aria-label*="Kembali" i], [aria-label*="Back" i]');
      if (clickedBackInProfile && (!pDrawerNow || pDrawerNow.contains(target))) {
        closeProfilePanel();
        return;
      }
      var outsideDrawer = pDrawerNow
        ? !pDrawerNow.contains(target)
        : (typeof e.clientX === 'number' && e.clientX < window.innerWidth * 0.5);
      if (outsideDrawer && (!pBtnNow || !pBtnNow.contains(target))) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        suppressClickUntil = Date.now() + 450;
        closeProfilePanel();
        return;
      }
      return;
    }

    var sideEl = document.getElementById('side');
    if (!sideEl || !sideEl.contains(target)) return;
    if (target.closest('header, input, textarea, [contenteditable="true"], [role="tab"]')) return;

    var row = target.closest('[role="listitem"], [role="row"], [role="gridcell"], [role="option"], [data-testid*="cell-frame"]');
    if (row) {
      var sideActive = document.activeElement;
      if (sideActive && sideEl.contains(sideActive) && typeof sideActive.blur === 'function') {
        try { sideActive.blur(); } catch (err) {}
      }
      forceList = false;
      profileOpen = false;
      newChatOpen = false;
      searchOpen = false;
      searchSuppressed = false;
      setTimeout(function () { updateLayout(true); }, 60);
      setTimeout(function () { updateLayout(true); }, 220);
    }
  }, true);

  // Tangkap pointerdown/touchstart/mousedown di luar panel profil (kanan 1/2) atau chat baru (kiri 1/2) agar daftar chat di bawahnya tidak pernah terbuka saat menutup panel
  function guardOutsideProfileEvent(ev) {
    if ((!profileOpen && !newChatOpen) || !ev.isTrusted) return;
    var t = ev.target;
    if (!t || !t.closest) return;
    var clientX = typeof ev.clientX === 'number'
      ? ev.clientX
      : (ev.touches && ev.touches[0] ? ev.touches[0].clientX : (ev.changedTouches && ev.changedTouches[0] ? ev.changedTouches[0].clientX : -1));

    if (newChatOpen) {
      if (Date.now() - newChatOpenedAt < 250) return;
      var ncDrawer = document.querySelector('[data-duawa-newchat-drawer="1"]');
      if (ncDrawer && ncDrawer.contains(t)) return;
      if (!ncDrawer && clientX <= window.innerWidth * 0.5) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      if (ev.type === 'touchend') {
        suppressClickUntil = Date.now() + 450;
        closeNewChatPanel();
      }
      return;
    }

    if (Date.now() - profileOpenedAt < 250) return;
    var pBtn = document.getElementById('duawa-profile-btn');
    if (pBtn && pBtn.contains(t)) return;
    var pDrawer = document.querySelector('[data-duawa-profile-drawer="1"]');
    if (pDrawer && pDrawer.contains(t)) return;
    if (!pDrawer && clientX >= window.innerWidth * 0.5) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
    if (ev.type === 'touchend') {
      suppressClickUntil = Date.now() + 450;
      closeProfilePanel();
    }
  }
  document.addEventListener('touchstart', guardOutsideProfileEvent, { capture: true, passive: false });
  document.addEventListener('touchend', guardOutsideProfileEvent, { capture: true, passive: false });
  document.addEventListener('pointerdown', guardOutsideProfileEvent, true);
  document.addEventListener('mousedown', guardOutsideProfileEvent, true);

  var drawerHelperTimer = null;
  function scheduleDrawerHelperRefresh() {
    if (isScrolling || drawerHelperTimer) return;
    drawerHelperTimer = setTimeout(function () {
      drawerHelperTimer = null;
      if (!isScrolling && (profileOpen || newChatOpen)) {
        refreshOpenSidePanelHelpers();
      }
    }, 140);
  }

  // Optimasi hanya node gambar baru & hindari memicu reflow layout berulang saat scroll
  var observer = new MutationObserver(function (mutations) {
    var structuralChange = false;
    var hasElementAdded = false;
    for (var i = 0; i < mutations.length; i++) {
      var added = mutations[i].addedNodes;
      for (var j = 0; j < added.length; j++) {
        var n = added[j];
        if (n.nodeType !== 1) continue;
        hasElementAdded = true;
        if (n.tagName === 'IMG') {
          markImageAttrs(n);
          continue;
        }
        optimizeImagesInNode(n);
        if (
          n.id === 'side' ||
          n.id === 'main' ||
          n.tagName === 'INPUT' ||
          (n.getAttribute && (n.getAttribute('role') === 'search' || (n.getAttribute('data-testid') || '').indexOf('search') !== -1 || (n.getAttribute('data-testid') || '').indexOf('drawer') !== -1)) ||
          (n.querySelector && n.querySelector('#side, #main, [role="search"], [data-testid*="drawer-right"], [data-testid*="search-messages"]'))
        ) {
          structuralChange = true;
        }
      }
    }
    if (structuralChange) {
      scheduleUpdate(false);
    } else if (hasElementAdded && (profileOpen || newChatOpen)) {
      scheduleDrawerHelperRefresh();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('resize', function () {
    updateLayout(true);
  });

  optimizeImagesInNode(document);
  updateLayout(true);
  setTimeout(function () {
    var s = document.getElementById('side');
    if (s) ensureProfileButton(s, null);
  }, 700);
  setTimeout(function () {
    var s = document.getElementById('side');
    if (s) ensureProfileButton(s, null);
  }, 2000);
  setTimeout(function () {
    var s = document.getElementById('side');
    if (s) ensureProfileButton(s, null);
  }, 4000);
})();
