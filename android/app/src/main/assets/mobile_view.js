(function () {
  if (window.__duawaMobileInit) {
    if (window.__duawaUpdateMobileLayout) {
      window.__duawaUpdateMobileLayout();
    }
    return;
  }
  window.__duawaMobileInit = true;

  // Pastikan viewport mengikuti lebar asli layar ponsel agar tampilan seukuran aplikasi mobile
  var viewport = document.querySelector('meta[name="viewport"]');
  if (!viewport) {
    viewport = document.createElement('meta');
    viewport.name = 'viewport';
    document.head.appendChild(viewport);
  }
  viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes';

  // Suntikkan gaya CSS responsif satu kolom (daftar chat penuh / ruang chat penuh)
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
      '}',
      '[data-duawa-root="1"] {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  height: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '[data-duawa-pane="hidden"] {',
      '  display: none !important;',
      '}',
      '[data-duawa-pane="active"] {',
      '  display: flex !important;',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  flex: 1 1 0% !important;',
      '}',
      '#side, #main {',
      '  width: 100% !important;',
      '  max-width: 100% !important;',
      '  min-width: 0 !important;',
      '  flex: 1 1 100% !important;',
      '}',
      '[data-duawa-rail="1"] {',
      '  width: 46px !important;',
      '  min-width: 46px !important;',
      '  max-width: 46px !important;',
      '  padding-left: 0 !important;',
      '  padding-right: 0 !important;',
      '  overflow: hidden !important;',
      '}',
      'body.duawa-in-chat [data-duawa-rail="1"] {',
      '  display: none !important;',
      '}',
      '#side header, #main header {',
      '  padding-right: 46px !important;',
      '  box-sizing: border-box !important;',
      '}',
      'body.duawa-in-chat #main footer {',
      '  padding-left: 6px !important;',
      '  padding-right: 6px !important;',
      '}',
      '#duawa-mobile-back {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  width: 34px !important;',
      '  height: 34px !important;',
      '  min-width: 34px !important;',
      '  margin-right: 6px !important;',
      '  margin-left: -4px !important;',
      '  padding: 0 !important;',
      '  border: none !important;',
      '  border-radius: 50% !important;',
      '  background: transparent !important;',
      '  color: inherit !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  -webkit-tap-highlight-color: rgba(128,128,128,0.25) !important;',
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
    var marked = document.querySelectorAll('[data-duawa-pane], [data-duawa-root], [data-duawa-rail]');
    for (var i = 0; i < marked.length; i++) {
      marked[i].removeAttribute('data-duawa-pane');
      marked[i].removeAttribute('data-duawa-root');
      marked[i].removeAttribute('data-duawa-rail');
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
    btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"></path><path d="M12 19l-7-7 7-7"></path></svg>';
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

    // Jangan ubah layout saat masih di layar QR / login
    if (!sideEl && !mainEl) {
      clearMarkers();
      document.body.classList.remove('duawa-in-chat');
      forceList = false;
      return;
    }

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

        // Hapus batas min-width pada leluhur hingga #app
        var anc = root.parentElement;
        while (anc && anc !== document.body) {
          anc.setAttribute('data-duawa-root', '1');
          anc = anc.parentElement;
        }

        for (var i = 0; i < root.children.length; i++) {
          var child = root.children[i];
          if (isOverlay(child)) continue;

          if (child === info.sidePane) {
            child.setAttribute('data-duawa-pane', inChat ? 'hidden' : 'active');
          } else if (mainEl && child.contains(mainEl)) {
            child.setAttribute('data-duawa-pane', inChat ? 'active' : 'hidden');
          } else if (child.tagName === 'HEADER') {
            child.setAttribute('data-duawa-rail', '1');
          } else {
            var w = child.getBoundingClientRect().width;
            var looksLikeRail = w > 0 && w <= 78 && child.querySelectorAll('button').length >= 3;
            if (looksLikeRail) {
              child.setAttribute('data-duawa-rail', '1');
            } else {
              child.setAttribute('data-duawa-pane', inChat ? 'active' : 'hidden');
            }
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

  // Deteksi klik pada item chat di #side agar langsung berpindah ke tampilan ruang chat penuh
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
