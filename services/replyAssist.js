'use strict';
/**
 * V166 — Smart reply assistant (staff replies only).
 *
 * What it does with a draft the staff typed:
 *   1. FIXES the whole sentence, not only known typos: spelling (big dictionary), spacing, punctuation, capital
 *      letters, "i" → "I", doubled words, doubled punctuation, a closing full stop — and a small set of
 *      support-tone phrase upgrades ("send me ur email" → "Please send me your email address.").
 *   2. UNDERSTANDS what the draft is about (English, Arabic, Tunisian written in Latin letters) and offers a
 *      ready, professional reply for that situation as an alternative.
 *   3. With an AI key (ANTHROPIC_API_KEY / OPENAI_API_KEY — the same ones Sahbi uses) it rewrites the draft in the
 *      customer's language, keeping every link / e-mail / number / price exactly. If the AI is missing, slow or
 *      wrong, the offline engine above answers — the reply is never blocked.
 *
 * It NEVER changes links, @handles, #tags, e-mails, numbers, prices or code, and nothing leaves without a tap.
 */
const axios = require('axios');
const logger = require('../utils/logger');
const { DICT: BASE_DICT } = require('./typoFix');

// ── 1) dictionary (merged with the V162 list) ───────────────────────────────
const MORE = {
  // common slips
  recive: 'receive', recieve: 'receive', reciept: 'receipt', recipt: 'receipt', wating: 'waiting', waitng: 'waiting',
  tomorow: 'tomorrow', tomorro: 'tomorrow', todya: 'today', toady: 'today', tonite: 'tonight', tnx: 'thanks', thanks: 'thanks',
  thnks: 'thanks', thankyou: 'thank you', thankx: 'thanks', thanku: 'thank you', welcom: 'welcome', plese: 'please', plase: 'please',
  pleae: 'please', kindly: 'kindly', sory: 'sorry', soory: 'sorry', aplogies: 'apologies', apologys: 'apologies',
  confrim: 'confirm', confirmd: 'confirmed', cofirm: 'confirm', verfiy: 'verify', verfy: 'verify', veryfy: 'verify',
  chek: 'check', cheking: 'checking', chack: 'check', checkd: 'checked', cheked: 'checked',
  sned: 'send', snd: 'send', sennt: 'sent', sendd: 'send', sendin: 'sending', resend: 'resend', resending: 'resending',
  provid: 'provide', provde: 'provide', provided: 'provided', informaton: 'information', infomation: 'information', infromation: 'information',
  invitaion: 'invitation', invitaton: 'invitation', invtation: 'invitation', invit: 'invite', inviet: 'invite', invte: 'invite',
  acept: 'accept', accpet: 'accept', accepte: 'accept', acces: 'access', accesss: 'access', acess: 'access',
  logn: 'login', loggin: 'login', loging: 'logging', pasword: 'password', passwrod: 'password', pasword: 'password', passowrd: 'password',
  emial: 'email', emal: 'email', mial: 'mail', gmial: 'Gmail', gmai: 'Gmail', gmal: 'Gmail', hotmial: 'Hotmail',
  subscrption: 'subscription', subscribtion: 'subscription', subcription: 'subscription', subsription: 'subscription',
  perminant: 'permanent', permenant: 'permanent', premium: 'premium', premuim: 'premium', prmeium: 'premium',
  warrenty: 'warranty', garantee: 'guarantee', gaurantee: 'guarantee', guarentee: 'guarantee',
  replacment: 'replacement', replacemnt: 'replacement', replce: 'replace', refud: 'refund', refnd: 'refund', rufund: 'refund',
  deliverd: 'delivered', delievered: 'delivered', delivary: 'delivery', delivry: 'delivery', delievery: 'delivery',
  oder: 'order', ordr: 'order', ordeer: 'order', purchse: 'purchase', purchace: 'purchase', purcahse: 'purchase', bought: 'bought',
  paymnt: 'payment', pyament: 'payment', paymant: 'payment', transfered: 'transferred', transfer: 'transfer', trasnfer: 'transfer',
  recieved: 'received', receved: 'received', credted: 'credited', crediting: 'crediting', balence: 'balance', ballance: 'balance',
  workng: 'working', wroking: 'working', wokring: 'working', worked: 'worked', wrking: 'working', doesent: "doesn't", dosent: "doesn't",
  dnt: "don't", didnt: "didn't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't", cannot: 'cannot', cnt: "can't",
  thats: "that's", whats: "what's", heres: "here's", theres: "there's", youve: "you've", youll: "you'll",
  theyre: "they're", weve: "we've", werent: "weren't", hows: "how's", whos: "who's", itll: "it'll",
  jus: 'just', jst: 'just', stil: 'still', allready: 'already', alredy: 'already', alrady: 'already', alwys: 'always',
  anythng: 'anything', somthing: 'something', somthin: 'something', everthing: 'everything', everyting: 'everything', nothin: 'nothing',
  anyone: 'anyone', anywya: 'anyway', anyways: 'anyway', abit: 'a bit', atleast: 'at least', infact: 'in fact', inorder: 'in order',
  wihtin: 'within', withing: 'within', widhin: 'within', witout: 'without', whithout: 'without', durring: 'during', duing: 'during',
  befor: 'before', befroe: 'before', afther: 'after', aftr: 'after', beacuse: 'because', becouse: 'because', bcz: 'because', coz: 'because', cuz: 'because',
  thru: 'through', trough: 'through', thorugh: 'through', thoght: 'thought', thougth: 'thought', throught: 'thought',
  diffrent: 'different', diferent: 'different', differnt: 'different', imediately: 'immediately', immediatly: 'immediately', imediatly: 'immediately',
  quicly: 'quickly', quickky: 'quickly', quikly: 'quickly', soonn: 'soon', asap: 'as soon as possible', shortly: 'shortly',
  usualy: 'usually', ususally: 'usually', realy: 'really', reallly: 'really', actualy: 'actually', actully: 'actually', probaly: 'probably', probabely: 'probably',
  possibl: 'possible', posible: 'possible', imposible: 'impossible', neccessary: 'necessary', necesary: 'necessary', neccesary: 'necessary',
  usefull: 'useful', helpfull: 'helpful', helpfulll: 'helpful', carefull: 'careful', successfull: 'successful', thankfull: 'thankful',
  mistke: 'mistake', mistak: 'mistake', mistaken: 'mistaken', erorr: 'error', eror: 'error', erro: 'error', issu: 'issue', isue: 'issue', problam: 'problem', probelm: 'problem',
  wrnog: 'wrong', wornge: 'wrong', wrog: 'wrong', corect: 'correct', corrct: 'correct', corected: 'corrected', incorect: 'incorrect',
  sevice: 'service', servise: 'service', servic: 'service', suport: 'support', suppport: 'support', supprt: 'support', custmer: 'customer', custumer: 'customer', costumer: 'customer', costomer: 'customer',
  produt: 'product', prodcut: 'product', proudct: 'product', prduct: 'product', prodct: 'product', stok: 'stock', stoke: 'stock', avilable: 'available', avaialble: 'available', avalable: 'available',
  usr: 'user', usrname: 'username', usernmae: 'username', websit: 'website', webiste: 'website', wesbite: 'website', lisence: 'license', liscense: 'license',
  tem: 'team', teem: 'team', workspce: 'workspace', worspace: 'workspace', worksapce: 'workspace', memebr: 'member', membr: 'member', memeber: 'member', memebers: 'members',
  scren: 'screen', screnshot: 'screenshot', screeshot: 'screenshot', scrnshot: 'screenshot', scrennshot: 'screenshot', ss: 'screenshot',
  vedio: 'video', viedo: 'video', vidoe: 'video', phot: 'photo', pictuer: 'picture', pictre: 'picture', pic: 'picture', pics: 'pictures',
  mesage: 'message', messge: 'message', mesasge: 'message', msg: 'message', msgs: 'messages', mssg: 'message', chatt: 'chat',
  repley: 'reply', repy: 'reply', replly: 'reply', ansewr: 'answer', answr: 'answer', anwser: 'answer', questoin: 'question', quesiton: 'question', qestion: 'question',
  lnk: 'link', lnks: 'links', linkk: 'link', linkss: 'links', urls: 'URLs', url: 'URL', gemni: 'Gemini', gemeni: 'Gemini', geminy: 'Gemini', gemin: 'Gemini',
  chatgpt: 'ChatGPT', chat_gpt: 'ChatGPT', chargpt: 'ChatGPT', chatgbt: 'ChatGPT', canvaa: 'Canva', canba: 'Canva', cnva: 'Canva', capcutt: 'CapCut', youtub: 'YouTube', youtue: 'YouTube',
  spotfy: 'Spotify', spotifi: 'Spotify', netflex: 'Netflix', netflx: 'Netflix', adobee: 'Adobe', adobi: 'Adobe', telgram: 'Telegram', telegam: 'Telegram', telegrm: 'Telegram',
  binnace: 'Binance', binace: 'Binance', binanse: 'Binance', usdt: 'USDT', paypall: 'PayPal', payper: 'PayPal',
  mintue: 'minute', minite: 'minute', minuet: 'minute', minuets: 'minutes', secound: 'second', secod: 'second', hr: 'hour', hrs: 'hours', hou: 'hour',
  mnth: 'month', mounth: 'month', mnths: 'months', yeer: 'year', yrs: 'years', wek: 'week', weeek: 'week', dayy: 'day',
  okey: 'okay', okk: 'okay', okai: 'okay', yess: 'yes', yea: 'yes', yeah: 'yes', yep: 'yes', nope: 'no', noo: 'no',
  helo: 'hello', hllo: 'hello', helllo: 'hello', hii: 'hi', heyy: 'hey', gud: 'good', goood: 'good', morning: 'morning', evning: 'evening', nite: 'night',
  wlcome: 'welcome', youre: "you're", yourself: 'yourself', urself: 'yourself', ppl: 'people', peple: 'people', pepole: 'people', prson: 'person', persn: 'person',
  tryed: 'tried', triying: 'trying', tring: 'trying', tryin: 'trying', usng: 'using', usin: 'using', useing: 'using', usd: 'used', bein: 'being', beeen: 'been', gonna: 'going to', wanna: 'want to', gotta: 'have to',
  shold: 'should', shouldd: 'should', wold: 'would', woud: 'would', cld: 'could', cuold: 'could', migth: 'might', mgiht: 'might',
  somthing: 'something', someting: 'something', somone: 'someone', sombody: 'somebody', ther: 'there', thre: 'there', thier: 'their', theyr: "they're",
  evrything: 'everything', evryone: 'everyone', everyon: 'everyone', evry: 'every', evrey: 'every', enough: 'enough', enogh: 'enough', enuf: 'enough',
  begining: 'beginning', beggining: 'beginning', finnaly: 'finally', finaly: 'finally', finall: 'final', compleate: 'complete', complet: 'complete', completd: 'completed', compelted: 'completed',
  proccess: 'process', proces: 'process', procesing: 'processing', proccessing: 'processing', procssing: 'processing', compleated: 'completed',
  updat: 'update', updte: 'update', updted: 'updated', upgrd: 'upgrade', instal: 'install', instll: 'install', instaled: 'installed', downlod: 'download', dowload: 'download', uplod: 'upload',
  chang: 'change', chnge: 'change', chaged: 'changed', chnged: 'changed', chanage: 'change', renw: 'renew', renewl: 'renewal', renwal: 'renewal', expir: 'expire', expird: 'expired', expiry: 'expiry', expration: 'expiration',
  extention: 'extension', extnd: 'extend', exend: 'extend', remindr: 'reminder', remnder: 'reminder', noitce: 'notice', notic: 'notice', notifcation: 'notification',
  contct: 'contact', contac: 'contact', contacte: 'contact', conact: 'contact', directy: 'directly', direclty: 'directly', direct: 'direct', privat: 'private', priavte: 'private',
};
// V167.75: words the agent types fast
Object.assign(MORE, {
  autosyste: 'automated system', autosystem: 'automated system', autosys: 'automated system', autosytem: 'automated system',
  automatique: 'automatic', automatik: 'automatic', autmatic: 'automatic', automatc: 'automatic', automaticly: 'automatically', automaticaly: 'automatically',
  systme: 'system', sytem: 'system', systm: 'system', bote: 'bot', boot: 'bot',
  gogle: 'Google', googel: 'Google', gooogle: 'Google', acc: 'account', accs: 'accounts', acount: 'account', accout: 'account', sub: 'subscription', subs: 'subscriptions', sena: 'send',
});
const DICT = { ...BASE_DICT, ...MORE };
// short words that stay in CAPITALS when a shouted draft is put in sentence case
const ACRONYMS = new Set(['usdt', 'usd', 'eur', 'tnd', 'vpn', 'id', 'ids', 'otp', 'api', 'pin', 'url', 'urls', 'vip', 'ai', 'gpt', 'pdf', 'ip', 'sms', 'faq', 'btc', 'eth', 'trx', 'bep20', 'trc20', 'erc20', 'qr', 'pc', 'ios', 'tv', 'hd', 'uhd', 'ok', 'dm', 'nft', 'kyc', 'gmt']);
const BRANDS = { chatgpt: 'ChatGPT', gemini: 'Gemini', canva: 'Canva', google: 'Google', youtube: 'YouTube', telegram: 'Telegram', binance: 'Binance', netflix: 'Netflix', spotify: 'Spotify', adobe: 'Adobe', capcut: 'CapCut', openai: 'OpenAI', paypal: 'PayPal', gmail: 'Gmail', xiaomi: 'Xiaomi', microsoft: 'Microsoft', office: 'Office', windows: 'Windows', apple: 'Apple', iphone: 'iPhone', android: 'Android', whatsapp: 'WhatsApp', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', perplexity: 'Perplexity', grok: 'Grok', claude: 'Claude', copilot: 'Copilot', duolingo: 'Duolingo', surfshark: 'Surfshark', nordvpn: 'NordVPN', digitrust: 'DIGITRUST' };
/** A draft typed in CAPITALS → lower case (acronyms and brand names kept), so it reads like a normal sentence. */
function unshout(t) {
  const letters = t.replace(/\u0001\d+\u0002/g, '').replace(/[^A-Za-z]/g, '');
  if (letters.length < 6) return null;
  const up = letters.replace(/[^A-Z]/g, '').length;
  if (up / letters.length < 0.8) return null;
  return t.replace(/[A-Za-z][A-Za-z0-9']*/g, (w) => {
    const k = w.toLowerCase();
    if (ACRONYMS.has(k)) return w.toUpperCase();
    if (BRANDS[k]) return BRANDS[k];
    return k;
  });
}
// words that are valid as written and must never be "corrected" even if a dictionary key collides
const KEEP = new Set(['its', 'ill', 'im', 'ive', 'activate', 'thanks', 'resend', 'bought', 'cannot', 'morning', 'kindly', 'premium', 'direct', 'enough',
  'anyone', 'worked', 'shortly', 'transfer', 'actually', 'final', 'chat', 'usd', 'ss', 'pic', 'pics', 'url', 'urls', 'hr', 'hrs', 'msg', 'msgs', 'asap', 'usdt', 'yeah', 'yep', 'nope', 'gonna', 'wanna', 'gotta', 'yea']);
// contractions the owner may want kept short; "its"/"ill"/"im" collide with real words so they are only fixed when standalone-lower in V162 list
const SAFE_SKIP = new Set(['its', 'ill', 'im', 'ive']);

// ── protected tokens (links, @, #, e-mail, numbers/prices, code) ────────────
const PROTECT = /(https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|[@#\/][\w.\-]+|`[^`]*`|<[^>]+>|[$€£]\s?\d[\d.,]*|\b\d[\d.,:/\-]*\w*\b|\b\w*[_=+\\|]\w*\b|\b[A-Za-z]+\.[A-Za-z]{2,}\b)/g;

function matchCase(src, repl) {
  if (src.length > 1 && src === src.toUpperCase()) return repl.toUpperCase();
  if (src[0] === src[0].toUpperCase() && src.slice(1) === src.slice(1).toLowerCase()) return repl[0].toUpperCase() + repl.slice(1);
  return repl;
}

// ── 2) phrase upgrades (support tone) ───────────────────────────────────────
const PHRASES = [
  [/\bsend (?:me )?(?:ur|your) (?:email|mail|gmail)\b/i, 'please send me your email address'],
  [/\bgive (?:me )?(?:ur|your) (?:email|mail|gmail)\b/i, 'please send me your email address'],
  [/\bwait (?:a )?(?:bit|sec|second|moment|min|minute)s?\b/i, 'please wait a moment'],
  [/\btry again\b/i, 'please try again'],
  [/\bcheck (?:ur|your) (?:inbox|mail|email|spam)\b/i, 'please check your inbox (and the Spam folder)'],
  [/\bsend (?:me )?(?:a )?screenshot\b/i, 'please send me a screenshot'],
  [/\bsend (?:me )?(?:the )?(?:order|order number|order id)\b/i, 'please send me your order number'],
];

function sentenceFix(s) {
  let t = s;
  t = t.replace(/[ \t]{2,}/g, ' ');
  t = t.replace(/\s+([,.!?;:])/g, '$1');                       // no space before punctuation
  t = t.replace(/([,;!?])(?=[A-Za-z؀-ۿ])/g, '$1 ');   // space after , ; ! ?
  t = t.replace(/(\.)(?=[A-Z][a-z])/g, '$1 ');                  // "done.Thanks" → "done. Thanks"
  t = t.replace(/([!?]){2,}/g, '$1');                           // "!!!" → "!"
  t = t.replace(/\.{4,}/g, '...');
  t = t.replace(/,{2,}/g, ',');
  t = t.replace(/\b(\w+)\s+\1\b/gi, (m, w) => (/^\d+$/.test(w) || w.length < 2 ? m : w)); // "the the" → "the"
  t = t.replace(/\bi\b(?=(?:\s|'|,|\.|!|\?|$))/g, 'I');
  t = t.replace(/\bi'(m|ll|ve|d)\b/g, (m, x) => "I'" + x);
  t = t.replace(/\b(its) (?=(?:working|fine|done|ready|ok|okay|good|not|been|going|now|available|activated|active|correct|possible|a|an|the|automatic|automated|free|here|there|very|already|still|normal|instant|real|safe|official|private|my|your|our|only|just|all|same|from|for|on|in)\b)/gi, (m, w) => (w[0] === 'I' ? "It's " : "it's "));
  // a / an
  t = t.replace(/\b(an) (?=[bcdfgjklmnpqrstvwxyz])/gi, (m, w) => (w[0] === 'A' ? 'A ' : 'a '));
  t = t.replace(/\b(a) (?=[aeio][a-z])/g, 'an ').replace(/\bA (?=[aeio][a-z])/g, 'An ');
  // "…system? bro" → "…system, bro?" — a word addressing the customer goes inside the sentence
  t = t.replace(/\s*([.!?])\s+(bro|brother|sir|madam|friend|my friend|dear|mate|boss|man|habibi|khoya|akhi)\s*([.!?]*)\s*$/i, (m, p, w, p2) => `, ${w.toLowerCase()}${p2 || p}`);
  // capital letter after . ! ? and at the start
  t = t.replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, (m, a, b) => a + b.toUpperCase());
  return t.trim();
}

/** Offline engine → { fixed, changes:[{from,to}] }. */
function fixSentence(input) {
  const text = String(input || '');
  if (!text.trim()) return { fixed: text, changes: [] };
  // 1) hide protected tokens
  const vault = [];
  let t = text.replace(PROTECT, (m) => { vault.push(m); return `\u0001${vault.length - 1}\u0002`; });
  const changes = [];
  // 1b) V167.75: SHOUTED draft → sentence case
  const calm = unshout(t);
  if (calm != null && calm !== t) { t = calm; changes.push({ from: 'CAPITALS', to: 'sentence case' }); }
  // 2) word-by-word dictionary
  t = t.replace(/[A-Za-z][A-Za-z']*/g, (w) => {
    const key = w.toLowerCase();
    if (KEEP.has(key) && !(key === 'its' || key === 'ill' || key === 'im' || key === 'ive')) return w;
    if (SAFE_SKIP.has(key)) {
      // only the obvious slips: "im" / "ive" / "ill" typed lower-case as a standalone word
      if (w !== key) return w;
      if (key === 'its') return w;                    // too ambiguous — leave alone
      const fix = key === 'im' ? "I'm" : key === 'ive' ? "I've" : "I'll";
      changes.push({ from: w, to: fix }); return fix;
    }
    if (Object.prototype.hasOwnProperty.call(DICT, key) && DICT[key] !== key) {
      const r = matchCase(w, DICT[key]);
      if (r !== w) { changes.push({ from: w, to: r }); return r; }
    }
    return w;
  });
  // 3) phrase upgrades
  // Only when the phrase IS the whole message — inside a longer sentence an in-place swap makes run-ons.
  for (const [re, to] of PHRASES) {
    const whole = new RegExp('^\\s*(?:please\\s+|can you\\s+|could you\\s+)?(?:' + re.source + ')\\s*[.!]*\\s*$', 'i');
    if (whole.test(t)) { changes.push({ from: t.trim(), to }); t = to[0].toUpperCase() + to.slice(1); break; }
  }
  // 4) whole-sentence hygiene
  const before = t;
  const wc = t.replace(/\u0001\d+\u0002/g, 'x').split(/\s+/).filter(Boolean).length;
  if (wc >= 3) t = sentenceFix(t);                 // one or two words ("ok", "done") are left as typed
  // 5) closing full stop on a real sentence
  const plain = t.replace(/\u0001\d+\u0002/g, 'x');
  const words = plain.split(/\s+/).filter(Boolean).length;
  if (words >= 3 && /[A-Za-z0-9)\u0002]$/.test(t) && !/[.!?:]$/.test(t) && !/\u0001\d+\u0002$/.test(t)) t += '.';
  if (t !== before && !changes.length) changes.push({ from: 'punctuation / capitals', to: 'tidied' });
  // 6) restore protected tokens
  t = t.replace(/\u0001(\d+)\u0002/g, (m, i) => vault[Number(i)]);
  return { fixed: t, changes };
}

// ── 3) intent → ready replies ───────────────────────────────────────────────
const INTENTS = [
  { id: 'invite_sent', label: 'Invitation sent',
    re: /(invit|دعو|دعوة|دعوه|inviti|ba3ath.*invit|ab3ath.*invit)/i, and: /(sent|send|done|check|inbox|spam|accept|بعث|ارسل|أرسل|تم|شوف|افتح|check)/i,
    replies: [
      'Your invitation has been sent. Please check your email inbox (and the Spam folder) and press "Accept invitation". Let me know if it does not arrive within a few minutes.',
      'Done ✅ I have sent the invitation to your email. Please accept it from the email, and tell me if you need any help.',
    ] },
  { id: 'need_email', label: 'Need the e-mail',
    re: /(e-?mail|gmail|mail|ايميل|إيميل|امايل|ميل)/i, and: /(send|give|need|provide|share|what|which|اعطي|ارسل|أرسل|ابعث|اعطيني|نحتاج|نحب|اكتب|عطيني)/i,
    replies: [
      'Please send me the email address you want the subscription on, and I will take care of it right away.',
      'Could you send the exact email address (the one you sign in with)? I will activate it as soon as I have it.',
    ] },
  { id: 'wait', label: 'Please wait',
    re: /(wait|moment|minute|min\b|few min|soon|checking|check it|looking|working on|استن|انتظر|دقيق|شوي|نشوف|نراجع|نتحقق|نخدم)/i,
    replies: [
      'Thank you for your patience. I am checking this right now and will update you in a few minutes.',
      'Give me a moment please — I am working on it and will come back to you shortly.',
    ] },
  { id: 'replacement', label: 'Replacement',
    re: /(replac|new link|another link|not work|dead|expired link|stopped|بديل|رابط جديد|ما يخدم|لا يعمل|معطل|ماعاد يخدم|بدل)/i,
    replies: [
      'Sorry about that! I am sending you a new working link now — please try it and tell me if it works.',
      "I'm sorry for the trouble. Here is a replacement; please try it and let me know the result.",
    ] },
  { id: 'refund', label: 'Refund',
    re: /(refund|money back|cancel|رجع|استرجاع|استرداد|فلوس|الفلوس|نرجعلك|ارجاع)/i,
    replies: [
      'I understand. I have noted your refund request and will review it right away; you will hear from me shortly.',
      'Your request has been received. Please send your order number and I will process it as quickly as possible.',
    ] },
  { id: 'payment', label: 'Payment check',
    re: /(payment|paid|deposit|txid|transaction|hash|wallet|binance|دفع|دفعت|حوالة|ايداع|إيداع|تحويل|رصيد)/i,
    replies: [
      'Thank you. I am verifying your payment now; it usually takes a few minutes and I will confirm here as soon as it is credited.',
      'I can see your message about the payment. Please send the TXID or a screenshot so I can verify it quickly.',
    ] },
  { id: 'delivered', label: 'Delivered',
    re: /(delivered|ready|completed|finished|activated|sent you|تم التسليم|جاهز|تم تفعيل|فعّلت|فعلت|خلصت|وصلك)/i,
    replies: [
      'Your order is ready ✅ Everything has been delivered. Please check and tell me if you need anything else.',
      'All done! Your product has been activated. Tell me if you face any problem and I will help immediately.',
    ] },
  { id: 'thanks', label: 'Thanks',
    re: /(thank|thx|appreciat|welcome|شكرا|شكراً|بارك|مشكور|عفوا|عفواً|يعطيك)/i,
    replies: [
      "You're welcome! Thank you for choosing us — message me any time you need help. 🙏",
    ] },
  { id: 'sorry', label: 'Apology',
    re: /(sorry|apolog|mistake|my bad|اسف|آسف|أسف|سامحني|غلطة|خطأ|خطا)/i,
    replies: [
      'I am sorry for the inconvenience — it was our mistake and I am fixing it right now. Thank you for your understanding.',
    ] },
];

function detectIntent(text) {
  const s = String(text || '');
  let best = null;
  for (const it of INTENTS) {
    if (!it.re.test(s)) continue;
    if (it.and && !it.and.test(s)) continue;
    best = it; break;
  }
  return best;
}

function suggestionsFor(text) {
  const it = detectIntent(text);
  return it ? { id: it.id, label: it.label, replies: it.replies } : null;
}

// ── 4) optional AI rewrite ──────────────────────────────────────────────────
// V167.99: the OpenAI key saved in the app (Dodo AI → ⚙️) is used here too; the choice of AI is a setting.
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY || '';
// V167.76: FREE option — a Google AI Studio key (aistudio.google.com → Get API key, no card needed)
const GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_KEY || '';
const openaiKey = () => { try { return require('./agentChat').openaiKey() || process.env.OPENAI_API_KEY || ''; } catch (_) { return process.env.OPENAI_API_KEY || ''; } };
const MODELS = {
  anthropic: [process.env.REPLY_AI_MODEL_CLAUDE, 'claude-haiku-5-5', 'claude-sonnet-5', 'claude-sonnet-4-6'].filter(Boolean),
  // fastest first: a one-sentence rewrite needs no reasoning model
  openai: [process.env.REPLY_AI_MODEL, 'gpt-4.1-mini', 'gpt-4o-mini', 'gpt-5-mini', 'gpt-5-nano'].filter(Boolean),
  gemini: [process.env.REPLY_GEMINI_MODEL, 'gemini-flash-lite-latest', 'gemini-flash-latest'].filter(Boolean),   // V167.78: Lite first — fastest, least busy
};
const keyOf = (p) => (p === 'openai' ? openaiKey() : p === 'gemini' ? GEMINI_KEY : p === 'anthropic' ? ANTHROPIC_KEY : '');
/** 'auto' (every AI with a key at the same time — the first good answer wins) | 'openai' | 'gemini' | 'anthropic' | 'off'. */
function choice() {
  let v = '';
  try { v = String(require('./agentMemory').getState('reply_ai_provider', '') || ''); } catch (_) {}
  return (v || process.env.REPLY_AI_PROVIDER || 'auto').toLowerCase();
}
function setChoice(v) { const ok = ['auto', 'openai', 'gemini', 'anthropic', 'off'].includes(v) ? v : 'auto'; require('./agentMemory').setState('reply_ai_provider', ok); return ok; }
const providers = () => {
  const c = choice();
  if (c === 'off') return [];
  const all = ['openai', 'gemini', 'anthropic'].filter((p) => keyOf(p));
  return c === 'auto' ? all : [c, ...all.filter((p) => p !== c)].filter((p) => keyOf(p));
};
const modelIdx = { anthropic: 0, openai: 0, gemini: 0 };
const deadUntil = {};                                   // provider → time; skipped for 30 min after "no credit" / bad key
const aiReady = () => providers().length > 0;

const SYSTEM = `You are a careful editor. You turn a store support agent's DRAFT into the message sent to the customer.

RULES
- Say exactly what the agent said: same meaning, same intent, same facts — nothing more, nothing less.
- NEVER add facts, numbers, amounts, IDs, names, products, promises, apologies or steps that are not in the draft.
  The customer's message is given ONLY so you know the language and what "it / this / the problem" refers to. Never copy anything from it.
- The draft may be English, Arabic, Tunisian dialect, French or mixed, often in CAPITALS, with typos and shorthand
  ("acc" = account, "sub" = subscription, "24 h" = 24 hours, "u" = you, "pls" = please, "sena" = send). Understand it.
- Write natural, polite, professional customer-support language in sentence case, with correct grammar and punctuation.
  Usually 1-2 sentences; never longer than needed. No greeting or signature unless the draft has one.
- An instruction to the customer becomes a polite request ("Please send ...").
- Keep links, @handles, e-mails, order numbers and prices exactly as written.

EXAMPLES
Draft: ITS AN GOGLE UPDATE THEY END SOME SUB , AND WE SELL THOSE ACC WITH 24 H ONLY
Polished: It's due to a Google update that caused some subscriptions to be terminated. These accounts are sold with a 24-hour warranty only.
Draft: SEND THE EMAIL WITH THE PROBLEM SENA ALL DETAIL
Polished: Please send the email address associated with the affected account, along with all the details of the issue.
Draft: wait 5 min i check
Polished: Please wait 5 minutes while I check.

Answer ONLY with JSON: {"polished":"...","alt":"the SAME message in a slightly different wording (same meaning, same facts)"}`;

/** Numbers / e-mails / links in the AI text must all come from the draft (no facts imported from elsewhere). */
function noNewFacts(draft, out) {
  const d = String(draft).toLowerCase();
  const nums = new Set(d.match(/\d+/g) || []);
  for (const n of String(out).match(/\d+/g) || []) if (!nums.has(n)) return false;          // every number from the draft
  for (const raw of String(out).match(/[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\/\S+|@\w{3,}/g) || []) {
    const t = raw.replace(/[.,;:!?)\]]+$/, '').toLowerCase();       // a sentence's full stop is not part of it
    if (!d.includes(t)) return false;
  }
  return true;
}

// V167.75: why the AI did not rewrite the last draft (shown on the Smart reply card)
let lastAiError = '';
const aiStatus = () => (choice() === 'off' ? 'AI off in the settings' : !aiReady() ? 'no AI key (add the OpenAI key in Dodo AI → ⚙️, or a free GEMINI_API_KEY)' : lastAiError);
function aiErrText(e) {
  const d = e.response && e.response.data;
  const m = (d && d.error && (d.error.message || d.error.type || d.error.code)) || e.message || String(e);
  if (/quota|billing|insufficient|credit balance|exceeded your current/i.test(m)) return 'no AI credit left (add credit to the AI account)';
  if (e.response && e.response.status === 401) return 'AI key refused (401)';
  if (e.response && e.response.status === 429) return 'AI busy / rate limit (429)';
  return String(m).slice(0, 120);
}

const noThinkCfg = {};
async function callModel(prov, model, user, timeoutMs = 8000) {
  if (prov === 'anthropic') {
    const r = await axios.post('https://api.anthropic.com/v1/messages', {
      model, max_tokens: 500, system: SYSTEM, messages: [{ role: 'user', content: user }],
    }, { headers: { 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, timeout: timeoutMs });
    return (r.data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  }
  if (prov === 'gemini') {
    // V167.78: "thinking" OFF — a one-sentence rewrite needs none, and thinking made answers take 15 s+
    const gen = { responseMimeType: 'application/json', temperature: 0.3, maxOutputTokens: 600 };
    if (!noThinkCfg[model]) gen.thinkingConfig = { thinkingBudget: 0 };
    try {
      const r = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: gen,
      }, { headers: { 'x-goog-api-key': GEMINI_KEY, 'content-type': 'application/json' }, timeout: timeoutMs });
      return ((r.data.candidates || [])[0]?.content?.parts || []).map((x) => x.text || '').join('');
    } catch (e) {
      const m = JSON.stringify((e.response && e.response.data) || '');
      if (e.response && e.response.status === 400 && /thinking/i.test(m) && !noThinkCfg[model]) { noThinkCfg[model] = true; return callModel(prov, model, user, timeoutMs); }
      throw e;
    }
  }
  const reasoning = /^(gpt-5|o\d)/i.test(model);
  const body = { model, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }], response_format: { type: 'json_object' } };
  if (reasoning) { body.max_completion_tokens = 900; body.reasoning_effort = 'minimal'; } else { body.max_tokens = 500; body.temperature = 0.3; }
  const r = await axios.post('https://api.openai.com/v1/chat/completions', body,
    { headers: { Authorization: `Bearer ${openaiKey()}`, 'content-type': 'application/json' }, timeout: timeoutMs });
  return r.data.choices?.[0]?.message?.content || '';
}

async function aiRewrite(draft, { customerText = '', customerLang = '' } = {}) {
  if (!aiReady()) return null;
  const user = `Write in: ${customerLang || 'the language of the customer message below; English if unsure'}\n` +
    (customerText ? `Customer's last message (context ONLY — do not copy anything from it):\n"""${String(customerText).slice(0, 400)}"""\n` : '') +
    `Agent's draft (rewrite THIS):\n"""${String(draft).slice(0, 1500)}"""`;
  const errs = [];
  // V167.78: the whole rewrite has a time budget — after that the agent gets the offline fix instead of waiting
  const deadline = Date.now() + Number(process.env.REPLY_AI_BUDGET_MS || 8000);
  const list = providers().filter((p) => { if (deadUntil[p] && deadUntil[p] > Date.now()) { errs.push(`${p}: ${deadUntil[p + '_why']}`); return false; } return true; });
  // V167.99: 'auto' asks every AI at the same time; the first good answer wins (fastest reply, and a busy one never blocks)
  if (choice() === 'auto' && list.length > 1) {
    const one = (p) => tryProvider(p, user, deadline, errs).then((r) => (r ? r : Promise.reject(new Error('none'))));
    try { const r = await Promise.any(list.map(one)); lastAiError = ''; return r; }
    catch (_) { lastAiError = errs.join(' · ') || 'no AI model answered'; return null; }
  }
  for (const prov of list) {
    const r = await tryProvider(prov, user, deadline, errs);
    if (r) { lastAiError = ''; return r; }
  }
  lastAiError = errs.join(' · ') || 'no AI model answered';
  return null;
}

async function tryProvider(prov, user, deadline, errs) {
  {
    const chain = MODELS[prov];
    for (let k = modelIdx[prov]; k < chain.length; k++) {
      const left = deadline - Date.now();
      if (left < 1500) { errs.push('AI too slow — offline fix used'); break; }
      try {
        const out = await callModel(prov, chain[k], user, Math.min(8000, left));
        modelIdx[prov] = k;
        const j = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1));
        const polished = String(j.polished || '').trim();
        if (!polished) break;
        return { polished, intent: '', alt: String(j.alt || '').trim(), provider: prov, model: chain[k] };
      } catch (e) {
        const st = e.response?.status;
        const why = aiErrText(e);
        const noCredit = /credit|quota|billing/i.test(why);
        if ((st === 404 || st === 400) && !noCredit) { modelIdx[prov] = k + 1; continue; }   // model not available for this key → next one
        // busy / overloaded / timeout → try the provider's next model right away (not remembered)
        if (st === 503 || st === 500 || st === 529 || e.code === 'ECONNABORTED' || /timeout|high demand|overloaded|unavailable/i.test(why)) {
          errs.push(`${prov}/${chain[k]}: ${/timeout/i.test(why) ? 'too slow' : 'busy'}`);
          logger.warn(`[replyAssist] ${prov}/${chain[k]} busy: ${why}`);
          continue;
        }
        if (prov === 'gemini' && st === 429) { deadUntil[prov] = Date.now() + 2 * 60000; deadUntil[prov + '_why'] = 'free limit reached, retry in 2 min'; }
        else if (noCredit || st === 401 || st === 403) { deadUntil[prov] = Date.now() + 30 * 60000; deadUntil[prov + '_why'] = why; }
        errs.push(`${prov}: ${why}`);
        logger.warn(`[replyAssist] ${prov} rewrite failed: ${why}`);
        break;                                                     // → next provider
      }
    }
  }
  return null;
}

