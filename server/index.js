import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

const collation = { locale: 'en', strength: 2 }; // case ignore
const schema = new mongoose.Schema({
  type: { type: String, required: true },
  text: { type: String, required: true, trim: true },
  meaning: { type: String, required: true, trim: true },
}, { timestamps: true });
schema.index({ type: 1, text: 1 }, { unique: true, collation });
const Entry = mongoose.model('Entry', schema);

// user add panra sections
const BUILTIN = ['word', 'idiom', 'phrasal', 'sentence', 'proverb', 'collocation', 'slang', 'grammar'];
// built-in sections oda default names (duplicate check ku)
const DEFAULTS = {
  word: ['vocabulary', 'word', 'words'],
  idiom: ['idiom', 'idioms'],
  phrasal: ['phrasal verb', 'phrasal verbs'],
  sentence: ['sentence', 'sentences'],
  proverb: ['proverb', 'proverbs'],
  collocation: ['collocation', 'collocations'],
  grammar: ['grammar note', 'grammar notes'],
};
const catSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 30 },
  color: { type: String, match: /^#[0-9a-f]{6}$/i, default: '#0f8f83' },
}, { timestamps: true });
catSchema.index({ name: 1 }, { unique: true, collation });
const Category = mongoose.model('Category', catSchema);

// vera section ku already indha name irukka?
async function nameTaken(name, ownKey) {
  const cats = await Category.find();
  const saved = new Set(cats.map((c) => c.key));
  const used = cats.filter((c) => c.key !== ownKey).map((c) => c.name);
  for (const [key, names] of Object.entries(DEFAULTS)) {
    if (key !== ownKey && !saved.has(key)) used.push(...names);
  }
  return used.some((n) => n.toLowerCase() === name.toLowerCase());
}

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

// Read: search + sort (latest / A-Z / Z-A) + pagination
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
  const sorts = { new: { createdAt: -1, _id: -1 }, asc: { text: 1 }, desc: { text: -1 } };
  const sort = sorts[req.query.order] || sorts.asc;
  const [items, total] = await Promise.all([
    Entry.find(filter).collation(collation).sort(sort)
      .skip((page - 1) * limit).limit(limit),
    Entry.countDocuments(filter),
  ]);
  res.json({ items, total, pages: Math.max(Math.ceil(total / limit), 1) });
}));

app.post('/api/entries', handle(async (req, res) => {
  const { type, text, meaning } = req.body;
  const known = BUILTIN.includes(type) || await Category.exists({ key: String(type) });
  if (!known) return res.status(400).json({ error: 'Andha section illa' });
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

app.get('/api/categories', handle(async (req, res) => {
  res.json(await Category.find().sort({ createdAt: 1 }));
}));

app.post('/api/categories', handle(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (await nameTaken(name)) return res.status(409).json({ error: 'Idhu already add pannirukeenga' });
  const key = 'c_' + new mongoose.Types.ObjectId();
  res.status(201).json(await Category.create({ key, name, color: req.body.color }));
}));

// section name edit
app.put('/api/categories/:key', handle(async (req, res) => {
  const { key } = req.params;
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Name type pannunga' });
  if (await nameTaken(name, key)) return res.status(409).json({ error: 'Idhu already add pannirukeenga' });
  // built-in section first time rename panna pudhu record create aagum
  const builtin = Object.hasOwn(DEFAULTS, key);
  found(res, await Category.findOneAndUpdate({ key }, { name },
    { new: true, runValidators: true, upsert: builtin, setDefaultsOnInsert: true }));
}));

// section delete panna adhula irukkura entries um delete aagum
app.delete('/api/categories/:key', handle(async (req, res) => {
  if (BUILTIN.includes(req.params.key)) return res.status(400).json({ error: 'Built-in section delete panna mudiyadhu' });
  const cat = await Category.findOne({ key: req.params.key });
  if (!cat) return found(res, null);
  await Entry.deleteMany({ type: cat.key });
  await cat.deleteOne();
  res.json(cat);
}));

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([Entry.init(), Category.init()]);
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server: http://localhost:${port}`));
