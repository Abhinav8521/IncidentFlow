import User from '../models/User.js';

export async function listEngineers(_req, res) {
  const engineers = await User.find({ role: 'engineer' })
    .select('name email')
    .sort({ name: 1 })
    .lean();

  res.json(engineers);
}
