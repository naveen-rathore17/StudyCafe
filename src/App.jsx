
import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Clock3,
  Flame,
  CalendarDays,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Target,
  Coffee,
  Sparkles
} from 'lucide-react';
import './style.css';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const fmt = s =>
  `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const pretty = d =>
  new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

const emptyProfile = { name: '', dream: '', domain: '' };

const getSaved = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

// Storage can be unavailable or full in some browser modes.
const saveSaved = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not save ${key} in this browser.`, error);
  }
};

export default function App() {
  const [profile, setProfile] = useState(() => getSaved('study-profile', emptyProfile));
  const [sessions, setSessions] = useState(() => getSaved('study-sessions', []));
  const [marks, setMarks] = useState(() => getSaved('study-marks', {}));

  const [setup, setSetup] = useState(() => !getSaved('study-profile', emptyProfile).name);

  const [hours, setHours] = useState('1');
  const [minutes, setMinutes] = useState('00');

  const [remaining, setRemaining] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState(null);
  const [alarmActive, setAlarmActive] = useState(false);
  const audioRef = useRef(null);

  const [month, setMonth] = useState(new Date());
  const [now, setNow] = useState(Date.now());

  // Save app data
  useEffect(() => {
    saveSaved('study-profile', profile);
  }, [profile]);

  useEffect(() => {
    saveSaved('study-sessions', sessions);
  }, [sessions]);

  useEffect(() => {
    saveSaved('study-marks', marks);
  }, [marks]);

  // Update clock
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  // Show the live countdown in the browser tab title.
  useEffect(() => {
    const title = running
      ? `${fmt(displayedRemaining)} | STUDYCAFE`
      : 'STUDYCAFE - Study Timer';
    document.title = title;
  }, [running, now, startedAt, remaining]);

  // Keep the alarm playing until the user dismisses it.
  useEffect(() => {
    if (!alarmActive || !audioRef.current) return;
    audioRef.current.loop = true;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => {
      // Browser audio permissions may require another user interaction.
    });
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, [alarmActive]);

  // Automatically save completed sessions
  useEffect(() => {
    if (!running || startedAt === null) return;

    const left = Math.max(
      0,
      Math.ceil((startedAt + remaining * 1000 - now) / 1000)
    );

    if (left === 0) {
      if (sessionTotal > 0) {
        const date = today();

        setSessions(prev => [
          ...prev,
          {
            date,
            seconds: sessionTotal,
            created: Date.now()
          }
        ]);

        setMarks(prev => ({ ...prev, [date]: true }));
      }

      setRunning(false);
      setRemaining(0);
      setStartedAt(null);
      setSessionTotal(0);
      setAlarmActive(true);
    }
  }, [now, running, startedAt, remaining, sessionTotal]);

  // Timer start
  const start = () => {
    const sec = Math.max(
      1,
      (Number(hours) || 0) * 3600 +
      (Number(minutes) || 0) * 60
    );

    // Prime the audio element during the Start click so the later alarm
    // is more likely to be allowed by the browser's autoplay policy.
    if (audioRef.current) {
      audioRef.current.volume = 1;
      audioRef.current.play().then(() => {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }).catch(() => {});
    }

    setAlarmActive(false);
    setSessionTotal(sec);
    setRemaining(sec);
    setStartedAt(Date.now());
    setRunning(true);
  };

  // Pause / Resume
  const pause = () => {
    if (running) {
      const left = Math.max(
        0,
        Math.ceil((startedAt + remaining * 1000 - Date.now()) / 1000)
      );

      setRemaining(left);
      setRunning(false);
      setStartedAt(null);
    } else {
      setStartedAt(Date.now());
      setRunning(true);
    }
  };

  // Save actual studied time even on reset
  const reset = () => {
    const left = running
      ? Math.max(
          0,
          Math.ceil((startedAt + remaining * 1000 - Date.now()) / 1000)
        )
      : remaining;

    const studied = Math.max(0, sessionTotal - left);

    if (studied > 0) {
      const date = today();

      setSessions(prev => [
        ...prev,
        {
          date,
          seconds: studied,
          created: Date.now()
        }
      ]);

      setMarks(prev => ({ ...prev, [date]: true }));
    }

    setRunning(false);
    setRemaining(0);
    setStartedAt(null);
    setSessionTotal(0);
    setAlarmActive(false);
  };

  // Study statistics
  const todaySeconds = sessions
    .filter(s => s.date === today())
    .reduce((sum, s) => sum + s.seconds, 0);

  const totalSeconds = sessions.reduce(
    (sum, s) => sum + s.seconds,
    0
  );

  const days = new Set(sessions.map(s => s.date)).size;

  const sessionCount = sessions.filter(
    s => s.date === today()
  ).length;

  // Calendar
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate();

  const dateKey = n =>
    `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;

  const monthName = month.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  const toggleMark = d => {
    const studied = marks[d] !== undefined
      ? marks[d]
      : sessions.some(s => s.date === d);

    setMarks(prev => ({
      ...prev,
      [d]: !studied
    }));
  };

  const displayedRemaining = running
    ? Math.max(
        0,
        Math.ceil((startedAt + remaining * 1000 - now) / 1000)
      )
    : remaining;

  // Profile setup screen
  if (setup) {
    return (
      <main className="setup-wrap">
        <section className="setup-card">

          <div className="brand">
            <span className="brand-icon"><Coffee /></span>
            STUDYCAFE
          </div>

          <div className="eyebrow">YOUR PERSONAL STUDY SPACE</div>

          <h1>
            Build your<br />
            <em>daily discipline.</em>
          </h1>

          <p className="muted">
            Pehle apne baare mein batao. Your study dashboard is just one step away.
          </p>

          <form onSubmit={e => {
            e.preventDefault();
            if (
              profile.name.trim() &&
              profile.dream.trim() &&
              profile.domain
            ) {
              setSetup(false);
            }
          }}>
            <label>Your name</label>
            <input
              required
              placeholder="Enter your name"
              value={profile.name}
              onChange={e => setProfile({ ...profile, name: e.target.value })}
            />

            <label>Your dream / goal</label>
            <input
              required
              placeholder="e.g. Become an AI Engineer"
              value={profile.dream}
              onChange={e => setProfile({ ...profile, dream: e.target.value })}
            />

            <label>Choose your domain</label>
            <select
              required
              value={profile.domain}
              onChange={e => setProfile({ ...profile, domain: e.target.value })}
            >
              <option value="">Select your domain</option>
              {[
                'AI / Machine Learning',
                'Web Development',
                'Government Job',
                'Teacher / Education',
                'Data Science',
                'Business / Entrepreneurship',
                'Other'
              ].map(x => <option key={x}>{x}</option>)}
            </select>

            <button className="primary full">
              Create my dashboard →
            </button>
          </form>

          <small className="muted">
            Your data stays in this browser on this device.
          </small>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">

      {/* HEADER */}
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon"><Coffee /></span>
          STUDYCAFE
        </div>

        <button className="ghost" onClick={() => setSetup(true)}>
          Edit profile
        </button>
      </header>

      {/* WELCOME */}
      <section className="welcome">
        <div>
          <div className="eyebrow">YOUR PERSONAL STUDY DASHBOARD</div>

          <h1>
            Keep going, {profile.name} <span>✦</span>
          </h1>

          <p className="muted">
            Dream: <b>{profile.dream}</b>
            <i> · </i>
            {profile.domain}
          </p>
        </div>

        <div className="date-pill">
          <CalendarDays size={16} />
          {pretty(today())}
        </div>
      </section>

      {/* STATS */}
      <section className="stats">

        <article className="stat">
          <span className="stat-icon"><Clock3 /></span>
          <div>
            <small>STUDIED TODAY</small>
            <strong>
              {(todaySeconds / 3600).toFixed(2)}
              <small> hrs</small>
            </strong>
            <p>{sessionCount} completed sessions</p>
          </div>
        </article>

        <article className="stat">
          <span className="stat-icon"><Target /></span>
          <div>
            <small>TOTAL STUDY TIME</small>
            <strong>
              {(totalSeconds / 3600).toFixed(1)}
              <small> hrs</small>
            </strong>
            <p>All-time progress</p>
          </div>
        </article>

        <article className="stat">
          <span className="stat-icon"><Flame /></span>
          <div>
            <small>STUDY DAYS</small>
            <strong>{days}</strong>
            <p>Days with study sessions</p>
          </div>
        </article>

      </section>

      {/* TIMER + CALENDAR */}
      <section className="main-grid">

        {/* TIMER */}
        <article className="panel timer-panel">

          <div className="panel-heading">
            <div>
              <div className="eyebrow">FOCUS SESSION</div>
              <h2>Time to focus.</h2>
            </div>

            <span className="live-dot">
              ● {running ? 'FOCUSING' : 'READY'}
            </span>
          </div>

          <p className="muted">
            Set a duration, start your session, and let the focus begin.
          </p>

          <div className="timer">
            {fmt(displayedRemaining)}
          </div>

          {!running && remaining === 0 && (
            <div className="duration">

              <label>
                HOURS
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={hours}
                  onChange={e => setHours(e.target.value)}
                />
              </label>

              <span>:</span>

              <label>
                MINUTES
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={minutes}
                  onChange={e => setMinutes(e.target.value)}
                />
              </label>

            </div>
          )}

          <div className="timer-actions">

            {remaining === 0 ? (
              <button className="primary" onClick={start}>
                <Play size={17} fill="currentColor" />
                Start studying
              </button>
            ) : (
              <>
                <button className="primary" onClick={pause}>
                  {running ? <Pause size={17} /> : <Play size={17} />}
                  {running ? 'Pause' : 'Resume'}
                </button>

                <button className="secondary" onClick={reset}>
                  <RotateCcw size={16} />
                  Reset & Save
                </button>
              </>
            )}

          </div>

          {running && (
            <p className="session-note">
              ✦ Focus mode is on. Your study time is being tracked.
            </p>
          )}

          {!running && remaining > 0 && (
            <p className="session-note">
              Session paused. Resume whenever you are ready.
            </p>
          )}

          {/* ANIMATED STUDY PLANET */}
          <div className="study-universe">

            <div className="universe-stars"></div>

            <div className="planet-scene">

              <div className="orbit orbit-one">
                <span className="orbit-dot"></span>
              </div>

              <div className="orbit orbit-two">
                <span className="orbit-dot second-dot"></span>
              </div>

              <div className="study-planet">
                <div className="planet-surface">
                  <span className="planet-crater crater-one"></span>
                  <span className="planet-crater crater-two"></span>
                  <span className="planet-crater crater-three"></span>
                </div>
              </div>

              <div className="planet-moon"></div>

            </div>

            <div className="universe-caption">
              <span>✦ YOUR STUDY UNIVERSE ✦</span>
              <h3>Every minute takes you closer.</h3>
              <p>Keep learning. Keep growing.</p>
            </div>

          </div>

        </article>

        {/* CALENDAR */}
        <article className="panel calendar-panel">

          <div className="panel-heading">
            <div>
              <div className="eyebrow">YOUR CONSISTENCY</div>
              <h2>Study calendar</h2>
            </div>
            <CalendarDays className="heading-icon" />
          </div>

          <div className="month-nav">

            <button onClick={() =>
              setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
            }>
              ‹
            </button>

            <b>{monthName}</b>

            <button onClick={() =>
              setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
            }>
              ›
            </button>

          </div>

          <div className="calendar-grid">

            {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(x => (
              <span className="weekday" key={x}>{x}</span>
            ))}

            {Array.from({ length: offset }, (_, i) => (
              <span key={'blank' + i}></span>
            ))}

            {Array.from({ length: count }, (_, i) => {

              const d = dateKey(i + 1);

              const studied = marks[d] !== undefined
                ? marks[d]
                : sessions.some(s => s.date === d);

              return (
                <button
                  key={d}
                  title={studied ? 'Studied — click to unmark' : 'Click to mark studied'}
                  onClick={() => toggleMark(d)}
                  className={`day ${studied ? 'studied' : ''} ${d === today() ? 'today' : ''}`}
                >
                  {i + 1}
                  {studied && <span>✓</span>}
                </button>
              );
            })}

          </div>

          <div className="legend">
            <span><i className="legend-dot done"></i> Studied</span>
            <span><i className="legend-dot"></i> Not marked</span>
          </div>

          <p className="calendar-tip">
            Calendar date par click karke manually bhi study mark/unmark kar sakte ho.
          </p>

        </article>

      </section>

      {/* RECENT SESSIONS */}
      <section className="panel history">

        <div className="panel-heading">
          <div>
            <div className="eyebrow">YOUR PROGRESS</div>
            <h2>Recent sessions</h2>
          </div>
          <Sparkles className="heading-icon" />
        </div>

        {sessions.length === 0 ? (

          <div className="empty">
            <BookOpen />
            <b>Your journey starts here.</b>
            <span>Complete your first focus session to see it here.</span>
          </div>

        ) : (

          <div className="session-list">

            {[...sessions]
              .sort((a, b) => b.created - a.created)
              .slice(0, 10)
              .map((s, i) => (

                <div className="session-row" key={s.created || i}>

                  <span className="check"><CheckCircle2 /></span>

                  <div>
                    <b>{pretty(s.date)}</b>
                    <small>Focus session completed</small>
                  </div>

                  <strong>
                    {(s.seconds / 3600).toFixed(2)} hrs
                  </strong>

                </div>

              ))}

          </div>

        )}

      </section>

      <audio ref={audioRef} src="/Happy_Day.mp3" preload="auto" />

      {alarmActive && (
        <div className="alarm-overlay" role="presentation">
          <section className="alarm-modal" role="dialog" aria-modal="true" aria-labelledby="alarm-title">
            <div className="alarm-bell">⏰</div>
            <div className="eyebrow">FOCUS SESSION COMPLETED</div>
            <h2 id="alarm-title">Time is up!</h2>
            <p>Your study session is complete. Great work!</p>
            <button
              className="primary alarm-stop"
              onClick={() => {
                setAlarmActive(false);
                if (audioRef.current) {
                  audioRef.current.pause();
                  audioRef.current.currentTime = 0;
                }
              }}
            >
              Stop alarm
            </button>
          </section>
        </div>
      )}

      {/* HOW IT WORKS */}
      <section className="panel how-it-works" aria-labelledby="how-it-works-title">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">A SIMPLE WAY TO STAY CONSISTENT</div>
            <h2 id="how-it-works-title">How STUDYCAFE Works</h2>
          </div>
          <BookOpen className="heading-icon" />
        </div>

        <p className="how-intro">
          STUDYCAFE is a personal study timer and progress tracker designed to help you plan focused sessions, build consistent habits, and review your study activity.
        </p>

        <div className="how-grid">
          <article className="how-step">
            <span className="how-number">01</span>
            <h3>Create your profile</h3>
            <p>Enter your name, learning goal, and study domain to set up your personal dashboard. Your profile is saved in this browser on this device.</p>
          </article>
          <article className="how-step">
            <span className="how-number">02</span>
            <h3>Set your focus time</h3>
            <p>Choose the number of hours and minutes for your study session, then select <strong>Start studying</strong> to begin the countdown.</p>
          </article>
          <article className="how-step">
            <span className="how-number">03</span>
            <h3>Pause or resume</h3>
            <p>Use <strong>Pause</strong> whenever you need a break and <strong>Resume</strong> when you are ready. Select <strong>Reset &amp; Save</strong> to end early and record the time studied.</p>
          </article>
          <article className="how-step">
            <span className="how-number">04</span>
            <h3>Review your progress</h3>
            <p>Your study statistics, recent sessions, and calendar help you review your activity. You can also manually mark or unmark a calendar date.</p>
          </article>
          <article className="how-step">
            <span className="how-number">05</span>
            <h3>Stop the completion alarm</h3>
            <p>When the countdown reaches zero, STUDYCAFE displays a completion alert and plays the configured alarm sound. Select <strong>Stop alarm</strong> to dismiss it.</p>
          </article>
        </div>

        <p className="how-note">
          <strong>Note:</strong> Your profile and study history are stored locally in this browser using localStorage. They are not automatically synced across devices. Keep this page open while a timer is running; browser and device settings may affect background audio playback.
        </p>
      </section>

      <footer>
        Small steps. Consistent effort. Big dreams.
        <span> ✦</span>
      </footer>

    </main>
  );
}
