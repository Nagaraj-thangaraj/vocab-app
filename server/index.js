import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

const collation = { locale: 'en', strength: 2 }; // case ignore
const schema = new mongoose.Schema({
  type: { type: String, enum: ['word', 'idiom', 'phrasal', 'sentence', 'proverb', 'collocation', 'slang', 'grammar'], required: true },
  text: { type: String, required: true, trim: true },
  meaning: { type: String, required: true, trim: true },
}, { timestamps: true });
schema.index({ type: 1, text: 1 }, { unique: true, collation });
const Entry = mongoose.model('Entry', schema);

const app = express();
app.use(cors(), express.json());

const handle = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'Idhu already add pannirukeenga' });
    const bad = e.name === 'ValidationError' || e.name === 'CastError';
    res.status(bad ? 400 : 500).json({ error: e.message });
  }
};
const found = (res, doc) => doc ? res.json(doc) : res.status(404).json({ error: 'Kidaikkala' });

// Read: search + A-Z + pagination
app.get('/api/entries', handle(async (req, res) => {
  const type = String(req.query.type || 'word');
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
  const filter = { type };
  const q = String(req.query.search || '').trim();
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ text: rx }, { meaning: rx }];
  }
  const [items, total] = await Promise.all([
    Entry.find(filter).collation(collation).sort({ text: req.query.order === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit).limit(limit),
    Entry.countDocuments(filter),
  ]);
  res.json({ items, total, pages: Math.max(Math.ceil(total / limit), 1) });
}));

app.post('/api/entries', handle(async (req, res) => {
  const { type, text, meaning } = req.body;
  res.status(201).json(await Entry.create({ type, text, meaning }));
}));

app.put('/api/entries/:id', handle(async (req, res) => {
  const { text, meaning } = req.body;
  found(res, await Entry.findByIdAndUpdate(req.params.id, { text, meaning },
    { new: true, runValidators: true }));
}));

app.delete('/api/entries/:id', handle(async (req, res) => {
  found(res, await Entry.findByIdAndDelete(req.params.id));
}));

await mongoose.connect(process.env.MONGO_URI);
await Entry.init();
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server: http://localhost:${port}`));
