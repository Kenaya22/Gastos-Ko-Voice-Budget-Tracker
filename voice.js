/* Gastos Ko — voice helpers: speak (text-to-speech) and listen (speech recognition). */
(function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;
  let rec = null;
  let voices = [];

  function loadVoices() { try { voices = synth ? synth.getVoices() : []; } catch (e) { voices = []; } }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

  function pickVoice(lang) {
    if (!voices.length) loadVoices();
    const base = lang.split('-')[0];
    return voices.find(v => v.lang === lang) ||
      voices.find(v => /^(fil|tl)/i.test(v.lang) && base === 'fil') ||
      voices.find(v => v.lang === 'en-PH') ||
      voices.find(v => v.lang.startsWith(base)) ||
      voices.find(v => v.lang.startsWith('en')) || null;
  }

  const Voice = {
    canListen: !!SR,
    canSpeak: !!synth,
    muted: false,
    rate: 1,
    lang: 'fil-PH',
    listening: false,

    /** Speak text out loud. Resolves when finished (or right away if muted/unsupported). */
    speak(text) {
      return new Promise(resolve => {
        if (!synth || this.muted || !text) return resolve();
        try { synth.cancel(); } catch (e) {}
        const u = new SpeechSynthesisUtterance(text.replace(/₱\s?/g, '').replace(/(\d),(\d{3})/g, '$1$2'));
        const v = pickVoice(this.lang);
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = this.lang;
        u.rate = this.rate;
        let done = false;
        const finish = () => { if (!done) { done = true; clearTimeout(timer); resolve(); } };
        // onend sometimes never fires on mobile: safety timeout
        const timer = setTimeout(finish, 1500 + text.length * 90 / this.rate);
        u.onend = finish; u.onerror = finish;
        synth.speak(u);
      });
    },

    stopSpeaking() { try { synth && synth.cancel(); } catch (e) {} },

    /**
     * Listen once. Resolves with the transcript (string) or null.
     * opts.onInterim(text) — live text while speaking
     * opts.prefer(text) — return true for the alternative you prefer (e.g. one that has an amount)
     */
    listen(opts = {}) {
      return new Promise(resolve => {
        if (!SR) return resolve(null);
        this.abort();
        const r = new SR();
        rec = r;
        r.lang = opts.lang || this.lang;
        r.interimResults = true;
        r.maxAlternatives = 3;
        let finalText = '', error = null;
        r.onstart = () => { this.listening = true; opts.onStart && opts.onStart(); };
        r.onresult = ev => {
          let interim = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            const res = ev.results[i];
            if (res.isFinal) {
              let pick = res[0].transcript;
              if (opts.prefer) for (let a = 0; a < res.length; a++) if (opts.prefer(res[a].transcript)) { pick = res[a].transcript; break; }
              finalText += pick + ' ';
            } else interim += res[0].transcript;
          }
          opts.onInterim && opts.onInterim((finalText + interim).trim());
        };
        r.onerror = ev => { error = ev.error; };
        r.onend = () => {
          this.listening = false;
          if (rec === r) rec = null;
          // phone doesn't support Tagalog recognition: retry once in English (PH)
          if (error === 'language-not-supported' && !opts._fallback && r.lang !== 'en-PH') {
            this.lang = 'en-PH';
            return resolve(this.listen(Object.assign({}, opts, { lang: 'en-PH', _fallback: true })));
          }
          opts.onEnd && opts.onEnd(error);
          resolve(finalText.trim() || null);
        };
        try { r.start(); } catch (e) { this.listening = false; opts.onEnd && opts.onEnd('start'); resolve(null); }
      });
    },

    /** Stop listening but keep what was heard. */
    stop() { try { rec && rec.stop(); } catch (e) {} },
    /** Stop listening and throw away what was heard. */
    abort() { try { rec && rec.abort(); } catch (e) {} rec = null; this.listening = false; },

    errorText(code) {
      return ({
        'not-allowed': 'Payagan ang mikropono sa browser settings.',
        'service-not-allowed': 'Payagan ang mikropono sa browser settings.',
        'no-speech': 'Walang narinig. Subukan ulit.',
        'audio-capture': 'Walang mikroponong nakita.',
        'network': 'Kailangan ng internet para sa voice.',
        'language-not-supported': 'Hindi suportado ang wika. Palitan sa Developer → Settings.',
        'aborted': 'Pindutin ang mic para sumagot.',
        'start': 'Pindutin ang mic para magsalita.',
      })[code] || '';
    },
  };

  window.Voice = Voice;
})();
