/* Any language to English. The browser's own translator when it has one, otherwise the MyMemory web service. */
export const NAMES = { en: 'English', hi: 'Hindi', es: 'Spanish', fr: 'French', de: 'German', pt: 'Portuguese', it: 'Italian', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', mr: 'Marathi', gu: 'Gujarati', pa: 'Punjabi', ur: 'Urdu', ar: 'Arabic', zh: 'Chinese', ja: 'Japanese', ko: 'Korean', ru: 'Russian', el: 'Greek', nl: 'Dutch' };
export const VOICES = [['en-US', 'English'], ['hi-IN', 'Hindi'], ['es-ES', 'Spanish'], ['fr-FR', 'French'], ['de-DE', 'German'], ['pt-BR', 'Portuguese'], ['it-IT', 'Italian'], ['bn-IN', 'Bengali'], ['ta-IN', 'Tamil'], ['te-IN', 'Telugu'], ['mr-IN', 'Marathi'], ['gu-IN', 'Gujarati'], ['ur-PK', 'Urdu'], ['ar-SA', 'Arabic'], ['zh-CN', 'Chinese'], ['ja-JP', 'Japanese'], ['ko-KR', 'Korean'], ['ru-RU', 'Russian']];
const SCRIPTS = [[/[\u0900-\u097F]/, 'hi'], [/[\u0980-\u09FF]/, 'bn'], [/[\u0B80-\u0BFF]/, 'ta'], [/[\u0C00-\u0C7F]/, 'te'], [/[\u0A80-\u0AFF]/, 'gu'], [/[\u0A00-\u0A7F]/, 'pa'], [/[\u0600-\u06FF]/, 'ar'], [/[\u3040-\u30FF]/, 'ja'], [/[\uAC00-\uD7AF]/, 'ko'], [/[\u4E00-\u9FFF]/, 'zh'], [/[\u0400-\u04FF]/, 'ru'], [/[\u0370-\u03FF]/, 'el']];
const STOP = {
  en: 'the a an is are am i you my your to of and in it that this what where how not do please thank we they he she have want can hello me name help',
  es: 'el la los las de que y en un una es mi tu por para con no se lo yo está estoy dónde donde qué gracias hermana trabaja hola quiero tengo necesito agua hambre buenos buenas días me llamo eres cómo ayuda favor',
  fr: 'le la les de des et en un une est je tu mon ma pas que pour avec où merci suis vous nous ne bonjour veux besoin aide ai appelle comment comprends eau faim',
  de: 'der die das und ist ich du nicht ein eine mein zu mit wo danke bin sie wir hallo heiße wie brauche möchte hilfe',
  pt: 'o os as de que e em um uma é eu meu minha não para com onde obrigado obrigada estou olá quero preciso ajuda',
  it: 'il lo gli le di che e in un una è io mio mia non per con dove grazie sono ciao voglio aiuto bisogno chiamo',
};
const within = (p, ms) => Promise.race([p, new Promise((_, no) => { setTimeout(() => no(new Error('timed out')), ms); })]);
export async function detect(text, knows) {
  for (const [re, code] of SCRIPTS) if (re.test(text)) return code;
  const words = text.toLowerCase().match(/\p{L}+/gu) || []; let best = 'en'; let score = 0;
  for (const [code, list] of Object.entries(STOP)) { const all = new Set(list.split(' ')); const n = words.filter((w) => all.has(w)).length; if (n > score) { score = n; best = code; } }
  if (/[¿¡ñ]/.test(text)) return 'es';
  if (best !== 'en' && score >= Math.min(2, words.length)) return best;
  if (words.length > 1 && !words.some(knows) && 'LanguageDetector' in self) {       // no word I know: ask the browser, but never wait long
    try { const d = await within(self.LanguageDetector.create(), 1500); const [top] = await within(d.detect(text), 1500); if (top && top.confidence > 0.7 && NAMES[top.detectedLanguage]) return top.detectedLanguage; } catch { /* treat it as English */ }
  }
  return 'en';
}
const decode = (s) => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
/** { en, code, by } where by is '', 'this browser' or 'MyMemory'. */
export async function toEnglish(text, code) {
  if (code === 'en') return { en: text, code, by: '' };
  if ('Translator' in self) {
    try {
      const pair = { sourceLanguage: code, targetLanguage: 'en' };
      if (await within(self.Translator.availability(pair), 1500) === 'available') { const t = await within(self.Translator.create(pair), 4000); return { en: await within(t.translate(text), 4000), code, by: 'this browser' }; }
    } catch { /* use the web service */ }
  }
  const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${code}|en`, { signal: AbortSignal.timeout(10000) });
  const j = await r.json(); const en = j?.responseData?.translatedText;
  if (!en || Number(j.responseStatus) !== 200) throw new Error('no translation');
  return { en: decode(en), code, by: 'MyMemory' };
}
