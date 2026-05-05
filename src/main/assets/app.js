/* ========================================
   SeniorConnect - app.js
   ✅ Connected to Node.js + MySQL backend
   ✅ JWT authentication
   ✅ Android WebView TTS fixed
   ✅ Full conversation flow
======================================== */

// ── CONFIG — Change this to your server IP when deploying ──
// For emulator testing: use 10.0.2.2 (emulator's localhost)
// For real device on same WiFi: use your PC's local IP e.g. 192.168.1.x
// For production: use your real domain e.g. https://yoursite.com
const IS_EMULATOR = /Android.*sdk_gphone|generic|emulator/i.test(navigator.userAgent);
const API_BASE = IS_EMULATOR
    ? 'http://10.0.2.2:5000/api'
    : 'http://10.189.80.153:5000/api';

// ── ML Prediction API ──
const ML_API = IS_EMULATOR
    ? 'http://10.0.2.2:5001'
    : 'http://10.189.80.153:5001';

// ── GLOBALS ──────────────────────────────
let currentUser = null;
let authToken   = null;
let recognition = null;
let isListening = false;
let currentLanguage = 'en-IN';
let breathingInterval = null;
let breathingTimeout  = null;
let meditationInterval = null;
let meditationTimeout  = null;
let conversationState = {
    stage: 'asking_age',
    userData: {
        age: null, state: null, income: null,
        bplCard: 'No', aadharLinked: 'Yes',
        bankAccount: 'Yes', disability: 'No', familySupport: 'Partial'
    },
    language: 'en-IN'
};

// ── TTS — Native Android TTS via JavascriptInterface ──
function initTTS() {
    console.log('TTS: ' + (typeof AndroidTTS !== 'undefined' ? 'Native Android ready' : 'Using Web Speech'));
}

function speakText(text) {
    if (!text) return;
    try {
        if (typeof AndroidTTS !== 'undefined') {
            // ✅ Native Android TTS — works on all real devices
            AndroidTTS.speak(text, conversationState.language || 'en-IN');
        } else {
            // Fallback for browser/emulator testing
            speakTextWeb(text);
        }
    } catch(e) {
        console.warn('TTS error:', e);
        speakTextWeb(text);
    }
}

function speakTextWeb(text) {
    if (!('speechSynthesis' in window)) return;
    try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang   = conversationState.language || 'en-IN';
        u.rate   = 0.85;
        u.pitch  = 1.0;
        u.volume = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const match = voices.find(v => v.lang === u.lang)
                   || voices.find(v => v.lang.startsWith(u.lang.split('-')[0]))
                   || null;
        if (match) u.voice = match;
        window.speechSynthesis.speak(u);
        const keepAlive = setInterval(() => {
            if (!window.speechSynthesis.speaking) clearInterval(keepAlive);
            else if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        }, 5000);
    } catch(e) {
        console.warn('Web TTS error:', e);
    }
}

// ── API HELPER ────────────────────────────
async function apiCall(endpoint, method = 'GET', body = null, requiresAuth = false) {
    const headers = { 'Content-Type': 'application/json' };
    if (requiresAuth && authToken) {
        headers['Authorization'] = 'Bearer ' + authToken;
    }
    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    try {
        const response = await fetch(API_BASE + endpoint, options);
        const data = await response.json();
        return { ok: response.ok, status: response.status, data };
    } catch(err) {
        console.error('API error:', err);
        return { ok: false, status: 0, data: { message: 'Network error. Check your connection.' } };
    }
}

// ── STATES ───────────────────────────────
const states = [
    "Andhra Pradesh","Karnataka","Tamil Nadu","Telangana","Kerala",
    "Maharashtra","Delhi","West Bengal","Gujarat","Rajasthan",
    "Uttar Pradesh","Madhya Pradesh","Bihar","Odisha","Punjab",
    "Haryana","Jharkhand","Assam","Chhattisgarh","Uttarakhand"
];

// ── STATE TRANSLATIONS ────────────────────
const stateTranslations = {
    'en-IN': {
             "Andhra Pradesh":["andhra pradesh","andhra","ap"],
             "Karnataka":["karnataka","karnatak"],
             "Tamil Nadu":["tamil nadu","tamilnadu","tamil","tn"],
             "Telangana":["telangana","telengana"],
             "Kerala":["kerala","keralam"],
             "Maharashtra":["maharashtra","maharastra","maha"],
             "Delhi":["delhi","dilli","new delhi"],
             "West Bengal":["west bengal","bengal","paschim banga","wb"],
             "Gujarat":["gujarat","gujrat"],
             "Rajasthan":["rajasthan","rajsthan"],
             "Uttar Pradesh":["uttar pradesh","up","uttar"],
             "Madhya Pradesh":["madhya pradesh","mp","madhya"],
             "Bihar":["bihar","bihari"],
             "Odisha":["odisha","orissa","odisa"],
             "Punjab":["punjab","panjab"],
             "Haryana":["haryana","hariyana"],
             "Jharkhand":["jharkhand","jharkhanda"],
             "Assam":["assam","asom"],
             "Chhattisgarh":["chhattisgarh","chattisgarh","chhattisgarha"],
             "Uttarakhand":["uttarakhand","uttaranchal","uttrakhand"]
         },
         'hi-IN': {
             "Andhra Pradesh":["आंध्र प्रदेश","आंध्र","andhra pradesh","andhra"],
             "Karnataka":["कर्नाटक","karnataka"],
             "Tamil Nadu":["तमिलनाडु","तमिल नाडु","tamil nadu","tamil"],
             "Telangana":["तेलंगाना","telangana"],
             "Kerala":["केरल","kerala"],
             "Maharashtra":["महाराष्ट्र","maharashtra"],
             "Delhi":["दिल्ली","delhi","dilli"],
             "West Bengal":["पश्चिम बंगाल","बंगाल","west bengal","bengal"],
             "Gujarat":["गुजरात","gujarat"],
             "Rajasthan":["राजस्थान","rajasthan"],
             "Uttar Pradesh":["उत्तर प्रदेश","uttar pradesh","up"],
             "Madhya Pradesh":["मध्य प्रदेश","madhya pradesh","mp"],
             "Bihar":["बिहार","bihar"],
             "Odisha":["ओडिशा","odisha","orissa"],
             "Punjab":["पंजाब","punjab"],
             "Haryana":["हरियाणा","haryana"],
             "Jharkhand":["झारखंड","jharkhand"],
             "Assam":["असम","assam"],
             "Chhattisgarh":["छत्तीसगढ़","chhattisgarh"],
             "Uttarakhand":["उत्तराखंड","uttarakhand"]
         },
         'kn-IN': {
             "Andhra Pradesh":["ಆಂಧ್ರ ಪ್ರದೇಶ","ಆಂಧ್ರ","andhra pradesh","andhra"],
             "Karnataka":["ಕರ್ನಾಟಕ","karnataka"],
             "Tamil Nadu":["ತಮಿಳುನಾಡು","tamil nadu","tamil"],
             "Telangana":["ತೆಲಂಗಾಣ","telangana"],
             "Kerala":["ಕೇರಳ","kerala"],
             "Maharashtra":["ಮಹಾರಾಷ್ಟ್ರ","maharashtra"],
             "Delhi":["ದೆಹಲಿ","delhi"],
             "West Bengal":["ಪಶ್ಚಿಮ ಬಂಗಾಳ","west bengal","bengal"],
             "Gujarat":["ಗುಜರಾತ್","gujarat"],
             "Rajasthan":["ರಾಜಸ್ಥಾನ","rajasthan"],
             "Uttar Pradesh":["ಉತ್ತರ ಪ್ರದೇಶ","uttar pradesh","up"],
             "Madhya Pradesh":["ಮಧ್ಯ ಪ್ರದೇಶ","madhya pradesh","mp"],
             "Bihar":["ಬಿಹಾರ","bihar"],
             "Odisha":["ಒಡಿಶಾ","odisha"],
             "Punjab":["ಪಂಜಾಬ್","punjab"],
             "Haryana":["ಹರಿಯಾಣ","haryana"],
             "Jharkhand":["ಝಾರ್ಖಂಡ್","jharkhand"],
             "Assam":["ಅಸ್ಸಾಂ","assam"],
             "Chhattisgarh":["ಛತ್ತೀಸ್‌ಗಢ","chhattisgarh"],
             "Uttarakhand":["ಉತ್ತರಾಖಂಡ","uttarakhand"]
         },
         'ta-IN': {
             "Andhra Pradesh":["ஆந்திரப் பிரதேசம்","ஆந்திரா","andhra pradesh","andhra"],
             "Karnataka":["கர்நாடகா","karnataka"],
             "Tamil Nadu":["தமிழ்நாடு","தமிழ் நாடு","tamil nadu"],
             "Telangana":["தெலங்கானா","telangana"],
             "Kerala":["கேரளா","kerala"],
             "Maharashtra":["மகாராஷ்டிரா","maharashtra"],
             "Delhi":["டெல்லி","delhi"],
             "West Bengal":["மேற்கு வங்காளம்","west bengal","bengal"],
             "Gujarat":["குஜராத்","gujarat"],
             "Rajasthan":["ராஜஸ்தான்","rajasthan"],
             "Uttar Pradesh":["உத்தரப் பிரதேசம்","uttar pradesh","up"],
             "Madhya Pradesh":["மத்தியப் பிரதேசம்","madhya pradesh","mp"],
             "Bihar":["பீகார்","bihar"],
             "Odisha":["ஒடிசா","odisha"],
             "Punjab":["பஞ்சாப்","punjab"],
             "Haryana":["ஹரியானா","haryana"],
             "Jharkhand":["ஜார்கண்ட்","jharkhand"],
             "Assam":["அசாம்","assam"],
             "Chhattisgarh":["சத்தீஸ்கர்","chhattisgarh"],
             "Uttarakhand":["உத்தரகண்ட்","uttarakhand"]
         },
         'te-IN': {
             "Andhra Pradesh":["ఆంధ్ర ప్రదేశ్","ఆంధ్ర","andhra pradesh","andhra"],
             "Karnataka":["కర్ణాటక","karnataka"],
             "Tamil Nadu":["తమిళనాడు","tamil nadu","tamil"],
             "Telangana":["తెలంగాణ","telangana"],
             "Kerala":["కేరళ","kerala"],
             "Maharashtra":["మహారాష్ట్ర","maharashtra"],
             "Delhi":["ఢిల్లీ","delhi"],
             "West Bengal":["పశ్చిమ బెంగాల్","west bengal","bengal"],
             "Gujarat":["గుజరాత్","gujarat"],
             "Rajasthan":["రాజస్థాన్","rajasthan"],
             "Uttar Pradesh":["ఉత్తర ప్రదేశ్","uttar pradesh","up"],
             "Madhya Pradesh":["మధ్య ప్రదేశ్","madhya pradesh","mp"],
             "Bihar":["బీహార్","bihar"],
             "Odisha":["ఒడిషా","odisha"],
             "Punjab":["పంజాబ్","punjab"],
             "Haryana":["హర్యానా","haryana"],
             "Jharkhand":["జార్ఖండ్","jharkhand"],
             "Assam":["అస్సాం","assam"],
             "Chhattisgarh":["ఛత్తీస్‌గఢ్","chhattisgarh"],
             "Uttarakhand":["ఉత్తరాఖండ్","uttarakhand"]
         },
         'ml-IN': {
             "Kerala":["കേരളം","kerala","keralam","കേരള"],
             "Karnataka":["കർണാടക","karnataka"],
             "Tamil Nadu":["തമിഴ്‌നാട്","tamil nadu","tamil"],
             "Andhra Pradesh":["ആന്ധ്രാ പ്രദേശ്","andhra pradesh","andhra"],
             "Maharashtra":["മഹാരാഷ്ട്ര","maharashtra"],
             "Delhi":["ഡൽഹി","delhi"],
             "West Bengal":["പശ്ചിമ ബംഗാൾ","west bengal","bengal"],
             "Gujarat":["ഗുജറാത്ത്","gujarat"],
             "Rajasthan":["രാജസ്ഥാൻ","rajasthan"],
             "Uttar Pradesh":["ഉത്തർ പ്രദേശ്","uttar pradesh","up"],
             "Madhya Pradesh":["മധ്യപ്രദേശ്","madhya pradesh","mp"],
             "Bihar":["ബിഹാർ","bihar"],
             "Odisha":["ഒഡിഷ","odisha"],
             "Punjab":["പഞ്ചാബ്","punjab"],
             "Haryana":["ഹരിയാന","haryana"],
             "Jharkhand":["ജാർഖണ്ഡ്","jharkhand"],
             "Assam":["അസം","assam"],
             "Chhattisgarh":["ഛത്തീസ്ഗഢ്","chhattisgarh"],
             "Uttarakhand":["ഉത്തരാഖണ്ഡ്","uttarakhand"]
         }
};

