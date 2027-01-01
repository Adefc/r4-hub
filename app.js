(function () {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const todayDate = now.getDate();

  let selectedDay = todayDate;

  const monthFormatter = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  });
  const shortMonthFormatter = new Intl.DateTimeFormat('id-ID', {
    month: 'short',
    year: 'numeric',
  });
  const monthOnlyShortFormatter = new Intl.DateTimeFormat('id-ID', {
    month: 'short',
  });
  const fullDateFormatter = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Theme Toggle (Dark / Light)
  const THEME_KEY = 'r4_theme_v1';
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeIconSun = document.getElementById('themeIconSun');
  const themeIconMoon = document.getElementById('themeIconMoon');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    // warna bar status & navigasi HP ikut latar halaman (bukan oranye)
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', theme === 'light' ? '#e9e6e2' : '#0d1117');
    if (themeIconSun && themeIconMoon) {
      themeIconSun.hidden = theme === 'light';
      themeIconMoon.hidden = theme === 'dark';
    }
  }

  const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(savedTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      // ganti tema halus: cross-fade satu kali (View Transitions), transisi per elemen dimatikan sementara supaya tidak patah-patah
      const root = document.documentElement;
      const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !calm) {
        root.classList.add('theme-swap');
        const vt = document.startViewTransition(() => applyTheme(next));
        vt.finished.finally(() => root.classList.remove('theme-swap'));
      } else applyTheme(next);
    });
  }

  // Sidebar Rail Toggle
  const RAIL_KEY = 'r4_rail_v1';
  const railToggleBtn = document.getElementById('railToggleBtn');
  if (localStorage.getItem(RAIL_KEY) === 'true') {
    document.documentElement.classList.add('is-rail');
  }
  if (railToggleBtn) {
    railToggleBtn.addEventListener('click', () => {
      const isRail = document.documentElement.classList.toggle('is-rail');
      localStorage.setItem(RAIL_KEY, String(isRail));
    });
  }

  // Greeting based on local hour
  const greetingTitle = document.getElementById('greetingTitle');
  const hour = now.getHours();
  let greeting = 'Selamat malam';
  if (hour >= 4 && hour < 11) greeting = 'Selamat pagi';
  else if (hour >= 11 && hour < 15) greeting = 'Selamat siang';
  else if (hour >= 15 && hour < 18) greeting = 'Selamat sore';
  if (greetingTitle) {
    greetingTitle.textContent = `${greeting}, Tim Region 4`;
  }

  // Live clock
  const liveClockText = document.getElementById('liveClockText');
  function updateClock() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (liveClockText) liveClockText.textContent = `${hh}:${mm}`;
  }
  updateClock();
  setInterval(updateClock, 15000);

  // Month stats & sidebar/KPI progress
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysRemaining = Math.max(0, daysInMonth - todayDate);
  const monthPct = Math.round((todayDate / daysInMonth) * 100);

  const sidebarDayBadge = document.getElementById('sidebarDayBadge');
  const sidebarMonthPill = document.getElementById('sidebarMonthPill');
  const sidebarProgressText = document.getElementById('sidebarProgressText');
  const sidebarProgressFill = document.getElementById('sidebarProgressFill');
  const todayShortLabel = document.getElementById('todayShortLabel');
  const calendarMonthTitle = document.getElementById('calendarMonthTitle');
  const daysRemainingVal = document.getElementById('daysRemainingVal');
  const monthPctVal = document.getElementById('monthPctVal');
  const kpiMonthShort = document.getElementById('kpiMonthShort');
  const kpiDayTag = document.getElementById('kpiDayTag');
  const kpiTodoVal = document.getElementById('kpiTodoVal');
  const footerDateStamp = document.getElementById('footerDateStamp');

  if (sidebarDayBadge) sidebarDayBadge.textContent = `${todayDate}`;
  if (sidebarMonthPill) sidebarMonthPill.textContent = shortMonthFormatter.format(now);
  if (sidebarProgressText) {
    sidebarProgressText.textContent = `Hari ke-${todayDate} dari ${daysInMonth} hari`;
  }
  if (sidebarProgressFill) sidebarProgressFill.style.width = `${monthPct}%`;
  if (todayShortLabel) todayShortLabel.textContent = `Hari Ini · ${shortDateFormatter.format(now)}`;
  const monthProgPct = document.getElementById('monthProgPct'), monthProgFill = document.getElementById('monthProgFill');
  if (monthProgPct) monthProgPct.textContent = `${Math.round(monthPct)}%`;
  if (monthProgFill) monthProgFill.style.width = `${monthPct}%`;
  // tombol refresh di header: cek versi baru (service worker) lalu muat ulang; login tetap selama tab masih sama
  // header ringkas saat scroll; ambang berbeda naik/turun supaya tidak berkedip
  const onScroll = () => {
    const y = window.scrollY, h = document.documentElement, on = h.classList.contains('is-scrolled');
    if (!on && y > 90) h.classList.add('is-scrolled'); else if (on && y < 24) h.classList.remove('is-scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) refreshBtn.addEventListener('click', () => {
    refreshBtn.classList.add('is-spin');
    const up = navigator.serviceWorker ? navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}) : Promise.resolve();
    Promise.race([up, new Promise((ok) => setTimeout(ok, 1500))]).then(() => location.reload());
  });
  if (calendarMonthTitle) calendarMonthTitle.textContent = monthFormatter.format(now);
  if (daysRemainingVal) {
    daysRemainingVal.textContent = `${daysRemaining}`;
    daysRemainingVal.setAttribute('data-count', String(daysRemaining));
  }
  if (monthPctVal) monthPctVal.textContent = `${monthPct}%`;
  if (kpiMonthShort) kpiMonthShort.textContent = monthOnlyShortFormatter.format(now);
  if (kpiDayTag) kpiDayTag.textContent = `Hari ${todayDate}/${daysInMonth}`;
  if (footerDateStamp) footerDateStamp.textContent = `Aktif: ${fullDateFormatter.format(now)}`;

  // To-Do List, Google Calendar & Alarm state
  const TODO_STORAGE_KEY = 'r4_todos_v1';
  const ALARM_STORAGE_KEY = 'r4_alarm_enabled_v1';
  const todoForm = document.getElementById('todoForm');
  const todoInput = document.getElementById('todoInput');
  const todoTimeInput = document.getElementById('todoTimeInput');
  const todoListEl = document.getElementById('todoList');
  const todoCountPill = document.getElementById('todoCountPill');
  const alarmToggleBtn = document.getElementById('alarmToggleBtn');
  const alarmToggleLabel = document.getElementById('alarmToggleLabel');
  const testAlarmBtn = document.getElementById('testAlarmBtn');
  const alarmBanner = document.getElementById('alarmBanner');
  const alarmBannerTitle = document.getElementById('alarmBannerTitle');
  const stopAlarmBtn = document.getElementById('stopAlarmBtn');

  function getDateKey(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function loadTodosMap() {
    try {
      return JSON.parse(localStorage.getItem(TODO_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveTodosMap(map) {
    localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(map));
  }

  let todosMap = loadTodosMap();
  let alarmEnabled = localStorage.getItem(ALARM_STORAGE_KEY) !== 'false';
  let activeAlarmInterval = null;
  let audioCtx = null;

  function playChime() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const freqs = [587.33, 880, 1174.66];
      freqs.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = audioCtx.currentTime + idx * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 0.34);
      });
    } catch {
      // Ignore audio errors if blocked by browser autoplay policy
    }
  }

  function stopAlarm() {
    if (activeAlarmInterval) {
      clearInterval(activeAlarmInterval);
      activeAlarmInterval = null;
    }
    if (alarmBanner) alarmBanner.hidden = true;
  }

  function triggerAlarm(title) {
    if (alarmBanner && alarmBannerTitle) {
      alarmBannerTitle.textContent = title;
      alarmBanner.hidden = false;
    }
    playChime();
    if (activeAlarmInterval) clearInterval(activeAlarmInterval);
    activeAlarmInterval = setInterval(playChime, 2600);

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Pengingat Sales Review Hub · R4', {
        body: title,
        icon: 'favicon.svg',
      });
    }
  }

  function updateAlarmToggleUI() {
    if (!alarmToggleBtn || !alarmToggleLabel) return;
    alarmToggleBtn.classList.toggle('active', alarmEnabled);
    alarmToggleBtn.setAttribute('aria-pressed', alarmEnabled ? 'true' : 'false');
    alarmToggleLabel.textContent = alarmEnabled ? '🔔 Alarm Aktif' : '🔕 Alarm Mati';
  }

  if (alarmToggleBtn) {
    alarmToggleBtn.addEventListener('click', () => {
      alarmEnabled = !alarmEnabled;
      localStorage.setItem(ALARM_STORAGE_KEY, String(alarmEnabled));
      updateAlarmToggleUI();
      if (alarmEnabled && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }
      if (!alarmEnabled) stopAlarm();
    });
  }

  if (testAlarmBtn) {
    testAlarmBtn.addEventListener('click', () => {
      triggerAlarm('Tes Pengingat Sales Review Region 4');
    });
  }

  if (stopAlarmBtn) {
    stopAlarmBtn.addEventListener('click', stopAlarm);
  }

  updateAlarmToggleUI();

  function buildGoogleCalendarUrl(dateKey, task) {
    const [y, m, d] = dateKey.split('-');
    const baseDate = `${y}${m}${d}`;
    let datesParam = '';

    if (task.time && /^\d{2}:\d{2}$/.test(task.time)) {
      const [hh, mm] = task.time.split(':').map(Number);
      const startObj = new Date(Number(y), Number(m) - 1, Number(d), hh, mm, 0);
      const endObj = new Date(startObj.getTime() + 30 * 60000);
      const fmtLocal = (dt) =>
        `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}T${String(dt.getHours()).padStart(2, '0')}${String(dt.getMinutes()).padStart(2, '0')}00`;
      datesParam = `${fmtLocal(startObj)}/${fmtLocal(endObj)}`;
    } else {
      const nextDay = new Date(Number(y), Number(m) - 1, Number(d) + 1);
      const nextStr = `${nextDay.getFullYear()}${String(nextDay.getMonth() + 1).padStart(2, '0')}${String(nextDay.getDate()).padStart(2, '0')}`;
      datesParam = `${baseDate}/${nextStr}`;
    }

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: `[R4 Review] ${task.text}`,
      dates: datesParam,
      details: 'Pengingat tugas harian dari Sales Review Hub · Erajaya Region 4.',
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  function renderTodosForDay(day) {
    if (!todoListEl) return;
    const key = getDateKey(currentYear, currentMonth, day);
    const items = todosMap[key] || [];
    const doneCount = items.filter((t) => t.done).length;
    const ratio = `${doneCount}/${items.length}`;

    if (todoCountPill) todoCountPill.textContent = ratio;
    if (kpiTodoVal) kpiTodoVal.textContent = ratio;

    todoListEl.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'todo-empty';
      empty.textContent = 'Belum ada tugas untuk tanggal ini. Tambahkan di atas.';
      todoListEl.appendChild(empty);
      return;
    }

    items.forEach((task) => {
      const li = document.createElement('li');
      li.className = `todo-item${task.done ? ' is-done' : ''}`;

      const left = document.createElement('div');
      left.className = 'todo-left';

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'todo-check';
      check.checked = Boolean(task.done);
      check.setAttribute('aria-label', `Tandai selesai: ${task.text}`);
      check.addEventListener('change', () => {
        task.done = check.checked;
        saveTodosMap(todosMap);
        renderTodosForDay(selectedDay);
        renderCalendar();
      });

      const textWrap = document.createElement('div');
      textWrap.className = 'todo-text-wrap';

      const span = document.createElement('span');
      span.className = 'todo-text';
      span.textContent = task.text;
      textWrap.appendChild(span);

      if (task.time) {
        const timeTag = document.createElement('span');
        timeTag.className = 'todo-time-tag';
        timeTag.textContent = `⏰ ${task.time}`;
        textWrap.appendChild(timeTag);
      }

      left.appendChild(check);
      left.appendChild(textWrap);

      const actions = document.createElement('div');
      actions.className = 'todo-actions';

      const gcalLink = document.createElement('a');
      gcalLink.className = 'btn-gcal';
      gcalLink.href = buildGoogleCalendarUrl(key, task);
      gcalLink.target = '_blank';
      gcalLink.rel = 'noopener';
      gcalLink.title = 'Simpan ke Google Calendar';
      gcalLink.textContent = '📅 GCal';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-todo-del';
      delBtn.setAttribute('aria-label', `Hapus tugas: ${task.text}`);
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        todosMap[key] = (todosMap[key] || []).filter((t) => t.id !== task.id);
        if (todosMap[key].length === 0) delete todosMap[key];
        saveTodosMap(todosMap);
        renderTodosForDay(selectedDay);
        renderCalendar();
      });

      actions.appendChild(gcalLink);
      actions.appendChild(delBtn);

      li.appendChild(left);
      li.appendChild(actions);
      todoListEl.appendChild(li);
    });
  }

  if (todoForm) {
    todoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = (todoInput?.value || '').trim();
      if (!text) return;
      const time = todoTimeInput?.value || '';
      const key = getDateKey(currentYear, currentMonth, selectedDay);

      if (!todosMap[key]) todosMap[key] = [];
      todosMap[key].push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        time,
        done: false,
        triggeredMinute: '',
      });
      saveTodosMap(todosMap);

      if (todoInput) todoInput.value = '';
      if (todoTimeInput) todoTimeInput.value = '';

      if (time && alarmEnabled && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }

      renderTodosForDay(selectedDay);
      renderCalendar();
    });
  }

  function checkScheduledAlarms() {
    if (!alarmEnabled) return;
    const nowCheck = new Date();
    const todayKey = getDateKey(nowCheck.getFullYear(), nowCheck.getMonth(), nowCheck.getDate());
    const hhmm = `${String(nowCheck.getHours()).padStart(2, '0')}:${String(nowCheck.getMinutes()).padStart(2, '0')}`;
    const todayItems = todosMap[todayKey] || [];
    let changed = false;

    todayItems.forEach((task) => {
      if (!task.done && task.time === hhmm && task.triggeredMinute !== `${todayKey} ${hhmm}`) {
        task.triggeredMinute = `${todayKey} ${hhmm}`;
        changed = true;
        triggerAlarm(`${task.text} (${task.time})`);
      }
    });

    if (changed) saveTodosMap(todosMap);
  }
  // To-Do & alarm dihapus 26 Des (Adee tidak memakai); fungsi tetap aman tanpa elemennya

  // Calendar rendering (Monday-first)
  const calendarGrid = document.getElementById('calendarGrid');
  const selectedDateHeading = document.getElementById('selectedDateHeading');
  const selectedDateBadge = document.getElementById('selectedDateBadge');
  const selectedDayNumber = document.getElementById('selectedDayNumber');
  const selectedDateFull = document.getElementById('selectedDateFull');
  const selectedDateNote = document.getElementById('selectedDateNote');
  const resetTodayBtn = document.getElementById('resetTodayBtn');
  const jumpTodayBtn = document.getElementById('jumpTodayBtn');
  const todayPillBtn = document.getElementById('todayPillBtn');

  function updateSelectedDatePanel(day) {
    const picked = new Date(currentYear, currentMonth, day);
    const isToday = day === todayDate;
    const isPast = day < todayDate;

    if (selectedDayNumber) selectedDayNumber.textContent = String(day).padStart(2, '0');
    if (selectedDateFull) selectedDateFull.textContent = fullDateFormatter.format(picked);

    if (isToday) {
      if (selectedDateHeading) selectedDateHeading.textContent = 'Tanggal Aktif Hari Ini';
      if (selectedDateBadge) {
        selectedDateBadge.textContent = 'Hari Ini · Aktif';
        selectedDateBadge.style.background = 'rgba(116, 220, 168, 0.16)';
        selectedDateBadge.style.color = 'var(--good)';
      }
      if (selectedDateNote) {
        selectedDateNote.textContent = 'Review harian aktif untuk seluruh cabang Region 4.';
      }
    } else if (isPast) {
      if (selectedDateHeading) selectedDateHeading.textContent = `Arsip Tanggal ${day}`;
      if (selectedDateBadge) {
        selectedDateBadge.textContent = 'Selesai';
        selectedDateBadge.style.background = 'rgba(140, 199, 255, 0.16)';
        selectedDateBadge.style.color = 'var(--info)';
      }
      if (selectedDateNote) {
        selectedDateNote.textContent = `Menampilkan penanda tanggal ${shortDateFormatter.format(picked)} pada bulan berjalan.`;
      }
    } else {
      if (selectedDateHeading) selectedDateHeading.textContent = `Jadwal Tanggal ${day}`;
      if (selectedDateBadge) {
        selectedDateBadge.textContent = 'Mendatang';
        selectedDateBadge.style.background = 'rgba(242, 194, 107, 0.16)';
        selectedDateBadge.style.color = 'var(--warn)';
      }
      if (selectedDateNote) {
        selectedDateNote.textContent = `Tanggal mendatang pada periode ${monthFormatter.format(now)}.`;
      }
    }

    showSelectedFocus(day);

    if (resetTodayBtn) {
      resetTodayBtn.classList.toggle('active', isToday);
    }
    window.__calPick = picked;
    document.dispatchEvent(new CustomEvent('cal:pick', { detail: picked }));
  }

  function renderCalendar() {
    if (!calendarGrid) return;
    calendarGrid.innerHTML = '';

    const firstDayJs = new Date(currentYear, currentMonth, 1).getDay();
    const leadingBlanks = (firstDayJs + 6) % 7;

    for (let i = 0; i < leadingBlanks; i++) {
      const blank = document.createElement('div');
      blank.className = 'cal-cell is-empty';
      blank.setAttribute('aria-hidden', 'true');
      calendarGrid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-cell';
      btn.textContent = String(day);
      btn.setAttribute('aria-label', `${day} ${monthFormatter.format(now)}`);

      if (day === todayDate) {
        btn.classList.add('is-today');
        btn.setAttribute('aria-current', 'date');
      }
      const dayKey = getDateKey(currentYear, currentMonth, day);
      const fcs = focusesFor(dayKey);
      if (fcs.length) {
        btn.classList.add('has-focus');
        btn.style.setProperty('--fc', fcs[0].color);
        btn.style.setProperty('--fb', focusBand(fcs));
        btn.setAttribute('aria-label', `${day} ${monthFormatter.format(now)}, fokus ${fcs.map((f) => f.label).join(', ')}`);
      }
      if (day === selectedDay) {
        btn.classList.add('is-selected');
      }
      btn.setAttribute('aria-pressed', day === selectedDay ? 'true' : 'false');

      btn.addEventListener('click', () => {
        selectedDay = day;
        renderCalendar();
        updateSelectedDatePanel(day);
        renderTodosForDay(day);
        // kartu AR ada di paling atas (skin 1 Jan): bawa layar ke sana setelah pilih tanggal
        document.getElementById('hari-ini')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      calendarGrid.appendChild(btn);
    }
  }

  function selectToday() {
    selectedDay = todayDate;
    renderCalendar();
    updateSelectedDatePanel(todayDate);
    renderTodosForDay(todayDate);
  }

  if (resetTodayBtn) resetTodayBtn.addEventListener('click', selectToday);
  if (jumpTodayBtn) {
    jumpTodayBtn.addEventListener('click', () => {
      selectToday();
      document.getElementById('kalender-aktif')?.scrollIntoView({ behavior: 'smooth' });
    });
  }
  if (todayPillBtn) {
    todayPillBtn.addEventListener('click', () => {
      selectToday();
      document.getElementById('kalender-aktif')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Fokus per rentang tanggal: provider (Indosat/XL/Telkomsel) atau fokus lain dengan nama & warna sendiri.
  // Daftar disimpan di browser ini (localStorage); selama belum pernah diubah di HP ini, daftar awal dari focus.json.
  const FOCUS_KEY = 'r4_focus_v1';
  const OP_COLORS = { Indosat: '#f5b800', XL: '#2f6fe4', Telkomsel: '#e0202f' };
  const CUSTOM_COLORS = ['#22c55e', '#a855f7', '#f97316', '#14b8a6', '#ec4899', '#84cc16'];
  const focusListEl = document.getElementById('focusList');
  // pop-up konfirmasi di halaman (bukan confirm() browser); Batal = pilihan bawaan
  const r4Confirm = (msg) => new Promise((done) => {
    const m = document.getElementById('focusDelModal');
    if (!m) { done(false); return; }
    const ok = document.getElementById('focusDelOk'), no = document.getElementById('focusDelCancel');
    document.getElementById('focusDelMsg').textContent = msg;
    m.hidden = false; requestAnimationFrame(() => m.classList.add('is-in')); no.focus();
    const end = (v) => {
      m.classList.remove('is-in'); setTimeout(() => { m.hidden = true; }, 200);
      ok.removeEventListener('click', yes); no.removeEventListener('click', cancel); m.removeEventListener('click', back); document.removeEventListener('keydown', key);
      done(v);
    };
    const yes = () => end(true), cancel = () => end(false), back = (e) => { if (e.target === m) end(false); }, key = (e) => { if (e.key === 'Escape') end(false); };
    ok.addEventListener('click', yes); no.addEventListener('click', cancel); m.addEventListener('click', back); document.addEventListener('keydown', key);
  });
  // + Tambahkan: buka/tutup isian dengan animasi halus, tombol × ikut muncul (kelas is-edit)
  (() => {
    const add = document.querySelector('.focus-add'), box = add && add.closest('.focus-box');
    if (!add) return;
    const form = add.querySelector('form'), sum = add.querySelector('summary');
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let anim = null;
    const set = (open) => {
      if (anim) anim.cancel();
      box.classList.toggle('is-edit', open);
      if (open) add.open = true;
      if (calm || !form.animate) { add.open = open; return; }
      const h = form.scrollHeight;
      anim = form.animate(open ? [{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }] : [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: 'ease' });
      anim.onfinish = () => { anim = null; if (!open) add.open = false; };
    };
    window.r4FocusAdd = (open) => { if (open !== box.classList.contains('is-edit')) set(open); };
    sum.addEventListener('click', (e) => { e.preventDefault(); set(!box.classList.contains('is-edit')); });
  })();
  const focusForm = document.getElementById('focusForm');
  const focusStart = document.getElementById('focusStart');
  const focusEnd = document.getElementById('focusEnd');
  const focusOp = document.getElementById('focusOp');
  const focusLabel = document.getElementById('focusLabel');
  const focusColor = document.getElementById('focusColor');
  const focusCustom = document.getElementById('focusCustom');
  const focusSave = document.getElementById('focusSave');
  const selectedFocus = document.getElementById('selectedFocus');
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
  // bentuk seragam: {start, end, op, label, color}; op 'Lainnya' = fokus bebas (label & warna diisi sendiri)
  const normFocus = (f) => {
    if (!f || !isDay(f.start) || !isDay(f.end)) return null;
    if (OP_COLORS[f.op]) return { start: f.start, end: f.end, op: f.op, label: f.op, color: OP_COLORS[f.op] };
    const label = String(f.label || '').trim().slice(0, 40);
    if (!label) return null;
    return { start: f.start, end: f.end, op: 'Lainnya', label, color: /^#[0-9a-f]{6}$/i.test(f.color) ? f.color : CUSTOM_COLORS[0] };
  };
  let focusRanges = null;
  try { focusRanges = JSON.parse(localStorage.getItem(FOCUS_KEY)); } catch { focusRanges = null; }
  const focusLocal = Array.isArray(focusRanges);
  focusRanges = focusLocal ? focusRanges.map(normFocus).filter(Boolean) : [];
  let focusEditIdx = -1;

  function focusesFor(key) {
    return focusRanges.filter((f) => key >= f.start && key <= f.end);
  }
  function focusBand(fcs) {  // garis bawah sel: satu warna per fokus, dibagi rata
    const n = fcs.length;
    return 'linear-gradient(90deg,' + fcs.map((f, i) => `${f.color} ${(i * 100) / n}% ${((i + 1) * 100) / n}%`).join(',') + ')';
  }
  function fmtKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return shortDateFormatter.format(new Date(y, m - 1, d));
  }
  function fmtRange(f) {  // "10–17 Des" bila bulan sama
    const [, m1, d1] = f.start.split('-').map(Number);
    const [, m2, d2] = f.end.split('-').map(Number);
    const bln = (k) => fmtKey(k).replace(/^\d+\s+/, '').replace(/\s+\d{4}$/, '');
    if (f.start === f.end) return `${d1} ${bln(f.start)}`;
    return m1 === m2 ? `${d1}–${d2} ${bln(f.end)}` : `${d1} ${bln(f.start)} – ${d2} ${bln(f.end)}`;
  }
  function showSelectedFocus(day) {
    if (!selectedFocus) return;
    const fcs = focusesFor(getDateKey(currentYear, currentMonth, day));
    selectedFocus.hidden = !fcs.length;
    selectedFocus.innerHTML = '';
    fcs.forEach((f) => {
      const t = document.createElement('span');
      t.className = 'focus-tag';
      t.style.setProperty('--fc', f.color);
      t.textContent = `Fokus: ${f.label} · ${fmtRange(f)}`;
      selectedFocus.appendChild(t);
    });
    if (focusEditIdx < 0 && focusStart) focusStart.value = focusEnd.value = getDateKey(currentYear, currentMonth, day);
  }
  function syncCustomFields() {
    if (focusCustom) focusCustom.hidden = focusOp.value !== 'Lainnya';
    if (focusLabel) focusLabel.required = focusOp.value === 'Lainnya';
  }
  function resetFocusForm() {
    focusEditIdx = -1;
    const k = getDateKey(currentYear, currentMonth, selectedDay);
    if (focusStart) focusStart.value = k;
    if (focusEnd) focusEnd.value = k;
    if (focusLabel) focusLabel.value = '';
    if (focusColor) focusColor.value = CUSTOM_COLORS[focusRanges.filter((f) => f.op === 'Lainnya').length % CUSTOM_COLORS.length];
    if (focusSave) focusSave.textContent = '+ Simpan';
    syncCustomFields();
  }
  function renderFocusList() {
    if (!focusListEl) return;
    focusListEl.innerHTML = '';
    if (!focusRanges.length) {
      const li = document.createElement('li');
      li.className = 'todo-empty';
      li.textContent = 'Belum ada fokus. Pilih tanggal dan fokus, lalu Simpan.';
      focusListEl.appendChild(li);
      return;
    }
    focusRanges.map((f, i) => [f, i]).sort((x, y) => x[0].start.localeCompare(y[0].start)).forEach(([f, i]) => {
      const li = document.createElement('li');
      li.className = 'focus-item' + (i === focusEditIdx ? ' is-editing' : '');
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'focus-pick';
      pick.title = 'Ketuk untuk ubah';
      const dot = document.createElement('i');
      dot.className = 'leg-dot';
      dot.style.background = f.color;
      const txt = document.createElement('span');
      txt.textContent = fmtRange(f);
      const lb = document.createElement('b');
      lb.textContent = f.label;
      pick.append(dot, txt, lb);
      pick.addEventListener('click', () => {
        focusEditIdx = i;
        focusStart.value = f.start;
        focusEnd.value = f.end;
        focusOp.value = f.op;
        if (f.op === 'Lainnya') { focusLabel.value = f.label; focusColor.value = f.color; }
        syncCustomFields();
        focusSave.textContent = 'Ubah';
        if (window.r4FocusAdd) window.r4FocusAdd(true);  // ubah fokus = buka isian
        renderFocusList();
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'focus-del';
      del.setAttribute('aria-label', `Hapus fokus ${f.label}`);
      del.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      del.addEventListener('click', () => {
        // tidak ada yang terhapus kecuali tombol Hapus di pop-up diketuk
        r4Confirm(`Fokus ${f.label} ${fmtRange(f)} akan dihapus dari kalender.`).then((ok) => {
          if (!ok) return;
          focusRanges.splice(i, 1);
          saveFocus();
        });
      });
      li.append(pick, del);
      focusListEl.appendChild(li);
    });
  }
  function refreshFocus() {
    renderFocusList();
    renderCalendar();
    showSelectedFocus(selectedDay);
  }
  // Sinkron antar perangkat (Adee 28 Des): daftar fokus disimpan di Google Sheet "Fokus Kalender R4" lewat Apps Script.
  // Alamat skrip ada di sync/data/sync.json (terkunci); kalau kosong atau gagal, tetap pakai simpanan perangkat ini.
  const syncHint = document.getElementById('focusSyncHint');
  let syncUrl = '';
  const setHint = (t) => { if (syncHint) syncHint.textContent = t; };
  const takeRemote = (j) => {
    if (!j || !j.ok || !Array.isArray(j.list)) throw new Error('bad');
    focusRanges = j.list.map(normFocus).filter(Boolean);
    localStorage.setItem(FOCUS_KEY, JSON.stringify(focusRanges));
    setHint('Tersinkron');
    resetFocusForm();
    refreshFocus();
  };
  const pushRemote = () => {
    if (!syncUrl) return;
    setHint('Menyinkronkan…');
    // text/plain supaya tidak ada preflight CORS ke Apps Script
    fetch(syncUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ list: focusRanges }) })
      .then((r) => r.json()).then(takeRemote)
      .catch(() => setHint('Belum tersinkron, tersimpan di perangkat ini'));
  };
  fetch('sync/data/sync.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).then((c) => {
    syncUrl = c && /^https:\/\/script\.google\.com\//.test(c.url) ? c.url : '';
    if (!syncUrl) return;
    setHint('Menyinkronkan…');
    return fetch(syncUrl, { cache: 'no-store' }).then((r) => r.json()).then(takeRemote);
  }).catch(() => { if (syncUrl) setHint('Belum tersinkron, tersimpan di perangkat ini'); });
  function saveFocus() {
    localStorage.setItem(FOCUS_KEY, JSON.stringify(focusRanges));
    resetFocusForm();
    refreshFocus();
    pushRemote();
  }
  if (focusOp) focusOp.addEventListener('change', syncCustomFields);
  if (focusForm) {
    focusForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let a = focusStart.value, b = focusEnd.value;
      if (a > b) [a, b] = [b, a];
      const f = normFocus({ start: a, end: b, op: focusOp.value, label: focusLabel?.value, color: focusColor?.value });
      if (!f) return;
      if (focusEditIdx >= 0) focusRanges[focusEditIdx] = f; else focusRanges.push(f);
      saveFocus();
    });
  }
  resetFocusForm();
  if (!focusLocal) {
    fetch('focus.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => {
        if (!Array.isArray(j) || localStorage.getItem(FOCUS_KEY) || syncUrl) return;
        focusRanges = j.map(normFocus).filter(Boolean);
        refreshFocus();
      })
      .catch(() => {});
  }

  // Capture HD kalender fokus bulan ini: digambar langsung ke canvas (tema gelap), lalu Bagikan (WhatsApp) atau unduh PNG.
  function drawFocusCalendar() {
    const S = 3, W = 420, PAD = 18, GAP = 5, CW = (W - 2 * PAD - 6 * GAP) / 7, CH = 40;
    const font = getComputedStyle(document.body).fontFamily;
    const monthStart = getDateKey(currentYear, currentMonth, 1), monthEnd = getDateKey(currentYear, currentMonth, daysInMonth);
    const list = focusRanges.filter((f) => f.end >= monthStart && f.start <= monthEnd).sort((x, y) => x.start.localeCompare(y.start));
    const lead = (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7;
    const rows = Math.ceil((lead + daysInMonth) / 7);
    const gridTop = 92, listTop = gridTop + rows * (CH + GAP) + 14;
    const H = listTop + Math.max(1, list.length) * 26 + 34;
    const cv = document.createElement('canvas');
    cv.width = W * S; cv.height = H * S;
    const c = cv.getContext('2d');
    c.scale(S, S);
    const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
    c.fillStyle = '#111827'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ff8c42'; c.font = `700 11px ${font}`; c.textBaseline = 'alphabetic';
    c.fillText('FOKUS KITA BULAN INI', PAD, 30);
    c.fillStyle = '#f8fafc'; c.font = `700 20px ${font}`;
    c.fillText(monthFormatter.format(now), PAD, 56);
    c.fillStyle = '#94a3b8'; c.font = `600 11px ${font}`; c.textAlign = 'center';
    ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].forEach((d, i) => c.fillText(d, PAD + i * (CW + GAP) + CW / 2, 82));
    for (let day = 1; day <= daysInMonth; day++) {
      const pos = lead + day - 1, x = PAD + (pos % 7) * (CW + GAP), y = gridTop + Math.floor(pos / 7) * (CH + GAP);
      const fcs = focusesFor(getDateKey(currentYear, currentMonth, day));
      rr(x, y, CW, CH, 9); c.fillStyle = '#1e2636'; c.fill();
      if (fcs.length) {
        c.save(); c.globalAlpha = 0.28; c.fillStyle = fcs[0].color; c.fill(); c.restore();
        c.save(); rr(x, y, CW, CH, 9); c.clip();
        fcs.forEach((f, i) => { c.fillStyle = f.color; c.fillRect(x + (i * CW) / fcs.length, y + CH - 5, CW / fcs.length + 0.5, 5); });
        c.restore();
      }
      // hari ini ditandai di capture: cincin putih + label kecil (Adee 28 Des)
      const isT = day === todayDate;
      if (isT) { rr(x + 1, y + 1, CW - 2, CH - 2, 8); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke(); }
      c.fillStyle = '#f1f5f9'; c.font = `${isT ? 800 : 600} 13px ${font}`;
      c.fillText(String(day), x + CW / 2, y + CH / 2 + (isT ? 7 : 4));
      if (isT) { c.fillStyle = '#ffffff'; c.font = `800 7.5px ${font}`; c.fillText('HARI INI', x + CW / 2, y + 12); }
    }
    c.textAlign = 'left';
    if (!list.length) { c.fillStyle = '#94a3b8'; c.font = `500 12px ${font}`; c.fillText('Belum ada fokus bulan ini.', PAD, listTop + 16); }
    list.forEach((f, i) => {
      const y = listTop + i * 26;
      c.fillStyle = f.color; c.beginPath(); c.arc(PAD + 5, y + 12, 5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#cbd5e1'; c.font = `600 12.5px ${font}`; c.fillText(fmtRange(f), PAD + 18, y + 16);
      c.fillStyle = '#f8fafc'; c.font = `700 12.5px ${font}`; c.fillText(f.label, PAD + 130, y + 16, W - PAD - 130 - PAD);
    });
    c.fillStyle = '#64748b'; c.font = `500 10px ${font}`;
    c.fillText('Sales Review R4', PAD, H - 14);
    return cv;
  }
  const focusCaptureBtn = document.getElementById('focusCaptureBtn');
  const capModal = document.getElementById('focusCapModal');
  const capImg = document.getElementById('focusCapImg');
  let capFile = null, capTitle = '';
  // pratinjau Capture HD bersama (kalender fokus & kartu AR harian): Bagikan / Salin / Simpan PNG
  // satu atau beberapa gambar sekaligus (Adee 27 Des: harian + MTD dalam sekali capture)
  // item: { canvas, name, title, label }; label dipakai di tombol Salin per gambar
  let capItems = [];
  const capCopyBtn = document.getElementById('focusCapCopy');
  const canCopy = () => !!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
  const copyOne = async (btn, file, label) => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
      btn.textContent = 'Tersalin ✓';
    } catch (e) { btn.textContent = 'Gagal salin'; }
    setTimeout(() => { btn.textContent = label; }, 2000);
  };
  window.r4ShowCapture = (canvas, name, title) => {
    if (!capModal) return;
    const list = Array.isArray(canvas) ? canvas : [{ canvas, name, title }];
    Promise.all(list.map((it) => new Promise((res) => it.canvas.toBlob((b) => res(b && { ...it, file: new File([b], it.name, { type: 'image/png' }), url: URL.createObjectURL(b) }), 'image/png'))))
      .then((done) => {
        done = done.filter(Boolean);
        if (!done.length) return;
        capItems.forEach((it) => URL.revokeObjectURL(it.url));
        capItems = done;
        capFile = done[0].file; capTitle = done[0].title;
        capImg.src = done[0].url;
        capModal.querySelectorAll('.cap-extra').forEach((el) => el.remove());
        done.slice(1).forEach((it) => {
          const im = document.createElement('img'); im.className = 'cap-extra'; im.src = it.url; im.alt = it.title;
          capModal.querySelector('.cap-actions').before(im);
        });
        document.getElementById('focusCapShare').hidden = !(navigator.canShare && navigator.canShare({ files: done.map((it) => it.file) }));
        // Salin: clipboard hanya muat satu gambar, jadi satu tombol per gambar
        capCopyBtn.hidden = !canCopy();
        capCopyBtn.textContent = done.length > 1 ? 'Salin ' + (done[0].label || '1') : 'Salin';
        done.slice(1).forEach((it, i) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'btn-mini-pill cap-extra';
          b.hidden = !canCopy(); b.textContent = 'Salin ' + (it.label || i + 2);
          b.addEventListener('click', () => copyOne(b, it.file, b.textContent));
          capCopyBtn.after(b);
        });
        capModal.hidden = false;
      });
  };
  if (capModal) {
    if (focusCaptureBtn) {
      focusCaptureBtn.addEventListener('click', () => {
        window.r4ShowCapture(drawFocusCalendar(), 'fokus-' + monthFormatter.format(now).toLowerCase().replace(/\s+/g, '-') + '.png', 'Fokus ' + monthFormatter.format(now));
      });
    }
    document.getElementById('focusCapShare').addEventListener('click', () => {
      navigator.share({ files: capItems.map((it) => it.file), title: capTitle }).catch(() => {});
    });
    capCopyBtn.addEventListener('click', () => copyOne(capCopyBtn, capFile, capCopyBtn.textContent));
    document.getElementById('focusCapSave').addEventListener('click', () => {
      capItems.forEach((it, i) => setTimeout(() => {
        const a = document.createElement('a');
        a.href = it.url;
        a.download = it.file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, i * 400));
    });
    const closeCap = () => { capModal.hidden = true; };
    document.getElementById('focusCapClose').addEventListener('click', closeCap);
    capModal.addEventListener('click', (e) => { if (e.target === capModal) closeCap(); });
  }

  renderCalendar();
  updateSelectedDatePanel(selectedDay);
  renderTodosForDay(selectedDay);
  renderFocusList();

  // Filter & Search for Dashboard Cards
  const filterTabs = document.querySelectorAll('.filter-tab');
  const dashCards = document.querySelectorAll('.dash-card');
  const searchInput = document.getElementById('searchInput');
  const emptyState = document.getElementById('emptyState');

  let activeFilter = 'all';
  let searchQuery = '';

  function applyFilters() {
    let visibleCount = 0;
    dashCards.forEach((card) => {
      const cat = card.getAttribute('data-category') || '';
      const keywords = (card.getAttribute('data-keywords') || '').toLowerCase();
      const text = card.textContent.toLowerCase();

      const matchesCategory = activeFilter === 'all' || cat === activeFilter;
      const matchesSearch =
        !searchQuery || keywords.includes(searchQuery) || text.includes(searchQuery);

      const show = matchesCategory && matchesSearch;
      card.classList.toggle('is-hidden', !show);
      if (show) visibleCount++;
    });

    if (emptyState) {
      emptyState.hidden = visibleCount > 0;
    }
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      filterTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeFilter = tab.getAttribute('data-filter') || 'all';
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      applyFilters();
    });
  }

  // Sidebar & Mobile Tabbar active highlight + breadcrumb sync
  const navItems = document.querySelectorAll('.snav__item');
  const tabItems = document.querySelectorAll('.tabbar__item');
  const crumbCurrent = document.getElementById('crumbCurrent');

  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      navItems.forEach((n) => n.classList.remove('active'));
      item.classList.add('active');
      const label = item.querySelector('.snav__text')?.textContent?.trim();
      if (crumbCurrent && label) crumbCurrent.textContent = label;
    });
  });

  tabItems.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabItems.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });

  // Sorvo-style Choreographed GSAP Motion System
  function initSorvoMotion() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof window.gsap === 'undefined') return;

    const gsap = window.gsap;

    // 1. Character-split H1 entrance (Sorvo `ao`) — wrap words so words never break mid-word
    if (greetingTitle) {
      const raw = greetingTitle.textContent || '';
      greetingTitle.textContent = '';
      const frag = document.createDocumentFragment();
      const words = raw.split(' ');
      words.forEach((word, wIdx) => {
        const wordSpan = document.createElement('span');
        wordSpan.className = 'word';
        Array.from(word).forEach((ch) => {
          const span = document.createElement('span');
          span.className = 'ch';
          span.textContent = ch;
          wordSpan.appendChild(span);
        });
        frag.appendChild(wordSpan);
        if (wIdx < words.length - 1) {
          frag.appendChild(document.createTextNode(' '));
        }
      });
      greetingTitle.appendChild(frag);

      gsap.from(greetingTitle.querySelectorAll('.ch'), {
        yPercent: 115,
        rotation: 6,
        opacity: 0,
        duration: 0.85,
        ease: 'power4.out',
        stagger: 0.02,
        clearProps: 'transform,opacity',
      });
    }

    // 2. KPI tilt-clip entrance (Sorvo `uo`) + count-up
    const kpiCards = document.querySelectorAll('.kpi');
    if (kpiCards.length) {
      gsap.from(kpiCards, {
        y: 34,
        scale: 0.95,
        opacity: 0,
        duration: 0.85,
        ease: 'back.out(1.4)',
        stagger: 0.07,
        clearProps: 'transform,opacity',
      });

      document.querySelectorAll('.kpi__val[data-count]').forEach((el) => {
        const target = Number(el.getAttribute('data-count') || '0');
        const counter = { val: 0 };
        gsap.to(counter, {
          val: target,
          duration: 1.1,
          ease: 'power3.out',
          onUpdate: () => {
            el.textContent = String(Math.round(counter.val));
          },
        });
      });
    }

    // 3. Iris clip-path card reveal (Sorvo `so`)
    const revealCards = document.querySelectorAll('[data-reveal]');
    if (revealCards.length) {
      gsap.from(revealCards, {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.08,
        clearProps: 'transform,opacity',
      });
    }

    // 4. Staggered dashboard cards entrance
    if (dashCards.length) {
      gsap.from(dashCards, {
        y: 22,
        scale: 0.97,
        opacity: 0,
        duration: 0.72,
        ease: 'power3.out',
        stagger: 0.06,
        delay: 0.16,
        clearProps: 'transform,opacity',
      });
    }

    // 5. Hover lift (`[data-lift]`)
    document.querySelectorAll('[data-lift]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        gsap.to(el, { y: -4, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
      });
      el.addEventListener('mouseleave', () => {
        gsap.to(el, { y: 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
      });
    });

    // 6. Magnetic pointer attraction (`.magnetic`)
    document.querySelectorAll('.magnetic').forEach((btn) => {
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.24;
        xTo(dx);
        yTo(dy);
      });
      btn.addEventListener('mouseleave', () => {
        xTo(0);
        yTo(0);
      });
    });
  }

  if (document.getElementById('bootLoader')) document.addEventListener('boot:done', initSorvoMotion, { once: true });
  else initSorvoMotion();

  // Tanggal data terakhir per dashboard ("Data s/d ...")
  (function dataAsOf() {
    const BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    const fmt = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? (+m[3]) + ' ' + BLN[+m[2] - 1] : ''; };
    const lastCsvDate = (txt, col) => {
      const lines = txt.trim().split(/\r?\n/);
      for (let i = lines.length - 1; i > 0; i--) { const v = (lines[i].split(',')[col] || '').trim(); if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v; }
      return '';
    };
    const get = async (url, kind) => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return kind === 'json' ? r.json() : r.text(); };
    const SRC = {
      'racing-apple': () => get('racing-apple/data/daily.csv').then((t) => lastCsvDate(t, 0)),
      'google-review': () => get('google-review/data/trx.csv').then((t) => lastCsvDate(t, 0)),
      'operator': () => get('operator/data/info.json', 'json').then((j) => ((j.rows || j)[0] || {}).cutoff),
      'bolttech': () => get('bolttech/data/info.json', 'json').then((j) => ((j.rows || j)[0] || {}).cutoff),
      'financing': () => get('financing/datasets.json', 'json').then((j) => j.cutoff),  // trx.csv is sorted by site, so its last line is not the newest date
      'learning': () => get('learning/data/learning.json', 'json').then((j) => (j.updated || '').slice(0, 10)),
      'aksesoris': () => get('acc/data/acc.json', 'json').then((j) => (j.rows || []).map((r) => r.date).sort().pop()),
    };
    const today = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);
    Object.keys(SRC).forEach((k) => {
      const el = document.querySelector('[data-asof="' + k + '"]');
      if (!el) return;
      SRC[k]().then((iso) => {
        const s = fmt(iso);
        if (!s) return;
        el.textContent = (k === 'learning' ? 'Update ' : 'Data s/d ') + s;
        const lag = (Date.parse(today) - Date.parse(iso)) / 864e5;
        if (lag > 2 && k !== 'learning') el.classList.add('old');  // quiz bulanan, tidak update harian
      }).catch(() => {});
    });
  })();

  // Angka TSH Ade per kartu dashboard (dibaca dari file data yang sama dengan dashboard-nya)
  (function dashKpi() {
    const TSH = 'Ade', RA_TSH = 'Ade Fajri';
    const pct = (v) => (v == null || !isFinite(v) ? '–' : (v * 100).toFixed(1).replace('.', ',') + '%');
    const get = (u, json) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return json ? r.json() : r.text(); });
    const rowsOf = (j) => (Array.isArray(j) ? j : (j && j.rows) || []);
    const cells = (l) => { const o = []; l.replace(/(?:^|,)(?:"([^"]*)"|([^,]*))/g, (_, q, p) => { o.push(q ?? p); return ''; }); return o; };  // kolom ber-kutip (mis. "Nama, Se") tidak menggeser kolom lain
    const csv = (txt) => { const L = txt.trim().split(/\r?\n/), h = cells(L[0]); return L.slice(1).map((l) => { const v = cells(l), o = {}; h.forEach((k, i) => { o[k] = v[i]; }); return o; }); };
    const SRC = {
      'bolttech': () => get('bolttech/data/tsh.json', 1).then((j) => {
        const r = rowsOf(j).find((x) => x.tsh === TSH && x.level === 'tsh');
        return r && `Est ${pct(r.est_pct)} · AR ${pct(r.ar)}`;
      }),
      'operator': () => get('operator/data/tsh.json', 1).then((j) => {
        const r = rowsOf(j).find((x) => x.tsh === TSH && x.operator === 'SEMUA');
        return r && `MTD ${pct(r.ach)} · Est ${pct(r.est_pct)}`;
      }),
      'racing-apple': () => get('racing-apple/data/stores.csv').then((t) => {
        // Rank TSH nasional, sama dengan tab TSH di Leaderboard dashboard Racing: urut Est. % (sales / target), TSH vacant/tbd/kosong tidak ikut
        const key = (x) => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
        const rs = csv(t).filter((r) => key(r.tsh) && !/^(vacant|tbd|kosong)$/.test(key(r.tsh)));
        const days = rs.length ? Object.keys(rs[0]).filter((k) => /^sales_d\d+$/.test(k)).length : 0;
        if (!days) return '';
        const g = new Map();
        rs.forEach((r) => { const k = key(r.tsh), a = g.get(k) || { k, t: 0, s: 0, s1: 0 }; a.t += +r.target_13wk || 0; a.s += +r.sales || 0; a.s1 += (+r.sales || 0) - (+r['sales_d' + days] || 0); g.set(k, a); });
        const all = [...g.values()], rankOf = (f) => all.slice().sort((a, b) => (b.t ? b[f] / b.t : -1) - (a.t ? a[f] / a.t : -1)).findIndex((x) => x.k === key(RA_TSH)) + 1;
        const now = rankOf('s'), prev = days > 1 ? rankOf('s1') : 0;
        if (!now) return '';
        const d = prev ? prev - now : 0;
        return `Rank #${now}/${all.length}` + (!prev ? '' : d > 0 ? ` ▲ ${d} vs kemarin` : d < 0 ? ` ▼ ${-d} vs kemarin` : ` · tetap vs kemarin`);  // panah seperti kartu Financing
      }),
      // Highlight kemarin, dihitung tiap update harian oleh tools/kpi.py (CSV Financing terlalu besar untuk dibaca di HP)
      'aksesoris': () => get('acc/data/acc.json', 1).then((j) => {
        // MTD bulan data terakhir, 11 store Ade (acc.json sudah khusus coverage Ade); rumus sama dengan dashboard Aksesoris
        const rs = rowsOf(j), m = (rs.map((r) => r.date).sort().pop() || '').slice(0, 7), t = { q: 0, d: 0, v: 0, o: 0 };
        rs.filter((r) => r.date.startsWith(m)).forEach((r) => { t.q += r.acc_q || 0; t.d += r.dev || 0; t.v += r.acc_v || 0; t.o += r.omset || 0; });
        return t.d ? `AR Acc ${(t.q / t.d * 100).toFixed(0)}% · SOB% ${pct(t.o ? t.v / t.o : null)}` : '';
      }),
      'financing': () => get('financing/data/kpi.json', 1).then((j) => (j.lines || []).join('\n')),
      'learning': () => get('learning/data/learning.json', 1).then((j) => {
        const L = (j.people || []).filter((p) => p.tsh === RA_TSH), ok = L.filter((p) => p.st === 'P').length;
        return L.length ? `Lulus quiz ${ok}/${L.length} (${pct(ok / L.length)})` : '';
      }),
      'google-review': () => Promise.all([get('google-review/data/trx.csv'), get('google-review/data/newreviews.csv')]).then(([a, b]) => {
        const tx = csv(a), m = tx.map((r) => r.date).sort().pop().slice(0, 7);
        const trx = tx.filter((r) => r.date.startsWith(m)).reduce((s, r) => s + (+r.trx || 0), 0);
        const rev = csv(b).filter((r) => (r.date || '').startsWith(m)).length;
        return trx ? `AR% bulan ini ${pct(rev / trx)}` : '';
      }),
    };
    Object.keys(SRC).forEach((k) => {
      const el = document.querySelector('[data-kpi="' + k + '"]');
      if (el) SRC[k]().then((s) => { if (s) el.textContent = TSH + ' · ' + s; }).catch(() => {});
    });
  })();
})();
