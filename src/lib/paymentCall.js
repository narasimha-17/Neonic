/*
 * The payment reminder call. The model loses track of what it has been told and asks again, so the call keeps
 * track itself: which day and how, then the name, then the number, each asked once. What the caller says is
 * noted in their own words, so it works in every language and with no model at all.
 *
 * The lines are example wording, written without a native speaker's review.
 */
import { answerFor, named, parseAnswers } from './agent.js';

const LINES = {
  en: {
    check: 'Our team will check that and tell you.',
    when: 'Thank you. On which day will you pay, and how? If you have already paid, tell me when and how.',
    reason: 'I understand. What is making it difficult to pay?',
    later: 'No problem. When would be a better time to call you?',
    name: 'Thank you. May I have your name, please?',
    phone: 'Thank you. What phone number can we reach you on?',
    again: 'Please tell me your ten digit phone number.',
    done: 'Thank you, {name}. I have noted: “{when}”. Our team will call you on {phone} to confirm. Have a good day.',
    callback: 'No problem. Someone from {business} will call you back. Thank you for your time.',
    bye: 'Thank you. Have a good day.'
  },
  te: {
    check: 'అది మా వాళ్లు చెక్ చేసి చెబుతారు.',
    when: 'ధన్యవాదాలండి. మీరు ఏ రోజు, ఎలా చెల్లిస్తారు? ఇప్పటికే చెల్లించి ఉంటే, ఎప్పుడు, ఎలా చెల్లించారో చెప్పండి.',
    reason: 'అర్థమైందండి. చెల్లించడానికి ఇబ్బంది ఏమిటి?',
    later: 'పర్వాలేదండి. మీకు ఎప్పుడు ఫోన్ చేస్తే వీలుగా ఉంటుంది?',
    name: 'ధన్యవాదాలండి. మీ పేరు చెప్పండి.',
    phone: 'ధన్యవాదాలండి. మీ ఫోన్ నంబర్ చెప్పండి.',
    again: 'మీ పది అంకెల ఫోన్ నంబర్ చెప్పండి.',
    done: 'ధన్యవాదాలు, {name}. “{when}” అని నమోదు చేశాను. నిర్ధారించడానికి మా వాళ్లు {phone} కి ఫోన్ చేస్తారు. శుభదినం.',
    callback: 'పర్వాలేదండి. {business} నుంచి ఒకరు మీకు మళ్లీ ఫోన్ చేస్తారు. మీ సమయానికి ధన్యవాదాలు.',
    bye: 'ధన్యవాదాలండి. శుభదినం.'
  },
  hi: {
    check: 'यह हमारी टीम जाँच कर बताएगी।',
    when: 'धन्यवाद। आप किस दिन और कैसे भुगतान करेंगे? अगर भुगतान कर चुके हैं, तो बताइए कब और कैसे।',
    reason: 'समझ गया। भुगतान करने में क्या दिक्कत है?',
    later: 'कोई बात नहीं। आपको किस समय फ़ोन करना ठीक रहेगा?',
    name: 'धन्यवाद। कृपया अपना नाम बताइए।',
    phone: 'धन्यवाद। आपका फ़ोन नंबर क्या है?',
    again: 'कृपया अपना दस अंकों का फ़ोन नंबर बताइए।',
    done: 'धन्यवाद, {name}। मैंने नोट कर लिया है: “{when}”। पुष्टि के लिए हमारी टीम {phone} पर फ़ोन करेगी। आपका दिन शुभ हो।',
    callback: 'कोई बात नहीं। {business} से कोई आपको दोबारा फ़ोन करेगा। आपके समय के लिए धन्यवाद।',
    bye: 'धन्यवाद। आपका दिन शुभ हो।'
  },
  ta: {
    check: 'அதை எங்கள் குழு சரிபார்த்துச் சொல்லும்.',
    when: 'நன்றி. எந்த நாளில், எப்படிச் செலுத்துவீர்கள்? ஏற்கனவே செலுத்தியிருந்தால், எப்போது, எப்படி என்று சொல்லுங்கள்.',
    reason: 'புரிகிறது. செலுத்துவதில் என்ன சிரமம்?',
    later: 'பரவாயில்லை. உங்களை எப்போது அழைத்தால் வசதியாக இருக்கும்?',
    name: 'நன்றி. உங்கள் பெயரைச் சொல்லுங்கள்.',
    phone: 'நன்றி. உங்கள் தொலைபேசி எண் என்ன?',
    again: 'உங்கள் பத்து இலக்கத் தொலைபேசி எண்ணைச் சொல்லுங்கள்.',
    done: 'நன்றி, {name}. “{when}” என்று குறித்துக்கொண்டேன். உறுதிசெய்ய எங்கள் குழு {phone} என்ற எண்ணில் அழைக்கும். இனிய நாள்.',
    callback: 'பரவாயில்லை. {business} இலிருந்து ஒருவர் உங்களை மீண்டும் அழைப்பார். உங்கள் நேரத்திற்கு நன்றி.',
    bye: 'நன்றி. இனிய நாள்.'
  },
  kn: {
    check: 'ಅದನ್ನು ನಮ್ಮ ತಂಡ ಪರಿಶೀಲಿಸಿ ತಿಳಿಸುತ್ತದೆ.',
    when: 'ಧನ್ಯವಾದಗಳು. ನೀವು ಯಾವ ದಿನ, ಹೇಗೆ ಪಾವತಿಸುತ್ತೀರಿ? ಈಗಾಗಲೇ ಪಾವತಿಸಿದ್ದರೆ, ಯಾವಾಗ, ಹೇಗೆ ಎಂದು ತಿಳಿಸಿ.',
    reason: 'ಅರ್ಥವಾಯಿತು. ಪಾವತಿಸಲು ಏನು ತೊಂದರೆ?',
    later: 'ಪರವಾಗಿಲ್ಲ. ನಿಮಗೆ ಯಾವಾಗ ಕರೆ ಮಾಡಿದರೆ ಅನುಕೂಲ?',
    name: 'ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ಹೆಸರು ತಿಳಿಸಿ.',
    phone: 'ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆ ಏನು?',
    again: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹತ್ತು ಅಂಕಿಯ ಫೋನ್ ಸಂಖ್ಯೆ ತಿಳಿಸಿ.',
    done: 'ಧನ್ಯವಾದಗಳು, {name}. “{when}” ಎಂದು ಬರೆದುಕೊಂಡಿದ್ದೇನೆ. ಖಚಿತಪಡಿಸಲು ನಮ್ಮ ತಂಡ {phone} ಗೆ ಕರೆ ಮಾಡುತ್ತದೆ. ಶುಭ ದಿನ.',
    callback: 'ಪರವಾಗಿಲ್ಲ. {business} ಕಡೆಯಿಂದ ಒಬ್ಬರು ನಿಮಗೆ ಮತ್ತೆ ಕರೆ ಮಾಡುತ್ತಾರೆ. ನಿಮ್ಮ ಸಮಯಕ್ಕೆ ಧನ್ಯವಾದಗಳು.',
    bye: 'ಧನ್ಯವಾದಗಳು. ಶುಭ ದಿನ.'
  },
  ml: {
    check: 'അത് ഞങ്ങളുടെ ടീം പരിശോധിച്ച് അറിയിക്കും.',
    when: 'നന്ദി. ഏത് ദിവസം, എങ്ങനെ പണമടയ്ക്കും? ഇതിനകം അടച്ചെങ്കിൽ, എപ്പോൾ, എങ്ങനെ എന്ന് പറയൂ.',
    reason: 'മനസ്സിലായി. പണമടയ്ക്കാൻ എന്താണ് ബുദ്ധിമുട്ട്?',
    later: 'കുഴപ്പമില്ല. എപ്പോൾ വിളിക്കുന്നതാണ് സൗകര്യം?',
    name: 'നന്ദി. നിങ്ങളുടെ പേര് പറയാമോ?',
    phone: 'നന്ദി. നിങ്ങളുടെ ഫോൺ നമ്പർ എന്താണ്?',
    again: 'ദയവായി നിങ്ങളുടെ പത്തക്ക ഫോൺ നമ്പർ പറയൂ.',
    done: 'നന്ദി, {name}. “{when}” എന്ന് രേഖപ്പെടുത്തി. ഉറപ്പാക്കാൻ ഞങ്ങളുടെ ടീം {phone} എന്ന നമ്പറിൽ വിളിക്കും. ശുഭദിനം.',
    callback: 'കുഴപ്പമില്ല. {business} ൽ നിന്ന് ഒരാൾ നിങ്ങളെ വീണ്ടും വിളിക്കും. നിങ്ങളുടെ സമയത്തിന് നന്ദി.',
    bye: 'നന്ദി. ശുഭദിനം.'
  },
  mr: {
    check: 'ते आमची टीम तपासून सांगेल.',
    when: 'धन्यवाद. आपण कोणत्या दिवशी आणि कसे पैसे भरणार? आधीच भरले असल्यास, कधी आणि कसे ते सांगा.',
    reason: 'समजले. पैसे भरण्यात काय अडचण आहे?',
    later: 'काही हरकत नाही. तुम्हाला कधी फोन करणे सोयीचे होईल?',
    name: 'धन्यवाद. कृपया आपले नाव सांगा.',
    phone: 'धन्यवाद. आपला फोन नंबर काय आहे?',
    again: 'कृपया आपला दहा अंकी फोन नंबर सांगा.',
    done: 'धन्यवाद, {name}. “{when}” अशी नोंद केली आहे. खात्रीसाठी आमची टीम {phone} वर फोन करेल. आपला दिवस चांगला जावो.',
    callback: 'काही हरकत नाही. {business} कडून कोणीतरी तुम्हाला पुन्हा फोन करेल. तुमच्या वेळेबद्दल धन्यवाद.',
    bye: 'धन्यवाद. आपला दिवस चांगला जावो.'
  },
  or: {
    check: 'ତାହା ଆମ ଟିମ ଯାଞ୍ଚ କରି ଜଣାଇବ।',
    when: 'ଧନ୍ୟବାଦ। ଆପଣ କେଉଁ ଦିନ ଏବଂ କିପରି ଦେୟ ଦେବେ? ଯଦି ପୂର୍ବରୁ ଦେଇଛନ୍ତି, କେବେ ଏବଂ କିପରି କୁହନ୍ତୁ।',
    reason: 'ବୁଝିଲି। ଦେୟ ଦେବାରେ କଣ ଅସୁବିଧା?',
    later: 'କିଛି ଅସୁବିଧା ନାହିଁ। ଆପଣଙ୍କୁ କେବେ ଫୋନ କଲେ ସୁବିଧା ହେବ?',
    name: 'ଧନ୍ୟବାଦ। ଦୟାକରି ଆପଣଙ୍କ ନାମ କୁହନ୍ତୁ।',
    phone: 'ଧନ୍ୟବାଦ। ଆପଣଙ୍କ ଫୋନ ନମ୍ବର କଣ?',
    again: 'ଦୟାକରି ଆପଣଙ୍କ ଦଶ ଅଙ୍କର ଫୋନ ନମ୍ବର କୁହନ୍ତୁ।',
    done: 'ଧନ୍ୟବାଦ, {name}। “{when}” ବୋଲି ଲେଖି ରଖିଲି। ନିଶ୍ଚିତ କରିବା ପାଇଁ ଆମ ଟିମ {phone} କୁ ଫୋନ କରିବ। ଶୁଭ ଦିନ।',
    callback: 'କିଛି ଅସୁବିଧା ନାହିଁ। {business}ରୁ କେହି ଆପଣଙ୍କୁ ପୁଣି ଫୋନ କରିବେ। ଆପଣଙ୍କ ସମୟ ପାଇଁ ଧନ୍ୟବାଦ।',
    bye: 'ଧନ୍ୟବାଦ। ଶୁଭ ଦିନ।'
  }
};