// ── MULTILINGUAL QUESTIONS ────────────────
const languageQuestions = {
    'en-IN': {
            age: 'Please tell me your age.',
            state: 'Which state do you belong to?',
            income: 'What is your monthly income?',
            bplCard: 'Do you have a BPL (Below Poverty Line) card? Please say Yes or No.',
            aadharLinked: 'Is your Aadhar card linked to your bank account? Please say Yes or No.',
            bankAccount: 'Do you have a bank account? Please say Yes or No.',
            disability: 'Do you have any disability? Please say Yes or No.',
            familySupport: 'What is your family support? Please say None, Partial, or Full.',
            ageConfirm: (a) => `Thank you! I've noted your age as ${a} years.`,
            stateConfirm: (s) => `Perfect! I've noted that you live in ${s}.`,
            incomeConfirm: (i) => `Excellent! Your monthly income is ₹${i.toLocaleString('en-IN')}.`,
            bplConfirm: (v) => `Got it! BPL Card: ${v}.`,
            aadharConfirm: (v) => `Got it! Aadhar linked: ${v}.`,
            bankConfirm: (v) => `Got it! Bank account: ${v}.`,
            disabilityConfirm: (v) => `Got it! Disability: ${v}.`,
            familySupportConfirm: (v) => `Got it! Family support: ${v}.`,
            processing: 'Let me find and rank the best schemes for you using AI...',
            found: (c) => `You are eligible for ${c} scheme${c>1?'s':''}:`,
            notFound: 'No schemes match your current eligibility criteria.',
            invalidAge: 'Age should be between 60 and 100 years. Please tell me your correct age.',
            invalidState: 'Could not identify the state. Please say the complete state name clearly.',
            invalidIncome: 'Please provide a valid monthly income amount.',
            invalidYesNo: 'Please say Yes or No clearly.',
            invalidFamilySupport: 'Please say None, Partial, or Full.',
            btnYes: '✅ YES',
            btnNo: '❌ NO',
            btnNone: '🚫 None',
            btnPartial: '🤝 Partial',
            btnFull: '💚 Full',
            btnTapHint: '👆 Tap a button to answer'
        },
        'hi-IN': {
            age: 'कृपया अपनी आयु बताएं।',
            state: 'आप किस राज्य से हैं?',
            income: 'आपकी मासिक आय कितनी है?',
            bplCard: 'क्या आपके पास BPL कार्ड है? हाँ या नहीं बताएं।',
            aadharLinked: 'क्या आपका आधार बैंक खाते से जुड़ा है? हाँ या नहीं बताएं।',
            bankAccount: 'क्या आपका बैंक खाता है? हाँ या नहीं बताएं।',
            disability: 'क्या आपको कोई विकलांगता है? हाँ या नहीं बताएं।',
            familySupport: 'आपको परिवार का कितना सहारा है? कोई नहीं, आंशिक, या पूर्ण बताएं।',
            ageConfirm: (a) => `धन्यवाद! आपकी आयु ${a} वर्ष दर्ज की गई।`,
            stateConfirm: (s) => `बिल्कुल सही! आप ${s} में रहते हैं।`,
            incomeConfirm: (i) => `बहुत अच्छा! आपकी मासिक आय ₹${i.toLocaleString('en-IN')} है।`,
            bplConfirm: (v) => `समझ गया! BPL कार्ड: ${v}.`,
            aadharConfirm: (v) => `समझ गया! आधार लिंक: ${v}.`,
            bankConfirm: (v) => `समझ गया! बैंक खाता: ${v}.`,
            disabilityConfirm: (v) => `समझ गया! विकलांगता: ${v}.`,
            familySupportConfirm: (v) => `समझ गया! पारिवारिक सहायता: ${v}.`,
            processing: 'AI की मदद से आपके लिए सर्वोत्तम योजनाएं खोज रहा हूं...',
            found: (c) => `आप ${c} योजनाओं के लिए पात्र हैं:`,
            notFound: 'कोई योजना आपकी पात्रता से मेल नहीं खाती।',
            invalidAge: 'आयु 60 से 100 वर्ष के बीच होनी चाहिए।',
            invalidState: 'राज्य की पहचान नहीं हो सकी।',
            invalidIncome: 'कृपया मान्य आय राशि प्रदान करें।',
            invalidYesNo: 'कृपया हाँ या नहीं स्पष्ट रूप से कहें।',
            invalidFamilySupport: 'कृपया कोई नहीं, आंशिक, या पूर्ण कहें।',
            btnYes: '✅ हाँ',
            btnNo: '❌ नहीं',
            btnNone: '🚫 कोई नहीं',
            btnPartial: '🤝 आंशिक',
            btnFull: '💚 पूर्ण',
            btnTapHint: '👆 बटन दबाएं'
        },
        'kn-IN': {
            age: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ವಯಸ್ಸನ್ನು ತಿಳಿಸಿ.',
            state: 'ನೀವು ಯಾವ ರಾಜ್ಯಕ್ಕೆ ಸೇರಿದ್ದೀರಿ?',
            income: 'ನಿಮ್ಮ ಮಾಸಿಕ ಆದಾಯ ಎಷ್ಟು?',
            bplCard: 'ನಿಮ್ಮ ಬಳಿ BPL ಕಾರ್ಡ್ ಇದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಹೇಳಿ.',
            aadharLinked: 'ನಿಮ್ಮ ಆಧಾರ್ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಲಿಂಕ್ ಆಗಿದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಹೇಳಿ.',
            bankAccount: 'ನಿಮ್ಮ ಬಳಿ ಬ್ಯಾಂಕ್ ಖಾತೆ ಇದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಹೇಳಿ.',
            disability: 'ನಿಮಗೆ ಯಾವುದಾದರೂ ಅಂಗವೈಕಲ್ಯ ಇದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಹೇಳಿ.',
            familySupport: 'ನಿಮ್ಮ ಕುಟುಂಬದ ಬೆಂಬಲ ಹೇಗಿದೆ? ಯಾವುದೂ ಇಲ್ಲ, ಭಾಗಶಃ, ಅಥವಾ ಸಂಪೂರ್ಣ ಹೇಳಿ.',
            ageConfirm: (a) => `ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ವಯಸ್ಸು ${a} ವರ್ಷಗಳು.`,
            stateConfirm: (s) => `ಪರಿಪೂರ್ಣ! ನೀವು ${s} ನಲ್ಲಿ ವಾಸಿಸುತ್ತಿದ್ದೀರಿ.`,
            incomeConfirm: (i) => `ಅತ್ಯುತ್ತಮ! ನಿಮ್ಮ ಮಾಸಿಕ ಆದಾಯ ₹${i.toLocaleString('en-IN')}.`,
            bplConfirm: (v) => `ಅರ್ಥವಾಯಿತು! BPL ಕಾರ್ಡ್: ${v}.`,
            aadharConfirm: (v) => `ಅರ್ಥವಾಯಿತು! ಆಧಾರ್ ಲಿಂಕ್: ${v}.`,
            bankConfirm: (v) => `ಅರ್ಥವಾಯಿತು! ಬ್ಯಾಂಕ್ ಖಾತೆ: ${v}.`,
            disabilityConfirm: (v) => `ಅರ್ಥವಾಯಿತು! ಅಂಗವೈಕಲ್ಯ: ${v}.`,
            familySupportConfirm: (v) => `ಅರ್ಥವಾಯಿತು! ಕುಟುಂಬ ಬೆಂಬಲ: ${v}.`,
            processing: 'AI ಮೂಲಕ ನಿಮಗೆ ಉತ್ತಮ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕುತ್ತಿದ್ದೇನೆ...',
            found: (c) => `ನೀವು ${c} ಯೋಜನೆಗಳಿಗೆ ಅರ್ಹರಾಗಿದ್ದೀರಿ:`,
            notFound: 'ಯಾವುದೇ ಯೋಜನೆಗಳು ಹೊಂದಿಕೆಯಾಗುವುದಿಲ್ಲ.',
            invalidAge: 'ವಯಸ್ಸು 60 ರಿಂದ 100 ವರ್ಷಗಳ ನಡುವೆ ಇರಬೇಕು.',
            invalidState: 'ರಾಜ್ಯವನ್ನು ಗುರುತಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
            invalidIncome: 'ಮಾನ್ಯವಾದ ಆದಾಯದ ಮೊತ್ತವನ್ನು ನೀಡಿ.',
            invalidYesNo: 'ದಯವಿಟ್ಟು ಹೌದು ಅಥವಾ ಇಲ್ಲ ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ.',
            invalidFamilySupport: 'ದಯವಿಟ್ಟು ಯಾವುದೂ ಇಲ್ಲ, ಭಾಗಶಃ, ಅಥವಾ ಸಂಪೂರ್ಣ ಹೇಳಿ.',
            btnYes: '✅ ಹೌದು',
            btnNo: '❌ ಇಲ್ಲ',
            btnNone: '🚫 ಯಾವುದೂ ಇಲ್ಲ',
            btnPartial: '🤝 ಭಾಗಶಃ',
            btnFull: '💚 ಸಂಪೂರ್ಣ',
            btnTapHint: '👆 ಬಟನ್ ಒತ್ತಿ'
        },
        'ta-IN': {
            age: 'தயவுசெய்து உங்கள் வயதை கூறவும்.',
            state: 'நீங்கள் எந்த மாநிலத்தைச் சேர்ந்தவர்?',
            income: 'உங்கள் மாத வருமானம் என்ன?',
            bplCard: 'உங்களிடம் BPL அட்டை உள்ளதா? ஆம் அல்லது இல்லை சொல்லுங்கள்.',
            aadharLinked: 'உங்கள் ஆதார் வங்கி கணக்குடன் இணைக்கப்பட்டுள்ளதா? ஆம் அல்லது இல்லை சொல்லுங்கள்.',
            bankAccount: 'உங்களிடம் வங்கி கணக்கு உள்ளதா? ஆம் அல்லது இல்லை சொல்லுங்கள்.',
            disability: 'உங்களுக்கு ஏதாவது ஊனம் உள்ளதா? ஆம் அல்லது இல்லை சொல்லுங்கள்.',
            familySupport: 'உங்கள் குடும்ப ஆதரவு எப்படி உள்ளது? இல்லை, பகுதி, அல்லது முழு சொல்லுங்கள்.',
            ageConfirm: (a) => `நன்றி! உங்கள் வயது ${a} ஆண்டுகள்.`,
            stateConfirm: (s) => `சரியானது! நீங்கள் ${s} இல் வசிக்கிறீர்கள்.`,
            incomeConfirm: (i) => `சிறப்பு! உங்கள் வருமானம் ₹${i.toLocaleString('en-IN')}.`,
            bplConfirm: (v) => `புரிந்தது! BPL அட்டை: ${v}.`,
            aadharConfirm: (v) => `புரிந்தது! ஆதார் இணைப்பு: ${v}.`,
            bankConfirm: (v) => `புரிந்தது! வங்கி கணக்கு: ${v}.`,
            disabilityConfirm: (v) => `புரிந்தது! ஊனம்: ${v}.`,
            familySupportConfirm: (v) => `புரிந்தது! குடும்ப ஆதரவு: ${v}.`,
            processing: 'AI மூலம் உங்களுக்கு சிறந்த திட்டங்களை தேடுகிறேன்...',
            found: (c) => `நீங்கள் ${c} திட்டங்களுக்கு தகுதியானவர்:`,
            notFound: 'எந்த திட்டமும் பொருந்தவில்லை.',
            invalidAge: 'வயது 60 முதல் 100 ஆண்டுகளுக்கு இடையில் இருக்க வேண்டும்.',
            invalidState: 'மாநிலத்தை அடையாளம் காண முடியவில்லை.',
            invalidIncome: 'சரியான வருமானத் தொகையை வழங்கவும்.',
            invalidYesNo: 'தயவுசெய்து ஆம் அல்லது இல்லை தெளிவாக சொல்லுங்கள்.',
            invalidFamilySupport: 'தயவுசெய்து இல்லை, பகுதி, அல்லது முழு சொல்லுங்கள்.',
            btnYes: '✅ ஆம்',
            btnNo: '❌ இல்லை',
            btnNone: '🚫 யாரும் இல்லை',
            btnPartial: '🤝 பகுதி',
            btnFull: '💚 முழு',
            btnTapHint: '👆 பட்டனை அழுத்துங்கள்'
        },
        'te-IN': {
            age: 'దయచేసి మీ వయస్సు చెప్పండి.',
            state: 'మీరు ఏ రాష్ట్రానికి చెందినవారు?',
            income: 'మీ నెలవారీ ఆదాయం ఎంత?',
            bplCard: 'మీ దగ్గర BPL కార్డు ఉందా? అవును లేదా కాదు చెప్పండి.',
            aadharLinked: 'మీ ఆధార్ బ్యాంక్ ఖాతాతో లింక్ అయిందా? అవును లేదా కాదు చెప్పండి.',
            bankAccount: 'మీ దగ్గర బ్యాంక్ ఖాతా ఉందా? అవును లేదా కాదు చెప్పండి.',
            disability: 'మీకు ఏదైనా వికలాంగత ఉందా? అవును లేదా కాదు చెప్పండి.',
            familySupport: 'మీ కుటుంబ మద్దతు ఎలా ఉంది? లేదు, పాక్షిక, లేదా పూర్తి చెప్పండి.',
            ageConfirm: (a) => `ధన్యవాదాలు! మీ వయస్సు ${a} సంవత్సరాలు.`,
            stateConfirm: (s) => `పర్ఫెక్ట్! మీరు ${s}లో నివసిస్తున్నారు.`,
            incomeConfirm: (i) => `అద్భుతం! మీ ఆదాయం ₹${i.toLocaleString('en-IN')}.`,
            bplConfirm: (v) => `అర్థమైంది! BPL కార్డు: ${v}.`,
            aadharConfirm: (v) => `అర్థమైంది! ఆధార్ లింక్: ${v}.`,
            bankConfirm: (v) => `అర్థమైంది! బ్యాంక్ ఖాతా: ${v}.`,
            disabilityConfirm: (v) => `అర్థమైంది! వికలాంగత: ${v}.`,
            familySupportConfirm: (v) => `అర్థమైంది! కుటుంబ మద్దతు: ${v}.`,
            processing: 'AI సహాయంతో మీకు ఉత్తమ పథకాలను వెతుకుతున్నాను...',
            found: (c) => `మీరు ${c} పథకాలకు అర్హులు:`,
            notFound: 'సరిపోయే పథకాలు ఏవీ లేవు.',
            invalidAge: 'వయస్సు 60 నుండి 100 మధ్య ఉండాలి.',
            invalidState: 'రాష్ట్రాన్ని గుర్తించలేకపోయాను.',
            invalidIncome: 'చెల్లుబాటు అయ్యే ఆదాయ మొత్తాన్ని అందించండి.',
            invalidYesNo: 'దయచేసి అవును లేదా కాదు స్పష్టంగా చెప్పండి.',
            invalidFamilySupport: 'దయచేసి లేదు, పాక్షిక, లేదా పూర్తి చెప్పండి.',
            btnYes: '✅ అవును',
            btnNo: '❌ కాదు',
            btnNone: '🚫 ఎవరూ లేరు',
            btnPartial: '🤝 పాక్షిక',
            btnFull: '💚 పూర్తి',
            btnTapHint: '👆 బటన్ నొక్కండి'
        },
        'ml-IN': {
            age: 'ദയവായി നിങ്ങളുടെ പ്രായം പറയൂ.',
            state: 'നിങ്ങൾ ഏത് സംസ്ഥാനത്ത് നിന്നാണ്?',
            income: 'നിങ്ങളുടെ മാസ വരുമാനം എത്രയാണ്?',
            bplCard: 'നിങ്ങളുടെ കൈയിൽ BPL കാർഡ് ഉണ്ടോ? അതെ അല്ലെങ്കിൽ ഇല്ല എന്ന് പറയൂ.',
            aadharLinked: 'നിങ്ങളുടെ ആധാർ ബാങ്ക് അക്കൗണ്ടുമായി ബന്ധിപ്പിച്ചിട്ടുണ്ടോ? അതെ അല്ലെങ്കിൽ ഇല്ല.',
            bankAccount: 'നിങ്ങൾക്ക് ഒരു ബാങ്ക് അക്കൗണ്ട് ഉണ്ടോ? അതെ അല്ലെങ്കിൽ ഇല്ല.',
            disability: 'നിങ്ങൾക്ക് എന്തെങ്കിലും വൈകല്യം ഉണ്ടോ? അതെ അല്ലെങ്കിൽ ഇല്ല.',
            familySupport: 'നിങ്ങളുടെ കുടുംബ പിന്തുണ എങ്ങനെയുണ്ട്? ഒന്നുമില്ല, ഭാഗികം, അല്ലെങ്കിൽ പൂർണ്ണം.',
            ageConfirm: (a) => `നന്ദി! നിങ്ങളുടെ പ്രായം ${a} വർഷം.`,
            stateConfirm: (s) => `കൃത്യം! നിങ്ങൾ ${s} ൽ താമസിക്കുന്നു.`,
            incomeConfirm: (i) => `മികച്ചത്! നിങ്ങളുടെ വരുമാനം ₹${i.toLocaleString('en-IN')}.`,
            bplConfirm: (v) => `മനസ്സിലായി! BPL കാർഡ്: ${v}.`,
            aadharConfirm: (v) => `മനസ്സിലായി! ആധാർ ലിങ്ക്: ${v}.`,
            bankConfirm: (v) => `മനസ്സിലായി! ബാങ്ക് അക്കൗണ്ട്: ${v}.`,
            disabilityConfirm: (v) => `മനസ്സിലായി! വൈകല്യം: ${v}.`,
            familySupportConfirm: (v) => `മനസ്സിലായി! കുടുംബ പിന്തുണ: ${v}.`,
            processing: 'AI ഉപയോഗിച്ച് നിങ്ങൾക്ക് ഏറ്റവും നല്ല പദ്ധതികൾ കണ്ടെത്തുന്നു...',
            found: (c) => `നിങ്ങൾ ${c} പദ്ധതികൾക്ക് യോഗ്യരാണ്:`,
            notFound: 'നിങ്ങളുടെ യോഗ്യതാ മാനദണ്ഡങ്ങൾക്ക് അനുയോജ്യമായ പദ്ധതികളൊന്നുമില്ല.',
            invalidAge: 'പ്രായം 60 നും 100 നും ഇടയിൽ ആയിരിക്കണം.',
            invalidState: 'സംസ്ഥാനം തിരിച്ചറിയാൻ കഴിഞ്ഞില്ല. ദയവായി വ്യക്തമായി പറയൂ.',
            invalidIncome: 'ദയവായി സാധുവായ വരുമാന തുക നൽകൂ.',
            invalidYesNo: 'ദയവായി അതെ അല്ലെങ്കിൽ ഇല്ല വ്യക്തമായി പറയൂ.',
            invalidFamilySupport: 'ദയവായി ഒന്നുമില്ല, ഭാഗികം, അല്ലെങ്കിൽ പൂർണ്ണം പറയൂ.',
            btnYes: '✅ അതെ',
            btnNo: '❌ ഇല്ല',
            btnNone: '🚫 ഒന്നുമില്ല',
            btnPartial: '🤝 ഭാഗികം',
            btnFull: '💚 പൂർണ്ണം',
            btnTapHint: '👆 ബട്ടൺ അമർത്തുക'
        }
};

