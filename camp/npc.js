// Interactive Tower Mentors: deadpan Grammarian Beatrice and hyperactive Essay Peddler Bram.
// Evaluates real IELTS linker sentences offline with punctuation & grammar-trap detection; optional aiEndpoint supported.
import { cleanText, playableContext } from './rules.js';

export const MENTORS = {
  beatrice: {
    id: 'beatrice',
    name: 'Beatrice',
    role: 'Citadel Grammarian',
    robe: '#273469',
    trim: '#ffd166',
    greeting: 'Welcome to Base Camp. Someone carved “despite of” onto the archway again, so I am trusting you with a real sentence.',
  },
  bram: {
    id: 'bram',
    name: 'Bram',
    role: 'Essay Peddler',
    robe: '#b83244',
    trim: '#ffd166',
    greeting: 'STEP RIGHT UP!! SPECIAL OFFER: 40% OFF THE CONCEPT OF “ON THE OTHER HAND”!! Pay me ONE crisp IELTS sentence and get free Cohesion Sparks!',
  },
};

const COMMA_ADVERBS = new Set([
  'however', 'furthermore', 'moreover', 'nevertheless', 'nonetheless',
  'consequently', 'therefore', 'conversely', 'meanwhile', 'subsequently',
  'for instance', 'for example', 'in addition', 'in contrast', 'as a result',
  'on the other hand', 'first and foremost', 'to illustrate',
]);

