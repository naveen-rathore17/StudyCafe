import React from "react";
import { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";

const today = () => new Date().toLocaleDateString("en-CA");
const fmt = (s) =>
  `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const pretty = (d) =>
  new Date(`${d}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const emptyProfile = { name: "", dream: "", domain: "" };

export default function App() {
  const [profile, setProfile] = useState(
    () =>
      JSON.parse(localStorage.getItem("study-profile") || "null") ||
      emptyProfile,
  );
  const [sessions, setSessions] = useState(() =>
    JSON.parse(localStorage.getItem("study-sessions") || "[]"),
  );
  const [marks, setMarks] = useState(() =>
    JSON.parse(localStorage.getItem("study-marks") || "{}"),
  );
  const [setup, setSetup] = useState(!profile.name);
  const [hours, setHours] = useState("1");
  const [minutes, setMinutes] = useState("00");
  const [remaining, setRemaining] = useState(0);
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState(null);
  const [month, setMonth] = useState(new Date());
  const [now, setNow] = useState(Date.now());

  useEffect(
    () => localStorage.setItem("study-profile", JSON.stringify(profile)),
    [profile],
  );
  useEffect(
    () => localStorage.setItem("study-sessions", JSON.stringify(sessions)),
    [sessions],
  );
  useEffect(
    () => localStorage.setItem("study-marks", JSON.stringify(marks)),
    [marks],
  );
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!running || !startedAt) return;
    const left = Math.max(
      0,
      Math.ceil((startedAt + remaining * 1000 - now) / 1000),
    );
    if (left === 0) {
      setRunning(false);
      setRemaining(0);
      setSessions((p) => [
        ...p,
        { date: today(), seconds: remaining, created: Date.now() },
      ]);
      setMarks((p) => ({ ...p, [today()]: true }));
    }
  }, [now, running, startedAt, remaining]);

  const todaySeconds = sessions
    .filter((x) => x.date === today())
    .reduce((a, x) => a + x.seconds, 0);
  const totalSeconds = sessions.reduce((a, x) => a + x.seconds, 0);
  const days = new Set(sessions.map((x) => x.date)).size;
  const start = () => {
    const sec = Math.max(
      1,
      (Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60,
    );
    setRemaining(sec);
    setStartedAt(Date.now());
    setRunning(true);
  };
  const pause = () => {
    if (running) {
      const left = Math.max(
        0,
        Math.ceil((startedAt + remaining * 1000 - Date.now()) / 1000),
      );
      setRemaining(left);
      setRunning(false);
    } else {
      setStartedAt(Date.now());
      setRunning(true);
    }
  };
  const reset = () => {
    setRunning(false);
    setRemaining(0);
    setStartedAt(null);
  };
  const toggleMark = (d) => setMarks((p) => ({ ...p, [d]: !p[d] }));
  const first = new Date(month.getFullYear(), month.getMonth(), 1),
    offset = (first.getDay() + 6) % 7,
    count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const dateKey = (n) =>
    `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
  const monthName = month.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  const sessionCount = sessions.filter((s) => s.date === today()).length;
  if (setup)
    return (
      <main className="setup-wrap">
        <section className="setup-card">
          <div className="brand">
            <span className="brand-icon">
              <BookOpen />
            </span>{" "}
            StudyCafe
          </div>
          <div className="eyebrow">YOUR PERSONAL STUDY COMPANION</div>
          <h1>
            Build your
            <br />
            <em>daily discipline.</em>
          </h1>
          <p className="muted">
            Pehle apne baare mein batao. Your study dashboard is just one step
            away.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (
                profile.name.trim() &&
                profile.dream.trim() &&
                profile.domain
              ) {
                setSetup(false);
              }
            }}
          >
            <label>Your name</label>
            <input
              required
              placeholder="e.g. Naveen"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
            <label>Your dream / goal</label>
            <input
              required
              placeholder="e.g. Become an AI Engineer"
              value={profile.dream}
              onChange={(e) =>
                setProfile({ ...profile, dream: e.target.value })
              }
            />
            <label>Choose your domain</label>
            <select
              required
              value={profile.domain}
              onChange={(e) =>
                setProfile({ ...profile, domain: e.target.value })
              }
            >
              <option value="">Select your domain</option>
              {[
                "AI / Machine Learning",
                "Web Development",
                "Government Job",
                "Teacher / Education",
                "Data Science",
                "Business / Entrepreneurship",
                "Other",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button className="primary full">
              Create my dashboard <span>→</span>
            </button>
          </form>
          <small className="muted">
            Your data stays in this browser on this device.
          </small>
        </section>
      </main>
    );

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">
            <BookOpen />
          </span>{" "}
          STUDYSPACE
        </div>
        <button className="ghost" onClick={() => setSetup(true)}>
          Edit profile
        </button>
      </header>
      <section className="welcome">
        <div>
          <div className="eyebrow">YOUR PERSONAL STUDY DASHBOARD</div>
          <h1>
            Keep going, {profile.name} <span>✦</span>
          </h1>
          <p className="muted">
            Dream: <b>{profile.dream}</b> <i>·</i> {profile.domain}
          </p>
        </div>
        <div className="date-pill">
          <CalendarDays size={16} />
          {pretty(today())}
        </div>
      </section>
      <section className="stats">
        <article className="stat">
          <span className="stat-icon">
            <Clock3 />
          </span>
          <div>
            <small>STUDIED TODAY</small>
            <strong>
              {(todaySeconds / 3600).toFixed(2)} <small>hrs</small>
            </strong>
            <p>
              {sessionCount} completed session{sessionCount === 1 ? "" : "s"}
            </p>
          </div>
        </article>
        <article className="stat">
          <span className="stat-icon">
            <Target />
          </span>
          <div>
            <small>TOTAL STUDY TIME</small>
            <strong>
              {(totalSeconds / 3600).toFixed(1)} <small>hrs</small>
            </strong>
            <p>All-time progress</p>
          </div>
        </article>
        <article className="stat">
          <span className="stat-icon">
            <Flame />
          </span>
          <div>
            <small>STUDY DAYS</small>
            <strong>{days}</strong>
            <p>Days with completed sessions</p>
          </div>
        </article>
      </section>
      <section className="main-grid">
        <article className="panel timer-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">FOCUS SESSION</div>
              <h2>Time to focus.</h2>
            </div>
            <span className="live-dot">● READY</span>
          </div>
          <p className="muted">
            Set a duration, start your session, and let the focus begin.
          </p>
          <div className="timer">
            {fmt(
              running
                ? Math.max(
                    0,
                    Math.ceil((startedAt + remaining * 1000 - now) / 1000),
                  )
                : remaining,
            )}
          </div>
          {!running && remaining === 0 && (
            <div className="duration">
              <label>
                HOURS{" "}
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                />
              </label>
              <span>:</span>
              <label>
                MINUTES{" "}
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                />
              </label>
            </div>
          )}
          <div className="timer-actions">
            {remaining === 0 ? (
              <button className="primary" onClick={start}>
                <Play size={17} fill="currentColor" /> Start studying
              </button>
            ) : (
              <>
                <button className="primary" onClick={pause}>
                  {running ? (
                    <>
                      <Pause size={17} /> Pause
                    </>
                  ) : (
                    <>
                      <Play size={17} /> Resume
                    </>
                  )}
                </button>
                <button className="secondary" onClick={reset}>
                  <RotateCcw size={16} /> Reset
                </button>
              </>
            )}
          </div>
          {running && (
            <p className="session-note">
              Focus mode is on. Your session will be saved when the timer
              finishes.
            </p>
          )}
        </article>
        <article className="panel calendar-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">YOUR CONSISTENCY</div>
              <h2>Study calendar</h2>
            </div>
            <CalendarDays className="heading-icon" />
          </div>
          <div className="month-nav">
            <button
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
              }
            >
              ‹
            </button>
            <b>{monthName}</b>
            <button
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
              }
            >
              ›
            </button>
          </div>
          <div className="calendar-grid">
            {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((x) => (
              <span className="weekday" key={x}>
                {x}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={"blank" + i} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const d = dateKey(i + 1),
                studied = !!marks[d] || sessions.some((s) => s.date === d);
              return (
                <button
                  key={d}
                  title={
                    studied
                      ? "Studied — click to change mark"
                      : "Not marked — click to mark"
                  }
                  onClick={() => toggleMark(d)}
                  className={`day ${studied ? "studied" : ""} ${d === today() ? "today" : ""}`}
                >
                  {i + 1}
                  {studied && <span>✓</span>}
                </button>
              );
            })}
          </div>
          <div className="legend">
            <span>
              <i className="legend-dot done" /> Studied
            </span>
            <span>
              <i className="legend-dot" /> Not marked
            </span>
          </div>
          <p className="calendar-tip">
            Calendar date par click karke manually bhi study mark/unmark kar
            sakte ho.
          </p>
        </article>
      </section>
      <section className="panel history">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">YOUR PROGRESS</div>
            <h2>Recent sessions</h2>
          </div>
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
              .reverse()
              .slice(0, 8)
              .map((s, i) => (
                <div className="session-row" key={s.created || i}>
                  <span className="check">
                    <CheckCircle2 />
                  </span>
                  <div>
                    <b>{pretty(s.date)}</b>
                    <small>Focus session completed</small>
                  </div>
                  <strong>{(s.seconds / 3600).toFixed(2)} hrs</strong>
                </div>
              ))}
          </div>
        )}
      </section>
      <footer>
        Small steps. Consistent effort. Big dreams. <span>✦</span>
      </footer>
    </main>
  );
}
