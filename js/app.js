/*
 * MathStars — Application core
 * Screens: profiles → home (lesson map) → play → result
 *         → parent gate (PIN) → parent dashboard
 */
(function () {
  'use strict';

  // ---------- utilities ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&', '<': '<', '>': '>', '"': '"', "'": '&#39;' }[c];
    });
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  const AVATARS = ['🦊', '🐼', '🦁', '🐸', '🦄', '🐰', '🐯', '🐨', '🐧', '🦉', '🐝', '🐢'];
  const SKILL_LABELS = {
    'counting': 'Counting',
    'add-to-5': 'Adding to 5',
    'add-to-10': 'Adding to 10',
    'number-bonds': 'Number bonds to 10'
  };
  const PRAISE = [
    'Wow! You did a great job!',
    'Amazing! You did it!',
    'Super star! You are so smart!',
    'Brilliant! High five!',
    'Well done! You are a maths ninja!',
    'Fantastic! I knew you could do it!'
  ];
  const TRY_AGAIN_PHRASES = [
    'Oops! Not quite — let\'s try again!',
    'Hmm… almost! Have another go!',
    'Not yet, but you\'re getting closer!'
  ];

  // Collectible monster rewards (AdaptedMind-style)
  const MONSTERS = [
    { id: 'chirpy', emoji: '🐣', name: 'Chirpy', how: "Finish \"Let's Count!\"" },
    { id: 'tilly', emoji: '🦖', name: 'Tilly the T-Rex', how: 'Finish "Adding to 5"' },
    { id: 'ollie', emoji: '🐙', name: 'Ollie the Octopus', how: 'Finish "Adding to 10"' },
    { id: 'sparky', emoji: '🐲', name: 'Sparky the Dragon', how: 'Finish "Make 10!"' },
    { id: 'bop', emoji: '🤖', name: 'Bop the Robot', how: 'Get 3 stars on any lesson' },
    { id: 'zog', emoji: '👽', name: 'Zog the Alien', how: 'Earn 200 XP' }
  ];
  const LESSON_MONSTERS = { 'count-to-10': 'chirpy', 'add-to-5': 'tilly', 'add-to-10': 'ollie', 'bonds-to-10': 'sparky' };

  // ---------- state ----------
  const S = {
    data: null,
    profile: null,          // active child profile
    session: null,          // active lesson session
    newAvatar: AVATARS[0],
    pendingName: '',
    pinBuffer: '',
    pinSetFirst: '',
    pinMode: 'enter',       // 'enter' | 'setup'
    parentUnlocked: false,
    parentChildId: null,
    screen: 'profiles'      // current screen name (for safe re-renders)
  };

  function persist() { Storage.save(S.data); }
  function activeProfile() {
    if (!S.data.activeProfileId) return null;
    return S.data.profiles.find(function (p) { return p.id === S.data.activeProfileId; }) || null;
  }
  function lessonIdx(id) {
    return CURRICULUM.lessons.findIndex(function (l) { return l.id === id; });
  }
  function isUnlocked(profile, idx) {
    if (idx === 0) return true;
    const prev = CURRICULUM.lessons[idx - 1];
    return !!(profile && profile.lessons && profile.lessons[prev.id]);
  }
  function totalStars(profile) {
    return Object.keys(profile.lessons).reduce(function (sum, k) { return sum + (profile.lessons[k].stars || 0); }, 0);
  }
  function ownedMonsters(profile) {
    return (profile.collection || []);
  }
  // Award any newly-earned monsters; returns the monsters gained this call.
  function grantMonsters(profile, lessonId, stars) {
    const owned = new Set(ownedMonsters(profile));
    const gained = [];
    function grant(id) {
      if (id && !owned.has(id)) {
        owned.add(id);
        gained.push(MONSTERS.find(function (m) { return m.id === id; }));
      }
    }
    grant(LESSON_MONSTERS[lessonId]);
    if (stars === 3) grant('bop');
    if (profile.xp >= 200) grant('zog');
    if (gained.length) {
      profile.collection = Array.from(owned);
      persist();
    }
    return gained;
  }

  // ---------- shell / header ----------
  function headerHTML() {
    const p = S.profile;
    let me = '<div class="me"></div>';
    if (p) {
      me = '<div class="me"><span class="avatar">' + esc(p.avatar) + '</span>' +
        '<span>' + esc(p.name) + '</span>' +
        '<span class="badge">⭐ ' + totalStars(p) + '</span>' +
        '<span class="badge">XP ' + p.xp + '</span></div>';
    }
    return '<div class="topbar">' + me +
      '<div class="spacer"></div>' +
      (p ? '<button class="btn ghost small" data-act="home">🏠 Home</button>' : '') +
      (p ? '<button class="btn ghost small" data-act="collection">🐲 Monsters</button>' : '') +
      (p ? '<button class="btn ghost small" data-act="switchProfile">👤 Switch</button>' : '') +
      '<button class="btn ghost small" data-act="toggleMute">' + (Speech2.isMuted() ? '🔇' : '🔊') + '</button>' +
      '<button class="btn secondary small" data-act="parentGate">🔒 Grown-ups</button>' +
      '</div>';
  }

  function render(html, withHeader) {
    document.getElementById('app').innerHTML = (withHeader !== false ? headerHTML() : '') + html;
    window.scrollTo(0, 0);
  }

  // ---------- Screen: Profile picker ----------
  function showProfiles() {
    S.screen = 'profiles';
    const profiles = S.data.profiles;
    let cards = profiles.map(function (p) {
      return '<div class="profile-card" data-act="pickProfile" data-id="' + p.id + '">' +
        '<span class="avatar">' + esc(p.avatar) + '</span>' +
        '<div class="name">' + esc(p.name) + '</div></div>';
    }).join('');
    if (!cards) cards = '<p style="text-align:center;color:#7a6fae">No learners yet — add one below!</p>';

    const picker = AVATARS.map(function (a) {
      return '<button data-act="pickAvatar" data-avatar="' + a + '" class="' + (a === S.newAvatar ? 'sel' : '') + '">' + a + '</button>';
    }).join('');

    render(
      '<div class="hero"><h1>🌟 MathStars</h1><p>Year 1 Maths · Addition — who is playing today?</p></div>' +
      '<div class="card"><h2>Choose your profile</h2><div class="profile-grid">' + cards + '</div></div>' +
      '<div class="card"><h2>➕ New learner</h2>' +
      '<label for="cname">Child\'s name</label>' +
      '<input type="text" id="cname" maxlength="20" placeholder="e.g. Maya" value="' + esc(S.pendingName) + '" />' +
      '<label>Pick an avatar</label><div class="avatar-picker">' + picker + '</div>' +
      '<button class="btn" data-act="createProfile">Create profile</button></div>' +
      '<div class="footer-note">MathStars MVP — UK KS1 Year 1 Addition</div>',
      false // no header on profile screen (but keep Grown-ups accessible)
    );
    // still give grown-ups a way in:
    const app = document.getElementById('app');
    app.innerHTML = '<div class="topbar"><div class="spacer"></div>' +
      '<button class="btn ghost small" data-act="toggleMute">' + (Speech2.isMuted() ? '🔇' : '🔊') + '</button>' +
      '<button class="btn secondary small" data-act="parentGate">🔒 Grown-ups</button></div>' + app.innerHTML;
  }

  // ---------- Screen: Home / lesson map ----------
  function showHome() {
    S.screen = 'home';
    const p = S.profile;
    const cards = CURRICULUM.lessons.map(function (l, idx) {
      const unlocked = isUnlocked(p, idx);
      const done = p.lessons[l.id];
      const stars = done ? done.stars : 0;
      const starStr = '★★★'.split('').map(function (s, i) { return i < stars ? '★' : '<span style="opacity:.25">★</span>'; }).join('');
      if (unlocked) {
        return '<div class="lesson-card" data-act="startLesson" data-id="' + l.id + '">' +
          '<div class="icon">' + l.icon + '</div><h3>' + esc(l.title) + '</h3>' +
          '<div class="meta">Lesson ' + (idx + 1) + ' · ' + l.questions.length + ' questions</div>' +
          (done ? '<div class="stars">' + starStr + '</div>' : '<div class="meta">Tap to play!</div>') + '</div>';
      }
      return '<div class="lesson-card locked">' +
        '<span class="lock">🔒</span><div class="icon">' + l.icon + '</div><h3>' + esc(l.title) + '</h3>' +
        '<div class="meta">Finish the previous lesson to unlock!</div></div>';
    }).join('');
    const count = ownedMonsters(p).length;
    const strip = '<div class="collection-strip" data-act="collection"><span class="mini">🐲</span>' +
      '<div><strong>My Monsters</strong><div class="meta">' + count + ' of ' + MONSTERS.length + ' collected — tap to see them!</div></div></div>';
    render('<div class="hero"><h1>' + esc(CURRICULUM.topic) + ' ✨</h1><p>' + esc(CURRICULUM.subject) + ' · ' + esc(CURRICULUM.year) + '</p></div>' +
      '<div class="lesson-grid">' + cards + '</div>' + strip);
  }

  // ---------- Screen: Monster collection ----------
  function showCollection() {
    S.screen = 'collection';
    const p = S.profile;
    const owned = new Set(ownedMonsters(p));
    const cards = MONSTERS.map(function (m) {
      const has = owned.has(m.id);
      return '<div class="monster-card ' + (has ? 'owned' : 'locked') + '">' +
        '<span class="m">' + m.emoji + '</span>' +
        '<div class="n">' + (has ? esc(m.name) : '???') + '</div>' +
        '<div class="how">' + (has ? 'Collected! ✓' : esc(m.how)) + '</div></div>';
    }).join('');
    render('<div class="hero"><h1>🐲 My Monsters</h1><p>' + owned.size + ' of ' + MONSTERS.length + ' collected!</p></div>' +
      '<div class="monster-grid">' + cards + '</div>');
  }

  // ---------- Screen: Question play ----------
  function startLesson(id) {
    const lesson = CURRICULUM.lessons.find(function (l) { return l.id === id; });
    if (!lesson) return;
    S.session = {
      lesson: lesson,
      idx: 0,
      options: null,
      solved: false,
      earnedXp: 0,
      results: [],           // {firstTry:boolean} per question
      logEntry: null
    };
    newQuestion();
  }

  function newQuestion() {
    const sess = S.session;
    const q = sess.lesson.questions[sess.idx];
    sess.options = shuffle(q.options);
    sess.solved = false;
    sess.hintIdx = 0;
    sess.wrongVals = [];
    sess.logEntry = { ts: Date.now(), lessonId: sess.lesson.id, qId: q.id, skill: q.skill, firstTry: true, attempts: 0, hintsUsed: 0 };
    renderQuestion();
    window.setTimeout(function () { Speech2.speak(q.instruction); }, 200);
  }

  function visualsHTML(q) {
    function group(g, offset) {
      let emos = '';
      for (let i = 0; i < g.n; i++) {
        emos += '<span class="emo" style="animation-delay:' + ((offset + i) * 60) + 'ms">' + g.emoji + '</span>';
      }
      return '<div class="emo-group">' + emos + '</div>';
    }
    if (q.type === 'count') return group(q.groups[0], 0);
    if (q.type === 'add') return group(q.groups[0], 0) + '<span class="op-symbol">+</span>' + group(q.groups[1], q.groups[0].n);
    // bond
    return group(q.groups[0], 0) + '<span class="op-symbol">+</span>' +
      '<div class="missing-tile">?</div>' +
      '<span class="equals-label">= ' + q.total + '</span>';
  }

  function renderQuestion() {
    S.screen = 'play';
    const sess = S.session;
    const q = sess.lesson.questions[sess.idx];
    const dots = sess.lesson.questions.map(function (_, i) {
      let cls = 'dot';
      if (i < sess.idx) cls += ' done';
      if (i === sess.idx) cls += ' now';
      return '<span class="' + cls + '"></span>';
    }).join('');

    const opts = sess.options.map(function (v) {
      const wrong = sess.wrongVals.indexOf(v) !== -1;
      const disabled = sess.solved || wrong;
      return '<button class="option-btn' + (wrong ? ' wrong' : '') + '" data-act="answer" data-val="' + v + '" ' + (disabled ? 'disabled' : '') + '>' + v + '</button>';
    }).join('');

    const hintBtn = '<button class="icon-btn" data-act="hint">💡 Hint</button>';
    const speakBtn = '<button class="icon-btn" data-act="speak">🔊 Listen</button>';
    const hintTxt = sess.hintIdx > 0
      ? '<div class="hint-box">💡 ' + esc(q.hints[Math.min(sess.hintIdx, q.hints.length) - 1]) + '</div>'
      : '';

    render(
      '<div class="card q-card">' +
      '<div class="q-progress">' + dots + '</div>' +
      '<h2>' + esc(sess.lesson.icon) + ' ' + esc(sess.lesson.title) + '</h2>' +
      '<div class="instruction">' + esc(q.instruction) + '</div>' +
      '<div class="visual-stage">' + visualsHTML(q) + '</div>' +
      '<div class="options">' + opts + '</div>' +
      '<div class="toolbar">' + speakBtn + hintBtn + '</div>' +
      hintTxt +
      '</div>', true);
  }

  function celebrate() {
    const div = document.createElement('div');
    div.className = 'celebration';
    div.innerHTML = '<div class="msg">' + PRAISE[Math.floor(Math.random() * PRAISE.length)] + '</div><div class="burst">🎉</div>';
    document.body.appendChild(div);
    window.setTimeout(function () { div.remove(); }, 1000);
  }

  function answerQuestion(el) {
    const sess = S.session;
    if (!sess || sess.solved) return;
    const q = sess.lesson.questions[sess.idx];
    const val = Number(el.getAttribute('data-val'));

    if (val === q.answer) {
      sess.solved = true;
      const e = sess.logEntry;
      const gained = e.firstTry ? 10 : 4;
      sess.earnedXp += gained;
      sess.results.push({ firstTry: e.firstTry });
      S.profile.answers.push(e);
      persist();
      document.querySelectorAll('.option-btn').forEach(function (b) {
        b.disabled = true;
        if (Number(b.getAttribute('data-val')) === q.answer) b.classList.add('correct');
      });
      Speech2.speak(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
      Sfx.play('ding');
      celebrate();
      window.setTimeout(function () {
        if (sess.idx < sess.lesson.questions.length - 1) {
          sess.idx++;
          newQuestion();
        } else {
          finishLesson();
        }
      }, 1100);
    } else {
      sess.logEntry.attempts++;
      sess.logEntry.firstTry = false;
      sess.wrongVals.push(val);
      el.classList.add('wrong');
      el.disabled = true;
      Sfx.play('boing');
      Speech2.speak(TRY_AGAIN_PHRASES[Math.floor(Math.random() * TRY_AGAIN_PHRASES.length)]);
    }
  }

  function useHint() {
    const sess = S.session;
    if (!sess || sess.solved) return;
    const q = sess.lesson.questions[sess.idx];
    if (sess.hintIdx < q.hints.length) {
      sess.hintIdx++;
      sess.logEntry.hintsUsed = Math.max(sess.logEntry.hintsUsed, sess.hintIdx);
      const txt = q.hints[sess.hintIdx - 1];
      Speech2.speak(txt);
    }
    renderQuestion();
  }

  function speakCurrent() {
    const sess = S.session;
    if (!sess) return;
    const q = sess.lesson.questions[sess.idx];
    Speech2.speak(q.instruction);
  }

  // ---------- Monster unlock overlay (grow + roar) ----------
  function monsterReveal(gained) {
    const m = gained[0];
    const extra = gained.length > 1 ? ' (+' + (gained.length - 1) + ' more!)' : '';
    const div = document.createElement('div');
    div.className = 'monster-reveal';
    div.innerHTML = '<div class="mwrap"><div class="big">' + m.emoji + '</div><div class="label">NEW MONSTER!' + extra + '</div></div>';
    let closed = false;
    function close() { if (closed) return; closed = true; div.remove(); }
    div.onclick = close;
    window.setTimeout(close, 3200);
    document.body.appendChild(div);
    Sfx.play('roar');
  }

  // ---------- Screen: Lesson result ----------
  function finishLesson() {
    S.screen = 'result';
    const sess = S.session;
    const mistakes = sess.results.filter(function (r) { return !r.firstTry; }).length;
    const stars = mistakes === 0 ? 3 : (mistakes <= 2 ? 2 : 1);
    const p = S.profile;

    p.xp += sess.earnedXp;
    const prev = p.lessons[sess.lesson.id] ? p.lessons[sess.lesson.id].stars : 0;
    p.lessons[sess.lesson.id] = { stars: Math.max(prev, stars), completedAt: Date.now() };
    persist();

    const gained = grantMonsters(p, sess.lesson.id, stars);

    const idx = lessonIdx(sess.lesson.id);
    const next = CURRICULUM.lessons[idx + 1];
    const starHtml = [0, 1, 2].map(function (i) {
      return '<span class="star ' + (i < stars ? '' : 'dim') + '" style="animation-delay:' + (i * 200) + 'ms">⭐</span>';
    }).join('');

    render(
      '<div class="card q-card" style="text-align:center">' +
      '<h2>Lesson complete! 🏆</h2>' +
      '<div class="result-stars">' + starHtml + '</div>' +
      '<p style="font-size:20px">You earned <strong>' + sess.earnedXp + ' XP</strong>!</p>' +
      '<div class="toolbar">' +
      '<button class="btn ghost" data-act="home">🏠 Home</button>' +
      '<button class="btn ghost" data-act="replayLesson" data-id="' + sess.lesson.id + '">🔁 Play again</button>' +
      (next ? '<button class="btn" data-act="startLesson" data-id="' + next.id + '">▶ Next: ' + esc(next.title) + '</button>' : '') +
      '</div></div>');
    Speech2.speak('Wow! You did a great job! You earned ' + sess.earnedXp + ' XP!' +
      (gained.length ? ' And guess what — you won a brand new monster!' : " Let's play another!"));
    Sfx.play('fanfare');
    if (gained.length) monsterReveal(gained);
    S.session = null;
  }

  // ---------- Screen: Parent PIN gate ----------
  function showGate() {
    S.pinBuffer = '';
    S.pinMode = S.data.pin ? 'enter' : 'setup';
    renderGate();
  }

  function renderGate() {
    S.screen = 'gate';
    const isSetup = S.pinMode === 'setup';
    const title = isSetup ? (S.pinSetFirst ? '🔒 Confirm your PIN' : '🔒 Create a parent PIN') : '🔒 Grown-ups only';
    render(
      '<div class="card" style="max-width:420px;margin:40px auto;text-align:center">' +
      '<h2>' + title + '</h2>' +
      '<p style="color:#7a6fae">' + (isSetup ? 'Choose a 4-digit PIN to protect the grown-up area.' : 'Enter your 4-digit PIN.') + '</p>' +
      '<div class="pin-display">' + '●'.repeat(S.pinBuffer.length) + '</div>' +
      '<div class="pin-pad">' +
      ['1','2','3','4','5','6','7','8','9','0'].map(function (d) { return '<button data-act="pinDigit" data-d="' + d + '">' + d + '</button>'; }).join('') +
      '<button data-act="pinClear">⌫</button><button data-act="pinOk">✔</button>' +
      '</div>' +
      (isSetup ? '' : '<button class="btn ghost small" data-act="pinReset" style="margin-top:8px">Forgot? (resets app data)</button>') +
      '</div>');
  }

  function pinDigit(el) {
    if (S.pinBuffer.length < 4) { S.pinBuffer += el.getAttribute('data-d'); renderGate(); }
  }
  function pinOk() {
    if (S.pinBuffer.length !== 4) { Speech2.speak('Enter four numbers'); return; }
    if (S.pinMode === 'setup') {
      if (!S.pinSetFirst) { S.pinSetFirst = S.pinBuffer; S.pinBuffer = ''; renderGate(); }
      else if (S.pinSetFirst === S.pinBuffer) {
        S.data.pin = S.pinBuffer; persist(); S.pinSetFirst = ''; S.pinBuffer = ''; S.parentUnlocked = true; showParent();
      } else {
        S.pinSetFirst = ''; S.pinBuffer = '';
        alert('PINs did not match. Try again.');
        renderGate();
      }
    } else {
      if (S.pinBuffer === S.data.pin) { S.pinBuffer = ''; S.parentUnlocked = true; showParent(); }
      else { S.pinBuffer = ''; Speech2.speak('Wrong PIN'); renderGate(); }
    }
  }

  // ---------- Screen: Parent dashboard ----------
  function analyticsFor(profile) {
    const bySkill = {};
    profile.answers.forEach(function (a) {
      if (!bySkill[a.skill]) bySkill[a.skill] = { total: 0, firstTry: 0, hints: 0, attempts: 0 };
      bySkill[a.skill].total++;
      if (a.firstTry) bySkill[a.skill].firstTry++;
      bySkill[a.skill].hints += a.hintsUsed;
      bySkill[a.skill].attempts += a.attempts;
    });
    return bySkill;
  }

  function showParent() {
    S.screen = 'parent';
    if (!S.parentUnlocked) { showGate(); return; }
    const profiles = S.data.profiles;
    if (!profiles.length) {
      render('<div class="card"><h2>📊 Parent dashboard</h2><p>No learner profiles yet. Create one on the home screen!</p></div>');
      return;
    }
    const child = profiles.find(function (p) { return p.id === S.parentChildId; }) || profiles[0];
    S.parentChildId = child.id;

    const bySkill = analyticsFor(child);
    const totalAnswers = child.answers.length;
    const firstTry = child.answers.filter(function (a) { return a.firstTry; }).length;
    const accuracy = totalAnswers ? Math.round((firstTry / totalAnswers) * 100) : 0;
    const lessonsDone = Object.keys(child.lessons).length;

    const switcher = profiles.map(function (p) {
      return '<button class="' + (p.id === child.id ? 'sel' : '') + '" data-act="parentChild" data-id="' + p.id + '">' + esc(p.avatar) + ' ' + esc(p.name) + '</button>';
    }).join('');

    let skillRows = Object.keys(bySkill).map(function (k) {
      const s = bySkill[k];
      const pct = s.total ? Math.round((s.firstTry / s.total) * 100) : 0;
      const weak = pct < 70;
      return '<tr><td>' + esc(SKILL_LABELS[k] || k) + '</td><td>' + s.total + '</td><td>' + s.hints + '</td>' +
        '<td><div class="bar ' + (weak ? 'warn' : '') + '"><span style="width:' + pct + '%"></span></div></td><td>' + pct + '%</td></tr>';
    }).join('');
    if (!skillRows) skillRows = '<tr><td colspan="5" style="color:#7a6fae">No answers recorded yet.</td></tr>';

    const weakSkills = Object.keys(bySkill).filter(function (k) {
      const s = bySkill[k];
      return s.total && Math.round((s.firstTry / s.total) * 100) < 70;
    }).map(function (k) { return SKILL_LABELS[k] || k; });
    const focus = weakSkills.length
      ? weakSkills.map(function (w) { return '<span class="tag">' + esc(w) + '</span>'; }).join('')
      : '<span class="tag ok">All skills on track! 🎉</span>';

    const recent = child.answers.slice(-10).reverse().map(function (a) {
      const lesson = CURRICULUM.lessons.find(function (l) { return l.id === a.lessonId; });
      return '<tr><td>' + new Date(a.ts).toLocaleString() + '</td><td>' + esc(lesson ? lesson.title : a.lessonId) + '</td>' +
        '<td>' + esc(SKILL_LABELS[a.skill] || a.skill) + '</td><td>' + (a.firstTry ? '✅' : '❌') + '</td>' +
        '<td>' + a.attempts + '</td><td>' + a.hintsUsed + '</td></tr>';
    }).join('');

    render(
      '<div class="card"><h2>📊 Parent dashboard</h2><div class="child-switch">' + switcher + '</div>' +
      '<h3>' + esc(child.avatar) + ' ' + esc(child.name) + '</h3>' +
      '<div class="stat-row">' +
      '<div class="stat"><div class="val">' + child.xp + '</div><div class="lbl">Total XP</div></div>' +
      '<div class="stat"><div class="val">' + totalStars(child) + '</div><div class="lbl">Stars</div></div>' +
      '<div class="stat"><div class="val">' + lessonsDone + '/' + CURRICULUM.lessons.length + '</div><div class="lbl">Lessons done</div></div>' +
      '<div class="stat"><div class="val">' + accuracy + '%</div><div class="lbl">First-try accuracy</div></div>' +
      '<div class="stat"><div class="val">' + ownedMonsters(child).length + '/' + MONSTERS.length + '</div><div class="lbl">Monsters</div></div>' +
      '</div></div>' +

      '<div class="card"><h3>🎯 Areas needing improvement</h3><p>' + focus + '</p></div>' +

      '<div class="card"><h3>📚 Skill breakdown</h3><table class="report"><thead><tr><th>Skill</th><th>Answers</th><th>Hints used</th><th>Accuracy</th><th>%</th></tr></thead><tbody>' + skillRows + '</tbody></table></div>' +

      '<div class="card"><h3>🕘 Recent answers</h3><table class="report"><thead><tr><th>When</th><th>Lesson</th><th>Skill</th><th>First try</th><th>Wrong taps</th><th>Hints</th></tr></thead><tbody>' +
      (recent || '<tr><td colspan="6" style="color:#7a6fae">Nothing yet.</td></tr>') + '</tbody></table></div>' +

      '<div class="card"><h3>⚙️ Manage</h3><div class="toolbar" style="justify-content:flex-start">' +
      '<button class="btn ghost" data-act="changePin">🔑 Change PIN</button>' +
      '<button class="btn ghost" data-act="resetChild">♻️ Reset ' + esc(child.name) + '\'s progress</button>' +
      '<button class="btn danger" data-act="deleteChild">🗑 Delete profile</button>' +
      '</div></div>');
  }

  // ---------- actions ----------
  function handle(act, el) {
    switch (act) {
      case 'home': if (S.profile) showHome(); else showProfiles(); break;
      case 'switchProfile': S.data.activeProfileId = null; S.profile = null; persist(); showProfiles(); break;
      case 'toggleMute': Speech2.toggle(); showCurrentScreen(); break;
      case 'parentGate': S.parentUnlocked = false; showGate(); break;

      case 'collection': if (S.profile) showCollection(); break;
      case 'pickAvatar': S.newAvatar = el.getAttribute('data-avatar'); showProfiles(); break;
      case 'createProfile': {
        const input = document.getElementById('cname');
        const name = (input ? input.value : S.pendingName).trim();
        if (!name) { alert('Please enter a name!'); return; }
        const p = Storage.newProfile(name.slice(0, 20), S.newAvatar);
        S.data.profiles.push(p);
        S.data.activeProfileId = p.id;
        S.profile = p;
        persist();
        showHome();
        break;
      }
      case 'pickProfile': {
        const p = S.data.profiles.find(function (x) { return x.id === el.getAttribute('data-id'); });
        if (p) { S.data.activeProfileId = p.id; S.profile = p; persist(); showHome(); }
        break;
      }
      case 'startLesson': {
        const id = el.getAttribute('data-id');
        const idx = lessonIdx(id);
        if (!isUnlocked(S.profile, idx)) break;
        startLesson(id);
        break;
      }
      case 'replayLesson': startLesson(el.getAttribute('data-id')); break;
      case 'answer': answerQuestion(el); break;
      case 'hint': useHint(); break;
      case 'speak': speakCurrent(); break;

      case 'pinDigit': pinDigit(el); break;
      case 'pinClear': S.pinBuffer = ''; renderGate(); break;
      case 'pinOk': pinOk(); break;
      case 'pinReset': if (confirm('This wipes ALL learner data. Continue?')) { Storage.reset(); S.data = Storage.load(); S.profile = null; S.parentUnlocked = false; showProfiles(); } break;

      case 'parentChild': S.parentChildId = el.getAttribute('data-id'); showParent(); break;
      case 'changePin': S.pinMode = 'setup'; S.pinSetFirst = ''; S.pinBuffer = ''; renderGate(); break;
      case 'resetChild': {
        const c = S.data.profiles.find(function (p) { return p.id === S.parentChildId; });
        if (c && confirm('Reset all progress for ' + c.name + '?')) { c.xp = 0; c.answers = []; c.lessons = {}; c.collection = []; persist(); showParent(); }
        break;
      }
      case 'deleteChild': {
        const c = S.data.profiles.find(function (p) { return p.id === S.parentChildId; });
        if (c && confirm('Delete profile "' + c.name + '"? This cannot be undone.')) {
          S.data.profiles = S.data.profiles.filter(function (p) { return p.id !== c.id; });
          if (S.data.activeProfileId === c.id) { S.data.activeProfileId = null; S.profile = null; }
          S.parentChildId = S.data.profiles.length ? S.data.profiles[0].id : null;
          persist();
          showParent();
        }
        break;
      }
    }
  }

  function showCurrentScreen() {
    switch (S.screen) {
      case 'profiles': showProfiles(); break;
      case 'home': showHome(); break;
      case 'play': if (S.session) renderQuestion(); break;
      case 'result': break; // result screen stays as-is
      case 'collection': showCollection(); break;
      case 'gate': renderGate(); break;
      case 'parent': showParent(); break;
      default: if (S.profile) showHome(); else showProfiles();
    }
  }

  // ---------- boot ----------
  document.getElementById('app').addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    handle(el.getAttribute('data-act'), el);
  });
  document.getElementById('app').addEventListener('input', function (e) {
    if (e.target && e.target.id === 'cname') S.pendingName = e.target.value;
  });

  S.data = Storage.load();
  if (S.data.activeProfileId) S.profile = activeProfile();
  if (S.profile) showHome(); else showProfiles();
})();