// ── UTILITY ───────────────────────────────
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ── AUTH FORMS ────────────────────────────
function showLoginForm() {
    document.getElementById('login-form')?.classList.add('active');
    document.getElementById('register-form')?.classList.remove('active');
}

function showRegisterForm() {
    document.getElementById('register-form')?.classList.add('active');
    document.getElementById('login-form')?.classList.remove('active');
}

// ── REGISTER — calls POST /api/register ───
async function handleRegister(event) {
    if (event) event.preventDefault();

    const fullName = document.getElementById('register-name').value.trim();
    const email    = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirm  = document.getElementById('register-confirm-password').value;

    if (!fullName)             { alert('Please enter your full name.');             return; }
    if (!validateEmail(email)) { alert('Please enter a valid email address.');      return; }
    if (password.length < 6)   { alert('Password must be at least 6 characters.'); return; }
    if (password !== confirm)  { alert('Passwords do not match.');                  return; }

    const btn = document.querySelector('#register-form .abtn');
    if (btn) { btn.textContent = 'Creating Account...'; btn.disabled = true; }

    const result = await apiCall('/register', 'POST', { fullName, email, password });

    if (btn) { btn.textContent = 'Create Account →'; btn.disabled = false; }

    if (result.ok && result.data.success) {
        alert('Account created successfully! Please sign in.');
        document.getElementById('register-name').value             = '';
        document.getElementById('register-email').value            = '';
        document.getElementById('register-password').value         = '';
        document.getElementById('register-confirm-password').value = '';
        showLoginForm();
    } else {
        alert(result.data.message || 'Registration failed. Please try again.');
    }
}

