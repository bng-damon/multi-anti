/* =========================================================
   app.js — 乘數城堡大作戰 Core Game Engine & UI Controller
   ========================================================= */

(function () {
  'use strict';

  const MAX_BLOCKS = 10;
  const CATCHUP_SECONDS = 3;

  // ================= STATE =================
  const config = {
    nameA: '藍星騎士隊',
    nameB: '紅炎魔法隊',
    tables: [2, 3, 4, 5],
    mode: 'endless', // 'endless' | 'timed'
    timeSeconds: 120,
  };

  let state = null;
  let battleFX = null;
  let confettiFX = null;

  // Timers
  let matchTimerInterval = null;
  let catchupInterval = null;
  let nextRoundTimeout = null;
  let pendingFireTimeout = null;

  // ================= DOM REFS =================
  const $ = (id) => document.getElementById(id);

  const screens = {
    home: $('screen-home'),
    battle: $('screen-battle'),
    summary: $('screen-summary'),
  };

  // Home DOM
  const inputTeamA = $('input-team-a');
  const inputTeamB = $('input-team-b');
  const tablesGrid = $('tables-grid');
  const tablesHint = $('tables-hint');
  const modeEndlessBtn = $('mode-endless-btn');
  const modeTimedBtn = $('mode-timed-btn');
  const timePickerPanel = $('time-picker-panel');
  const selectedTimeDisplay = $('selected-time-display');
  const timeMinusBtn = $('time-minus-btn');
  const timePlusBtn = $('time-plus-btn');
  const startBattleBtn = $('start-battle-btn');
  const homeSoundBtn = $('home-sound-btn');

  // Battle DOM
  const battlefieldEl = $('battlefield');
  const flashOverlay = $('powerup-flash-overlay');
  const hudNameA = $('hud-name-a');
  const hudNameB = $('hud-name-b');
  const hudScoreA = $('hud-score-a');
  const hudScoreB = $('hud-score-b');
  const hudHpA = $('hud-hp-a');
  const hudHpB = $('hud-hp-b');
  const hudRound = $('hud-round');
  const hudTimer = $('hud-timer');
  const battleSoundBtn = $('battle-sound-btn');
  const battlePauseBtn = $('battle-pause-btn');
  const battleHomeBtn = $('battle-home-btn');
  const questionBoard = $('question-board');
  const questionText = $('question-text');

  const castleGridA = $('castle-grid-a');
  const castleGridB = $('castle-grid-b');
  const castleWrapperA = $('castle-wrapper-a');
  const castleWrapperB = $('castle-wrapper-b');
  const shieldA = $('shield-a');
  const shieldB = $('shield-b');
  const damageFloatA = $('damage-float-a');
  const damageFloatB = $('damage-float-b');
  const cannonA = $('cannon-a');
  const cannonB = $('cannon-b');
  const muzzleA = $('muzzle-a');
  const muzzleB = $('muzzle-b');
  const streakMeterA = $('streak-meter-a');
  const streakMeterB = $('streak-meter-b');

  const countdownBanner = $('countdown-banner');
  const countdownNum = $('countdown-num');
  const countdownMsg = $('countdown-msg');
  const actionCallout = $('action-callout');
  const calloutTitle = $('callout-title');
  const calloutSub = $('callout-sub');

  const padPanelA = $('pad-panel-a');
  const padPanelB = $('pad-panel-b');
  const padNameA = $('pad-name-a');
  const padNameB = $('pad-name-b');
  const padStatusA = $('pad-status-a');
  const padStatusB = $('pad-status-b');
  const answerDisplayA = $('answer-display-a');
  const answerDisplayB = $('answer-display-b');

  const pauseModal = $('pause-modal');
  const resumeBtn = $('resume-btn');
  const restartFromPauseBtn = $('restart-from-pause-btn');
  const quitToHomeBtn = $('quit-to-home-btn');

  // Summary DOM
  const winnerTitle = $('winner-title');
  const winnerReason = $('winner-reason');
  const summaryCardA = $('summary-card-a');
  const summaryCardB = $('summary-card-b');
  const playAgainBtn = $('play-again-btn');
  const practiceWeakBtn = $('practice-weak-btn');
  const backHomeBtn = $('back-home-btn');

  // ================= INIT =================
  function init() {
    battleFX = new window.BattleEffects($('fx-canvas'));
    confettiFX = new window.ConfettiFX($('confetti-canvas'));
    bindHomeEvents();
    bindBattleEvents();
    bindSummaryEvents();
    updateTablesUI();
    updateTimeUI();
    syncSoundButtons();
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
    if (name !== 'summary') {
      confettiFX.stop();
    }
    if (name === 'battle') {
      requestAnimationFrame(() => battleFX.resize());
    }
  }

  function syncSoundButtons() {
    const on = window.soundFX.enabled;
    homeSoundBtn.classList.toggle('muted', !on);
    homeSoundBtn.querySelector('.sound-icon').textContent = on ? '🔊' : '🔇';
    homeSoundBtn.querySelector('.sound-label').textContent = on ? '音效開啟' : '音效靜音';
    battleSoundBtn.textContent = on ? '🔊' : '🔇';
  }

  function formatMMSS(totalSeconds) {
    const sec = Math.max(0, Math.ceil(totalSeconds));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  // ================= HOME SCREEN LOGIC =================
  function bindHomeEvents() {
    homeSoundBtn.addEventListener('click', () => {
      window.soundFX.toggle();
      syncSoundButtons();
    });

    // Multiplication table toggles
    tablesGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.table-pill');
      if (!btn) return;
      const num = Number(btn.dataset.table);
      const idx = config.tables.indexOf(num);
      if (idx >= 0) {
        config.tables.splice(idx, 1);
      } else {
        config.tables.push(num);
      }
      config.tables.sort((a, b) => a - b);
      window.soundFX.tap(480 + num * 35);
      updateTablesUI();
    });

    // Quick preset buttons
    document.querySelectorAll('.mini-chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        if (preset === 'all') config.tables = [2, 3, 4, 5, 6, 7, 8, 9];
        else if (preset === 'low') config.tables = [2, 3, 4, 5];
        else if (preset === 'high') config.tables = [6, 7, 8, 9];
        else if (preset === 'clear') config.tables = [];
        window.soundFX.tap(600);
        updateTablesUI();
      });
    });

    // Game mode toggles
    modeEndlessBtn.addEventListener('click', () => {
      config.mode = 'endless';
      modeEndlessBtn.classList.add('selected');
      modeTimedBtn.classList.remove('selected');
      timePickerPanel.classList.add('hidden');
      window.soundFX.tap(560);
    });

    modeTimedBtn.addEventListener('click', () => {
      config.mode = 'timed';
      modeTimedBtn.classList.add('selected');
      modeEndlessBtn.classList.remove('selected');
      timePickerPanel.classList.remove('hidden');
      window.soundFX.tap(640);
    });

    // Time presets
    document.querySelectorAll('.time-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        config.timeSeconds = Number(btn.dataset.seconds);
        window.soundFX.tap(600);
        updateTimeUI();
      });
    });

    timeMinusBtn.addEventListener('click', () => {
      config.timeSeconds = Math.max(30, config.timeSeconds - 30);
      window.soundFX.tap(460);
      updateTimeUI();
    });

    timePlusBtn.addEventListener('click', () => {
      config.timeSeconds = Math.min(600, config.timeSeconds + 30);
      window.soundFX.tap(680);
      updateTimeUI();
    });

    // Start button
    startBattleBtn.addEventListener('click', () => {
      if (config.tables.length === 0) {
        window.soundFX.wrong();
        tablesHint.textContent = '⚠️ 請至少選擇 1 個乘數表才可以開始比賽！';
        tablesHint.classList.add('error');
        return;
      }
      config.nameA = inputTeamA.value.trim() || '藍星騎士隊';
      config.nameB = inputTeamB.value.trim() || '紅炎魔法隊';
      window.soundFX.lockAnswer();
      startNewMatch();
    });
  }

  function updateTablesUI() {
    tablesGrid.querySelectorAll('.table-pill').forEach((pill) => {
      const n = Number(pill.dataset.table);
      pill.classList.toggle('selected', config.tables.includes(n));
    });
    tablesHint.classList.remove('error');
    if (config.tables.length === 0) {
      tablesHint.textContent = '⚠️ 請至少選擇 1 個乘數表（2–9）';
      tablesHint.classList.add('error');
    } else {
      tablesHint.textContent = `已選：${config.tables.join(', ')} 的乘數表（可單選或多選）`;
    }
  }

  function updateTimeUI() {
    selectedTimeDisplay.textContent = formatMMSS(config.timeSeconds);
    document.querySelectorAll('.time-preset-btn').forEach((btn) => {
      btn.classList.toggle('selected', Number(btn.dataset.seconds) === config.timeSeconds);
    });
  }

  // ================= MATCH LIFECYCLE =================
  function createTeamState(id, name) {
    return {
      id,
      name,
      blocks: MAX_BLOCKS,
      score: 0,
      streak: 0,
      input: '',
      totalQuestions: 0,
      correctCount: 0,
      shotsFired: 0,
      powerUps: 0,
      shieldsBlocked: 0,
      correctTimes: [],
      missed: [], // { table, a, b, answer, given }
    };
  }

  function clearAllTimers() {
    if (matchTimerInterval) {
      clearInterval(matchTimerInterval);
      matchTimerInterval = null;
    }
    if (catchupInterval) {
      clearInterval(catchupInterval);
      catchupInterval = null;
    }
    if (nextRoundTimeout) {
      clearTimeout(nextRoundTimeout);
      nextRoundTimeout = null;
    }
    if (pendingFireTimeout) {
      clearTimeout(pendingFireTimeout);
      pendingFireTimeout = null;
    }
  }

  function startNewMatch() {
    clearAllTimers();
    battleFX.clear();

    state = {
      matchActive: true,
      paused: false,
      roundNumber: 0,
      roundPhase: 'open', // 'open' | 'countdown' | 'resolving' | 'ended'
      currentQuestion: null,
      recentQuestions: [],
      questionStartTime: 0,
      firstSubmitter: null,
      submissions: { a: null, b: null },
      catchupRemainingMs: 0,
      lastCatchupSecSpoken: 0,
      timeRemainingMs: config.timeSeconds * 1000,
      lastUrgentSec: null,
      teams: {
        a: createTeamState('a', config.nameA),
        b: createTeamState('b', config.nameB),
      },
    };

    // Populate static team names
    hudNameA.textContent = config.nameA;
    hudNameB.textContent = config.nameB;
    padNameA.textContent = config.nameA;
    padNameB.textContent = config.nameB;

    // Build 10-block castles
    buildCastle(castleGridA, castleWrapperA);
    buildCastle(castleGridB, castleWrapperB);

    // Reset overlays
    pauseModal.classList.add('hidden');
    hideAlerts();
    resetShield('a');
    resetShield('b');
    updateHUD();
    updateStreakUI('a');
    updateStreakUI('b');

    showScreen('battle');

    if (config.mode === 'timed') {
      hudTimer.classList.remove('urgent');
      hudTimer.textContent = `⏱️ ${formatMMSS(config.timeSeconds)}`;
      startMatchTimer();
    } else {
      hudTimer.classList.remove('urgent');
      hudTimer.textContent = '⚔️ 一戰到底';
    }

    startNextRound();
  }

  function buildCastle(gridEl, wrapperEl) {
    wrapperEl.classList.remove('destroyed', 'tier-mid', 'tier-low');
    gridEl.innerHTML = '';
    for (let i = 0; i < MAX_BLOCKS; i++) {
      const block = document.createElement('div');
      block.className = 'castle-block';
      block.dataset.index = String(i);
      block.textContent = String(i + 1);
      gridEl.appendChild(block);
    }
  }

  function startMatchTimer() {
    let lastTick = performance.now();
    matchTimerInterval = setInterval(() => {
      if (!state || !state.matchActive || state.paused) {
        lastTick = performance.now();
        return;
      }
      const now = performance.now();
      const delta = now - lastTick;
      lastTick = now;
      state.timeRemainingMs = Math.max(0, state.timeRemainingMs - delta);

      const secLeft = Math.ceil(state.timeRemainingMs / 1000);
      hudTimer.textContent = `⏱️ ${formatMMSS(secLeft)}`;

      if (secLeft <= 15 && secLeft > 0) {
        hudTimer.classList.add('urgent');
        if (secLeft <= 10 && state.lastUrgentSec !== secLeft) {
          state.lastUrgentSec = secLeft;
          window.soundFX.timerUrgent();
        }
      }

      if (state.timeRemainingMs <= 0) {
        clearInterval(matchTimerInterval);
        matchTimerInterval = null;
        // If not currently mid-cannonball, end immediately; otherwise resolving will end right after impact
        if (state.roundPhase !== 'resolving') {
          finishMatch('timeout');
        }
      }
    }, 100);
  }

  // ================= QUESTION GENERATOR =================
  function generateQuestion() {
    const tables = config.tables;
    let candidate = null;
    for (let attempt = 0; attempt < 25; attempt++) {
      const table = tables[Math.floor(Math.random() * tables.length)];
      const factor = 2 + Math.floor(Math.random() * 8); // 2..9
      const key = `${table}x${factor}`;
      candidate = {
        table,
        a: table,
        b: factor,
        answer: table * factor,
        key,
      };
      if (!state.recentQuestions.includes(key)) break;
    }
    state.recentQuestions.push(candidate.key);
    const maxHistory = Math.min(4, Math.max(1, tables.length * 4 - 1));
    if (state.recentQuestions.length > maxHistory) {
      state.recentQuestions.shift();
    }
    return candidate;
  }

  function startNextRound() {
    if (!state || !state.matchActive) return;
    if (config.mode === 'timed' && state.timeRemainingMs <= 0) {
      finishMatch('timeout');
      return;
    }

    state.roundNumber += 1;
    state.roundPhase = 'open';
    state.firstSubmitter = null;
    state.submissions = { a: null, b: null };
    state.teams.a.input = '';
    state.teams.b.input = '';
    state.currentQuestion = generateQuestion();
    state.questionStartTime = performance.now();

    hudRound.textContent = `第 ${state.roundNumber} 題`;
    questionText.textContent = `${state.currentQuestion.a} × ${state.currentQuestion.b} = ?`;
    questionBoard.classList.remove('pop-in');
    void questionBoard.offsetWidth;
    questionBoard.classList.add('pop-in');

    hideAlerts();
    resetShield('a');
    resetShield('b');

    ['a', 'b'].forEach((t) => {
      const panel = t === 'a' ? padPanelA : padPanelB;
      panel.classList.remove('locked', 'urgent-glow');
      renderInputDisplay(t);
      setPadStatus(t, '準備作答', '');
    });
  }

  // ================= INPUT & MULTI-TOUCH KEYPADS =================
  function bindBattleEvents() {
    battleSoundBtn.addEventListener('click', () => {
      window.soundFX.toggle();
      syncSoundButtons();
    });

    battlePauseBtn.addEventListener('click', () => {
      if (!state || !state.matchActive) return;
      state.paused = true;
      pauseModal.classList.remove('hidden');
      window.soundFX.tap(480);
    });

    resumeBtn.addEventListener('click', () => {
      if (!state) return;
      state.paused = false;
      pauseModal.classList.add('hidden');
      window.soundFX.tap(640);
    });

    restartFromPauseBtn.addEventListener('click', () => {
      window.soundFX.lockAnswer();
      startNewMatch();
    });

    quitToHomeBtn.addEventListener('click', quitToHome);
    battleHomeBtn.addEventListener('click', () => {
      if (!state || !state.matchActive) {
        quitToHome();
        return;
      }
      state.paused = true;
      pauseModal.classList.remove('hidden');
      window.soundFX.tap(480);
    });

    // Multi-touch friendly pointerdown for both numeric pads!
    document.querySelectorAll('.key-btn').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 90);
        const team = btn.dataset.team;
        const key = btn.dataset.key;
        handleKeyPress(team, key);
      });
    });
  }

  function quitToHome() {
    clearAllTimers();
    if (state) state.matchActive = false;
    pauseModal.classList.add('hidden');
    battleFX.clear();
    showScreen('home');
  }

  function handleKeyPress(teamId, key) {
    if (!state || !state.matchActive || state.paused) return;
    if (state.roundPhase !== 'open' && state.roundPhase !== 'countdown') return;
    if (state.submissions[teamId] !== null) return; // Already locked in this round

    const team = state.teams[teamId];

    if (key === 'del') {
      if (team.input.length > 0) {
        team.input = team.input.slice(0, -1);
        window.soundFX.del();
        renderInputDisplay(teamId);
      }
      return;
    }

    if (key === 'enter') {
      if (team.input.length === 0) {
        // Ignore empty submit; gentle shake
        const disp = teamId === 'a' ? answerDisplayA : answerDisplayB;
        disp.classList.remove('shake-input');
        void disp.offsetWidth;
        disp.classList.add('shake-input');
        window.soundFX.del();
        return;
      }
      submitAnswer(teamId);
      return;
    }

    // Digit 0-9 (limit to 3 digits; max product is 81)
    if (team.input.length < 3) {
      team.input += key;
      window.soundFX.tap(teamId === 'a' ? 540 : 620);
      renderInputDisplay(teamId);
    }
  }

  function renderInputDisplay(teamId) {
    const disp = teamId === 'a' ? answerDisplayA : answerDisplayB;
    const val = state.teams[teamId].input;
    if (!val) {
      disp.innerHTML = '<span class="answer-placeholder">輸入答案</span>';
    } else {
      disp.textContent = val;
    }
  }

  function setPadStatus(teamId, text, statusClass) {
    const el = teamId === 'a' ? padStatusA : padStatusB;
    el.textContent = text;
    el.className = 'pad-status' + (statusClass ? ` ${statusClass}` : '');
  }

  function submitAnswer(teamId) {
    const team = state.teams[teamId];
    const oppId = teamId === 'a' ? 'b' : 'a';
    const oppTeam = state.teams[oppId];
    const panel = teamId === 'a' ? padPanelA : padPanelB;
    const oppPanel = oppId === 'a' ? padPanelA : padPanelB;
    const disp = teamId === 'a' ? answerDisplayA : answerDisplayB;

    const numericValue = Number(team.input);
    const isCorrect = numericValue === state.currentQuestion.answer;
    const timeMs = Math.max(100, performance.now() - state.questionStartTime);

    state.submissions[teamId] = {
      rawValue: team.input,
      numericValue,
      isCorrect,
      timeMs,
    };

    panel.classList.add('locked');
    panel.classList.remove('urgent-glow');

    // First team to press Enter in this round
    if (state.firstSubmitter === null) {
      state.firstSubmitter = teamId;
      state.roundPhase = 'countdown';

      if (isCorrect) {
        // Mask answer so opponent cannot copy during the 3s catch-up!
        window.soundFX.lockAnswer();
        disp.textContent = '🔒 已提交';
        setPadStatus(teamId, '⚡ 先手鎖定！等對方補答', 'status-locked');
        startCatchupCountdown(oppId, `${oppTeam.name} 快補答爭取保護罩！`);
      } else {
        // First submitter was WRONG -> 3-second countdown to auto-settle!
        window.soundFX.wrong();
        disp.textContent = `❌ ${team.input}`;
        setPadStatus(teamId, '❌ 答錯了！等待結算', 'status-wrong');
        startCatchupCountdown(oppId, `${team.name} 答錯！${oppTeam.name} 快把握 3 秒反擊！`);
      }

      oppPanel.classList.add('urgent-glow');
      return;
    }

    // Second team submitted before 3 seconds expired -> settle immediately!
    stopCatchupCountdown();
    oppPanel.classList.remove('urgent-glow');
    resolveRound();
  }

  function startCatchupCountdown(targetTeamId, message) {
    stopCatchupCountdown();
    state.catchupRemainingMs = CATCHUP_SECONDS * 1000;
    state.lastCatchupSecSpoken = CATCHUP_SECONDS;

    countdownNum.textContent = String(CATCHUP_SECONDS);
    countdownMsg.textContent = message;
    countdownBanner.classList.remove('hidden');
    window.soundFX.countdownTick(CATCHUP_SECONDS);

    let lastTick = performance.now();
    catchupInterval = setInterval(() => {
      if (!state || !state.matchActive || state.roundPhase !== 'countdown') {
        stopCatchupCountdown();
        return;
      }
      if (state.paused) {
        lastTick = performance.now();
        return;
      }
      const now = performance.now();
      const delta = now - lastTick;
      lastTick = now;
      state.catchupRemainingMs = Math.max(0, state.catchupRemainingMs - delta);

      const sec = Math.ceil(state.catchupRemainingMs / 1000);
      if (sec > 0 && sec !== state.lastCatchupSecSpoken) {
        state.lastCatchupSecSpoken = sec;
        countdownNum.textContent = String(sec);
        window.soundFX.countdownTick(sec);
      }

      if (state.catchupRemainingMs <= 0) {
        stopCatchupCountdown();
        resolveRound();
      }
    }, 50);
  }

  function stopCatchupCountdown() {
    if (catchupInterval) {
      clearInterval(catchupInterval);
      catchupInterval = null;
    }
    countdownBanner.classList.add('hidden');
    padPanelA.classList.remove('urgent-glow');
    padPanelB.classList.remove('urgent-glow');
  }

  // ================= ROUND RESOLUTION & POWER UP ENGINE =================
  function resolveRound() {
    if (!state || !state.matchActive || state.roundPhase === 'resolving') return;
    state.roundPhase = 'resolving';
    padPanelA.classList.add('locked');
    padPanelB.classList.add('locked');

    const q = state.currentQuestion;
    const subA = state.submissions.a;
    const subB = state.submissions.b;

    // Reveal both teams' answers and record statistics
    ['a', 'b'].forEach((id) => {
      const sub = state.submissions[id];
      const team = state.teams[id];
      const disp = id === 'a' ? answerDisplayA : answerDisplayB;
      team.totalQuestions += 1;

      if (sub && sub.isCorrect) {
        team.correctCount += 1;
        team.correctTimes.push(sub.timeMs);
        disp.textContent = `✅ ${sub.rawValue}`;
      } else {
        const given = sub ? sub.rawValue : '未作答';
        team.missed.push({
          table: q.table,
          a: q.a,
          b: q.b,
          answer: q.answer,
          given,
        });
        disp.textContent = sub ? `❌ ${sub.rawValue}` : '⏰ 超時';
        setPadStatus(id, sub ? '❌ 答錯了' : '⏰ 未及時作答', 'status-wrong');
      }
    });

    const aCorrect = Boolean(subA && subA.isCorrect);
    const bCorrect = Boolean(subB && subB.isCorrect);

    // Case 1: Nobody got it right
    if (!aCorrect && !bCorrect) {
      state.teams.a.streak = 0;
      state.teams.b.streak = 0;
      updateStreakUI('a');
      updateStreakUI('b');
      window.soundFX.wrong();
      showCallout(
        'callout-miss',
        '😅 雙方都未能答對！',
        `正確答案：${q.a} × ${q.b} = ${q.answer}`
      );
      scheduleNextRound(1600);
      return;
    }

    // Determine Attacker & Defender
    let attackerId;
    let defenderId;
    let hasShield = false;

    if (aCorrect && bCorrect) {
      attackerId = state.firstSubmitter;
      defenderId = attackerId === 'a' ? 'b' : 'a';
      hasShield = true; // Slow but correct -> Shield!
    } else if (aCorrect) {
      attackerId = 'a';
      defenderId = 'b';
      hasShield = false;
    } else {
      attackerId = 'b';
      defenderId = 'a';
      hasShield = false;
    }

    const attacker = state.teams[attackerId];
    const defender = state.teams[defenderId];

    // Update status pills
    setPadStatus(attackerId, '🔥 最快答對・發射炮彈！', 'status-correct');
    if (hasShield) {
      setPadStatus(defenderId, '🛡️ 補答成功・啟動保護罩！', 'status-correct');
    }

    // Streak & Power Up Logic:
    // 3rd consecutive fast-correct -> immediately fire Shield-Breaker Power Up, then reset streak to 0!
    attacker.streak += 1;
    defender.streak = 0;
    const isPowerUp = attacker.streak >= 3;

    // Score awards
    attacker.score += 100;
    attacker.shotsFired += 1;
    if (hasShield) {
      defender.score += 50;
    }
    if (isPowerUp) {
      attacker.score += 100;
      attacker.powerUps += 1;
    }

    // Compute damage
    let damage = 0;
    if (isPowerUp) {
      // Power Up breaks shield (-1) OR double crit if opponent was wrong/unshielded (-2)!
      damage = hasShield ? 1 : 2;
    } else {
      damage = hasShield ? 0 : 1;
    }

    updateStreakUI('a');
    updateStreakUI('b');
    updateHUD();

    // Show defender's shield dome before cannonball arrives if they earned it
    if (hasShield) {
      activateShield(defenderId);
    }

    // Dramatic Power Up Flash & Banner before firing!
    if (isPowerUp) {
      triggerPowerUpFlash(attackerId);
      triggerShake('heavy');
      window.soundFX.powerUpFanfare();
      showCallout(
        'callout-powerup',
        `⚡ POWER UP！${attacker.name} 強力破盾炮！`,
        hasShield ? '三連勝爆發！準備擊碎保護罩！' : '三連勝爆發！對方無護罩雙倍暴擊！'
      );
    }

    const launchDelay = isPowerUp ? 420 : 120;
    pendingFireTimeout = setTimeout(() => {
      if (!state || !state.matchActive) return;
      fireCannonShot(attackerId, defenderId, isPowerUp, hasShield, damage);
    }, launchDelay);
  }

  function fireCannonShot(attackerId, defenderId, isPowerUp, hasShield, damage) {
    const attacker = state.teams[attackerId];
    const defender = state.teams[defenderId];
    const cannonEl = attackerId === 'a' ? cannonA : cannonB;
    const muzzleEl = attackerId === 'a' ? muzzleA : muzzleB;
    const targetWrapper = defenderId === 'a' ? castleWrapperA : castleWrapperB;

    // Recoil & Fire sound
    cannonEl.classList.remove('recoil');
    void cannonEl.offsetWidth;
    cannonEl.classList.add('recoil');
    window.soundFX.cannonFire(isPowerUp);

    // Coordinates relative to battlefield canvas
    const bfRect = battlefieldEl.getBoundingClientRect();
    const muzzleRect = muzzleEl.getBoundingClientRect();
    const targetRect = targetWrapper.getBoundingClientRect();

    const startX = muzzleRect.left + muzzleRect.width / 2 - bfRect.left;
    const startY = muzzleRect.top + muzzleRect.height / 2 - bfRect.top;
    const endX = targetRect.left + targetRect.width / 2 - bfRect.left;
    const endY = targetRect.top + targetRect.height * 0.45 - bfRect.top;

    battleFX.fireCannonball({
      startX,
      startY,
      endX,
      endY,
      isPowerUp,
      team: attackerId,
      onImpact: () => {
        if (!state || !state.matchActive) return;
        handleShotImpact(attackerId, defenderId, isPowerUp, hasShield, damage, endX, endY);
      },
    });
  }

  function handleShotImpact(attackerId, defenderId, isPowerUp, hasShield, damage, impactX, impactY) {
    const attacker = state.teams[attackerId];
    const defender = state.teams[defenderId];
    const defenderColor = defenderId === 'a' ? '#3b82f6' : '#f43f5e';
    const shieldEl = defenderId === 'a' ? shieldA : shieldB;

    if (damage === 0) {
      // Normal shot blocked by shield!
      defender.shieldsBlocked += 1;
      window.soundFX.shieldBlock();
      battleFX.spawnShieldBounce(impactX, impactY);
      shieldEl.classList.add('blocking');
      showFloatingDamage(defenderId, '🛡️ 擋住了！', 'dmg-block');
      showCallout(
        'callout-shield',
        `🛡️ ${defender.name} 保護罩發威！`,
        '成功擋下普通炮彈，城堡 0 損傷！'
      );
    } else {
      // Remove blocks from defender's castle
      const actualRemoved = destroyCastleBlocks(defenderId, damage);
      attacker.score += actualRemoved * 50;

      if (isPowerUp && hasShield) {
        window.soundFX.shieldShatter();
        window.soundFX.blockHit(false);
        battleFX.spawnShieldShatter(impactX, impactY);
        shieldEl.classList.add('shattered');
        triggerShake('heavy');
        showFloatingDamage(defenderId, `💥 破盾 −${actualRemoved} Block`, 'dmg-crit');
        showCallout(
          'callout-powerup',
          `⚡ 破盾成功！${defender.name} −${actualRemoved} Block！`,
          '三連勝強力破盾炮無視保護罩！'
        );
      } else if (isPowerUp && !hasShield) {
        window.soundFX.blockHit(true);
        battleFX.spawnExplosion(impactX, impactY, defenderColor, 1.85);
        triggerShake('heavy');
        const dmgLabel = actualRemoved === 1 ? '🔥 暴擊！城堡全毀！' : `🔥 雙倍暴擊 −${actualRemoved} Blocks!`;
        showFloatingDamage(defenderId, dmgLabel, 'dmg-crit');
        showCallout(
          'callout-powerup',
          `🔥 雙倍暴擊！${defender.name} −${actualRemoved} ${actualRemoved > 1 ? 'Blocks' : 'Block'}！`,
          'Power Up 遇上無護罩，加碼扣 2 個 Block！'
        );
      } else {
        window.soundFX.blockHit(false);
        battleFX.spawnExplosion(impactX, impactY, defenderColor, 1.15);
        triggerShake('light');
        showFloatingDamage(defenderId, `💥 −${actualRemoved} Block`, 'dmg-normal');
        showCallout(
          '',
          `💥 ${attacker.name} 炮擊命中！`,
          `${defender.name} 城堡失去 ${actualRemoved} 個 Block！`
        );
      }
    }

    // If Power Up fired on 3rd streak, reset streak back to 0 right after resolution!
    if (isPowerUp) {
      attacker.streak = 0;
      updateStreakUI(attackerId);
    }

    updateHUD();

    // Check if defender's castle is completely destroyed!
    if (defender.blocks <= 0) {
      const wrapper = defenderId === 'a' ? castleWrapperA : castleWrapperB;
      wrapper.classList.add('destroyed');
      nextRoundTimeout = setTimeout(() => {
        finishMatch('castle_destroyed', attackerId);
      }, 1050);
      return;
    }

    // Check if Timed Mode expired during the shot animation
    if (config.mode === 'timed' && state.timeRemainingMs <= 0) {
      nextRoundTimeout = setTimeout(() => {
        finishMatch('timeout');
      }, 1050);
      return;
    }

    scheduleNextRound(isPowerUp ? 1650 : 1250);
  }

  function destroyCastleBlocks(teamId, count) {
    const team = state.teams[teamId];
    const grid = teamId === 'a' ? castleGridA : castleGridB;
    const toRemove = Math.min(team.blocks, count);

    for (let i = 0; i < toRemove; i++) {
      const idx = team.blocks - 1 - i; // Break from top (9 -> 0)
      const blockEl = grid.querySelector(`.castle-block[data-index="${idx}"]`);
      if (blockEl) {
        blockEl.classList.add('breaking');
        setTimeout(() => {
          blockEl.classList.remove('breaking');
          blockEl.classList.add('gone');
        }, 420);
      }
    }

    team.blocks = Math.max(0, team.blocks - toRemove);
    const wrapperEl = teamId === 'a' ? castleWrapperA : castleWrapperB;
    wrapperEl.classList.toggle('tier-mid', team.blocks <= 8 && team.blocks >= 5);
    wrapperEl.classList.toggle('tier-low', team.blocks <= 4 && team.blocks >= 1);
    return toRemove;
  }

  function scheduleNextRound(delayMs) {
    nextRoundTimeout = setTimeout(() => {
      if (!state || !state.matchActive) return;
      if (state.paused) {
        // Wait until unpaused
        const poll = setInterval(() => {
          if (!state || !state.matchActive) {
            clearInterval(poll);
            return;
          }
          if (!state.paused) {
            clearInterval(poll);
            startNextRound();
          }
        }, 120);
        return;
      }
      startNextRound();
    }, delayMs);
  }

  // ================= VISUAL HELPERS =================
  function updateHUD() {
    hudScoreA.textContent = String(state.teams.a.score);
    hudScoreB.textContent = String(state.teams.b.score);
    hudHpA.textContent = String(state.teams.a.blocks);
    hudHpB.textContent = String(state.teams.b.blocks);
  }

  function updateStreakUI(teamId) {
    const streak = state.teams[teamId].streak;
    const meter = teamId === 'a' ? streakMeterA : streakMeterB;
    const cannon = teamId === 'a' ? cannonA : cannonB;
    const label = meter.querySelector('.streak-label');

    meter.querySelectorAll('.pip').forEach((pip) => {
      const n = Number(pip.dataset.pip);
      pip.classList.toggle('active', streak >= n);
    });

    const isCharged = streak === 2;
    meter.classList.toggle('hot-2', isCharged || streak >= 3);
    cannon.classList.toggle('charged', isCharged || streak >= 3);

    if (streak >= 3) {
      label.textContent = '🔥 POWER UP！';
    } else if (streak === 2) {
      label.textContent = '⚡ 差 1 題破盾！';
    } else {
      label.textContent = `連勝 ${streak}/3`;
    }
  }

  function activateShield(teamId) {
    const el = teamId === 'a' ? shieldA : shieldB;
    el.classList.remove('blocking', 'shattered');
    el.classList.add('active');
  }

  function resetShield(teamId) {
    const el = teamId === 'a' ? shieldA : shieldB;
    el.classList.remove('active', 'blocking', 'shattered');
  }

  function showFloatingDamage(teamId, text, cls) {
    const el = teamId === 'a' ? damageFloatA : damageFloatB;
    el.textContent = text;
    el.className = `damage-float ${cls}`;
    void el.offsetWidth;
    el.classList.add('show');
  }

  function showCallout(variantClass, title, sub) {
    actionCallout.className = 'action-callout' + (variantClass ? ` ${variantClass}` : '');
    calloutTitle.textContent = title;
    calloutSub.textContent = sub;
  }

  function hideAlerts() {
    countdownBanner.classList.add('hidden');
    actionCallout.classList.add('hidden');
  }

  function triggerPowerUpFlash(teamId) {
    flashOverlay.className = 'powerup-flash-overlay';
    void flashOverlay.offsetWidth;
    flashOverlay.classList.add('flash-active', teamId === 'a' ? 'flash-team-a' : 'flash-team-b');
  }

  function triggerShake(intensity) {
    const cls = intensity === 'heavy' ? 'shake-heavy' : 'shake-light';
    screens.battle.classList.remove('shake-light', 'shake-heavy');
    void screens.battle.offsetWidth;
    screens.battle.classList.add(cls);
    setTimeout(() => {
      screens.battle.classList.remove('shake-light', 'shake-heavy');
    }, 700);
  }

  // ================= MATCH END & SUMMARY =================
  function finishMatch(reason, winnerIdOverride = null) {
    if (!state || !state.matchActive) return;
    state.matchActive = false;
    state.roundPhase = 'ended';
    clearAllTimers();

    const a = state.teams.a;
    const b = state.teams.b;

    let winner = null; // 'a' | 'b' | 'draw'
    let reasonText = '';

    if (reason === 'castle_destroyed') {
      winner = winnerIdOverride || (a.blocks > 0 ? 'a' : 'b');
      reasonText = `成功攻破對方全部 ${MAX_BLOCKS} 個城堡 Block！`;
    } else {
      // Timed Mode: Remaining Blocks -> Total Correct Answers -> Draw
      if (a.blocks > b.blocks) {
        winner = 'a';
        reasonText = `時間到！${a.name} 剩餘較多城堡 Block（${a.blocks} vs ${b.blocks}）獲勝！`;
      } else if (b.blocks > a.blocks) {
        winner = 'b';
        reasonText = `時間到！${b.name} 剩餘較多城堡 Block（${b.blocks} vs ${a.blocks}）獲勝！`;
      } else if (a.correctCount > b.correctCount) {
        winner = 'a';
        reasonText = `時間到！雙方剩餘城堡相同（${a.blocks} Block），${a.name} 答對題數較多（${a.correctCount} vs ${b.correctCount}）獲勝！`;
      } else if (b.correctCount > a.correctCount) {
        winner = 'b';
        reasonText = `時間到！雙方剩餘城堡相同（${b.blocks} Block），${b.name} 答對題數較多（${b.correctCount} vs ${a.correctCount}）獲勝！`;
      } else {
        winner = 'draw';
        reasonText = `時間到！雙方剩餘城堡（${a.blocks} Block）與答對題數（${a.correctCount} 題）完全相同，勢均力敵！`;
      }
    }

    renderSummary(winner, reasonText);
    showScreen('summary');
    window.soundFX.victory();
    confettiFX.start();
  }

  function renderSummary(winner, reasonText) {
    if (winner === 'draw') {
      winnerTitle.textContent = '🤝 雙方平手！並列冠軍！';
    } else {
      const winTeam = state.teams[winner];
      winnerTitle.textContent = `🎉 ${winTeam.name} 獲得勝利！`;
    }
    winnerReason.textContent = reasonText;

    summaryCardA.classList.toggle('is-winner', winner === 'a' || winner === 'draw');
    summaryCardB.classList.toggle('is-winner', winner === 'b' || winner === 'draw');
    $('sum-crown-a').classList.toggle('hidden', winner !== 'a' && winner !== 'draw');
    $('sum-crown-b').classList.toggle('hidden', winner !== 'b' && winner !== 'draw');

    ['a', 'b'].forEach((id) => {
      const t = state.teams[id];
      const acc = t.totalQuestions > 0 ? Math.round((t.correctCount / t.totalQuestions) * 100) : 0;
      const avgSec =
        t.correctTimes.length > 0
          ? (t.correctTimes.reduce((s, v) => s + v, 0) / t.correctTimes.length / 1000).toFixed(1) + ' 秒'
          : '-- 秒';

      $(`sum-name-${id}`).textContent = t.name;
      $(`sum-score-${id}`).textContent = String(t.score);
      $(`sum-blocks-${id}`).textContent = `${t.blocks} / ${MAX_BLOCKS}`;
      $(`sum-acc-${id}`).textContent = `${acc}%`;
      $(`sum-correct-${id}`).textContent = `${t.correctCount} / ${t.totalQuestions}`;
      $(`sum-speed-${id}`).textContent = avgSec;
      $(`sum-shots-${id}`).textContent = `${t.shotsFired} / ${t.powerUps}`;
      $(`sum-shields-${id}`).textContent = `${t.shieldsBlocked} 次`;

      renderReviewBox($(`review-box-${id}`), t);
    });

    // Check if there are weak tables across both teams for "Practice Weak Tables" button
    const weakSet = new Set([
      ...state.teams.a.missed.map((m) => m.table),
      ...state.teams.b.missed.map((m) => m.table),
    ]);
    const weakTables = Array.from(weakSet).sort((x, y) => x - y);
    if (weakTables.length > 0) {
      practiceWeakBtn.classList.remove('hidden');
      practiceWeakBtn.dataset.weakTables = weakTables.join(',');
      practiceWeakBtn.textContent = `🎯 專攻錯題（${weakTables.join(', ')} 乘數）再戰`;
    } else {
      practiceWeakBtn.classList.add('hidden');
    }
  }

  function renderReviewBox(container, team) {
    if (team.missed.length === 0) {
      container.className = 'review-box perfect';
      container.innerHTML = `
        <h3>🌟 老師點評：表現滿分！</h3>
        <p>${escapeHtml(team.name)} 全部題目都答對，反應又準又快！下次可以試試勾選更多乘數表挑戰自己喔！</p>
      `;
      return;
    }

    // Count misses per multiplication table
    const tableCounts = new Map();
    const uniqueFacts = new Map();
    for (const m of team.missed) {
      tableCounts.set(m.table, (tableCounts.get(m.table) || 0) + 1);
      const factKey = `${m.a}×${m.b}`;
      if (!uniqueFacts.has(factKey)) {
        uniqueFacts.set(factKey, m);
      }
    }

    const sortedTables = Array.from(tableCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .map(([tbl]) => `${tbl} 的乘數表`);

    const topFacts = Array.from(uniqueFacts.values()).slice(0, 8);
    const chipsHtml = topFacts
      .map((f) => `<span class="review-chip">${f.a} × ${f.b} = <strong>${f.answer}</strong></span>`)
      .join('');

    container.className = 'review-box';
    container.innerHTML = `
      <h3>📚 建議溫習內容</h3>
      <p>建議重點複習：<strong>${sortedTables.slice(0, 3).join('、')}</strong>（共答錯或超時 ${team.missed.length} 題）</p>
      <div class="review-chips">${chipsHtml}</div>
    `;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function bindSummaryEvents() {
    playAgainBtn.addEventListener('click', () => {
      window.soundFX.lockAnswer();
      startNewMatch();
    });

    practiceWeakBtn.addEventListener('click', () => {
      const raw = practiceWeakBtn.dataset.weakTables || '';
      const parsed = raw
        .split(',')
        .map(Number)
        .filter((n) => n >= 2 && n <= 9);
      if (parsed.length > 0) {
        config.tables = parsed;
        updateTablesUI();
      }
      window.soundFX.lockAnswer();
      startNewMatch();
    });

    backHomeBtn.addEventListener('click', () => {
      window.soundFX.tap(520);
      showScreen('home');
    });
  }

  // Boot!
  init();
})();