export function evaluateLinkerSentence(raw, targetLinker) {
  const trimmed = String(raw || '').trim();
  const low = cleanText(trimmed);
  const want = cleanText(targetLinker).replace(/[,.;:?!]/g, '').trim();
  const words = low.replace(/[,.;:?!]/g, '').split(' ').filter(Boolean);

  if (!trimmed) return { ok: false, reason: 'empty' };

  // Classic IELTS linker errors checked before accepting
  if (/\bdespite of\b/.test(low)) {
    return { ok: false, reason: 'trap', trap: 'despite of', note: 'Never write “despite of” — use “despite + noun/V-ing” or “in spite of”.' };
  }
  if (/\b(although|even though|though)\b[^.?!]*\bbut\b/.test(low)) {
    return { ok: false, reason: 'trap', trap: 'although ... but', note: 'Use either “although” OR “but” — never both in the same sentence.' };
  }
  if (want === 'in spite of' && /\bin spite\b/.test(low) && !/\bin spite of\b/.test(low)) {
    return { ok: false, reason: 'trap', trap: 'in spite (missing of)', note: '“In spite” always needs “of” before the noun or -ing phrase.' };
  }

  const escaped = want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hasLinker = new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`).test(low.replace(/[,.;:?!]/g, ''));
  if (!hasLinker) return { ok: false, reason: 'missing' };

  if (words.length < Math.max(5, want.split(' ').length + 3)) {
    return { ok: false, reason: 'short' };
  }

  // Punctuation hint for sentence-initial conjunctive adverbs (friendly polish, still passes if well-formed, warns if missing comma)
  if (COMMA_ADVERBS.has(want)) {
    const startsWith = new RegExp(`^${escaped}\\b`, 'i').test(trimmed);
    const hasComma = new RegExp(`^${escaped}\\s*,`, 'i').test(trimmed);
    if (startsWith && !hasComma) {
      return {
        ok: true,
        polish: `Tip: put a comma right after sentence-initial “${targetLinker},” in IELTS Academic Writing.`,
      };
    }
  }
  return { ok: true, polish: null };
}

function pickQuestion(items, dueIds, usedIds) {
  const all = playableContext(items).filter(q => q.o[0].length <= 24 && !q.o[0].includes('urban sprawl'));
  // Prefer core cohesive linkers (ids < 1000) before preposition/collocation extras in BEYOND.
  const core = all.filter(q => typeof q.id !== 'number' || q.id < 1000);
  const pool = core.length ? core : all;
  const fresh = pool.filter(q => !usedIds.has(q.id));
  const list = fresh.length ? fresh : pool;
  const dueSet = new Set(dueIds || []);
  const dueMatch = list.filter(q => dueSet.has(q.id));
  const pickFrom = dueMatch.length ? dueMatch : list;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)];
}

export class MentorChat {
  constructor(mentorId, { items, due = [], aiEndpoint = null }) {
    this.mentor = MENTORS[mentorId] || MENTORS.beatrice;
    this.items = items;
    this.due = due;
    this.aiEndpoint = aiEndpoint;
    this.usedIds = new Set();
    this.completed = 0;
    this.messages = [];
    this.q = pickQuestion(items, due, this.usedIds);
    this.usedIds.add(this.q.id);
    this.messages.push({ who: 'npc', text: this.mentor.greeting });
    this.messages.push({ who: 'npc', text: this.promptFor(this.q) });
  }

  get linker() { return this.q.o[0]; }

  promptFor(q) {
    const rule = String(q.g || '').replace(/`([^`]+)`/g, '“$1”').replace(/[,.;:\s]+$/, '');
    return this.mentor.id === 'beatrice'
      ? `Write one academic sentence using “${q.o[0]}”. Rule: ${rule}.`
      : `DEAL TIME!! Drop “${q.o[0]}” into a real IELTS sentence (Rule: ${rule}) and claim +2 Sparks!`;
  }

  modelSentence(q = this.q) {
    return q.q.replace('________', q.o[0]);
  }

  hint() {
    const model = this.modelSentence();
    const line = this.mentor.id === 'beatrice'
      ? `Study this pattern: “${model}” Now compose one of your own using “${this.linker}”.`
      : `INSIDER SAMPLE!! “${model}” Now pitch me YOUR original sentence with “${this.linker}”!`;
    this.messages.push({ who: 'npc', text: line, model });
    return line;
  }

  nextChallenge() {
    this.q = pickQuestion(this.items, this.due, this.usedIds);
    this.usedIds.add(this.q.id);
    const p = this.promptFor(this.q);
    this.messages.push({ who: 'npc', text: p });
    return p;
  }

  replyOffline(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return null;
    this.messages.push({ who: 'player', text });
    const low = cleanText(text).replace(/[,.;:?!]/g, '');
    const words = low.split(' ').filter(Boolean);

    if (/^(help|hint|clue|example)$/.test(low)) {
      const r = this.hint();
      return { reply: r, rewarded: false, q: this.q };
    }
    if (/^(skip|next|another|new)$/.test(low)) {
      const r = (this.mentor.id === 'beatrice'
        ? `Very well — we shall save “${this.linker}” for the next floor. `
        : `SWITCHING STOCK!! `) + this.nextChallenge();
      return { reply: r, rewarded: false, q: this.q };
    }
    if (low.includes('semicolon') || low.includes('conspiracy') || low.includes('plants')) {
      const r = this.mentor.id === 'beatrice'
        ? `That is precisely what a rogue comma splice would want you to believe. Now prove your loyalty with a sentence using “${this.linker}”.`
        : `SEMICOLONS?! I SELL THOSE IN BULK — THREE FOR THE PRICE OF FOUR!! First, show me “${this.linker}” in a sentence!`;
      this.messages.push({ who: 'npc', text: r });
      return { reply: r, rewarded: false, q: this.q };
    }
    if (/^(hi|hello|hey|good morning|good evening)\b/.test(low) && words.length <= 4) {
      const r = this.mentor.id === 'beatrice'
        ? `Good day. Polite climbers reach Band 8 faster. Try a sentence with “${this.linker}”.`
        : `HELLO FELLOW SCHOLAR!! Ready for our UNLIMITED COHESION BUNDLE?! Give me a sentence with “${this.linker}”!`;
      this.messages.push({ who: 'npc', text: r });
      return { reply: r, rewarded: false, q: this.q };
    }
    if (low.includes('insurance') || low.includes('subscription') || low.includes('price') || low.includes('buy')) {
      const r = this.mentor.id === 'bram'
        ? `EMERGENCY COMMA INSURANCE IS NORMALLY 19.95 GOLD COINS — BUT WRITE ONE SENTENCE WITH “${this.linker}” AND IT’S ON THE HOUSE!!`
        : `Ignore Bram’s “Comma Insurance”. You only need clear syntax — use “${this.linker}” in a full sentence.`;
      this.messages.push({ who: 'npc', text: r });
      return { reply: r, rewarded: false, q: this.q };
    }

    const ev = evaluateLinkerSentence(text, this.linker);
    if (ev.reason === 'trap') {
      const r = this.mentor.id === 'beatrice'
        ? `Hold on — I spotted “${ev.trap}”. ${ev.note} Try once more with “${this.linker}”.`
        : `RED ALERT!! “${ev.trap}” VOIDED THE WARRANTY!! ${ev.note} Fix it and try again!`;
      this.messages.push({ who: 'npc', text: r });
      return { reply: r, rewarded: false, q: this.q, trap: ev.trap };
    }
    if (ev.reason === 'short') {
      const r = this.mentor.id === 'beatrice'
        ? `You included “${this.linker}”, yes — now build a complete sentence (at least five words) so the logic shows.`
        : `ALMOST A DEAL!! Wrap “${this.linker}” inside a full sentence of five or more words to unlock your Sparks!`;
      this.messages.push({ who: 'npc', text: r });
      return { reply: r, rewarded: false, q: this.q };
    }
    if (ev.ok) {
      this.completed += 1;
      const doneQ = this.q;
      const model = this.modelSentence(doneQ);
      const base = this.mentor.id === 'beatrice'
        ? `Well constructed. “${doneQ.o[0]}” links your idea cleanly. (+2 sparks, +18% ascent)`
        : `SOLD!! BAND 9 QUALITY RIGHT THERE!! Here’s +2 Cohesion Sparks and +18% Citadel Ascent!!`;
      const praise = ev.polish ? `${base} ${ev.polish}` : base;
      this.messages.push({ who: 'npc', text: praise, good: true, model });
      this.nextChallenge();
      return { reply: praise, rewarded: true, q: doneQ, model };
    }

    const r = this.mentor.id === 'beatrice'
      ? `Readable prose, though “${this.linker}” didn’t appear. Work “${this.linker}” into your sentence — or type “hint”.`
      : `LOVE THE ENTHUSIASM, MISSING THE LINKER!! Drop “${this.linker}” into a full sentence, or type “hint” for a sample!`;
    this.messages.push({ who: 'npc', text: r });
    return { reply: r, rewarded: false, q: this.q };
  }

  async send(rawText) {
    if (this.aiEndpoint && typeof fetch === 'function' && navigator.onLine) {
      try {
        const res = await fetch(this.aiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mentor: this.mentor.id, linker: this.linker, rule: this.q.g, text: rawText }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.reply) {
            const local = this.replyOffline(rawText);
            if (local) {
              this.messages[this.messages.length - (local.rewarded ? 2 : 1)].text = data.reply;
              return { ...local, reply: data.reply, live: true };
            }
          }
        }
      } catch (_) {}
    }
    return this.replyOffline(rawText);
  }
}
