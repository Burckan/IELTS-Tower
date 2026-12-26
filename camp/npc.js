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
    greeting: 'Welcome to Base Camp. Someone carved “despite of” onto the archway again, so I am trusting you with a genuine Band 8 sentence.',
  },
  bram: {
    id: 'bram',
    name: 'Bram',
    role: 'Essay Peddler',
    robe: '#b83244',
    trim: '#ffd166',
    greeting: 'STEP RIGHT UP!! SPECIAL OFFER: 40% OFF THE CONCEPT OF “ON THE OTHER HAND”!! Pay me ONE crisp Band 8-9 IELTS sentence and claim free Cohesion Sparks!',
  },
};

const COMMA_ADVERBS = new Set([
  'however', 'furthermore', 'moreover', 'nevertheless', 'nonetheless',
  'consequently', 'therefore', 'conversely', 'meanwhile', 'subsequently',
  'for instance', 'for example', 'in addition', 'in contrast', 'as a result',
  'on the other hand', 'first and foremost', 'to illustrate',
]);

const FORMAL_LEXIS = /\b(policy|policies|urban|economic|economy|emissions?|infrastructure|investment|public|research|education|sustainable|sustainability|funding|commuters?|residents?|government|renewable|healthcare|productivity|significant(?:ly)?|substantial(?:ly)?|evidence|impact|consequences?|inequality|population|technology|regulation|transport|transition|efficiency|environmental|academic|societ(?:y|al)|consumption|development|innovation|global|curriculum|legislation|initiative|employment|affordable|congestion)\b/i;
const CASUAL_REGISTER = /\b(don't|doesn't|didn't|can't|won't|isn't|aren't|it's|they're|we're|gonna|wanna|kinda|lots of|a lot of|stuff|things|super|cool)\b/i;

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

  // Punctuation & semicolon vs comma-splice tips for conjunctive adverbs (friendly Band 8-9 polish; still rewards well-formed sentences)
  if (COMMA_ADVERBS.has(want)) {
    const startsWith = new RegExp(`^${escaped}\\b`, 'i').test(trimmed);
    const hasComma = new RegExp(`^${escaped}\\s*,`, 'i').test(trimmed);
    if (startsWith && !hasComma) {
      return {
        ok: true,
        polish: `Band 8-9 tip: put a comma right after sentence-initial “${targetLinker},” in IELTS Academic Writing.`,
      };
    }
    const spliceMatch = trimmed.match(new RegExp(`([^;.?!]+),\\s*(${escaped})\\b(\\s*,)?(.*)`, 'i'));
    if (spliceMatch && !startsWith) {
      const beforeWords = spliceMatch[1].trim().split(/\s+/).filter(Boolean).length;
      const hasAfterComma = Boolean(spliceMatch[3]);
      const afterWords = spliceMatch[4].trim().split(/\s+/).filter(Boolean).length;
      if ((beforeWords >= 3 && !hasAfterComma && afterWords >= 3) || (beforeWords >= 4 && afterWords >= 3)) {
        return {
          ok: true,
          polish: `Band 8-9 tip: avoid a comma splice before “${targetLinker}” — join two full clauses with a semicolon (“; ${targetLinker.toLowerCase()},”) or start a new sentence.`,
        };
      }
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
    const want = cleanText(this.linker).replace(/[,.;:?!]/g, '').trim();
    const punctCue = COMMA_ADVERBS.has(want)
      ? ` Pair it with a full stop or semicolon (“; ${this.linker.toLowerCase()},”) rather than a comma splice.`
      : '';
    const line = this.mentor.id === 'beatrice'
      ? `Study this pattern: “${model}”${punctCue} Now compose one of your own using “${this.linker}”.`
      : `INSIDER SAMPLE!! “${model}”${punctCue} Now pitch me YOUR original sentence with “${this.linker}”!`;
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
    if (/^(hi|hello|hey|good morning|good evening)\b/.test(low) && words.length <= 4) {
      const r = this.mentor.id === 'beatrice'
        ? `Good day. Polite climbers reach Band 8 faster. Try a sentence with “${this.linker}”.`
        : `HELLO FELLOW SCHOLAR!! Ready for our UNLIMITED COHESION BUNDLE?! Give me a sentence with “${this.linker}”!`;
      this.messages.push({ who: 'npc', text: r });
      return { reply: r, rewarded: false, q: this.q };
    }

    const ev = evaluateLinkerSentence(text, this.linker);
    if (ev.reason === 'missing') {
      if (low.includes('semicolon') || low.includes('comma splice') || low.includes('conspiracy') || low.includes('plants')) {
        const r = this.mentor.id === 'beatrice'
          ? `That is precisely what a rogue comma splice would want you to believe. Between two full clauses, “; however,” beats “, however,” every time — now prove your loyalty with “${this.linker}”.`
          : `SEMICOLONS?! I SELL THOSE IN BULK — THREE FOR THE PRICE OF FOUR!! Drop “; however,” to obliterate comma splices on sight! First, show me “${this.linker}” in a sentence!`;
        this.messages.push({ who: 'npc', text: r });
        return { reply: r, rewarded: false, q: this.q };
      }
      if (low.includes('insurance') || low.includes('subscription') || low.includes('price') || low.includes('buy')) {
        const r = this.mentor.id === 'bram'
          ? `EMERGENCY COMMA INSURANCE IS NORMALLY 19.95 GOLD COINS — BUT WRITE ONE SENTENCE WITH “${this.linker}” AND IT’S ON THE HOUSE!!`
          : `Ignore Bram’s “Comma Insurance”. You only need clear syntax and formal register — use “${this.linker}” in a full sentence.`;
        this.messages.push({ who: 'npc', text: r });
        return { reply: r, rewarded: false, q: this.q };
      }
      if (low.includes('register') || low.includes('formal') || low.includes('band 8') || low.includes('band 9')) {
        const r = this.mentor.id === 'beatrice'
          ? `Band 8-9 cohesion feels invisible: expand contractions, link full clauses with semicolons rather than comma splices, and vary your transitions. Now craft a sentence with “${this.linker}”.`
          : `SECRET BAND 9 FORMULA!! Formal vocabulary + ZERO comma splices + effortless transitions = EXAMINER APPLAUSE!! Prove it right now with “${this.linker}”!`;
        this.messages.push({ who: 'npc', text: r });
        return { reply: r, rewarded: false, q: this.q };
      }
    }
    if (ev.reason === 'trap') {
      const r = this.mentor.id === 'beatrice'
        ? `Hold on — I spotted “${ev.trap}”. ${ev.note} Try once more with “${this.linker}”.`
        : `RED ALERT!! “${ev.trap}” VOIDED THE WARRANTY!! ${ev.note} Fix it and try again!`;
      this.messages.push({ who: 'npc', text: r });
      return { reply: r, rewarded: false, q: this.q, trap: ev.trap };
    }
    if (ev.reason === 'short') {
      const r = this.mentor.id === 'beatrice'
        ? `You included “${this.linker}”, yes — now build a complete academic sentence (at least five words) so the logical shift shows.`
        : `ALMOST A DEAL!! Wrap “${this.linker}” inside a full sentence of five or more words to unlock your Sparks!`;
      this.messages.push({ who: 'npc', text: r });
      return { reply: r, rewarded: false, q: this.q };
    }
    if (ev.ok) {
      this.completed += 1;
      const doneQ = this.q;
      const model = this.modelSentence(doneQ);
      const hasSemicolon = /;\s*[a-z]/i.test(text);
      const hasCasual = CASUAL_REGISTER.test(text);
      const formalPraise = !hasCasual && words.length >= 9 && FORMAL_LEXIS.test(text);
      const beatriceLines = [
        `Well constructed. “${doneQ.o[0]}” links your idea with crisp Band 8 clarity. (+2 sparks, +18% ascent)`,
        `Measured and logical. “${doneQ.o[0]}” guides the reader cleanly — examiners reward cohesion that never shouts. (+2 sparks, +18% ascent)`,
        `Disciplined syntax. “${doneQ.o[0]}” holds the clause boundary effortlessly, as proper prose should. (+2 sparks, +18% ascent)`,
      ];
      const bramLines = [
        `SOLD!! BAND 9 QUALITY RIGHT THERE!! Here’s +2 Cohesion Sparks and +18% Citadel Ascent!!`,
        `STOP THE PRESSES!! THAT “${doneQ.o[0]}” TRANSITION BELONGS IN AN EXAMINER’S MODEL BOOKLET!! +2 Cohesion Sparks and +18% Citadel Ascent!!`,
        `MASTERCLASS IN COHESION!! “${doneQ.o[0]}” clicked into place on cue — claim +2 Cohesion Sparks and +18% Citadel Ascent!!`,
      ];
      let base;
      if (hasSemicolon) {
        base = this.mentor.id === 'beatrice'
          ? `Exquisite semicolon discipline — not a comma splice in sight. “${doneQ.o[0]}” pivots the argument with Band 9 poise. (+2 sparks, +18% ascent)`
          : `A LIVE SEMICOLON IN THE WILD!! ZERO COMMA SPLICES!! PURE BAND 9 CRAFTSMANSHIP — take +2 Cohesion Sparks and +18% Citadel Ascent!!`;
      } else if (formalPraise) {
        base = this.mentor.id === 'beatrice'
          ? `Impeccable formal register and clean syntax — “${doneQ.o[0]}” elevates the whole argument. Examiners quietly award Band 8.5 for that restraint. (+2 sparks, +18% ascent)`
          : `FIVE-STAR ACADEMIC REGISTER!! NOT A SLANG WORD IN SIGHT!! Examiners will frame that “${doneQ.o[0]}” sentence — +2 Cohesion Sparks and +18% Citadel Ascent!!`;
      } else {
        base = this.mentor.id === 'beatrice'
          ? beatriceLines[(this.completed - 1) % beatriceLines.length]
          : bramLines[(this.completed - 1) % bramLines.length];
      }
      const registerTip = !ev.polish && hasCasual
        ? (this.mentor.id === 'beatrice'
          ? 'Band 8-9 register tip: expand contractions or casual phrasing in IELTS Task 2.'
          : 'PRO TIP: swap contractions or casual phrasing for full academic forms on exam day!')
        : null;
      const tip = ev.polish || registerTip;
      const praise = tip ? `${base} ${tip}` : base;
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