const NO = ['no', 'nope', 'busy', 'not now', 'nahi', 'नहीं', 'नही', 'లేదు', 'వద్దు', 'కాదు', 'இல்லை', 'வேண்டாம்', 'ಇಲ್ಲ', 'ಬೇಡ', 'ഇല്ല', 'വേണ്ട', 'नाही', 'नको', 'ନା', 'ନାହିଁ'];
const YES = ['yes', 'yeah', 'yep', 'ok', 'okay', 'sure', 'tell me', 'haan', 'avunu', 'हाँ', 'हां', 'जी', 'ठीक', 'అవును', 'సరే', 'చెప్పండి', 'ఆ', 'ஆமா', 'ஆம்', 'சரி', 'ಹೌದು', 'ಸರಿ', 'അതെ', 'ശരി', 'हो', 'होय', 'ହଁ', 'ଠିକ୍'];

/* True when the whole reply is one of these, give or take a word such as "sir". */
const is = (list, text) => {
  const words = text.toLowerCase().replace(/[.,!?।]/g, ' ').split(/\s+/).filter(Boolean);
  const plain = ` ${words.join(' ')} `;
  return words.length <= 4 && list.some((item) => plain.includes(` ${item} `));
};
const PHONE = /\+?\d(?:[\s-]?\d){9,}/;
const INTRO = /^(?:(?:yes|ok|okay)[, ]+)?(?:my name is|i am|i'm|this is|it is|it's|నా పేరు|मेरा नाम|माझे नाव|என் பெயர்|ನನ್ನ ಹೆಸರು|എന്റെ പേര്|ମୋ ନାମ)\s*/i;
const nameIn = (text) => text.replace(PHONE, '').replace(INTRO, '').replace(/\s+(?:है|आहे)$/, '').replace(/[.,!]+$/g, '').trim();