// ── LOGIN — calls POST /api/login ─────────
async function handleLogin(event) {
    if (event) event.preventDefault();

    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!validateEmail(email)) { alert('Please enter a valid email address.'); return; }
    if (!password)             { alert('Please enter your password.');         return; }

    const btn = document.querySelector('#login-form .abtn');
    if (btn) { btn.textContent = 'Signing In...'; btn.disabled = true; }

    const result = await apiCall('/login', 'POST', { email, password });

    if (btn) { btn.textContent = 'Sign In →'; btn.disabled = false; }

    if (result.ok && result.data.success) {
        // ✅ Save JWT token and user info
        authToken   = result.data.data.token;
        currentUser = result.data.data.user;

        localStorage.setItem('seniorConnectToken', authToken);
        localStorage.setItem('seniorConnectUser',  JSON.stringify(currentUser));

        document.getElementById('auth-container').style.display = 'none';
        const appEl = document.getElementById('main-app');
        appEl.style.display = 'flex';
        appEl.classList.add('visible');

        document.getElementById('login-email').value    = '';
        document.getElementById('login-password').value = '';

        initializeApp();
    } else {
        alert(result.data.message || 'Invalid email or password.');
    }
}

// ── LOGOUT ────────────────────────────────
function handleLogout() {
    if (!confirm('Are you sure you want to logout?')) return;

    currentUser = null;
    authToken   = null;
    localStorage.removeItem('seniorConnectToken');
    localStorage.removeItem('seniorConnectUser');

    const _authEl = document.getElementById('auth-container'); if (_authEl) _authEl.style.display = 'flex';
    document.getElementById('main-app').style.display = 'none';
    showLoginForm();

    const chatWindow = document.getElementById('chat-window');
    if (chatWindow) chatWindow.innerHTML = '';
    conversationState = { stage:'asking_age', userData:{age:null,state:null,income:null,bplCard:'No',aadharLinked:'Yes',bankAccount:'Yes',disability:'No',familySupport:'Partial'}, language:'en-IN' };
}

// ── CHECK AUTH ON LOAD ────────────────────
function checkAuthStatus() {
    // Android: if no auth-container in DOM, skip login and init directly
    if (!document.getElementById('auth-container')) {
        const appEl = document.getElementById('main-app');
        if (appEl) appEl.style.display = 'flex';
        initializeApp();
        return;
    }
    const savedToken = localStorage.getItem('seniorConnectToken');
    const savedUser  = localStorage.getItem('seniorConnectUser');
    if (savedToken && savedUser) {
        try {
            authToken   = savedToken;
            currentUser = JSON.parse(savedUser);
            const authEl = document.getElementById('auth-container');
            if (authEl) authEl.style.display = 'none';
            const appEl = document.getElementById('main-app');
            if (appEl) appEl.style.display = 'flex';
            initializeApp();
        } catch(e) {
            localStorage.removeItem('seniorConnectToken');
            localStorage.removeItem('seniorConnectUser');
            showLoginForm();
        }
    } else {
        showLoginForm();
    }
}

// ── APP INIT ──────────────────────────────
function initializeApp() {
    populateAgeDropdown();
    populateStateDropdown();
    initializeSpeechRecognition();
    navigateToSection('home');
    setTimeout(() => startEligibilityFlow(), 800);
}

function startEligibilityFlow() {
    conversationState.stage    = 'asking_age';
    conversationState.language = currentLanguage;
    const chatWindow = document.getElementById('chat-window');
    if (chatWindow) chatWindow.innerHTML = '';
    const q = languageQuestions[currentLanguage];
    addBotMessage(q.age);
    speakText(q.age);
}

