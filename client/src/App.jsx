import { useState, useEffect, useRef } from 'react';
import toast, { Toaster } from 'react-hot-toast';

const IDEAS = ['Say my name out loud', 'Read one sentence aloud', 'Practise 5 words', 'Call a friend'];

const base = 'min-h-[56px] rounded-lg border-2 px-4 py-2 font-bold transition active:scale-[.98] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-60';
const btn = `${base} border-ink bg-white text-ink hover:bg-slate-100`;
const btnPrimary = `${base} border-brand bg-brand text-white hover:bg-brand-dark`;
const btnDanger = `${base} border-danger bg-danger text-white hover:opacity-90`;
const field = 'min-h-[56px] w-full rounded-lg border-2 border-ink bg-white px-3 py-2 text-ink';

async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || 'Something went wrong. Try again.'), { status: res.status });
  return data;
}

function speak(text) {
  if (!('speechSynthesis' in window)) return toast.error('Listening is not supported on this device.');
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

const Spinner = () => (
  <span className="inline-block h-5 w-5 animate-spin rounded-full border-4 border-current border-t-transparent align-middle motion-reduce:animate-none" aria-hidden="true" />
);

function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api(isLogin ? '/auth/login' : '/auth/register', { method: 'POST', body: { email, password } });
      toast.success(isLogin ? 'Welcome back!' : 'Account created. Welcome!');
      onAuth(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto mt-10 w-full max-w-md rounded-xl border-2 border-line bg-white p-6">
      <h1 className="text-3xl font-bold">Voice Diary</h1>
      <p className="mt-1 text-lg">{isLogin ? 'Log in to see your tasks.' : 'Make an account to save your tasks.'}</p>
      <form onSubmit={submit} className="mt-4">
        <label htmlFor="email" className="mb-1 mt-4 block font-bold">Email</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={field} />
        <label htmlFor="password" className="mb-1 mt-4 block font-bold">Password (6 or more characters)</label>
        <input id="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} required className={field} />
        {error && <p role="alert" className="mt-4 rounded-lg border-2 border-danger bg-red-50 px-4 py-3 font-bold text-danger">{error}</p>}
        <button disabled={busy} className={`${btnPrimary} mt-5 w-full text-lg`}>
          {busy ? <><Spinner /> Please wait…</> : isLogin ? 'Log in' : 'Create account'}
        </button>
      </form>
      <button onClick={() => { setMode(isLogin ? 'register' : 'login'); setError(''); }} className="mt-4 min-h-[56px] w-full font-bold text-brand underline">
        {isLogin ? 'New here? Create an account' : 'Have an account? Log in'}
      </button>
    </main>
  );
}