/* Words that mark a question, typed with or without its mark. */
const ASKS = /[?？]\s*$|\b(how much|what|why|when is|which|who|do i|can i|is there|amount)\b|ఎంత|ఎందుకు|ఏమిటి|ఎవరు|कितना|कितनी|क्यों|क्या है|कौन|எவ்வளவு|ஏன்|என்ன|யார்|ಎಷ್ಟು|ಏಕೆ|ಏನು|ಯಾರು|എത്ര|എന്തിന്|എന്താണ്|ആര്|किती|का बरं|काय आहे|कोण|କେତେ|କାହିଁକି|କଣ|କିଏ/i;
export const isQuestion = (text) => ASKS.test(text.trim());

/* The question the call is waiting on, to add after an answer. */
export const pendingQuestion = (agent, { stage }) => {
  const lines = LINES[agent.language] || LINES.en;
  return named(lines[stage === 'name' || stage === 'phone' || stage === 'later' ? stage : 'when'], agent).replace(/^[^.।]{0,14}[.।]\s*/, '');
};

export function paymentTurn(agent, said, state = {}) {
  const lines = LINES[agent.language] || LINES.en;
  const text = said.trim();
  const { stage = 'start', details = {}, missed = 0 } = state;
  const say = (key) => named(lines[key], agent);
  const ask = (next, key = next, more = {}) => ({ say: say(key), state: { stage: next, details, ...more }, action: null, end: false });
  const finish = (key, note) => ({
    say: say(key).replace('{name}', details.name || '').replace('{when}', details.when || '').replace('{phone}', details.phone || ''),
    state: { stage: 'over', details },
    action: note ? { type: 'Message', details: note } : null,
    end: true
  });

  if (stage === 'over') return finish('bye');
  /* A question of the caller's is answered, from the business's facts here, and the call then carries on. */
  if (isQuestion(text)) {
    const known = answerFor(agent, text);
    const answered = parseAnswers(agent.answers).length > 0 && known !== named(agent.fallback, agent);
    const now = stage === 'start' || stage === 'reason' ? 'when' : stage;
    return { say: `${answered ? known : say('check')} ${say(now)}`, state: { stage: now, details, missed }, action: null, end: false, question: true, known: answered };
  }
  /* A number is kept whenever it is given, even before it is asked for. */
  const phone = text.match(PHONE)?.[0].trim();
  if (phone) details.phone = phone;

  if (stage === 'start' && is(NO, text)) return ask('later');
  if (stage === 'start' && (is(YES, text) || phone)) return ask('when');
  if (stage === 'later') return finish('callback', `Call the caller back · ${is(NO, text) ? 'gave no time' : text}`);
  if (stage === 'when' && is(NO, text)) return ask('reason');
  if (stage === 'when' && is(YES, text)) {
    return missed ? finish('callback', 'Call the caller back · did not give a payment day') : ask('when', 'when', { missed: 1 });
  }
  if (stage === 'reason' && (is(NO, text) || is(YES, text))) return finish('callback', 'Call the caller back · could not pay yet');

  if (stage === 'start' || stage === 'when' || stage === 'reason') {
    details.when = text;
    return ask('name');
  }
  if (stage === 'name') {
    const name = nameIn(text);
    if (is(NO, text)) details.name = '';
    else if (name && !is(YES, text)) details.name = name;
    else if (!phone) return missed ? finish('callback', `Call the caller back · ${details.when}`) : ask('name', 'name', { missed: 1 });
    else return ask('name');
    if (!details.phone) return ask('phone');
  }
  if (!details.phone) {
    return missed ? finish('callback', `Call ${details.name || 'the caller'} back · ${details.when}`) : ask('phone', 'again', { missed: 1 });
  }
  return finish('done', `${details.name || 'Name not given'} · ${details.phone} · ${details.when}`);
}