function populateAgeDropdown() {
    const sel = document.getElementById('age');
    if (!sel) return;
    sel.innerHTML = '';
    for (let a = 60; a <= 100; a++) {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a + ' years';
        sel.appendChild(opt);
    }
}

function populateStateDropdown() {
    const sel = document.getElementById('state');
    if (!sel) return;
    sel.innerHTML = '';
    states.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = s;
        sel.appendChild(opt);
    });
}

// ── NAVIGATION ────────────────────────────
function navigateToSection(name) {
    document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
    const target = document.getElementById(name + '-section');
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('nav-active'));
    const navIndex = { home:0, schemes:1, mental:2 };
    const navBtns  = document.querySelectorAll('.nav-btn');
    if (navIndex[name] !== undefined && navBtns[navIndex[name]]) {
        navBtns[navIndex[name]].classList.add('nav-active');
    }

    const bgMap = { home:'bg-home', schemes:'bg-schemes', mental:'bg-mental', assistant:'bg-assistant' };
    document.querySelectorAll('.bg-slide').forEach(s => s.classList.remove('bg-active'));
    const bgEl = document.getElementById(bgMap[name] || 'bg-home');
    if (bgEl) bgEl.classList.add('bg-active');
}

function handleLanguageChange() {
    currentLanguage = document.getElementById('language').value;
    conversationState.language = currentLanguage;
    if (recognition) recognition.lang = currentLanguage;
    conversationState = { stage:'asking_age', userData:{age:null,state:null,income:null,bplCard:'No',aadharLinked:'Yes',bankAccount:'Yes',disability:'No',familySupport:'Partial'}, language:currentLanguage };
    const cw = document.getElementById('chat-window');
    if (cw) cw.innerHTML = '';
    setTimeout(() => startEligibilityFlow(), 400);
}

// ── FIND SCHEMES — calls GET /api/schemes ─
async function handleFindSchemes() {
    const age    = parseInt(document.getElementById('age').value);
    const state  = document.getElementById('state').value;
    const income = parseInt(document.getElementById('income').value);

    if (!age || !state || isNaN(income)) {
        addBotMessage('Please fill in all fields - age, state, and monthly income.');
        return;
    }

    // Save user details to backend
    await apiCall('/user-details', 'POST',
        { age, state, income, language: currentLanguage },
        true
    );

    // Fetch schemes from backend
    const result = await apiCall(
        '/schemes?age=' + age + '&income=' + income + '&state=' + encodeURIComponent(state),
        'GET', null, true
    );

    if (result.ok && result.data.success) {
        const eligible = result.data.data.schemes;
        displaySchemes(eligible);
        navigateToSection('schemes');
        if (eligible.length > 0) {
            const msg = 'Great news! You are eligible for ' + eligible.length + ' scheme' + (eligible.length > 1 ? 's' : '') + '.';
            addBotMessage(msg);
            speakText(msg);
        } else {
            const msg = languageQuestions[currentLanguage].notFound;
            addBotMessage(msg);
            speakText(msg);
        }
    } else {
        // Fallback to local filtering if API fails
        if (typeof schemes !== 'undefined') {
            const eligible = schemes.filter(s =>
                age >= s.minAge && income <= s.maxIncome && (s.state === 'ALL' || s.state === state)
            );
            displaySchemes(eligible);
            navigateToSection('schemes');
        } else {
            addBotMessage('Could not fetch schemes. Please check your connection.');
        }
    }
}

async function displaySchemes(list) {
    const container = document.getElementById('scheme-results');
    if (!container) return;
    container.innerHTML = '';

    if (!list || list.length === 0) {
        container.innerHTML = '<div class="no-results">' + languageQuestions[conversationState.language].notFound + '</div>';
        return;
    }

    // Show loading spinner
    container.innerHTML = `
        <div style="text-align:center;padding:60px;grid-column:1/-1;">
            <div style="width:50px;height:50px;border:4px solid #e0e0e0;
                border-top-color:#d4af37;border-radius:50%;
                animation:spin 0.9s linear infinite;margin:0 auto 16px;">
            </div>
            <p style="color:#666;font-size:1em;">AI is ranking schemes for you...</p>
        </div>
        <style>@keyframes spin{to{transform:rotate(360deg)}}</style>`;

    // Build user profile from conversationState + form fields
    const ud = conversationState.userData;
    const userProfile = {
        Age:                parseInt(document.getElementById('age')?.value)          || ud.age          || 65,
        Monthly_Income_INR: parseInt(document.getElementById('income')?.value)       || ud.income       || 5000,
        Num_Dependents:     2,
        Years_At_Address:   10,
        Gender:             'Male',
        State:              document.getElementById('state')?.value                  || ud.state        || 'Maharashtra',
        Rural_Urban:        'Rural',
        BPL_Card:           document.getElementById('bplCard')?.value                || ud.bplCard      || 'No',
        Ration_Card:        'Yes',
        Aadhar_Linked:      document.getElementById('aadharLinked')?.value           || ud.aadharLinked || 'Yes',
        Has_Bank_Account:   document.getElementById('bankAccount')?.value            || ud.bankAccount  || 'Yes',
        Disability:         document.getElementById('disability')?.value             || ud.disability   || 'No',
        Chronic_Illness:    'No',
        Lives_Alone:        'No',
        Widow_Widower:      'No',
        Family_Support:     document.getElementById('familySupport')?.value          || ud.familySupport|| 'Partial',
        Land_Ownership:     'No',
        Education_Level:    'Primary',
        Applied_Before:     'No'
    };

    const schemeNames = list.map(s => s.name || s.scheme_name || '');
    let rankedList = null;

    // Call ML API
    try {
        const resp = await fetch(ML_API + '/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_profile: userProfile, eligible_schemes: schemeNames })
        });
        const data = await resp.json();
        if (data.status === 'success') rankedList = data.ranked_schemes;
    } catch (e) {
        console.warn('ML API unavailable, using default order:', e);
    }

    container.innerHTML = '';

    // ML banner
    container.innerHTML += `
        <div style="grid-column:1/-1;background:#e8f4fd;border:1px solid #aed6f1;
            border-radius:12px;padding:14px 18px;margin-bottom:14px;
            display:flex;align-items:center;gap:10px;">
            <span style="font-size:1.6em;">🤖</span>
            <p style="color:#1a5276;margin:0;font-size:0.9em;">
                <strong>AI Ranked:</strong> Schemes sorted by your approval likelihood. Best match shown first.
            </p>
        </div>`;

    const medals = ['🥇', '🥈', '🥉'];

    if (rankedList) {
        rankedList.forEach((result, index) => {
            const scheme = list.find(s => (s.name || s.scheme_name) === result.scheme_name) || {};
            renderSchemeCard(container, scheme, result.prediction_score, index, medals);
        });
    } else {
        // ML API offline — generate estimated scores so % badge always shows
        const offlineBanner = document.createElement('div');
        offlineBanner.style.cssText = 'background:#fff8e1;border:1px solid #f39c12;border-radius:12px;padding:12px 16px;margin-bottom:16px;color:#7d6608;font-size:0.85em;';
        offlineBanner.textContent = '⚠️ AI ranking unavailable — showing estimated scores. Start python app.py for live predictions.';
        container.appendChild(offlineBanner);
        list.forEach((scheme, index) => {
            const fallback = Math.max(40, 90 - index * 8 + Math.floor(Math.random() * 5));
            renderSchemeCard(container, scheme, fallback, index, medals);
        });
    }
}

function renderSchemeCard(container, scheme, score, index, medals) {
    const name      = scheme.name        || scheme.scheme_name || '';
    const desc      = scheme.description || '';
    const level     = scheme.level       || scheme.scheme_level || '';
    const applyLink = scheme.applyLink   || scheme.apply_link  || '#';
    const qr        = 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=' + encodeURIComponent(applyLink);
    const isTop     = index === 0;
    const medal     = medals[index] !== undefined ? medals[index] : ('#' + (index + 1));

    const hasScore   = (score !== null && score !== undefined);
    const scoreColor = hasScore ? (score >= 70 ? '#27ae60' : score >= 50 ? '#f39c12' : '#e74c3c') : '#888';
    const barGrad    = hasScore ? (score >= 70 ? 'linear-gradient(90deg,#27ae60,#2ecc71)'
                                 : score >= 50 ? 'linear-gradient(90deg,#f39c12,#f1c40f)'
                                 :               'linear-gradient(90deg,#e74c3c,#e67e22)') : '';

    // ── TOP BANNER (best match) ──
    const topBanner = isTop
        ? '<div style="display:inline-block;background:linear-gradient(135deg,#27ae60,#1e8449);color:white;padding:4px 14px;border-radius:12px;font-size:0.76em;font-weight:700;margin-bottom:10px;">⭐ BEST MATCH FOR YOU</div>'
        : '';

    // ── SCORE BADGE (green/orange/red pill) ──
    const scoreBadge = hasScore
        ? '<span style="font-size:1.15em;font-weight:800;padding:5px 14px;border-radius:20px;color:white;background:' + scoreColor + ';white-space:nowrap;flex-shrink:0;">' + score + '%</span>'
        : '';

    // ── PROGRESS BAR ──
    const progressBar = hasScore
        ? '<div style="background:#f0f0f0;border-radius:50px;height:10px;margin-bottom:12px;overflow:hidden;"><div style="width:' + score + '%;height:100%;border-radius:50px;background:' + barGrad + ';"></div></div>'
        : '';

    const card = document.createElement('div');
    card.className = 'scheme-card';
    if (isTop) card.style.borderColor = '#27ae60';

    // Layout: topBanner / [medal + name + %badge] / progressBar / level / desc / apply
    card.innerHTML =
        topBanner +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">' +
            '<div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;">' +
                '<span style="font-size:22px;flex-shrink:0;">' + medal + '</span>' +
                '<h3 style="margin:0;color:#1a1f3a;font-size:1.05em;font-weight:700;line-height:1.3;">' + name + '</h3>' +
            '</div>' +
            scoreBadge +
        '</div>' +
        progressBar +
        '<span class="scheme-level">' + level + ' Scheme</span>' +
        '<p style="margin-top:10px;">' + desc + '</p>' +
        '<a href="' + applyLink + '" target="_blank" rel="noopener noreferrer" class="scheme-link">Apply Now →</a>' +
        '<div class="qr-code"><p>Scan QR Code to Apply</p><img src="' + qr + '" alt="QR Code" loading="lazy"/></div>';

    container.appendChild(card);
}