// ── V167.76: free grammar check (LanguageTool public API, no key) ───────────
// Used when no AI answered: fixes grammar the offline dictionary cannot ("those account" → "those accounts").
const LT_URL = process.env.LANGUAGETOOL_URL || 'https://api.languagetool.org/v2/check';
let ltOffUntil = 0;
function applyLt(t, matches) {
  let out = t, shift = 0;
  for (const m of matches.slice().sort((a, b) => a.offset - b.offset)) {
    const rep = m.replacements && m.replacements[0] && m.replacements[0].value;
    if (rep == null) continue;
    const orig = t.substr(m.offset, m.length);
    if (/^[A-Z0-9]{2,}$/.test(orig) && rep.toLowerCase() === orig.toLowerCase()) continue;   // keep USDT, BEP20 …
    const from = m.offset + shift;
    out = out.slice(0, from) + rep + out.slice(from + m.length);
    shift += rep.length - m.length;
  }
  return out;
}
async function grammarFix(text) {
  if (process.env.LANGUAGETOOL_OFF === '1' || Date.now() < ltOffUntil) return null;
  const t = String(text || '');
  if (t.length < 8 || t.length > 1500 || /[؀-ۿ]/.test(t)) return null;
  try {
    const body = new URLSearchParams({ text: t, language: 'en-US', disabledCategories: 'TYPOGRAPHY' }).toString();
    const r = await axios.post(LT_URL, body, { headers: { 'content-type': 'application/x-www-form-urlencoded' }, timeout: 6000 });
    return applyLt(t, (r.data && r.data.matches) || []);
  } catch (e) {
    ltOffUntil = Date.now() + (e.response && e.response.status === 429 ? 60000 : 5 * 60000);
    return null;
  }
}

