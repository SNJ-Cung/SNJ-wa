(function () {
  if (window.__duawaMobileInit) {
    if (window.__duawaUpdateMobileLayout) {
      window.__duawaUpdateMobileLayout();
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

  // Gaya CSS ala WhatsApp Android: satu panel aktif penuh 100% lebar tanpa kolom kosong/terpotong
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
      '}',
      'button, a, [role="listitem"], [role="row"], [role="gridcell"], [role="tab"] {',
      '  touch-action: manipulation !important;',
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
      '  padding-right: 46px !important;',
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
  var rafPending = false;

  function clearMarkers() {
    var marked = document.querySelectorAll('[data-duawa-pane], [data-duawa-root], [data-duawa-flex-root], [data-duawa-rail], [data-duawa-active-chain]');
    for (var i = 0; i < marked.length; i++) {
      marked[i].removeAttribute('data-duawa-pane');
      marked[i].removeAttribute('data-duawa-root');
      marked[i].removeAttribute('data-duawa-flex-root');
      marked[i].removeAttribute('data-duawa-rail');
      marked[i].removeAttribute('data-duawa-active-chain');
    }
  }

  function isOverlay(el) {
    if (!el || el.nodeType !== 1) return true;
    var role = el.getAttribute('role');
    if (role === 'dialog' || role === 'menu' || role === 'tooltip') return true;
    var pos = window.getComputedStyle(el).position;
    if (pos === 'fixed' || pos === 'absolute') return true;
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

  function updateLayout() {
    rafPending = false;
    var sideEl = document.getElementById('side');
    var mainEl = document.getElementById('main');

    // Mode layar QR / login: jangan sembunyikan elemen, cukup rapikan agar pas di lebar HP
    if (!sideEl && !mainEl) {
      clearMarkers();
      document.body.classList.remove('duawa-in-chat');
      document.body.classList.add('duawa-login-mode');
      forceList = false;
      return;
    }

    document.body.classList.remove('duawa-login-mode');

    var inChat = !forceList && !!mainEl;
    if (!mainEl) {
      forceList = false;
      inChat = false;
    }

    clearMarkers();
    if (inChat) {
      document.body.classList.add('duawa-in-chat');
      ensureBackButton(mainEl);
    } else {
      document.body.classList.remove('duawa-in-chat');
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

        // Di level root, hanya SATU panel yang boleh tampil penuh 100%; semua panel lain disembunyikan
        var activeMainChild = null;
        for (var i = 0; i < root.children.length; i++) {
          var child = root.children[i];
          if (isOverlay(child)) continue;

          if (child === info.sidePane) {
            child.setAttribute('data-duawa-pane', inChat ? 'hidden' : 'active');
          } else if (mainEl && child.contains(mainEl)) {
            activeMainChild = child;
            child.setAttribute('data-duawa-pane', inChat ? 'active' : 'hidden');
          } else if (child.tagName === 'HEADER') {
            child.setAttribute('data-duawa-rail', '1');
          } else {
            var w = child.getBoundingClientRect().width;
            var looksLikeRail = w > 0 && w <= 88 && child.querySelectorAll('button').length >= 2;
            if (looksLikeRail) {
              child.setAttribute('data-duawa-rail', '1');
            } else {
              // Selalu sembunyikan sibling tambahan (splash "Unduh..." atau drawer kosong) agar chat tidak terbagi 2-3 kolom
              child.setAttribute('data-duawa-pane', 'hidden');
            }
          }
        }

        // Pastikan seluruh rantai pembungkus dari #main ke root melebar 100% dan bebas kolom kosong
        if (inChat && mainEl && activeMainChild) {
          var cur = mainEl;
          while (cur && cur !== root) {
            cur.setAttribute('data-duawa-active-chain', '1');
            var p = cur.parentElement;
            if (p && p !== root) {
              for (var k = 0; k < p.children.length; k++) {
                var sib = p.children[k];
                if (sib !== cur && !isOverlay(sib) && isEmptyPane(sib)) {
                  sib.setAttribute('data-duawa-pane', 'hidden');
                }
              }
            }
            cur = p;
          }
        }
      }
    }
  }

  function scheduleUpdate() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(updateLayout);
  }

  window.__duawaUpdateMobileLayout = scheduleUpdate;

  window.__duawaCloseChat = function () {
    var mainEl = document.getElementById('main');
    if (document.body.classList.contains('duawa-in-chat') || (mainEl && !forceList)) {
      forceList = true;
      try {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true }));
      } catch (e) {}
      updateLayout();
      return true;
    }
    return false;
  };

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var sideEl = document.getElementById('side');
    if (!sideEl || !sideEl.contains(target)) return;
    if (target.closest('header, input, textarea, [contenteditable="true"], [role="tab"]')) return;

    var row = target.closest('[role="listitem"], [role="row"], [role="gridcell"]');
    if (row) {
      forceList = false;
      setTimeout(scheduleUpdate, 60);
      setTimeout(scheduleUpdate, 220);
    }
  }, true);

  var observer = new MutationObserver(scheduleUpdate);
  observer.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('resize', scheduleUpdate);
  updateLayout();
})();