// ── CHATBOT ───────────────────────────────
function toggleChatbot() {
    const c = document.getElementById('chatbot-container');
    if (!c) return;
    const isHidden = c.classList.contains('chatbot-hidden');
    c.classList.toggle('chatbot-hidden');
    const navBtns = document.querySelectorAll('.nav-btn');
    if (isHidden) {
        navBtns.forEach(b => b.classList.remove('nav-active'));
        if (navBtns[3]) navBtns[3].classList.add('nav-active');
        document.querySelectorAll('.bg-slide').forEach(s => s.classList.remove('bg-active'));
        document.getElementById('bg-assistant')?.classList.add('bg-active');
    } else {
        navBtns.forEach(b => b.classList.remove('nav-active'));
        document.querySelectorAll('.bg-slide').forEach(s => s.classList.remove('bg-active'));
        document.getElementById('bg-home')?.classList.add('bg-active');
    }
}

function addBotMessage(text) {
    const cw = document.getElementById('chat-window');
    if (!cw) return;
    const div = document.createElement('div');
    div.className = 'chat-message bot-message';
    div.innerHTML = '<div class="message-bubble">' + text + '</div>';
    cw.appendChild(div);
    cw.scrollTop = cw.scrollHeight;
}

function addUserMessage(text) {
    const cw = document.getElementById('chat-window');
    if (!cw) return;
    const div = document.createElement('div');
    div.className = 'chat-message user-message';
    div.innerHTML = '<div class="message-bubble">' + text + '</div>';
    cw.appendChild(div);
    cw.scrollTop = cw.scrollHeight;
}

// ── SPEECH RECOGNITION ────────────────────
function initializeSpeechRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { console.warn('Speech recognition not available'); return; }
    recognition = new SR();
    recognition.continuous     = false;
    recognition.interimResults = false;
    recognition.lang           = currentLanguage;
    recognition.onstart  = () => { isListening = true;  updateMicrophoneUI(true);  };
    recognition.onend    = () => { isListening = false; updateMicrophoneUI(false); };
    recognition.onresult = (e) => {
        const t = e.results[0][0].transcript;
        addUserMessage(t);
        processVoiceCommand(t);
    };
    recognition.onerror = (e) => {
        isListening = false;
        updateMicrophoneUI(false);
        if      (e.error === 'no-speech')     addBotMessage("I didn't hear anything. Please try again.");
        else if (e.error === 'audio-capture') addBotMessage("Microphone access required.");
        else if (e.error === 'not-allowed')   addBotMessage("Microphone permission denied. Enable in Settings > Apps > SeniorConnect > Permissions.");
        else                                  addBotMessage("Speech error: " + e.error + ". Please try again.");
    };
}

function toggleVoiceRecognition() {
    if (!recognition) { addBotMessage("Voice recognition not available on this device."); return; }
    if (isListening) {
        recognition.stop();
    } else {
        try {
            // For yes/no and family support questions, accept any language
            const yesNoStages = ['asking_bpl','asking_aadhar','asking_bank','asking_disability','asking_family'];
            if (yesNoStages.includes(conversationState.stage)) {
                recognition.lang = 'en-IN'; // broadest recognition for short answers
            } else {
                recognition.lang = currentLanguage;
            }
            recognition.start();
        } catch(e) {
            recognition.stop();
            setTimeout(() => {
                try { recognition.start(); } catch(e2) { addBotMessage("Unable to start voice. Please tap again."); }
            }, 300);
        }
    }
}

function updateMicrophoneUI(listening) {
    const btn = document.getElementById('voice-toggle');
    const mic = document.getElementById('floating-mic');
    if (btn) {
        btn.classList.toggle('listening', listening);
        btn.innerHTML = listening
            ? '<span class="voice-icon">🔴</span><span class="voice-text">Listening...</span>'
            : '<span class="voice-icon">🎤</span><span class="voice-text">Tap to Speak</span>';
    }
    if (mic) mic.classList.toggle('listening', listening);
}

// ── VOICE COMMAND PROCESSOR ───────────────
function detectState(text, language) {
    const lower = text.toLowerCase();
    const map   = stateTranslations[language] || stateTranslations['en-IN'];
    for (const state of states) {
        const variants = map[state] || [];
        for (const v of variants) {
            if (lower.includes(v.toLowerCase())) return state;
        }
        if (lower.includes(state.toLowerCase())) return state;
    }
    return null;
}