/** every protected token of the draft must still be in the AI text, unchanged */
function keepsProtected(draft, out) {
  const toks = String(draft).match(PROTECT) || [];
  return toks.every((t) => out.includes(t));
}

function guessLang(s) {
  const t = String(s || '');
  if (/[؀-ۿ]/.test(t)) return 'Arabic';
  if (/\b(bonjour|merci|salut|svp|commande|probl[eè]me)\b/i.test(t)) return 'French';
  return '';
}

/**
 * Main entry. Returns:
 *   { fixed, changes, ai: bool, intent: {id,label}|null, suggestions: [string], note }
 * `fixed` is what the "Send improved" button sends.
 */
/** V167.99: the instant part (no network) — shown at once, the AI version replaces it when it arrives. */
function analyzeOffline(draft) {
  const off = fixSentence(draft);
  const sug = suggestionsFor(draft);
  const arabic = /[؀-ۿ]/.test(draft);
  return { fixed: arabic ? draft : off.fixed, changes: arabic ? [] : off.changes, ai: false, intent: sug ? { id: sug.id, label: sug.label } : null, suggestions: sug ? sug.replies.slice(0, 2) : [], pendingAi: aiReady() && String(draft).trim().split(/\s+/).length >= 2 };
}

async function analyze(draft, { customerText = '' } = {}) {
  const off = fixSentence(draft);
  const sug = suggestionsFor(draft);
  const res = { fixed: off.fixed, changes: off.changes, ai: false, intent: sug ? { id: sug.id, label: sug.label } : null, suggestions: sug ? sug.replies.slice(0, 2) : [] };
  const arabicDraft = /[؀-ۿ]/.test(draft);
  if (aiReady() && String(draft).trim().split(/\s+/).length >= 2) {
    const r = await aiRewrite(draft, { customerText, customerLang: guessLang(customerText) });
    if (r && keepsProtected(draft, r.polished) && noNewFacts(draft, r.polished)) {
      res.ai = true; res.fixed = r.polished; res.provider = r.provider;
      res.intent = null;                         // no topic guessed from keywords
      // the option is the SAME message in other words — never a canned reply about another topic
      res.suggestions = (r.alt && r.alt !== r.polished && keepsProtected(draft, r.alt) && noNewFacts(draft, r.alt)) ? [r.alt] : [];
      res.changes = [{ from: 'draft', to: 'rewritten' }];
    } else if (r) {
      logger.warn('[replyAssist] AI text dropped: it changed or added facts');
    }
  }
  if (!res.ai) {
    res.aiOff = aiStatus() || '';
    if (!arabicDraft) {
      const g = await grammarFix(res.fixed);
      if (g && g !== res.fixed && keepsProtected(draft, g) && noNewFacts(draft, g)) { res.fixed = g; res.grammar = true; }
    }
  }
  // An Arabic draft without AI cannot be "fixed" into English offline — the ready replies are the useful part.
  if (arabicDraft && !res.ai) { res.fixed = draft; res.changes = []; }
  return res;
}

module.exports = { choice, setChoice, analyzeOffline, analyze, grammarFix, applyLt, providers, fixSentence, detectIntent, suggestionsFor, aiReady, aiStatus, DICT, noNewFacts, SYSTEM };
