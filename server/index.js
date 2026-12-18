require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { MONGODB_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Set MONGODB_URI and JWT_SECRET (see .env.example).');
  process.exit(1);
}

const User = mongoose.model('User', new mongoose.Schema(
  { email: { type: String, required: true, unique: true, lowercase: true, trim: true }, password: { type: String, required: true } },
  { timestamps: true }
));
const Task = mongoose.model('Task', new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    done: { type: Boolean, default: false },
  },
  { timestamps: true }
));

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '10kb' }));

const sign = (u) => jwt.sign({ id: u._id }, JWT_SECRET, { expiresIn: '7d' });
const auth = (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    req.uid = jwt.verify(token, JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ message: 'Please log in again.' });
  }
};
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, message: { message: 'Too many tries. Wait a few minutes.' } });
const validCreds = (e, p) => typeof e === 'string' && /^\S+@\S+\.\S+$/.test(e) && typeof p === 'string' && p.length >= 6;
const cleanTitle = (t) => (typeof t === 'string' ? t.trim().slice(0, 120) : '');

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/auth/register', authLimit, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!validCreds(email, password)) return res.status(400).json({ message: 'Enter a valid email and a password with 6 or more characters.' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'This email already has an account. Try logging in.' });
    const user = await User.create({ email, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ token: sign(user), email: user.email });
  } catch (e) { next(e); }
});

app.post('/api/auth/login', authLimit, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = typeof email === 'string' ? await User.findOne({ email: email.toLowerCase() }) : null;
    if (!user || typeof password !== 'string' || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Wrong email or password.' });
    res.json({ token: sign(user), email: user.email });
  } catch (e) { next(e); }
});

app.get('/api/tasks', auth, async (req, res, next) => {
  try { res.json(await Task.find({ user: req.uid }).sort({ createdAt: 1 })); } catch (e) { next(e); }
});

app.post('/api/tasks', auth, async (req, res, next) => {
  try {
    const title = cleanTitle(req.body.title);
    if (!title) return res.status(400).json({ message: 'Write a task first.' });
    res.status(201).json(await Task.create({ user: req.uid, title }));
  } catch (e) { next(e); }
});

app.patch('/api/tasks/:id', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Task not found.' });
    const update = {};
    if (typeof req.body.done === 'boolean') update.done = req.body.done;
    if (req.body.title !== undefined) {
      const title = cleanTitle(req.body.title);
      if (!title) return res.status(400).json({ message: 'The task cannot be empty.' });
      update.title = title;
    }
    const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.uid }, update, { new: true });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (e) { next(e); }
});

app.delete('/api/tasks/:id', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Task not found.' });
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.uid });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

const dist = path.join(__dirname, '../client/dist');
app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

mongoose.connect(MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`Voice Diary running on port ${PORT}`)))
  .catch((e) => { console.error('Database connection failed:', e.message); process.exit(1); });
