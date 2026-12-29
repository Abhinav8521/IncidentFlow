import Counter from '../models/Counter.js';

/**
 * Generates a unique, human-readable incident key such as INC-1001.
 * Uses MongoDB's atomic $inc so concurrent creates never collide.
 */
export async function nextIncidentKey() {
  const counter = await Counter.findByIdAndUpdate(
    'incident',
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const number = counter.seq;
  return `INC-${number}`;
}
