const el = (id) => document.getElementById(id);

el('btn-split').onclick = () => window.duawa.setLayout('split');
el('btn-slot1').onclick = () => window.duawa.setLayout('slot1');
el('btn-slot2').onclick = () => window.duawa.setLayout('slot2');
el('btn-ratio').onclick = () => window.duawa.cycleRatio();
el('btn-reload1').onclick = () => window.duawa.reloadSlot(1);
el('btn-reload2').onclick = () => window.duawa.reloadSlot(2);
el('btn-mute1').onclick = () => window.duawa.toggleMute(1);
el('btn-mute2').onclick = () => window.duawa.toggleMute(2);
el('btn-dnd').onclick = () => window.duawa.toggleDnd();
el('btn-pin').onclick = () => window.duawa.togglePin();
el('btn-theme').onclick = () => window.duawa.toggleTheme();
el('btn-tray').onclick = () => window.duawa.minimizeToTray();

window.duawa.onConfig((cfg) => {
  el('app-name').textContent = cfg.appName || 'DuaWA';
  el('lbl-slot1').textContent = cfg.slot1Label || 'Slot 1';
  el('lbl-slot2').textContent = cfg.slot2Label || 'Slot 2';
});

window.duawa.onState((st) => {
  document.body.classList.toggle('dark', st.theme === 'dark');

  el('btn-split').classList.toggle('active', st.layout === 'split');
  el('btn-slot1').classList.toggle('active', st.layout === 'slot1');
  el('btn-slot2').classList.toggle('active', st.layout === 'slot2');

  const leftPct = Math.round((st.splitRatio || 0.5) * 100);
  el('btn-ratio').textContent = `${leftPct}/${100 - leftPct}`;

  el('cnt-1').textContent = st.unread[1] > 0 ? ` (${st.unread[1]})` : '';
  el('cnt-2').textContent = st.unread[2] > 0 ? ` (${st.unread[2]})` : '';

  el('btn-mute1').textContent = st.muted[1] ? 'Senyap 1' : 'Suara 1';
  el('btn-mute1').classList.toggle('active', st.muted[1]);
  el('btn-mute2').textContent = st.muted[2] ? 'Senyap 2' : 'Suara 2';
  el('btn-mute2').classList.toggle('active', st.muted[2]);

  el('btn-dnd').textContent = st.dnd ? 'DND Aktif' : 'Notifikasi';
  el('btn-dnd').classList.toggle('active', st.dnd);

  el('btn-pin').classList.toggle('active', st.alwaysOnTop);
  el('btn-theme').textContent = st.theme === 'dark' ? 'Terang' : 'Gelap';
});