function TaskRow({ task, onToggle, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(task.title);
  const [confirming, setConfirming] = useState(false);
  const card = `mb-4 rounded-xl border-2 p-4 ${task.done ? 'border-success bg-green-50' : 'border-line bg-white'}`;

  if (editing) {
    return (
      <li className={card}>
        <input aria-label="Edit task" value={text} maxLength={120} autoFocus onChange={(e) => setText(e.target.value)} className={field}
          onKeyDown={async (e) => { if (e.key === 'Escape') { setEditing(false); setText(task.title); } }} />
        <div className="mt-3 flex gap-2">
          <button className={`${btnPrimary} flex-1`} onClick={async () => { if (await onSave(task._id, text)) setEditing(false); }}>Save</button>
          <button className={`${btn} flex-1`} onClick={() => { setEditing(false); setText(task.title); }}>Cancel</button>
        </div>
      </li>
    );
  }

  return (
    <li className={card}>
      <button onClick={() => onToggle(task)} aria-pressed={task.done} className="flex min-h-[64px] w-full items-center gap-4 rounded-lg p-2 text-left">
        <span className="w-10 text-center text-3xl" aria-hidden="true">{task.done ? '✔' : '○'}</span>
        <span className={`flex-1 break-words text-xl font-bold ${task.done ? 'line-through' : ''}`}>{task.title}</span>
        <span className={`rounded-md border-2 px-2 py-0.5 text-sm font-bold ${task.done ? 'text-success' : ''}`}>{task.done ? 'Done' : 'To do'}</span>
      </button>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={`${btn} flex-1 sm:flex-none`} onClick={() => speak(task.title)} aria-label={'Listen: ' + task.title}>🔊 Listen</button>
        <button className={`${btn} flex-1 sm:flex-none`} onClick={() => setEditing(true)} aria-label={'Edit: ' + task.title}>✏️ Edit</button>
        {confirming ? (
          <>
            <button className={`${btnDanger} flex-1 sm:flex-none`} onClick={() => onDelete(task._id)}>Yes, delete</button>
            <button className={`${btn} flex-1 sm:flex-none`} onClick={() => setConfirming(false)}>No</button>
          </>
        ) : (
          <button className={`${btn} flex-1 sm:flex-none`} onClick={() => setConfirming(true)} aria-label={'Delete: ' + task.title}>🗑 Delete</button>
        )}
      </div>
    </li>
  );
}

function Tasks({ session, onLogout }) {
  const { token, email } = session;
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const inputRef = useRef(null);

  const fail = (err) => {
    toast.error(err.message);
    if (err.status === 401) onLogout();
  };

  useEffect(() => {
    api('/tasks', { token }).then(setTasks).catch(fail).finally(() => setLoading(false));
  }, []);

  async function add(text) {
    if (!text.trim()) { toast.error('Write a task first.'); inputRef.current?.focus(); return; }
    setAdding(true);
    try {
      const t = await api('/tasks', { method: 'POST', token, body: { title: text } });
      setTasks((prev) => [...prev, t]);
      setTitle('');
      toast.success('Task added.');
      inputRef.current?.focus();
    } catch (err) { fail(err); } finally { setAdding(false); }
  }
  async function toggle(task) {
    try {
      const t = await api('/tasks/' + task._id, { method: 'PATCH', token, body: { done: !task.done } });
      setTasks((prev) => prev.map((x) => (x._id === t._id ? t : x)));
      toast.success(t.done ? 'Well done! Marked as done. 🎉' : 'Moved back to To do.');
    } catch (err) { fail(err); }
  }
  async function save(id, text) {
    try {
      const t = await api('/tasks/' + id, { method: 'PATCH', token, body: { title: text } });
      setTasks((prev) => prev.map((x) => (x._id === t._id ? t : x)));
      toast.success('Task updated.');
      return true;
    } catch (err) { fail(err); return false; }
  }
  async function remove(id) {
    try {
      await api('/tasks/' + id, { method: 'DELETE', token });
      setTasks((prev) => prev.filter((x) => x._id !== id));
      toast.success('Task deleted.');
    } catch (err) { fail(err); }
  }

  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  const pct = tasks.length ? Math.round((done.length / tasks.length) * 100) : 0;
  const row = (t) => <TaskRow key={t._id} task={t} onToggle={toggle} onSave={save} onDelete={remove} />;

  return (
    <main className="mx-auto w-full max-w-3xl p-5">
      <header className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">My tasks</h1>
          <p className="text-sm text-muted">{email}</p>
        </div>
        <button className={btn} onClick={() => { toast.success('You are logged out.'); onLogout(); }}>Log out</button>
      </header>

      {tasks.length > 0 && (
        <div className="mb-5 rounded-xl border-2 border-line bg-white p-4">
          <p className="font-bold">{done.length} of {tasks.length} done</p>
          <div className="mt-2 h-4 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Tasks done">
            <div className="h-full bg-success transition-all motion-reduce:transition-none" style={{ width: pct + '%' }} />
          </div>
          {pct === 100 && <p className="mt-2 font-bold text-success">All done. Great work today! 🎉</p>}
        </div>
      )}

      <form className="rounded-xl border-2 border-line bg-white p-5" onSubmit={(e) => { e.preventDefault(); add(title); }}>
        <label htmlFor="new" className="mb-1 block font-bold">New task</label>
        <input id="new" ref={inputRef} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Write one task" className={field} />
        <button disabled={adding} className={`${btnPrimary} mt-4 w-full text-lg`}>{adding ? <><Spinner /> Adding…</> : '➕ Add task'}</button>
        <p className="mb-2 mt-5 text-sm font-bold text-muted">Quick ideas</p>
        <div className="flex flex-wrap gap-2">
          {IDEAS.map((i) => (
            <button type="button" key={i} disabled={adding} onClick={() => add(i)}
              className="min-h-[48px] rounded-full border-2 border-brand bg-blue-50 px-4 text-sm font-bold text-brand hover:bg-blue-100 disabled:opacity-60">{i}</button>
          ))}
        </div>
      </form>

      {loading && <p className="mt-6 text-lg"><Spinner /> Loading your tasks…</p>}
      {!loading && tasks.length === 0 && (
        <div className="mt-6 rounded-xl border-2 border-dashed border-line bg-white p-6 text-center">
          <p className="text-3xl" aria-hidden="true">🗣️</p>
          <p className="mt-2 text-lg font-bold">No tasks yet</p>
          <p>Write one above, or tap a quick idea to start.</p>
        </div>
      )}

      {open.length > 0 && <section><h2 className="mb-3 mt-8 text-2xl font-bold">To do ({open.length})</h2><ul>{open.map(row)}</ul></section>}
      {done.length > 0 && <section><h2 className="mb-3 mt-8 text-2xl font-bold">Done ({done.length})</h2><ul>{done.map(row)}</ul></section>}
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vd-session')); } catch { return null; }
  });
  const set = (s) => {
    try { s ? localStorage.setItem('vd-session', JSON.stringify(s)) : localStorage.removeItem('vd-session'); } catch {}
    setSession(s);
  };
  return (
    <>
      <Toaster position="top-center" toastOptions={{
        duration: 3500,
        style: { fontSize: '1.05rem', fontWeight: 700, padding: '14px 18px', border: '2px solid #10213a', color: '#10213a' },
        error: { duration: 6000 },
      }} />
      {session ? <Tasks session={session} onLogout={() => set(null)} /> : <Auth onAuth={set} />}
    </>
  );
}