function detectYesNo(text) {
    // Strip ALL invisible/special unicode chars, then lowercase+trim
    const t = text
        .replace(/[\u200B-\u200D\uFEFF\u00AD\u2060]/g, '')
        .toLowerCase()
        .trim();

    // ── Direct equality — fastest, most reliable ──
    const YES = ['yes','yeah','yep','yup','ya','yaa','yah','yeh','sure','ok','okay',
                 'correct','right','true','certainly','absolutely','indeed',
                 'haan','han','ha','ji','bilkul','zaroor','accha',
                 'houdu','hauda','agali','sari',
                 'aama','aam','aamaa','aamam',
                 'avunu','avuu','avu','sare',
                 // Malayalam romanized
                 'athe','athe','sheri','sheri','undo','undoo'];

    const NO  = ['no','nope','nah','naa','negative','never',
                 'nahin','nahi','nhi',
                 'illa','illaa','beda','bedaa',
                 'illai','vendaam','vendam',
                 'kaadu','ledu','ledhu','vaddu',
                 // Malayalam romanized
                 'illa','illaa','venda','vendaa'];

    // 1. Exact full match
    if (YES.includes(t)) return 'Yes';
    if (NO.includes(t))  return 'No';

    // 2. Starts with YES/NO word (e.g. "yes i have")
    for (const w of YES) { if (t.startsWith(w + ' ') || t === w) return 'Yes'; }
    for (const w of NO)  { if (t.startsWith(w + ' ') || t === w) return 'No';  }

    // 3. Any word in sentence matches
    const words = t.split(/\s+/).map(w => w.replace(/[.,!?;:'"()]/g, ''));
    for (const w of words) {
        if (YES.includes(w)) return 'Yes';
        if (NO.includes(w))  return 'No';
    }

    // 4. Phrase checks
    if (['of course','that is correct','yes i do','yes i have','ji haan',
         'theek hai','yes please','yes sir'].some(p => t.includes(p))) return 'Yes';
    if (["don't have","do not have","not have",
         'koi nahi'].some(p => t.includes(p))) return 'No';

    // 5. Native script
    // YES native scripts
    const yesScripts = [
        'हाँ','हां',  // Hindi हाँ हां
        'ಹೌದು','ಸರಿ', // Kannada ಹೌದು ಸರಿ
        'ஆம்','ஆமா','சரி', // Tamil ஆம் ஆமா சரி
        'అవును','సరే', // Telugu అవును సరే
        'അതെ','ശരി'  // Malayalam അതെ ശരി
    ];
    // NO native scripts
    const noScripts = [
        'नहीं','नही', // Hindi नहीं
        'ಇಲ್ಲ','ಬೇಡ', // Kannada ಇಲ್ಲ ಬೇಡ
        'இல்லை',               // Tamil இல்லை
        'కాదు','లేదు', // Telugu కాదు లేదు
        'ഇല്ല','വേണ്ട' // Malayalam ഇല്ല വേണ്ട
    ];
    for (const s of yesScripts) { if (t.includes(s)) return 'Yes'; }
    for (const s of noScripts)  { if (t.includes(s)) return 'No';  }

    return null;
}

function detectFamilySupport(text) {
    const t = text
        .replace(/[\u200B-\u200D\uFEFF\u00AD\u2060]/g, '')
        .toLowerCase()
        .trim();

    const NONE    = ['none','nobody','nil','zero','nothing',
                     'koi','yaaru','yavudu','yarum','evaru',
                     'onnum','onnumilla','arum']; // Malayalam
    const FULL    = ['full','fully','complete','completely','total','totally',
                     'poora','poorna','sampurna','pura','muzhu','muzhuma','purti',
                     'poorna','sampoornam','purnamaayi']; // Malayalam
    const PARTIAL = ['partial','partially','some','little','bit','moderate',
                     'partly','medium','average',
                     'thoda','aanshik','swalpa','bhagasha','sila','konjam','konchemu','pakshika',
                     'bhagikam','kochu','chila']; // Malayalam

    // 1. Exact match
    if (NONE.includes(t))    return 'None';
    if (FULL.includes(t))    return 'Full';
    if (PARTIAL.includes(t)) return 'Partial';

    // 2. Starts with
    for (const w of NONE)    { if (t.startsWith(w + ' ') || t === w) return 'None'; }
    for (const w of FULL)    { if (t.startsWith(w + ' ') || t === w) return 'Full'; }
    for (const w of PARTIAL) { if (t.startsWith(w + ' ') || t === w) return 'Partial'; }

    // 3. Word by word
    const words = t.split(/\s+/).map(w => w.replace(/[.,!?;:'"()]/g, ''));
    for (const w of words) {
        if (NONE.includes(w))    return 'None';
        if (FULL.includes(w))    return 'Full';
        if (PARTIAL.includes(w)) return 'Partial';
    }

    // 4. Phrases
    if (['no support','no one','no family','no help','nothing at all',
         'koi nahi'].some(p => t.includes(p))) return 'None';
    if (['full support','complete support','good support'].some(p => t.includes(p))) return 'Full';
    if (['some support','little support','a bit','not much',
         'thoda support'].some(p => t.includes(p))) return 'Partial';

    // 5. Native script
    if (t.includes('पूर्ण') || t.includes('पूरा')) return 'Full';
    if (t.includes('थोड़ा') || t.includes('आंशिक')) return 'Partial';
    if (t.includes('முழு')) return 'Full';
    if (t.includes('பகுதி')) return 'Partial';
    if (t.includes('పూర్తి')) return 'Full';
    if (t.includes('కొంచెం')) return 'Partial';

    return null;
}

// ── YES/NO TAP BUTTONS ───────────────────
// Called when voice fails — shows tappable YES / NO buttons in chat
function showYesNoButtons(field) {
    removeQuickButtons();
    const micBtn = document.getElementById('voice-toggle');
    if (micBtn) micBtn.style.display = 'none';
    const q = languageQuestions[conversationState.language];
    const div = document.createElement('div');
    div.id = 'yesno-buttons';
    div.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin:10px 0;';
    div.innerHTML = `
        <p style="color:#888;font-size:0.82em;text-align:center;margin:0;">
            ${q.btnTapHint}
        </p>
        <div style="display:flex;gap:12px;">
            <button onclick="answerYesNo('${field}','Yes')" style="
                flex:1;padding:16px;border:none;border-radius:14px;
                background:linear-gradient(135deg,#27ae60,#1e8449);
                color:white;font-size:1.2em;font-weight:800;cursor:pointer;
                box-shadow:0 4px 12px rgba(39,174,96,0.4);">
                ${q.btnYes}
            </button>
            <button onclick="answerYesNo('${field}','No')" style="
                flex:1;padding:16px;border:none;border-radius:14px;
                background:linear-gradient(135deg,#e74c3c,#c0392b);
                color:white;font-size:1.2em;font-weight:800;cursor:pointer;
                box-shadow:0 4px 12px rgba(231,76,60,0.4);">
                ${q.btnNo}
            </button>
        </div>`;
    const chatWindow = document.getElementById('chat-window');
    if (chatWindow) chatWindow.appendChild(div);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

function showFamilyButtons() {
    removeQuickButtons();
    const micBtn = document.getElementById('voice-toggle');
    if (micBtn) micBtn.style.display = 'none';
    const q = languageQuestions[conversationState.language];
    const div = document.createElement('div');
    div.id = 'family-buttons';
    div.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin:10px 0;';
    div.innerHTML = `
        <p style="color:#888;font-size:0.82em;text-align:center;margin:0;">
            ${q.btnTapHint}
        </p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button onclick="answerFamily('None')" style="
                flex:1;min-width:80px;padding:14px;border:none;border-radius:12px;
                background:linear-gradient(135deg,#e74c3c,#c0392b);
                color:white;font-size:1em;font-weight:700;cursor:pointer;
                box-shadow:0 4px 10px rgba(231,76,60,0.4);">
                ${q.btnNone}
            </button>
            <button onclick="answerFamily('Partial')" style="
                flex:1;min-width:80px;padding:14px;border:none;border-radius:12px;
                background:linear-gradient(135deg,#f39c12,#d68910);
                color:white;font-size:1em;font-weight:700;cursor:pointer;
                box-shadow:0 4px 10px rgba(243,156,18,0.4);">
                ${q.btnPartial}
            </button>
            <button onclick="answerFamily('Full')" style="
                flex:1;min-width:80px;padding:14px;border:none;border-radius:12px;
                background:linear-gradient(135deg,#27ae60,#1e8449);
                color:white;font-size:1em;font-weight:700;cursor:pointer;
                box-shadow:0 4px 10px rgba(39,174,96,0.4);">
                ${q.btnFull}
            </button>
        </div>`;
    const chatWindow = document.getElementById('chat-window');
    if (chatWindow) chatWindow.appendChild(div);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

function removeQuickButtons() {
    ['yesno-buttons','family-buttons'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.remove();
    });
    // Restore mic after buttons are removed
    const micBtn = document.getElementById('voice-toggle');
    if (micBtn) micBtn.style.display = '';
}

function answerYesNo(field, val) {
    removeQuickButtons();
    const q = languageQuestions[conversationState.language];

    // Set value in state and form
    conversationState.userData[field === 'bplCard' ? 'bplCard'
        : field === 'aadharLinked' ? 'aadharLinked'
        : field === 'bankAccount'  ? 'bankAccount'
        : 'disability'] = val;
    const el = document.getElementById(field);
    if (el) el.value = val;

    if (field === 'bplCard') {
        conversationState.stage = 'asking_aadhar';
        addBotMessage(q.bplConfirm(val));      speakText(q.bplConfirm(val));
        setTimeout(() => { addBotMessage(q.aadharLinked); speakText(q.aadharLinked); showYesNoButtons('aadharLinked'); }, 2000);
    } else if (field === 'aadharLinked') {
        conversationState.stage = 'asking_bank';
        addBotMessage(q.aadharConfirm(val));   speakText(q.aadharConfirm(val));
        setTimeout(() => { addBotMessage(q.bankAccount); speakText(q.bankAccount); showYesNoButtons('bankAccount'); }, 2000);
    } else if (field === 'bankAccount') {
        conversationState.stage = 'asking_disability';
        addBotMessage(q.bankConfirm(val));     speakText(q.bankConfirm(val));
        setTimeout(() => { addBotMessage(q.disability); speakText(q.disability); showYesNoButtons('disability'); }, 2000);
    } else if (field === 'disability') {
        conversationState.stage = 'asking_family';
        addBotMessage(q.disabilityConfirm(val)); speakText(q.disabilityConfirm(val));
        setTimeout(() => { addBotMessage(q.familySupport); speakText(q.familySupport); showFamilyButtons(); }, 2000);
    }
}

function answerFamily(val) {
    removeQuickButtons();
    const q = languageQuestions[conversationState.language];
    conversationState.userData.familySupport = val;
    const el = document.getElementById('familySupport');
    if (el) el.value = val;
    conversationState.stage = 'processing';
    addBotMessage(q.familySupportConfirm(val)); speakText(q.familySupportConfirm(val));
    setTimeout(() => { addBotMessage(q.processing); speakText(q.processing); }, 2000);

    setTimeout(async () => {
        const { age, state, income: inc } = conversationState.userData;
        await apiCall('/user-details', 'POST', { age, state, income: inc, language: currentLanguage }, true);
        const result = await apiCall('/schemes?age=' + age + '&income=' + inc + '&state=' + encodeURIComponent(state), 'GET', null, true);
        let eligible = [];
        if (result.ok && result.data.success) {
            eligible = result.data.data.schemes;
        } else if (typeof schemes !== 'undefined') {
            eligible = schemes.filter(s => age >= s.minAge && inc <= s.maxIncome && (s.state === 'ALL' || s.state === state));
        }
        displaySchemes(eligible);
        navigateToSection('schemes');
        if (eligible.length > 0) { addBotMessage(q.found(eligible.length)); speakText(q.found(eligible.length)); }
        else { addBotMessage(q.notFound); speakText(q.notFound); }
        conversationState.stage = 'completed';
    }, 4500);
}

function processVoiceCommand(text) {
    const q = languageQuestions[conversationState.language];

    // ── Stage: asking_age ──
    if (conversationState.stage === 'asking_age') {
        const m = text.match(/\b(\d{2,3})\b/);
        if (m) {
            const age = parseInt(m[1]);
            if (age >= 60 && age <= 100) {
                conversationState.userData.age = age;
                document.getElementById('age').value = age;
                conversationState.stage = 'asking_state';
                setTimeout(() => { addBotMessage(q.ageConfirm(age)); speakText(q.ageConfirm(age)); }, 1500);
                setTimeout(() => { addBotMessage(q.state);           speakText(q.state);           }, 3500);
            } else {
                setTimeout(() => { addBotMessage(q.invalidAge); speakText(q.invalidAge); }, 1500);
            }
        } else {
            setTimeout(() => { addBotMessage(q.invalidAge); speakText(q.invalidAge); }, 1500);
        }

    // ── Stage: asking_state ──
    } else if (conversationState.stage === 'asking_state') {
        const detected = detectState(text, conversationState.language);
        if (detected) {
            conversationState.userData.state = detected;
            document.getElementById('state').value = detected;
            conversationState.stage = 'asking_income';
            setTimeout(() => { addBotMessage(q.stateConfirm(detected)); speakText(q.stateConfirm(detected)); }, 1500);
            setTimeout(() => { addBotMessage(q.income);                 speakText(q.income);                 }, 3500);
        } else {
            setTimeout(() => { addBotMessage(q.invalidState); speakText(q.invalidState); }, 1500);
        }

    // ── Stage: asking_income ──
    } else if (conversationState.stage === 'asking_income') {
        const m = text.match(/\b(\d+)\b/);
        if (m) {
            const income = parseInt(m[1]);
            conversationState.userData.income = income;
            document.getElementById('income').value = income;
            conversationState.stage = 'asking_bpl';
            setTimeout(() => { addBotMessage(q.incomeConfirm(income)); speakText(q.incomeConfirm(income)); }, 1500);
            setTimeout(() => { addBotMessage(q.bplCard); speakText(q.bplCard); showYesNoButtons('bplCard'); }, 3500);
        } else {
            setTimeout(() => { addBotMessage(q.invalidIncome); speakText(q.invalidIncome); }, 1500);
        }

    // ── Stage: asking_bpl ──
    } else if (conversationState.stage === 'asking_bpl') {
        const val = detectYesNo(text);
        if (val) {
            answerYesNo('bplCard', val);
        } else {
            setTimeout(() => showYesNoButtons('bplCard'), 1500);
        }

    // ── Stage: asking_aadhar ──
    } else if (conversationState.stage === 'asking_aadhar') {
        const val = detectYesNo(text);
        if (val) {
            answerYesNo('aadharLinked', val);
        } else {
            setTimeout(() => showYesNoButtons('aadharLinked'), 1500);
        }

    // ── Stage: asking_bank ──
    } else if (conversationState.stage === 'asking_bank') {
        const val = detectYesNo(text);
        if (val) {
            answerYesNo('bankAccount', val);
        } else {
            setTimeout(() => showYesNoButtons('bankAccount'), 1500);
        }

    // ── Stage: asking_disability ──
    } else if (conversationState.stage === 'asking_disability') {
        const val = detectYesNo(text);
        if (val) {
            answerYesNo('disability', val);
        } else {
            setTimeout(() => showYesNoButtons('disability'), 1500);
        }

    // ── Stage: asking_family ──
    } else if (conversationState.stage === 'asking_family') {
        const val = detectFamilySupport(text);
        if (val) {
            conversationState.userData.familySupport = val;
            if (document.getElementById('familySupport')) document.getElementById('familySupport').value = val;
            conversationState.stage = 'processing';
            setTimeout(() => { addBotMessage(q.familySupportConfirm(val)); speakText(q.familySupportConfirm(val)); }, 1500);
            setTimeout(() => { addBotMessage(q.processing);                speakText(q.processing);                }, 3500);

            // ── Fetch and rank schemes ──
            setTimeout(async () => {
                const { age, state, income: inc, bplCard, aadharLinked, bankAccount, disability, familySupport } = conversationState.userData;

                // Save details to backend
                await apiCall('/user-details', 'POST',
                    { age, state, income: inc, language: currentLanguage }, true
                );

                // Fetch eligible schemes from backend
                const result = await apiCall(
                    '/schemes?age=' + age + '&income=' + inc + '&state=' + encodeURIComponent(state),
                    'GET', null, true
                );

                let eligible = [];
                if (result.ok && result.data.success) {
                    eligible = result.data.data.schemes;
                } else if (typeof schemes !== 'undefined') {
                    eligible = schemes.filter(s =>
                        age >= s.minAge && inc <= s.maxIncome && (s.state === 'ALL' || s.state === state)
                    );
                }

                displaySchemes(eligible);
                navigateToSection('schemes');

                if (eligible.length > 0) {
                    const msg = q.found(eligible.length);
                    addBotMessage(msg);
                    speakText(msg);
                } else {
                    addBotMessage(q.notFound);
                    speakText(q.notFound);
                }
                conversationState.stage = 'completed';
            }, 5500);
        } else {
            setTimeout(() => { addBotMessage(q.invalidFamilySupport); speakText(q.invalidFamilySupport); }, 1500);
        }
    }
}

// ── WELLBEING ─────────────────────────────
function startBreathingExercise() {
    const overlay = document.getElementById('breathing-overlay');
    const text    = document.getElementById('breathing-text');
    if (!overlay || !text) return;
    overlay.classList.remove('overlay-hidden');
    speakText('Inhale slowly through your nose and exhale gently. Follow the circle.');
    let cycle = 0;
    breathingInterval = setInterval(() => {
        cycle++;
        text.textContent = cycle % 2 === 0 ? 'Breathe Out' : 'Breathe In';
    }, 3000);
    breathingTimeout = setTimeout(() => {
        stopBreathingExercise();
        addBotMessage("Breathing exercise complete. Well done!");
    }, 60000);
}

function stopBreathingExercise() {
    document.getElementById('breathing-overlay')?.classList.add('overlay-hidden');
    if (breathingInterval) { clearInterval(breathingInterval); breathingInterval = null; }
    if (breathingTimeout)  { clearTimeout(breathingTimeout);   breathingTimeout  = null; }
    const t = document.getElementById('breathing-text');
    if (t) t.textContent = 'Breathe In';
}

function startBodyScanMeditation() {
    const overlay = document.getElementById('meditation-overlay');
    const text    = document.getElementById('meditation-text');
    if (!overlay || !text) return;
    overlay.classList.remove('overlay-hidden');
    const parts = ['Relax your toes and feet','Relax your legs and knees','Relax your hips and lower back',
                   'Relax your stomach and chest','Relax your shoulders and arms','Relax your neck and jaw',
                   'Relax your face and eyes','Feel your whole body relaxed'];
    speakText('Starting body scan meditation. Close your eyes and focus on each body part.');
    let i = 0;
    meditationInterval = setInterval(() => {
        if (i < parts.length) { text.textContent = parts[i]; speakText(parts[i]); i++; }
    }, 8000);
    meditationTimeout = setTimeout(() => {
        stopBodyScanMeditation();
        addBotMessage("Body scan meditation complete. Well done!");
    }, 64000);
}

function stopBodyScanMeditation() {
    document.getElementById('meditation-overlay')?.classList.add('overlay-hidden');
    if (meditationInterval) { clearInterval(meditationInterval); meditationInterval = null; }
    if (meditationTimeout)  { clearTimeout(meditationTimeout);   meditationTimeout  = null; }
    const t = document.getElementById('meditation-text');
    if (t) t.textContent = 'Relax your toes and feet';
}

function startProgressiveMuscleRelaxation() {
    const overlay = document.getElementById('pmr-overlay');
    const text    = document.getElementById('pmr-text');
    if (!overlay || !text) return;
    overlay.classList.remove('overlay-hidden');
    const steps = ['Tense your fists. Hold for 5 seconds.','Release. Feel the relaxation.',
                   'Tense your arms. Hold for 5 seconds.','Release. Feel the tension flow away.',
                   'Tense your shoulders. Hold for 5 seconds.','Release. Let your shoulders drop.',
                   'Tense your face. Hold for 5 seconds.','Release. Feel your face soften.',
                   'Take a deep breath and relax completely.'];
    speakText('Starting progressive muscle relaxation.');
    let i = 0;
    const interval = setInterval(() => {
        if (i < steps.length) { text.textContent = steps[i]; speakText(steps[i]); i++; }
    }, 7000);
    setTimeout(() => {
        clearInterval(interval);
        stopProgressiveMuscleRelaxation();
        addBotMessage("Progressive muscle relaxation complete!");
    }, 63000);
}

function stopProgressiveMuscleRelaxation() {
    document.getElementById('pmr-overlay')?.classList.add('overlay-hidden');
    const t = document.getElementById('pmr-text');
    if (t) t.textContent = 'Tense your fists. Hold for 5 seconds.';
}

function startGuidedVisualization() {
    const overlay = document.getElementById('visualization-overlay');
    const text    = document.getElementById('visualization-text');
    if (!overlay || !text) return;
    overlay.classList.remove('overlay-hidden');
    const steps = ['Close your eyes and breathe deeply','Imagine a peaceful garden',
                   'See beautiful flowers around you','Feel the warm sunshine on your face',
                   'Hear birds singing softly','Smell the fresh flowers',
                   'Feel completely at peace','Take this calm feeling with you'];
    speakText('Starting guided visualization. Close your eyes and follow my voice.');
    let i = 0;
    const interval = setInterval(() => {
        if (i < steps.length) { text.textContent = steps[i]; speakText(steps[i]); i++; }
    }, 8000);
    setTimeout(() => {
        clearInterval(interval);
        stopGuidedVisualization();
        addBotMessage("Guided visualization complete. Well done!");
    }, 64000);
}

function stopGuidedVisualization() {
    document.getElementById('visualization-overlay')?.classList.add('overlay-hidden');
    const t = document.getElementById('visualization-text');
    if (t) t.textContent = 'Close your eyes and breathe deeply';
}

function callTeleManas() {
    if (confirm('This will call Tele-MANAS Mental Health Helpline at 14416. Continue?')) {
        window.location.href = 'tel:14416';
        addBotMessage("Connecting you to Tele-MANAS helpline.");
    }
}

// ── ENTRY POINT ───────────────────────────
document.addEventListener('DOMContentLoaded', function () {
    initTTS();
    checkAuthStatus();
    // Safety net: populate dropdowns directly if still empty after 600ms
    setTimeout(function() {
        const ageSel   = document.getElementById('age');
        const stateSel = document.getElementById('state');
        if (ageSel   && ageSel.options.length   === 0) populateAgeDropdown();
        if (stateSel && stateSel.options.length === 0) populateStateDropdown();
    }, 600);
});