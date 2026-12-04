export interface HindiLessonSeed {
  title: string;
  description: string;
  duration_seconds: number;
  script_text: string;
  production_plan: string;
}

export interface HindiCourseSeed {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: 'YouTube Growth' | 'Instagram Growth' | 'Video Editing' | 'AI Learning';
  level: string;
  instructor_name: string;
  price_inr: number;
  thumbnail_url: string;
  language: string;
  is_featured: number;
  what_you_learn: string[];
  lessons: HindiLessonSeed[];
}

export const HINDI_COURSES_SEED: HindiCourseSeed[] = [
  {
    slug: 'youtube-shorts-viral-kaise-karein-hindi',
    title: 'YouTube Shorts Viral Kaise Karein?',
    subtitle: 'Shorts के लिए मजबूत हुक, ऑडियंस रिटेंशन, टाइटल, हैशटैग और ऑर्गेनिक ग्रोथ की पूरी हिंदी ट्रेनिंग।',
    description:
      'इस प्रैक्टिकल हिंदी कोर्स में सीखें कि YouTube Shorts को पहले 3 सेकंड से ही आकर्षक कैसे बनाया जाता है। हम स्क्रिप्टिंग, विजुअल पेसिंग, ऑडियंस रिटेंशन सुधारने, सही टाइटल-हैशटैग लिखने और एनालिटिक्स पढ़कर चैनल को लगातार बेहतर बनाने के स्टेप-बाय-स्टेप तरीके कवर करेंगे।',
    category: 'YouTube Growth',
    level: 'Beginner to Intermediate',
    instructor_name: 'आदित्य शर्मा',
    price_inr: 50,
    thumbnail_url: '/src/assets/images/thumb_yt_shorts_hindi_1796281043688.jpg',
    language: 'Hindi',
    is_featured: 1,
    what_you_learn: [
      'पहले 3 सेकंड में ध्यान खींचने वाले स्ट्रॉन्ग ओपनिंग हुक्स लिखना',
      'Shorts में ऑडियंस रिटेंशन और री-वॉच बढ़ाने की एडिटिंग तकनीक',
      'क्लियर टाइटल और सही 3–5 हैशटैग चुनने की प्रैक्टिकल विधि',
      'YouTube Studio Analytics में Swipe Rate और Average View Duration पढ़ना',
    ],
    lessons: [
      {
        title: '01. YouTube Shorts Algorithm और सही Topic Selection (हिंदी)',
        description: 'समझें कि Shorts Feed कैसे काम करता है और ऐसे टॉपिक कैसे चुनें जिन्हें लोग पूरा देखें।',
        duration_seconds: 210,
        script_text: `परिचय (Intro): नमस्ते दोस्तों! CourseX के YouTube Shorts कोर्स के पहले लेसन में आपका स्वागत है। आज हम सबसे बुनियादी लेकिन जरूरी सवाल समझेंगे — YouTube Shorts किस आधार पर नए लोगों तक पहुँचते हैं और आप सही टॉपिक कैसे चुन सकते हैं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Shorts Feed में दर्शक स्क्रॉल करते हैं, इसलिए दो नंबर सबसे मायने रखते हैं — पहला, कितने प्रतिशत लोगों ने वीडियो देखना शुरू किया (Viewed vs Swiped Away), और दूसरा, औसतन वीडियो कितने प्रतिशत तक देखा गया।
स्टेप 2: टॉपिक चुनते समय हमेशा एक स्पेसिफिक समस्या या जिज्ञासा चुनें। उदाहरण के लिए, "अच्छा मोबाइल कैसे खरीदें" की जगह "15,000 रुपये के अंदर स्टूडेंट के लिए 3 सबसे काम के फोन फीचर्स" ज्यादा क्लियर है।
स्टेप 3: वीडियो शुरू करने से पहले एक लाइन में तय कर लें कि वीडियो खत्म होने पर दर्शक को क्या सीखने को मिलेगा।

एक्शन टिप्स:
- अपने पिछले 5 Shorts का 'Viewed vs Swiped Away' डेटा खोलकर देखें।
- अगले 7 दिनों के लिए 3 ऐसे सवाल लिखें जो आपके दर्शक कमेंट में पूछते हैं।

संक्षेप (Summary): सही टॉपिक और साफ फोकस किसी भी Short की नींव होता है। अगले लेसन में हम पहले 3 सेकंड का हुक बनाना सीखेंगे।`,
        production_plan: 'Visuals: 9:16 mobile screen recording showing YouTube Studio Shorts Analytics tab (Viewed vs Swiped Away chart). Add bold Hindi bullet overlays at steps 1, 2, 3. Background: Clean low-volume ambient beat (-24dB). Duration target: 3:30.',
      },
      {
        title: '02. Pehle 3 Second Mein Strong Hook Kaise Banayein?',
        description: 'विजुअल और ऑडियो हुक्स के जरिए दर्शकों को स्क्रॉल करने से रोकने के प्रैक्टिकल उदाहरण।',
        duration_seconds: 240,
        script_text: `परिचय (Intro): स्वागत है लेसन 2 में! YouTube Short में अगर पहले 3 सेकंड में दर्शक रुक गया, तो आधा काम वहीं पूरा हो जाता है। आइए सीखते हैं असरदार हुक बनाने का तरीका।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: "हेलो दोस्तों आज मैं आपको बताऊँगा..." जैसी धीमी शुरुआत से बचें। सीधे मुद्दे की बात या परिणाम दिखाकर शुरू करें।
स्टेप 2: विजुअल चेंज — पहले फ्रेम में हल्का ज़ूम, हाथ का मूवमेंट या ऑन-स्क्रीन बड़ा टेक्स्ट रखें ताकि आंखें स्क्रीन पर टिकें।
स्टेप 3: प्रैक्टिकल उदाहरण — गलत हुक: "आज हम वीडियो एडिटिंग सीखेंगे।" सही हुक: "आपका वीडियो बोरिंग क्यों लगता है? सिर्फ ये 1 कट बदलकर देखिए!"

एक्शन टिप्स:
- अपनी अगली स्क्रिप्ट के लिए 3 अलग-अलग ओपनिंग लाइन लिखें और सबसे छोटी व सीधी लाइन चुनें।
- पहले 2 सेकंड का साइलेंस या 'उम्म...' एडिट में बिल्कुल काट दें।

संक्षेप (Summary): तेज, स्पष्ट और जिज्ञासा जगाने वाला हुक दर्शकों को वीडियो में रोके रखता है।`,
        production_plan: 'Visuals: Split screen comparing a slow intro vs fast hook with on-screen 0:00–0:03 timer bar. Highlight text pop-ups in CourseX purple and blue. Duration target: 4:00.',
      },
      {
        title: '03. Retention Badhane Wali Scripting aur Pacing',
        description: '45 सेकंड की Short स्क्रिप्ट को लूप और पेसिंग के साथ दिलचस्प बनाने का ढांचा।',
        duration_seconds: 255,
        script_text: `परिचय (Intro): लेसन 3 में आपका स्वागत है। हुक से लोग रुकते हैं, लेकिन वीडियो पूरा तभी देखते हैं जब स्क्रिप्ट की रफ्तार सही हो।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: 3-पार्ट मिनी स्ट्रक्चर अपनाएं — (1) हुक: 0 से 4 सेकंड, (2) 3 छोटे पॉइंट्स या डेमो: 5 से 38 सेकंड, (3) क्लियर टेकअवे: आखिरी 5 सेकंड।
स्टेप 2: हर 3 से 4 सेकंड में विजुअल बदलें — कभी स्क्रीन रिकॉर्डिंग, कभी B-roll, कभी बड़ा कीवर्ड टेक्स्ट।
स्टेप 3: उदाहरण — अगर आप चाय बनाने की रेसिपी या मोबाइल ट्रिक बता रहे हैं, तो फालतू स्टेप्स काटकर सिर्फ मेन एक्शन दिखाएं।

एक्शन टिप्स:
- बोलते समय छोटे वाक्य रखें और स्क्रिप्ट को रिकॉर्ड करने से पहले एक बार जोर से पढ़कर टाइमिंग चेक करें।
- वीडियो के अंत में "बाय-बाय" बोलने के बजाय आखिरी वाक्य को मुख्य पॉइंट से जोड़ें।

संक्षेप (Summary): टाइट एडिटिंग और हर कुछ सेकंड में नया विजुअल दर्शकों का ध्यान अंत तक बनाए रखता है।`,
        production_plan: 'Visuals: Animated 3-part timeline diagram (0-4s Hook, 5-38s Core Value, 38-45s Takeaway) + B-roll cut examples every 3 seconds. Duration target: 4:15.',
      },
      {
        title: '04. Shorts ke Liye Sahi Title, Hashtags aur Audio Choice',
        description: 'छोटे, पढ़ने में आसान टाइटल, प्रासंगिक हैशटैग और क्लियर वॉइस-ऑडियो सेटअप।',
        duration_seconds: 195,
        script_text: `परिचय (Intro): लेसन 4 में हम बात करेंगे पैकेजिंग की — यानी टाइटल, हैशटैग और ऑडियो क्वालिटी जो आपके Short को साफ पहचान देती है।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: टाइटल छोटा रखें (45–55 अक्षरों के आसपास) ताकि मोबाइल स्क्रीन पर पूरा दिखे। क्लिकबेट या झूठे दावों से हमेशा बचें।
स्टेप 2: हैशटैग 3 से 5 ही इस्तेमाल करें — जैसे #Shorts और आपके टॉपिक से जुड़े 2 मुख्य शब्द। 20–30 हैशटैग भरने से बचें।
स्टेप 3: आपकी आवाज सबसे साफ होनी चाहिए। अगर बैकग्राउंड म्यूजिक लगा रहे हैं, तो उसका वॉल्यूम आवाज से काफी कम (लगभग 10–15%) रखें।

एक्शन टिप्स:
- शांत कमरे में पर्दों या तकिए के पास माइक रखकर रिकॉर्ड करें ताकि इको कम हो।
- हर Short में डिस्क्रिप्शन में 2 लाइन में विषय की सही जानकारी लिखें।

संक्षेप (Summary): साफ ऑडियो, ईमानदार टाइटल और सीमित सही हैशटैग Shorts की क्वालिटी को प्रोफेशनल बनाते हैं।`,
        production_plan: 'Visuals: Mobile screen mockup showing optimal 50-character title length and 3 clean hashtags. Audio ducking level demo comparing 50% vs 12% background music. Duration target: 3:15.',
      },
      {
        title: '05. Upload Timing, Analytics Reading aur Consistent Growth Plan',
        description: 'Analytics देखकर गलतियां सुधारना और लगातार 30 दिन Shorts बनाने का आसान सिस्टम।',
        duration_seconds: 225,
        script_text: `परिचय (Intro): कोर्स के आखिरी लेसन में स्वागत है! यहां हम डेटा को समझकर अपने कंटेंट को लगातार बेहतर बनाना सीखेंगे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: YouTube Studio के Audience टैब में देखें कि आपके दर्शक किस समय ज्यादा एक्टिव रहते हैं। उस समय से 30–60 मिनट पहले अपलोड करें।
स्टेप 2: Engagement टैब में 'Average Percentage Viewed' देखें। अगर दर्शक शुरुआती 5 सेकंड में छोड़ रहे हैं, तो अगली बार हुक सुधारें।
स्टेप 3: बैच क्रिएशन — हफ्ते में 1 दिन निकालकर 4 से 5 Shorts एक साथ शूट करें ताकि पोस्टिंग में गैप न आए।

एक्शन टिप्स:
- हर हफ्ते 1 छोटा प्रयोग करें: नई लाइटिंग, नया टॉपिक एंगल या तेज कैप्शन स्टाइल।
- किसी भी Short के व्यूज न आने पर घबराएं नहीं, कम से कम 20 क्वालिटी Shorts का डेटा देखकर पैटर्न समझें।

संक्षेप (Summary): लगातार सीखना, ऑडियंस फीडबैक सुनना और क्वालिटी पर ध्यान देना ही लंबी सफलता का सही रास्ता है।`,
        production_plan: 'Visuals: Walkthrough of YouTube Studio Audience & Engagement graphs + printable/on-screen weekly batch creation checklist. Duration target: 3:45.',
      },
    ],
  },
  {
    slug: 'youtube-videos-viral-kaise-karein-hindi',
    title: 'YouTube Videos Viral Kaise Karein?',
    subtitle: 'लॉन्ग-फॉर्म YouTube वीडियो की रिसर्च, CTR पैकेजिंग, स्टोरीटेलिंग, रिटेंशन और चैनल ग्रोथ की संपूर्ण गाइड।',
    description:
      'लॉन्ग-फॉर्म YouTube वीडियो बनाने के लिए सही टॉपिक रिसर्च से लेकर उच्च रिटेंशन वाली स्क्रिप्टिंग, क्लिकेबल थंबनेल-टाइटल कॉम्बिनेशन और दर्शक जोड़ने की कला सीखें। यह हिंदी कोर्स आपको 5 से 15 मिनट के बेहतरीन वीडियो बनाने का पूरा ढांचा सिखाता है।',
    category: 'YouTube Growth',
    level: 'All Levels',
    instructor_name: 'आदित्य शर्मा',
    price_inr: 50,
    thumbnail_url: '/src/assets/images/thumb_yt_longform_hindi_1796281045944.jpg',
    language: 'Hindi',
    is_featured: 1,
    what_you_learn: [
      'सही लॉन्ग-फॉर्म टॉपिक और सर्च डिमांड की रिसर्च करना',
      'टाइटल और थंबनेल को एक साथ प्लान करके बेहतर CTR पाना',
      'इंट्रो के पहले 30 सेकंड में वीडियो की वैल्यू स्पष्ट करना',
      'बोरियत हटाकर 8–12 मिनट के वीडियो में दर्शक बनाए रखना',
    ],
    lessons: [
      {
        title: '01. Long-Form YouTube Concept aur Audience Research',
        description: 'दर्शकों की असली समस्या पहचानकर हाई-वैल्यू वीडियो आइडिया निकालने की विधि।',
        duration_seconds: 240,
        script_text: `परिचय (Intro): नमस्ते! YouTube Long-Form कोर्स के पहले लेसन में आपका स्वागत है। लॉन्ग वीडियो में लोग अपना 10 मिनट का कीमती समय देते हैं, इसलिए सही टॉपिक रिसर्च सबसे पहली सीढ़ी है।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: अपने निश (Niche) में उन सवालों की लिस्ट बनाएं जो शुरुआती और मध्यम स्तर के दर्शक बार-बार पूछते हैं। YouTube Search बार में अपना मुख्य कीवर्ड टाइप करके Auto-Suggest देखें।
स्टेप 2: एक बड़े विषय को छोटे उपयोगी टॉपिक में बदलें। उदाहरण: "फोटोग्राफी सीखें" बहुत बड़ा है, इसकी जगह "कम बजट मोबाइल से साफ पोर्ट्रेट फोटो कैसे लें" एक दमदार वीडियो आइडिया है।
स्टेप 3: वीडियो शुरू करने से पहले 1 वाक्य में तय करें — दर्शक इस वीडियो से क्या बनाकर या सीखकर जाएगा?

एक्शन टिप्स:
- एक नोटबुक या डॉक में कम से कम 10 वीडियो आइडिया और उनके संभावित दर्शक लिखें।
- हर आइडिया के सामने लिखें कि इसे देखते समय दर्शक को क्या फायदा होगा।

संक्षेप (Summary): जब आपका टॉपिक किसी असली जरूरत को पूरा करता है, तो दर्शक खुद आपका वीडियो खोजकर देखते हैं।`,
        production_plan: 'Visuals: Screen recording of YouTube Search auto-suggest workflow + niche topic narrowing chart. Clear Hindi keyword tags. Duration target: 4:00.',
      },
      {
        title: '02. Title aur Thumbnail Packaging ka Sahi Formula',
        description: 'वीडियो शूट करने से पहले टाइटल और थंबनेल का तालमेल तय करने की प्रैक्टिकल तकनीक।',
        duration_seconds: 260,
        script_text: `परिचय (Intro): लेसन 2 में हम पैकेजिंग सीखेंगे। सबसे अच्छा वीडियो भी तब तक नहीं देखा जाता जब तक टाइटल और थंबनेल मिलकर सही संदेश न दें।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: हमेशा शूट से पहले टाइटल और थंबनेल सोचें। इससे पूरा वीडियो उसी वादे पर केंद्रित रहता है।
स्टेप 2: टाइटल और थंबनेल में एक ही बात दोहराएं नहीं। उदाहरण: अगर टाइटल है "घर पर YouTube स्टूडियो सेटअप ₹2000 में", तो थंबनेल पर सिर्फ एक साफ फोटो और "₹2000 Budget Studio" लिखा होना काफी है।
स्टेप 3: ईमानदारी रखें — थंबनेल में वही दिखाएं जो वीडियो के अंदर सच में समझाया गया है। इससे दर्शकों का भरोसा बनता है।

एक्शन टिप्स:
- टाइटल 60 अक्षरों के आसपास रखें ताकि मोबाइल पर न कटे।
- थंबनेल को छोटे साइज (मोबाइल स्क्रीन साइज) में चेक करें कि टेक्स्ट पढ़ा जा रहा है या नहीं।

संक्षेप (Summary): साफ, सरल और सच्चा टाइटल-थंबनेल कॉम्बिनेशन सही दर्शकों को वीडियो पर क्लिक करने के लिए प्रेरित करता है।`,
        production_plan: 'Visuals: Side-by-side comparison of cluttered vs clean Title+Thumbnail pairing on YouTube Home feed mockup. Duration target: 4:20.',
      },
      {
        title: '03. Pehle 30 Second ka Intro Kaise Likhein',
        description: 'थंबनेल के वादे को तुरंत पूरा करने वाला और दर्शक को आगे जोड़ने वाला शुरुआती हिस्सा।',
        duration_seconds: 215,
        script_text: `परिचय (Intro): स्वागत है लेसन 3 में! जब दर्शक क्लिक करता है, तो पहले 30 सेकंड तय करते हैं कि वह पूरा वीडियो देखेगा या वापस चला जाएगा।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: क्लिक वैलिडेशन — पहले 5 सेकंड में ही पुष्टि कर दें कि वह सही वीडियो पर आया है। लंबे एनिमेटेड लोगो इंट्रो या "मेरे चैनल को सब्सक्राइब करो" से शुरुआत न करें।
स्टेप 2: रोडमैप दें — अगले 15 सेकंड में बताएं कि वीडियो में कौन-कौन से मुख्य हिस्से होने वाले हैं।
स्टेप 3: उदाहरण — "आज हम ₹2000 में होम स्टूडियो बनाएंगे — पहले लाइटिंग, फिर साउंड और आखिर में बैकग्राउंड सेटअप देखेंगे।"

एक्शन टिप्स:
- अपने पुराने वीडियो का Audience Retention ग्राफ देखें — जहां शुरुआती गिरावट तेज हो, वहां का इंट्रो सुनकर सुधार पहचानें।

संक्षेप (Summary): छोटा, स्पष्ट और भरोसेमंद इंट्रो शुरुआती ड्रॉप-ऑफ को काफी कम करता है।`,
        production_plan: 'Visuals: Retention graph visual highlighting the first 30 seconds drop-off zone vs flat retention curve. Annotated 30-second intro timer. Duration target: 3:35.',
      },
      {
        title: '04. Storytelling, Pattern Interrupts aur Watch Time',
        description: 'लंबे वीडियो में दर्शकों की दिलचस्पी बनाए रखने के लिए सेगमेंट्स और विजुअल बदलाव।',
        duration_seconds: 270,
        script_text: `परिचय (Intro): लेसन 4 में हम सीखेंगे कि 8 या 10 मिनट के वीडियो को शुरू से अंत तक रोचक कैसे रखें।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: वीडियो को 3 से 5 स्पष्ट चैप्टर्स में बांटें और हर चैप्टर के बीच एक छोटा कनेक्शन वाक्य जोड़ें।
स्टेप 2: Pattern Interrupts का उपयोग करें — हर 15–20 सेकंड में स्क्रीन पर ग्राफिक, उदाहरण क्लिप, जूम-इन या बोर्ड पर लिखकर दिखाएं ताकि वीडियो एक जैसा न लगे।
स्टेप 3: कठिन बातों को रोजमर्रा के उदाहरणों से समझाएं।

एक्शन टिप्स:
- स्क्रिप्ट लिखते समय मुख्य बिंदुओं के सामने [Visual Idea] नोट करें।
- दोहराव वाली बातें और लंबे पॉज एडिटिंग के समय जरूर हटाएं।

संक्षेप (Summary): साफ स्ट्रक्चर और समय-समय पर विजुअल बदलाव दर्शक के लिए सीखने को आसान और मजेदार बनाते हैं।`,
        production_plan: 'Visuals: Sample multi-chapter video timeline showing pattern interrupts (B-roll, callout card, screen share, camera angle switch). Duration target: 4:30.',
      },
      {
        title: '05. End Screen, Playlists aur Channel Growth Loop',
        description: 'एक वीडियो देखने के बाद दर्शक को दूसरे उपयोगी वीडियो तक ले जाने की सही रणनीति।',
        duration_seconds: 205,
        script_text: `परिचय (Intro): आखिरी लेसन में स्वागत है! YouTube चैनल तब तेजी से आगे बढ़ता है जब एक दर्शक आपके एक से ज्यादा वीडियो देखता है।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: वीडियो के आखिरी 15 सेकंड में साफ बताएं कि अब उन्हें कौन-सा अगला वीडियो देखना चाहिए और क्यों।
स्टेप 2: मिलते-जुलते वीडियो को एक Playlist में जोड़ें (जैसे 'मोबाइल एडिटिंग सीरीज')।
स्टेप 3: कमेंट में दर्शकों की राय पूछें और शुरुआती कमेंट्स के जवाब दें ताकि कम्युनिटी मजबूत हो।

एक्शन टिप्स:
- अपने हर वीडियो के आखिरी 20 सेकंड में End Screen के लिए खाली जगह छोड़कर शूट करें।
- टॉपिक से जुड़े 3 से 4 वीडियो की एक सीरीज प्लान करें।

संक्षेप (Summary): बेहतरीन कंटेंट, साफ पैकेजिंग और सही अगले वीडियो का सुझाव चैनल की स्थिर ग्रोथ तैयार करता है।`,
        production_plan: 'Visuals: End-screen template guide + playlist funnel illustration connecting Video 1 -> Video 2 -> Channel Subscription. Duration target: 3:25.',
      },
    ],
  },
  {
    slug: 'instagram-reels-viral-kaise-karein-hindi',
    title: 'Instagram Reels Viral Kaise Karein?',
    subtitle: 'Reels के लिए ट्रेंडिंग फॉर्मेट, क्रिस्प एडिटिंग, ऑन-स्क्रीन हुक, कैप्शन और शेयर-लायक कंटेंट बनाना सीखें।',
    description:
      'Instagram Reels के जरिए सही ऑडियंस तक पहुंचने के लिए आपको शॉर्ट-फॉर्म स्टोरीटेलिंग, ट्रेंडिंग ऑडियो का सही उपयोग, साफ सबटाइटल और वैल्यू-बेस्ड कैप्शन की समझ होनी चाहिए। इस हिंदी कोर्स में 5 व्यावहारिक लेसन में पूरी Reels प्रक्रिया सीखें।',
    category: 'Instagram Growth',
    level: 'All Levels',
    instructor_name: 'नेहा देशमुख',
    price_inr: 50,
    thumbnail_url: '/src/assets/images/thumb_ig_reels_hindi_1796281044739.jpg',
    language: 'Hindi',
    is_featured: 1,
    what_you_learn: [
      'Reels के लिए 3 सेकंड में ध्यान आकर्षित करने वाले ऑन-स्क्रीन हुक्स बनाना',
      'ट्रेंडिंग ऑडियो और रिलेटेबल या एजुकेशनल फॉर्मेट का सही चुनाव',
      'मोबाइल पर साफ कैप्शन, बीट-सिंक और हाई-क्वालिटी एक्सपोर्ट सेटिंग्स',
      'Save और Share बढ़ाने वाले कैप्शन व Call-to-Action लिखना',
    ],
    lessons: [
      {
        title: '01. Instagram Reels Algorithm: Watch Time, Saves aur Shares',
        description: 'समझें कि Instagram Reels नए नॉन-फॉलोअर्स तक कैसे पहुँचती हैं और किन सिग्नल्स पर ध्यान दें।',
        duration_seconds: 210,
        script_text: `परिचय (Intro): नमस्ते! Instagram Reels मास्टरक्लास के पहले लेसन में आपका स्वागत है। आज हम जानेंगे कि Instagram Reels नए लोगों के Explore और Reels टैब में कैसे पहुंचती हैं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Instagram मुख्य रूप से तीन चीजें देखता है — Watch Time (लोग कितनी देर देखते हैं), Shares (कितने लोग दोस्तों को DM में भेजते हैं) और Saves (कितने लोग बाद में देखने के लिए सेव करते हैं)।
स्टेप 2: एजुकेशनल या ट्यूटोरियल Reels पर Saves ज्यादा आते हैं, जबकि रिलेटेबल या उपयोगी टिप्स वाली Reels पर Shares ज्यादा आते हैं।
स्टेप 3: हमेशा अपने दर्शक के हिसाब से विषय चुनें ताकि जो लोग वीडियो देखें, वे आपकी प्रोफाइल से जुड़ सकें।

एक्शन टिप्स:
- अपनी पिछली 5 Reels में देखें कि किस पर सबसे ज्यादा Saves या Shares आए हैं।
- उसी तरह के 3 नए आइडिया लिखें।

संक्षेप (Summary): जब आप ऐसा कंटेंट बनाते हैं जिसे लोग सेव या शेयर करना चाहें, तो Reels की पहुंच स्वाभाविक रूप से बढ़ती है।`,
        production_plan: 'Visuals: Instagram Reel Insights breakdown highlighting Reach, Watch Time, Saves, and Shares icons in CourseX purple/cyan cards. Duration target: 3:30.',
      },
      {
        title: '02. Reel Hook Formulas aur Visual Framing',
        description: 'कैमरा एंगल, साफ रोशनी और टेक्स्ट हुक से वीडियो के शुरुआती फ्रेम को दमदार बनाना।',
        duration_seconds: 225,
        script_text: `परिचय (Intro): लेसन 2 में सीखते हैं कि Reels के शुरुआती 2 से 3 सेकंड में टेक्स्ट और फ्रेमिंग को सही तरीके से कैसे इस्तेमाल करें।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: 'Safe Zone' का ध्यान रखें — Instagram में नीचे कैप्शन और दाईं तरफ लाइक/कमेंट बटन होते हैं, इसलिए टेक्स्ट हमेशा स्क्रीन के बीच-ऊपरी हिस्से में रखें।
स्टेप 2: तीन कारगर हिंदी हुक टेम्पलेट — (1) "3 गलतियां जो आप कर रहे हैं...", (2) "सिर्फ 30 सेकंड में सीखें...", (3) "अगर आप भी [समस्या] से परेशान हैं..."
स्टेप 3: साफ नेचुरल लाइट में खिड़की के सामने खड़े होकर शूट करें।

एक्शन टिप्स:
- कैमरे का लेंस कपड़े से साफ करके ही शूट शुरू करें।
- 9:16 वर्टिकल फ्रेम में चेहरे को स्क्रीन के ऊपरी-मध्य हिस्से में रखें।

संक्षेप (Summary): साफ लाइटिंग, सेफ-जोन टेक्स्ट और स्पष्ट हुक किसी भी Reel को तुरंत प्रोफेशनल लुक देते हैं।`,
        production_plan: 'Visuals: Instagram 9:16 Safe Zone grid overlay graphic showing where NOT to place text + 3 Hindi hook templates on screen. Duration target: 3:45.',
      },
      {
        title: '03. Trending Formats aur Original Audio ka Sahi Balance',
        description: 'ट्रेंड की नकल किए बिना उसे अपने टॉपिक और ब्रांड की पहचान से जोड़ने का तरीका।',
        duration_seconds: 195,
        script_text: `परिचय (Intro): लेसन 3 में बात करते हैं ट्रेंड्स की। सिर्फ ट्रेंड कॉपी करने से फॉलोअर्स नहीं जुड़ते, ट्रेंड को अपने विषय से जोड़ना असली कला है।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: ट्रेंडिंग म्यूजिक चुनते समय 'Rising Arrow' वाले ऑडियो देखें और उन्हें अपनी टीचिंग या बी-रोल वीडियो के बैकग्राउंड में कम वॉल्यूम पर लगाएं।
स्टेप 2: बात करने वाली (Talking-Head) Reels में अपनी असली आवाज और साफ भाषा इस्तेमाल करें — इससे लोग आपसे व्यक्तिगत तौर पर जुड़ते हैं।
स्टेप 3: हफ्ते में 2 ट्यूटोरियल Reels और 1 ट्रेंड-आधारित रिलेटेबल Reel का संतुलन बनाएं।

एक्शन टिप्स:
- Instagram पर Audio सेव करने के लिए अलग फोल्डर बनाएं ताकि समय बचे।

संक्षेप (Summary): ओरिजिनल जानकारी और ट्रेंडिंग फॉर्मेट का सही मेल आपकी प्रोफाइल को यादगार बनाता है।`,
        production_plan: 'Visuals: Screen mockup showing Instagram audio arrow indicator + content mix chart (Tutorials vs Storytelling vs Trends). Duration target: 3:15.',
      },
      {
        title: '04. Dynamic Editing, Captions aur Export Quality Settings',
        description: 'जंप कट्स, आसान पढ़ने वाले कैप्शन और बिना क्वालिटी खोए Reel अपलोड करने की सेटिंग्स।',
        duration_seconds: 245,
        script_text: `परिचय (Intro): स्वागत है लेसन 4 में! मोबाइल एडिटिंग और अपलोड क्वालिटी आपकी Reel का पूरा अनुभव बदल सकती है।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: हर वाक्य के बीच की खाली सांस (Dead Air) काट दें ताकि रफ्तार बनी रहे।
स्टेप 2: साफ, हाई-कॉन्ट्रास्ट फॉन्ट में हिंदी/हिंग्लिश कैप्शन डालें — इससे बिना आवाज के देखने वाले दर्शक भी वीडियो समझ पाते हैं।
स्टेप 3: एक्सपोर्ट के समय 1080p रेजोल्यूशन और 30fps या 60fps रखें। Instagram ऐप की Settings में 'Upload at highest quality' जरूर ऑन करें।

एक्शन टिप्स:
- हर Reel में कम से कम 2–3 बार विजुअल ज़ूम-इन या कट का उपयोग करें।

संक्षेप (Summary): क्रिस्प कट्स, साफ सबटाइटल और हाई-क्वालिटी अपलोड सेटिंग्स आपकी Reel को अलग पहचान दिलाती हैं।`,
        production_plan: 'Visuals: Step-by-step screen capture highlighting 1080p export settings and Instagram "Upload at highest quality" toggle. Duration target: 4:05.',
      },
      {
        title: '05. Captions, Hashtags aur Effective Call-to-Action',
        description: 'अच्छा कैप्शन लिखने, 4–6 सही हैशटैग चुनने और कमेंट-शेयर बढ़ाने का सही तरीका।',
        duration_seconds: 185,
        script_text: `परिचय (Intro): कोर्स के अंतिम लेसन में हम कैप्शन और एंगेजमेंट स्ट्रेटेजी समझेंगे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: कैप्शन की पहली लाइन हुक जैसी रखें। नीचे 2–3 बुलेट पॉइंट में वीडियो का सार लिखें ताकि लोग कैप्शन पढ़ते समय वीडियो को पीछे चलते हुए देखते रहें।
स्टेप 2: 5 से 8 सटीक हैशटैग चुनें — 2 बड़े, 3 मध्यम और 2 निश-स्पेसिफिक हैशटैग।
स्टेप 3: वीडियो के अंत में एक आसान सवाल पूछें, जैसे: "आप इनमें से कौन-सा स्टेप पहले ट्राई करेंगे? कमेंट में बताएं।"

एक्शन टिप्स:
- पोस्ट करने के बाद 15 मिनट एक्टिव रहकर आए हुए कमेंट्स के जवाब दें।

संक्षेप (Summary): अच्छा कैप्शन और सच्ची बातचीत आपकी Reels को एक सक्रिय कम्युनिटी में बदल देती है।`,
        production_plan: 'Visuals: Clean Instagram caption layout card showing Hook line + 3 bullet takeaways + 5 niche hashtags. Duration target: 3:05.',
      },
    ],
  },
  {
    slug: 'mobile-video-editing-masterclass-hindi',
    title: 'Mobile Video Editing Masterclass',
    subtitle: 'सिर्फ स्मार्टफोन से प्रोफेशनल कट्स, स्मूद ट्रांजिशन, एनिमेटेड कैप्शन, साउंड डिजाइन और कलर करेक्शन सीखें।',
    description:
      'महंगे कंप्यूटर की जरूरत के बिना अपने Android या iPhone से स्टूडियो-लेवल वीडियो एडिट करना सीखें। इस हिंदी मास्टरक्लास में हम टाइमलाइन कटिंग, कीफ्रेम एनिमेशन, ऑडियो क्लीनअप, साउंड इफेक्ट्स और कलर टोन सेट करने के प्रैक्टिकल स्टेप्स सिखाएंगे।',
    category: 'Video Editing',
    level: 'Beginner to Pro',
    instructor_name: 'कबीर शर्मा',
    price_inr: 50,
    thumbnail_url: '/src/assets/images/thumb_mobile_editing_1796281045231.jpg',
    language: 'Hindi',
    is_featured: 1,
    what_you_learn: [
      'मोबाइल एडिटिंग ऐप में साफ टाइमलाइन, स्प्लिट और जंप-कट्स लगाना',
      'Keyframes की मदद से स्मूद ज़ूम, स्लाइड और मोशन ट्रांजिशन बनाना',
      'पढ़ने में आसान और आकर्षक हिंदी/हिंग्लिश सबटाइटल डिजाइन करना',
      'आवाज साफ करना, बैकग्राउंड म्यूजिक डक करना और कलर बैलेंस सेट करना',
    ],
    lessons: [
      {
        title: '01. Mobile Timeline Setup, Aspect Ratio aur Rough Cut',
        description: 'नया प्रोजेक्ट सेटअप करना, 16:9 व 9:16 चुनना और रॉ फुटेज से क्लीन रफ-कट बनाना।',
        duration_seconds: 230,
        script_text: `परिचय (Intro): नमस्ते दोस्तों! Mobile Video Editing Masterclass के पहले लेसन में आपका स्वागत है। आज हम एडिटिंग की सबसे जरूरी नींव — प्रोजेक्ट सेटअप और क्लीन रफ-कट सीखेंगे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: वीडियो बनाने से पहले प्लेटफॉर्म के हिसाब से Aspect Ratio चुनें — YouTube लॉन्ग वीडियो के लिए 16:9, और Shorts/Reels के लिए 9:16।
स्टेप 2: टाइमलाइन पर मुख्य वीडियो लेयर डालें और सबसे पहले शुरुआत व अंत की बेकार क्लिप्स 'Split' और 'Delete' करके हटाएं।
स्टेप 3: जहां-जहां आप रुके हैं या गलती हुई है, वहां बिल्कुल ऑडियो वेवफॉर्म देखकर कट लगाएं — इसे जंप-कट कहते हैं।

एक्शन टिप्स:
- एडिटिंग शुरू करने से पहले सभी क्लिप्स एक अलग फोल्डर में रख लें।
- हमेशा इयरफोन लगाकर ऑडियो वेवफॉर्म के अनुसार कट लगाएं।

संक्षेप (Summary): साफ रफ-कट आपके आधे वीडियो को पहले ही प्रोफेशनल और तेज बना देता है।`,
        production_plan: 'Visuals: Mobile video editor timeline close-up showing 16:9 vs 9:16 selector and waveform-guided Split & Delete cuts. Duration target: 3:50.',
      },
      {
        title: '02. Keyframes, B-Roll Overlays aur Smooth Transitions',
        description: 'Keyframes का इस्तेमाल करके हल्का ज़ूम, B-Roll लेयर और नेचुरल ट्रांजिशन जोड़ना।',
        duration_seconds: 265,
        script_text: `परिचय (Intro): लेसन 2 में स्वागत है! अगर आपका वीडियो सिर्फ एक ही फ्रेम में चलता रहे, तो दर्शक जल्दी बोर हो जाते हैं। आइए Keyframes और Overlays से उसमें जान डालते हैं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Keyframe क्या है? किसी समय पर फोटो/वीडियो की पोजीशन या साइज सेव करना। शुरुआत में एक कीफ्रेम लगाएं और 2 सेकंड बाद हल्का ज़ूम-इन करके दूसरा कीफ्रेम लगाएं — इससे स्मूद मोशन बनेगा।
स्टेप 2: Overlay (PIP) से मुख्य वीडियो के ऊपर कोई स्क्रीनशॉट, प्रोडक्ट फोटो या B-roll क्लिप जोड़ें जबकि आपकी आवाज नीचे चलती रहे।
स्टेप 3: हर कट पर भारी 3D ट्रांजिशन लगाने से बचें — साफ कट, हल्का क्रॉस-डिसॉल्व या स्पीड मोशन ब्लर ज्यादा क्लासी लगते हैं।

एक्शन टिप्स:
- कम से कम दो क्लिप्स के बीच 1 कीफ्रेम ज़ूम-इन का अभ्यास करें।

संक्षेप (Summary): सटीक Keyframes और सही जगह पर B-roll लगाने से आपकी कहानी आंखों को बेहद आकर्षक लगती है।`,
        production_plan: 'Visuals: Timeline demonstration adding Keyframe diamond markers at 0s and 2s for smooth zoom + Overlay PIP track walkthrough. Duration target: 4:25.',
      },
      {
        title: '03. Dynamic Captions, Fonts aur Screen Callouts',
        description: 'मोबाइल पर साफ दिखने वाले सबटाइटल, बॉक्स हाईलाइट और कीवर्ड पॉप-अप बनाना।',
        duration_seconds: 220,
        script_text: `परिचय (Intro): लेसन 3 में हम टेक्स्ट और कैप्शन डिजाइन करना सीखेंगे ताकि आपका संदेश बिना आवाज के भी तुरंत समझ में आए।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: हमेशा Sans-Serif और साफ दिखने वाला फॉन्ट चुनें। बहुत ज्यादा घुमावदार फॉन्ट पढ़ने में मुश्किल होते हैं।
स्टेप 2: कॉन्ट्रास्ट बनाए रखें — सफेद टेक्स्ट के साथ हल्की काली शैडो या डार्क बैकग्राउंड बॉक्स लगाएं।
स्टेप 3: मुख्य शब्दों (जैसे '₹50', 'Step 1', 'Important Tip') को दूसरे रंग जैसे इलेक्ट्रिक ब्लू या येलो में हाईलाइट करें।

एक्शन टिप्स:
- एक स्क्रीन पर एक साथ 4–5 शब्दों से ज्यादा टेक्स्ट न रखें।
- टेक्स्ट का साइज इतना रखें कि 6-इंच मोबाइल पर दूर से पढ़ा जाए।

संक्षेप (Summary): सरल फॉन्ट, साफ कॉन्ट्रास्ट और छोटे कैप्शन आपके वीडियो की समझ और पहुंच दोनों बढ़ाते हैं।`,
        production_plan: 'Visuals: Mobile editor typography inspector showing readable sans-serif font, drop-shadow contrast, and 4-word subtitle chunking. Duration target: 3:40.',
      },
      {
        title: '04. Audio Mixing, Noise Reduction aur Sound Effects (SFX)',
        description: 'बैकग्राउंड शोर हटाना, आवाज को साफ करना और हल्के Whoosh/Pop साउंड इफेक्ट्स लगाना।',
        duration_seconds: 240,
        script_text: `परिचय (Intro): लेसन 4 सबसे खास है, क्योंकि दर्शक खराब वीडियो फिर भी देख लेते हैं लेकिन खराब आवाज तुरंत बंद कर देते हैं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Noise Reduction टूल ऑन करें लेकिन बहुत ज्यादा न बढ़ाएं वरना आवाज रोबोटिक लगेगी।
स्टेप 2: आवाज का वॉल्यूम 100%–120% रखें और बैकग्राउंड म्यूजिक का वॉल्यूम सिर्फ 10%–15% रखें।
स्टेप 3: जब स्क्रीन पर कोई टेक्स्ट आए या ट्रांजिशन हो, वहां हल्का 'Pop' या 'Soft Whoosh' साउंड इफेक्ट लगाएं (वॉल्यूम 30%–40%)।

एक्शन टिप्स:
- वीडियो एक्सपोर्ट करने से पहले फोन के स्पीकर और इयरफोन दोनों पर आवाज सुनकर टेस्ट करें।

संक्षेप (Summary): संतुलित आवाज, कम शोर और सही समय पर छोटे साउंड इफेक्ट्स वीडियो को प्रीमियम महसूस कराते हैं।`,
        production_plan: 'Visuals: Audio mixer track view showing Voice (100%), SFX (35%), and Background Music (12%) levels with noise filter toggle. Duration target: 4:00.',
      },
      {
        title: '05. Color Grading, Sharpening aur High-Bitrate Export',
        description: 'कंट्रास्ट, टेम्परेचर, सैचुरेशन बैलेंस करना और सही बिटरेट पर फाइनल MP4 एक्सपोर्ट करना।',
        duration_seconds: 210,
        script_text: `परिचय (Intro): मास्टरक्लास के आखिरी लेसन में हम वीडियो को फाइनल सिनेमा टच देना और सही क्वालिटी में एक्सपोर्ट करना सीखेंगे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: 'Adjust' टूल में जाकर पहले Brightness और Contrast थोड़ा बैलेंस करें। अगर वीडियो ज्यादा पीला या नीला दिख रहा है तो Temperature सेट करें।
स्टेप 2: हल्का Sharpen (+10 से +15) और बहुत हल्का Saturation (+5 से +10) बढ़ाएं — ओवर-एडिटिंग से चेहरा बनावटी लगता है।
स्टेप 3: Export सेटिंग्स में Resolution: 1080p, Frame Rate: 30fps या 60fps, और Bitrate: High रखकर सेव करें।

एक्शन टिप्स:
- हर वीडियो में एक जैसी कलर सेटिंग सेव करें ताकि आपके चैनल का लुक एक जैसा दिखे।

संक्षेप (Summary): साफ कलर बैलेंस और सही एक्सपोर्ट सेटिंग्स के साथ अब आप मोबाइल से प्रोफेशनल वीडियो बनाने के लिए तैयार हैं!`,
        production_plan: 'Visuals: Before/After color adjustment slider comparison + final 1080p High Bitrate export settings checklist. Duration target: 3:30.',
      },
    ],
  },
  {
    slug: 'professional-youtube-thumbnail-design-hindi',
    title: 'Professional YouTube Thumbnail Design',
    subtitle: 'मोबाइल ऐप्स और डिजाइन टूल्स से हाई-कंट्रास्ट, आकर्षक और क्लिक-फ्रेंडली YouTube थंबनेल बनाना सीखें।',
    description:
      'एक बेहतरीन थंबनेल किसी भी वीडियो की पहली झलक होता है। इस हिंदी कोर्स में सीखें कि कलर साइकोलॉजी, रूल ऑफ थर्ड्स, सब्जेक्ट कटआउट, बड़े पढ़ने योग्य टेक्स्ट और कम-से-कम एलिमेंट्स के साथ प्रोफेशनल 16:9 थंबनेल कैसे डिजाइन किए जाते हैं।',
    category: 'Video Editing',
    level: 'All Levels',
    instructor_name: 'रिया कुलकर्णी',
    price_inr: 50,
    thumbnail_url: '/src/assets/images/thumb_yt_thumbnail_design_1796281044973.jpg',
    language: 'Hindi',
    is_featured: 0,
    what_you_learn: [
      'थंबनेल के लिए 3-एलिमेंट नियम (सब्जेक्ट + मुख्य टेक्स्ट + साफ बैकग्राउंड)',
      'डार्क और लाइट बैकग्राउंड पर हाई-कंट्रास्ट कलर कॉम्बिनेशन चुनना',
      'मोबाइल ऐप में साफ बैकग्राउंड रिमूवल, ग्लो और शैडो इफेक्ट लगाना',
      'थंबनेल को छोटे मोबाइल स्क्रीन प्रीव्यू पर टेस्ट करके पठनीय बनाना',
    ],
    lessons: [
      {
        title: '01. Click Psychology aur 3-Element Thumbnail Rule',
        description: 'भीड़ भरे होमपेज पर सिर्फ 1 सेकंड में समझ में आने वाला थंबनेल लेआउट प्लान करना।',
        duration_seconds: 205,
        script_text: `परिचय (Intro): नमस्ते! Thumbnail Design कोर्स के पहले लेसन में आपका स्वागत है। लोग YouTube पर वीडियो देखने से पहले सिर्फ आधा सेकंड आपके थंबनेल को देखते हैं। इसलिए सरलता ही सबसे बड़ी ताकत है।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: 3-Element Rule अपनाएं — एक थंबनेल में अधिकतम तीन मुख्य चीजें होनी चाहिए: (1) मुख्य सब्जेक्ट या चेहरा/प्रोडक्ट, (2) 2 से 4 शब्दों का बड़ा टेक्स्ट, और (3) साफ बैकग्राउंड।
स्टेप 2: भीड़ न लगाएं — 6 आइकन और 15 शब्द डालने से कुछ भी साफ नहीं दिखता।
स्टेप 3: हमेशा 16:9 साइज (1280x720 या 1920x1080) कैनवास पर काम करें।

एक्शन टिप्स:
- किसी बड़े क्रिएटर के 5 थंबनेल देखें और गिनें कि उनमें कितने मुख्य एलिमेंट हैं।

संक्षेप (Summary): साफ, कम एलिमेंट वाला थंबनेल तुरंत दर्शक की नजर पकड़ता है और संदेश एक पल में पहुंचा देता है।`,
        production_plan: 'Visuals: 1280x720 canvas diagram dividing layout into 3 clear zones (Subject, 3-Word Text, Clean Backdrop). Before vs After declutter example. Duration target: 3:25.',
      },
      {
        title: '02. Color Contrast, Background Separation aur Lighting',
        description: 'सब्जेक्ट को बैकग्राउंड से उभारने के लिए ग्रेडिएंट, रिम लाइट और रंगों का सही इस्तेमाल।',
        duration_seconds: 230,
        script_text: `परिचय (Intro): लेसन 2 में हम रंगों का विज्ञान सीखेंगे ताकि आपका थंबनेल डार्क और लाइट दोनों मोड में चमकता दिखे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Complementary Colors इस्तेमाल करें — जैसे गहरे नीले बैकग्राउंड पर पीला या सफेद टेक्स्ट, या काले बैकग्राउंड पर इलेक्ट्रिक ब्लू और नारंगी।
स्टेप 2: बैकग्राउंड को हल्का Blur या Dark Vignette दें ताकि आगे वाला चेहरा या ऑब्जेक्ट साफ उभरकर आए।
स्टेप 3: सब्जेक्ट के पीछे हल्का सॉफ्ट ग्लो (Rim Light) लगाएं जिससे वह बैकग्राउंड से अलग खड़ा दिखाई दे।

एक्शन टिप्स:
- एक समय में 2 से 3 मुख्य रंगों से ज्यादा का उपयोग न करें।

संक्षेप (Summary): सही कलर कॉन्ट्रास्ट और हल्का बैकग्राउंड ब्लर आपके मुख्य विषय को तुरंत फोकस में लाता है।`,
        production_plan: 'Visuals: Color wheel contrast pairs (Deep Navy + Amber/White, Charcoal + Electric Cyan) and step-by-step radial glow behind subject cutout. Duration target: 3:50.',
      },
      {
        title: '03. Typography aur 2–4 Word Readable Text Layout',
        description: 'थंबनेल के लिए मोटा, साफ फॉन्ट चुनना और उसे सही एंगल व शैडो से पठनीय बनाना।',
        duration_seconds: 215,
        script_text: `परिचय (Intro): लेसन 3 में हम थंबनेल के टेक्स्ट पर काम करेंगे। याद रखें — थंबनेल पर पूरा टाइटल कभी नहीं लिखते।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: मोटे और साफ Bold/ExtraBold फॉन्ट चुनें (जैसे Montserrat Bold, Poppins ExtraBold, या हिंदी के लिए Noto Sans Devanagari Bold)।
स्टेप 2: टेक्स्ट में अधिकतम 2 से 4 शब्द रखें, जैसे "सिर्फ ₹50 में" या "5 Pro Tips"।
स्टेप 3: टेक्स्ट पढ़ने में आसान बनाने के लिए नीचे सॉफ्ट Drop Shadow या हल्का डार्क ग्रेडिएंट लगाएं।

एक्शन टिप्स:
- थंबनेल के दाईं ओर नीचे कोने में टेक्स्ट कभी न रखें, क्योंकि वहां YouTube का वीडियो टाइम बैज (जैसे 05:20) दिखता है।

संक्षेप (Summary): कम शब्द, बोल्ड फॉन्ट और सही प्लेसमेंट आपके थंबनेल को हर स्क्रीन साइज पर पठनीय बनाते हैं।`,
        production_plan: 'Visuals: Typography pairing guide showing safe corners (avoiding bottom-right YouTube timestamp badge) + Drop Shadow contrast toggle. Duration target: 3:35.',
      },
      {
        title: '04. Mobile Design Workflow: Cutouts, Arrows aur Effects',
        description: 'मोबाइल ऐप में साफ फोटो कटआउट, ड्रॉप शैडो और दिशा दिखाने वाले एरो जोड़ने की प्रैक्टिकल क्लास।',
        duration_seconds: 250,
        script_text: `परिचय (Intro): स्वागत है लेसन 4 में! अब हम पूरा थंबनेल मोबाइल स्क्रीन पर स्टेप-बाय-स्टेप बनाकर देखेंगे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: सबसे पहले साफ एक्सप्रेसिव फोटो लें और उसका बैकग्राउंड रिमूव करके हाई-रेज़ोल्यूशन PNG तैयार करें।
स्टेप 2: कैनवास पर डार्क ग्रेडिएंट बैकग्राउंड रखें, बाईं या दाईं तरफ अपना कटआउट सेट करें और खाली जगह पर बड़ा टेक्स्ट रखें।
स्टेप 3: अगर कोई स्क्रीनशॉट या ग्राफ दिखा रहे हैं, तो पतला एरो या हल्का बॉर्डर लगाकर मुख्य हिस्से की तरफ इशारा करें।

एक्शन टिप्स:
- हमेशा अपनी 5–10 अलग-अलग एक्सप्रेशन वाली फोटो पहले से खींचकर सेव रखें ताकि हर थंबनेल जल्दी बने।

संक्षेप (Summary): साफ लेयर्स और स्मार्ट एरो से आपका मोबाइल-डिज़ाइन थंबनेल भी प्रो-लेवल लगता है।`,
        production_plan: 'Visuals: Screen recording workflow of mobile graphic editor: Background gradient -> Subject PNG placement -> Bold text -> Clean directional arrow. Duration target: 4:10.',
      },
      {
        title: '05. Thumbnail Mobile Preview Test aur CTR Improvement',
        description: 'अपलोड से पहले थंबनेल को छोटे साइज में जांचना और A/B टेस्टिंग आइडियाज अपनाना।',
        duration_seconds: 190,
        script_text: `परिचय (Intro): आखिरी लेसन में हम सीखेंगे कि थंबनेल एक्सपोर्ट करने के बाद उसकी असली जांच कैसे करें।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: अपना बनाया हुआ थंबनेल फोन की गैलरी में ज़ूम-आउट करके देखें — लगभग अंगूठे के साइज में। क्या चेहरा और शब्द अभी भी साफ दिख रहे हैं?
स्टेप 2: दो अलग-अलग वर्जन (जैसे एक पीले टेक्स्ट के साथ, दूसरा नीले के साथ) बनाकर किसी दोस्त से पूछें कि कौन-सा जल्दी समझ आता है।
स्टेप 3: YouTube Studio के Reach टैब में CTR (Click-Through Rate) देखें और अगर कम हो तो बेहतर स्पष्ट थंबनेल अपडेट करें।

एक्शन टिप्स:
- एक्सपोर्ट करते समय फाइल साइज 2MB से कम और PNG/JPG हाई क्वालिटी में रखें।

संक्षेप (Summary): छोटा प्रीव्यू टेस्ट और डेटा देखकर सुधार करना हर वीडियो के क्लिक और भरोसे को बेहतर बनाता है।`,
        production_plan: 'Visuals: Thumbnail zoom-out legibility test comparison (Desktop vs Mobile Feed scale) + YouTube Studio CTR metric card. Duration target: 3:10.',
      },
    ],
  },
  {
    slug: 'youtube-channel-setup-and-seo-hindi',
    title: 'YouTube Channel Setup & SEO',
    subtitle: 'प्रोफेशनल चैनल बनाना, ब्रांडिंग, कीवर्ड सेटिंग्स, सर्च-फ्रेंडली डिस्क्रिप्शन और बेसिक SEO सीखें।',
    description:
      'एक नया या पुराना YouTube चैनल सही सेटिंग्स के बिना सर्च में रैंक नहीं कर पाता। इस हिंदी कोर्स में सीखें कि ब्रांड अकाउंट कैसे बनाएं, लोगो-बैनर कैसे सेट करें, चैनल कीवर्ड कैसे डालें और हर वीडियो का बेसिक SEO करके लॉन्ग-टर्म सर्च व्यूज कैसे पाएं।',
    category: 'YouTube Growth',
    level: 'Beginner',
    instructor_name: 'विक्रम नायर',
    price_inr: 50,
    thumbnail_url: '/assets/thumbnails/course-yt-channel-seo.svg',
    language: 'Hindi',
    is_featured: 0,
    what_you_learn: [
      'ब्रांडेड YouTube चैनल क्रिएट करना और जरूरी मोबाइल नंबर वेरिफिकेशन करना',
      'प्रोफेशनल लोगो, बैनर, हैंडल और अबाउट सेक्शन लिखना',
      'YouTube Studio में Channel Keywords, Country और Upload Defaults सेट करना',
      'हर वीडियो के लिए कीवर्ड रिसर्च, SEO टाइटल, डिस्क्रिप्शन और टैग्स लगाना',
    ],
    lessons: [
      {
        title: '01. Professional YouTube Channel Creation aur Verification',
        description: 'सही Google अकाउंट के साथ चैनल बनाना, हैंडल चुनना और थंबनेल-लाइव फीचर्स अनलॉक करना।',
        duration_seconds: 210,
        script_text: `परिचय (Intro): नमस्ते दोस्तों! YouTube Channel Setup & SEO के पहले लेसन में आपका स्वागत है। अगर आप शुरुआत से एक मजबूत चैनल बनाना चाहते हैं, तो सही सेटिंग्स बहुत जरूरी हैं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: एक सुरक्षित Gmail से YouTube पर जाएं और 'Create a Channel' पर क्लिक करें। ऐसा आसान नाम और @handle चुनें जिसे लोग सुनकर आसानी से टाइप कर सकें।
स्टेप 2: YouTube Studio -> Settings -> Channel -> Feature Eligibility में जाएं।
स्टेप 3: Intermediate Features में अपना मोबाइल नंबर OTP से वेरिफाई करें — इसके बिना आप Custom Thumbnail और 15 मिनट से लंबे वीडियो अपलोड नहीं कर सकते।

एक्शन टिप्स:
- अपने चैनल Gmail पर 2-Step Verification आज ही चालू करें ताकि चैनल हमेशा सुरक्षित रहे।

संक्षेप (Summary): आसान नाम, साफ हैंडल और फोन वेरिफिकेशन एक प्रोफेशनल चैनल के पहले जरूरी कदम हैं।`,
        production_plan: 'Visuals: Step-by-step screen capture of YouTube Studio Feature Eligibility verification screen and 2-Step Verification security badge. Duration target: 3:30.',
      },
      {
        title: '02. Channel Branding: Logo, Banner, Bio aur Links',
        description: 'चैनल पेज को भरोसेमंद बनाने के लिए लोगो, बैनर और साफ About सेक्शन तैयार करना।',
        duration_seconds: 220,
        script_text: `परिचय (Intro): लेसन 2 में हम आपके चैनल को प्रोफेशनल रूप देना सीखेंगे ताकि कोई नया दर्शक जब आपके पेज पर आए तो तुरंत सब्सक्राइब करने का मन बनाए।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Customization -> Branding में साफ 800x800 का प्रोफाइल लोगो (अपनी फोटो या साफ ब्रांड मार्क) अपलोड करें।
स्टेप 2: Banner Image (2560x1440) बनाते समय सारी जानकारी बिल्कुल बीच के सेफ एरिया (1546x423) में लिखें ताकि मोबाइल, टीवी और लैपटॉप तीनों पर साफ दिखे।
स्टेप 3: Description (About सेक्शन) में साफ बताएं कि चैनल पर किस तरह के वीडियो और किस दिन आते हैं, और साथ में अपना बिजनेस ईमेल भी जोड़ें।

एक्शन टिप्स:
- अपने बैनर पर एक लाइन में चैनल की खासियत लिखें (जैसे: 'आसान हिंदी में टेक और एडिटिंग ट्यूटोरियल्स')।

संक्षेप (Summary): साफ ब्रांडिंग आपके नए चैनल को भी अनुभवी और भरोसेमंद पहचान देती है।`,
        production_plan: 'Visuals: YouTube Banner safe-area template (1546x423 center box highlighted) and clean About section copy example. Duration target: 3:40.',
      },
      {
        title: '03. Channel Keywords, Upload Defaults aur Niche Signals',
        description: 'YouTube के सिस्टम को अपना टॉपिक समझाने के लिए चैनल कीवर्ड्स और डिफ़ॉल्ट सेटिंग्स।',
        duration_seconds: 205,
        script_text: `परिचय (Intro): लेसन 3 में हम YouTube Studio के अंदर की उन सेटिंग्स को सेट करेंगे जिन्हें ज्यादातर नए क्रिएटर्स छोड़ देते हैं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Settings -> Channel -> Basic Info में अपना Country (India) चुनें।
स्टेप 2: Channel Keywords बॉक्स में अपने चैनल का नाम, मुख्य विषय और वे हिंदी-हिंग्लिश शब्द डालें जो लोग सर्च करते हैं (जैसे: video editing hindi, mobile editing course, youtube tips hindi)।
स्टेप 3: Upload Defaults -> Advanced Settings में जाकर Video Language 'Hindi' और सही Category चुनें। इससे YouTube सही हिंदी भाषी दर्शकों को आपका वीडियो दिखा पाता है।

एक्शन टिप्स:
- Upload Defaults में हमेशा एक स्टैंडर्ड डिस्क्रिप्शन टेम्पलेट सेव रखें ताकि हर अपलोड पर समय बचे।

संक्षेप (Summary): सही भाषा, श्रेणी और चैनल कीवर्ड YouTube एल्गोरिदम को आपका कंटेंट सही दर्शकों तक पहुंचाने में मदद करते हैं।`,
        production_plan: 'Visuals: Direct walkthrough of YouTube Studio Settings -> Channel -> Keywords & Upload Defaults -> Hindi language dropdown. Duration target: 3:25.',
      },
      {
        title: '04. Video SEO: Keyword Research, Title aur Description Likhnā',
        description: 'सर्च में आने वाले कीवर्ड ढूंढकर प्राकृतिक टाइटल और SEO-फ्रेंडली डिस्क्रिप्शन लिखना।',
        duration_seconds: 255,
        script_text: `परिचय (Intro): लेसन 4 का विषय है Video SEO। जब आपका वीडियो YouTube Search में रैंक करता है, तो आपको महीनों और सालों तक लगातार नए व्यूज मिलते हैं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: YouTube Search बार में अपना मुख्य विषय टाइप करें — नीचे दिखने वाले सुझाव (Auto-Complete) वही शब्द हैं जिन्हें असली लोग अभी सर्च कर रहे हैं।
स्टेप 2: मुख्य कीवर्ड को टाइटल की शुरुआत में स्वाभाविक तरीके से रखें। उदाहरण: "Mobile Se Video Edit Kaise Karein (Step-by-Step Hindi)"।
स्टेप 3: डिस्क्रिप्शन की पहली 2 लाइनों में उसी मुख्य कीवर्ड को सहज वाक्य में लिखें, फिर वीडियो के पॉइंट्स और Chapters (00:00 टाइमस्टैम्प्स) जोड़ें।

एक्शन टिप्स:
- डिस्क्रिप्शन में कीवर्ड्स की कॉमा लगाकर लिस्ट (Keyword Stuffing) कभी न भरें — यह YouTube नीति के खिलाफ है।

संक्षेप (Summary): सही कीवर्ड रिसर्च और साफ टाइमस्टैम्प वाला डिस्क्रिप्शन Google और YouTube दोनों सर्च में आपकी मदद करता है।`,
        production_plan: 'Visuals: Live example of YouTube auto-complete keyword list turning into a natural Title + Description + Timestamps structure. Duration target: 4:15.',
      },
      {
        title: '05. Tags, Hashtags, Playlists aur Search Analytics Check',
        description: 'सही टैग्स का उपयोग, प्लेलिस्ट एसईओ और YouTube Search Analytics से नए आइडिया पाना।',
        duration_seconds: 195,
        script_text: `परिचय (Intro): कोर्स के अंतिम लेसन में सीखते हैं कि अपलोड के बाद SEO के परिणाम कैसे देखें और चैनल की लाइब्रेरी को कैसे व्यवस्थित करें।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Tags में मुख्य रूप से टॉपिक से जुड़े 6–10 कीवर्ड और आम स्पेलिंग वेरिएशन डालें (जैसे 'youtube seo hindi', 'youtube channel setup')।
स्टेप 2: एक विषय के वीडियो को Keyword-Rich Playlist में डालें। प्लेलिस्ट खुद भी सर्च में रैंक होती हैं।
स्टेप 3: अपलोड के कुछ दिनों बाद Analytics -> Reach -> YouTube Search Terms देखें — वहां पता चलता है कि लोग ठीक कौन-से शब्द टाइप करके आप तक आ रहे हैं।

एक्शन टिप्स:
- Search Terms में दिखने वाले नए कीवर्ड्स पर अगली वीडियो सीरीज बनाएं।

संक्षेप (Summary): अच्छा चैनल सेटअप और ईमानदार बेसिक SEO आपके चैनल के लिए मजबूत डिजिटल नींव तैयार करता है।`,
        production_plan: 'Visuals: YouTube Studio Reach -> Traffic Source: YouTube Search Terms walkthrough + Playlist SEO checklist card. Duration target: 3:15.',
      },
    ],
  },
  {
    slug: 'ai-tools-se-content-creation-hindi',
    title: 'AI Tools Se Content Creation',
    subtitle: 'AI टूल्स की मदद से वीडियो आइडियाज, स्क्रिप्ट राइटिंग, वॉइसओवर, विजुअल्स और तेज कंटेंट प्रोडक्शन सीखें।',
    description:
      'आज का स्मार्ट क्रिएटर अकेले ही पूरी टीम जितना काम कर सकता है यदि वह AI टूल्स का सही उपयोग जानता हो। इस हिंदी कोर्स में सीखें कि AI प्रॉम्प्ट्स से यूनिक वीडियो आइडियाज, नेचुरल हिंदी स्क्रिप्ट, क्लियर वॉइसओवर वर्कफ़्लो, थंबनेल कॉन्सेप्ट और मल्टी-प्लेटफॉर्म रीपर्पजिंग कैसे करें।',
    category: 'AI Learning',
    level: 'All Levels',
    instructor_name: 'अर्जुन पटेल',
    price_inr: 50,
    thumbnail_url: '/src/assets/images/thumb_ai_content_creation_1796281045718.jpg',
    language: 'Hindi',
    is_featured: 1,
    what_you_learn: [
      'AI से अपने निश के लिए अनलिमिटेड प्रैक्टिकल वीडियो आइडियाज निकालना',
      'रोबोटिक नहीं बल्कि इंसानी और नेचुरल हिंदी स्क्रिप्ट लिखवाने के प्रॉम्प्ट्स',
      'AI वॉइसओवर, ऑडियो क्लीनअप और ऑटो-कैप्शन टूल्स का सही उपयोग',
      '1 लंबे वीडियो से Reels/Shorts, पोस्ट और थंबनेल कॉन्सेप्ट तैयार करना',
    ],
    lessons: [
      {
        title: '01. AI Content Workflow aur Sahi Prompt Likhnā',
        description: 'कंटेंट क्रिएशन के लिए AI को एक असिस्टेंट की तरह इस्तेमाल करने का 4-स्टेप प्रॉम्प्ट फार्मूला।',
        duration_seconds: 215,
        script_text: `परिचय (Intro): नमस्ते! AI Tools Se Content Creation कोर्स के पहले लेसन में आपका स्वागत है। आज AI हर क्रिएटर के लिए समय बचाने वाला सबसे बड़ा हथियार है — बस सही तरीका आना चाहिए।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: AI को पूरा काम अंधाधुंध कॉपी करने के लिए न कहें; उसे अपने रिसर्च और ड्राफ्टिंग असिस्टेंट के रूप में इस्तेमाल करें।
स्टेप 2: 4-पार्ट प्रॉम्प्ट फार्मूला अपनाएं: (1) Role बताएं, (2) Audience बताएं, (3) Topic दें, और (4) Format व भाषा तय करें।
स्टेप 3: उदाहरण — "तुम एक हिंदी YouTube कोच हो। कॉलेज स्टूडेंट्स के लिए 'टाइम मैनेजमेंट' पर 5 ऐसे अनोखे वीडियो आइडिया दो जिनमें प्रैक्टिकल उदाहरण हों।"

एक्शन टिप्स:
- हर AI आउटपुट में कम से कम 20% अपनी असली राय और अनुभव जरूर जोड़ें ताकि कंटेंट ओरिजिनल रहे।

संक्षेप (Summary): स्पष्ट प्रॉम्प्ट देने से AI आपको साधारण के बजाय बेहद सटीक और उपयोगी आइडिया देता है।`,
        production_plan: 'Visuals: 4-Part Prompt Formula diagram (Role + Audience + Topic + Format) with live Hindi prompt comparison. Duration target: 3:35.',
      },
      {
        title: '02. Natural Hindi Video Scripts aur Hooks Generate Karna',
        description: 'AI से बोलचाल की सरल हिंदी में हुक्स और स्टेप-बाय-स्टेप स्क्रिप्ट तैयार करवाना।',
        duration_seconds: 245,
        script_text: `परिचय (Intro): लेसन 2 में सीखते हैं कि AI से ऐसी हिंदी स्क्रिप्ट कैसे लिखवाएं जो सुनने में किताब जैसी नहीं, बल्कि असली बातचीत जैसी लगे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: प्रॉम्प्ट में साफ लिखें — "सरल बोलचाल की हिंदी (Hinglish शब्दों के साथ) में लिखो, कठिन संस्कृतनिष्ठ शब्द मत प्रयोग करो।"
स्टेप 2: पहले AI से 5 अलग-अलग ओपनिंग हुक लिखवाएं और उनमें से सबसे असरदार हुक चुनें।
स्टेप 3: स्क्रिप्ट बन जाने के बाद खुद बोलकर पढ़ें — जो वाक्य भारी लगें, उन्हें अपने बोलने के अंदाज में आसान करें।

एक्शन टिप्स:
- स्क्रिप्ट की लंबाई कंट्रोल करने के लिए प्रॉम्प्ट में शब्द सीमा दें, जैसे: "लगभग 450 शब्दों में 3 मिनट का वीडियो स्क्रिप्ट लिखो।"

संक्षेप (Summary): AI स्ट्रक्चर बना देता है और आपकी आवाज उसमें असली जान और भरोसा डालती है।`,
        production_plan: 'Visuals: Side-by-side comparison of robotic translated text vs conversational Hinglish/Hindi script generated via refined prompt. Duration target: 4:05.',
      },
      {
        title: '03. AI Voiceovers, Audio Cleanup aur Auto-Subtitles',
        description: 'आवाज साफ करने वाले AI ऑडियो टूल्स और सेकंड्स में ऑटो-कैप्शन बनाने का तरीका।',
        duration_seconds: 225,
        script_text: `परिचय (Intro): लेसन 3 में हम ऑडियो और सबटाइटल के लिए AI टूल्स का प्रैक्टिकल इस्तेमाल देखेंगे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: अगर आपने कमरे में बिना माइक के रिकॉर्ड किया है, तो AI Speech Enhancement टूल्स से बैकग्राउंड पंखे या सड़क का शोर 1 क्लिक में कम किया जा सकता है।
स्टेप 2: फेसलेस वीडियो के लिए यदि आप AI Voiceover चुनते हैं, तो ऐसी आवाज चुनें जिसकी रफ्तार और उच्चारण हिंदी शब्दों के साथ स्वाभाविक हो, और अपनी खुद की स्क्रिप्ट ही इस्तेमाल करें।
स्टेप 3: Auto-Captions टूल्स से 3 मिनट के वीडियो के सबटाइटल कुछ सेकंड में बन जाते हैं — बस एक्सपोर्ट से पहले स्पेलिंग जरूर जांचें।

एक्शन टिप्स:
- ऑटो-कैप्शन बनने के बाद नाम या तकनीकी शब्दों की स्पेलिंग हमेशा एक बार मैन्युअल सुधारें।

संक्षेप (Summary): AI ऑडियो और कैप्शन टूल्स आपका घंटों का एडिटिंग समय मिनटों में बदल सकते हैं।`,
        production_plan: 'Visuals: Before/After waveform visual of AI speech enhancement + Auto-Caption editing pass fixing Hindi/English spelling. Duration target: 3:45.',
      },
      {
        title: '04. AI Visuals, B-Roll aur Thumbnail Concept Generation',
        description: 'वीडियो के बीच दिखाने के लिए कस्टम इलस्ट्रेशन, बी-रोल और थंबनेल आइडिया तैयार करना।',
        duration_seconds: 235,
        script_text: `परिचय (Intro): लेसन 4 में हम सीखेंगे कि बिना कॉपीराइट टेंशन के AI की मदद से अपने वीडियो के लिए विजुअल्स और थंबनेल कॉन्सेप्ट कैसे बनाएं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: दूसरे क्रिएटर्स की कॉपीराइट इमेज या क्लिप उठाने के बजाय AI इमेज जनरेटर से 16:9 कस्टम इलस्ट्रेशन बनाएं।
स्टेप 2: प्रॉम्प्ट में बैकग्राउंड रंग, लाइटिंग और सिंपल विषय साफ लिखें ताकि विजुअल आपके वीडियो थीम से मैच करे।
स्टेप 3: थंबनेल के लिए AI से पहले 3 लेआउट आइडिया मांगें, फिर उस कॉन्सेप्ट को अपने ग्राफिक एडिटर में साफ टेक्स्ट के साथ फाइनल करें।

एक्शन टिप्स:
- हमेशा 16:9 (YouTube) या 9:16 (Reels/Shorts) सही रेशियो चुनकर ही विजुअल जनरेट करें।

संक्षेप (Summary): कस्टम AI विजुअल्स आपके वीडियो को कॉपीराइट से सुरक्षित रखते हुए प्रीमियम और यूनिक बनाते हैं।`,
        production_plan: 'Visuals: Grid showing 16:9 custom generated scene visuals + clean thumbnail mockup workflow without copyrighted media. Duration target: 3:55.',
      },
      {
        title: '05. 1 Video se Multiple Content Formats (Repurposing System)',
        description: 'एक YouTube वीडियो स्क्रिप्ट से Shorts, Instagram Carousel और कैप्शन एक ही दिन में तैयार करना।',
        duration_seconds: 205,
        script_text: `परिचय (Intro): कोर्स के आखिरी लेसन में हम स्मार्ट क्रिएटर का सबसे बड़ा सीक्रेट — Content Repurposing सीखेंगे।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: जब आपका 1 लॉन्ग वीडियो तैयार हो जाए, उसकी स्क्रिप्ट AI को देकर कहें — "इसमें से सबसे दमदार 2 छोटे पॉइंट्स निकालकर 45 सेकंड के 2 Shorts स्क्रिप्ट बनाओ।"
स्टेप 2: उसी जानकारी को 5 स्लाइड वाले Instagram Carousel या कम्युनिटी पोस्ट में बदलें।
स्टेप 3: अलग-अलग प्लेटफॉर्म के लिए डिस्क्रिप्शन और कैप्शन 5 मिनट में तैयार करें।

एक्शन टिप्स:
- एक हफ्ते में एक मजबूत मेन टॉपिक चुनें और उसी से YouTube, Shorts और Instagram तीनों के लिए कंटेंट निकालें।

संक्षेप (Summary): AI को सही सिस्टम के साथ जोड़कर आप कम समय में ज्यादा नियमित और उच्च गुणवत्ता वाला कंटेंट बना सकते हैं।`,
        production_plan: 'Visuals: Content Repurposing Hub diagram: 1 Long Video -> 2 Shorts Scripts + 1 IG Carousel + 1 Community Post. Duration target: 3:25.',
      },
    ],
  },
  {
    slug: 'instagram-growth-masterclass-hindi',
    title: 'Instagram Growth Masterclass',
    subtitle: 'इंस्टाग्राम प्रोफाइल ऑप्टिमाइजेशन, कंटेंट प्लानिंग, ऑर्गेनिक रीच, कम्युनिटी एंगेजमेंट और कंसिस्टेंसी सिस्टम सीखें।',
    description:
      'सिर्फ एक रील से आगे बढ़कर एक मजबूत और भरोसेमंद Instagram पेज बनाने का पूरा रोडमैप। इस हिंदी मास्टरक्लास में आप सीखेंगे प्रोफाइल बायो ऑप्टिमाइजेशन, हाइलाइट्स सेटअप, 30-डे कंटेंट कैलेंडर प्लानिंग, स्टोरीज़ से फॉलोअर्स जोड़ना और ऑर्गेनिक एंगेजमेंट बढ़ाना।',
    category: 'Instagram Growth',
    level: 'All Levels',
    instructor_name: 'नेहा देशमुख',
    price_inr: 50,
    thumbnail_url: '/assets/thumbnails/course-ig-growth.svg',
    language: 'Hindi',
    is_featured: 0,
    what_you_learn: [
      'पहली नजर में फॉलो करवाने वाला प्रोफाइल नेम, बायो और हाइलाइट्स तैयार करना',
      '3-पिलर कंटेंट प्लानिंग सिस्टम से कभी भी आइडियाज की कमी न होने देना',
      'Carousel पोस्ट, Reels और Stories का सही तालमेल बनाकर एंगेजमेंट बढ़ाना',
      'Instagram Insights पढ़कर ऑर्गेनिक ग्रोथ और कम्युनिटी ट्रस्ट बिल्ड करना',
    ],
    lessons: [
      {
        title: '01. Profile Optimization: Name, Bio, DP aur Highlights',
        description: 'आपके प्रोफाइल पर आने वाले हर विज़िटर को स्पष्ट पहचान और फॉलो करने का कारण देना।',
        duration_seconds: 215,
        script_text: `परिचय (Intro): नमस्ते! Instagram Growth Masterclass के पहले लेसन में आपका स्वागत है। आपकी Reels तभी फॉलोअर्स में बदलती हैं जब आपका प्रोफाइल पेज साफ और भरोसेमंद हो।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Username छोटा व याद रखने लायक रखें। 'Name' फील्ड में अपना मुख्य कीवर्ड भी जोड़ें (जैसे 'Neha | Video Editing Tips') ताकि लोग सर्च में आपको ढूंढ सकें।
स्टेप 2: 3-लाइन Bio फार्मूला — लाइन 1: आप किसकी मदद करते हैं, लाइन 2: आप क्या सिखाते/दिखाते हैं, लाइन 3: साफ Call-to-Action या लिंक।
स्टेप 3: 3 से 4 जरूरी Story Highlights रखें (जैसे Start Here, Free Tips, Behind Scenes) ताकि नए लोग आपका सबसे अच्छा काम तुरंत देख सकें।

एक्शन टिप्स:
- अपनी प्रोफाइल फोटो साफ चेहरे या हाई-कॉन्ट्रास्ट लोगो की रखें।

संक्षेप (Summary): ऑप्टिमाइज्ड प्रोफाइल आपके हर कंटेंट व्यू को नए स्थायी फॉलोअर में बदलने का काम करता है।`,
        production_plan: 'Visuals: Instagram Profile layout breakdown pointing out Searchable Name field, 3-line Bio structure, and Highlight cover icons. Duration target: 3:35.',
      },
      {
        title: '02. 3-Pillar Content Planning aur Monthly Calendar',
        description: 'हमेशा ताजे आइडियाज रखने के लिए 3 मुख्य कंटेंट पिलर्स और आसान साप्ताहिक कैलेंडर।',
        duration_seconds: 230,
        script_text: `परिचय (Intro): लेसन 2 में हम जानेंगे कि रोज यह सोचने की समस्या कैसे खत्म करें कि "आज क्या पोस्ट करूं?"

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: अपने पेज के 3 मुख्य विषय (Content Pillars) तय करें — (1) सिखाने वाला कंटेंट (How-to/Tips), (2) अनुभव या कहानी (Personal/Process), (3) दर्शकों के सवाल और रिव्यू।
स्टेप 2: एक आसान साप्ताहिक प्लान बनाएं — जैसे सोमवार और गुरुवार को Tutorial, बुधवार को Carousel, शनिवार को Q&A या केस स्टडी।
स्टेप 3: हमेशा एक जैसा रंग और फॉन्ट इस्तेमाल करें ताकि फीड में आपकी पोस्ट दूर से पहचानी जाए।

एक्शन टिप्स:
- अपने फोन के नोट्स में अगले 2 हफ्तों के कम से कम 8 पोस्ट आइडियाज अभी लिख लें।

संक्षेप (Summary): 3-पिलर कंटेंट सिस्टम आपकी पोस्टिंग को नियमित, संतुलित और तनाव-मुक्त बनाता है।`,
        production_plan: 'Visuals: Weekly Mon-Sun Content Calendar grid color-coded by 3 Pillars (Teach, Connect, Solve). Duration target: 3:50.',
      },
      {
        title: '03. Reels, Carousels aur Stories ka Sahi Strategy Mix',
        description: 'रीच के लिए Reels, गहराई के लिए Carousels और भरोसे के लिए Stories का तालमेल।',
        duration_seconds: 225,
        script_text: `परिचय (Intro): लेसन 3 में समझते हैं कि Instagram के तीनों मुख्य फॉर्मेट एक साथ कैसे काम करते हैं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Reels नए लोगों तक पहुंचने (Discovery) के लिए सबसे बेहतरीन हैं।
स्टेप 2: Carousel पोस्ट (5 से 7 स्वाइप कार्ड्स) गहराई से समझाने और Saves बढ़ाने के लिए शानदार काम करते हैं।
स्टेप 3: Stories आपके मौजूदा फॉलोअर्स से दोस्ती और भरोसा बनाने के लिए हैं — यहां Polls, Question Sticker और रोजमर्रा की झलक शेयर करें।

एक्शन टिप्स:
- हर नई Reel या पोस्ट डालने के बाद उस पर स्टोरी के जरिए छोटा रिमाइंडर या बैकस्टोरी जरूर साझा करें।

संक्षेप (Summary): जब Reels, Carousels और Stories मिलकर काम करते हैं, तो पेज की रीच और कम्युनिटी दोनों मजबूत होती हैं।`,
        production_plan: 'Visuals: Funnel visual connecting Reels (Discovery) -> Carousels (Saves/Depth) -> Stories (Daily Connection/Trust). Duration target: 3:45.',
      },
      {
        title: '04. Organic Engagement aur Community Building Habits',
        description: 'असली फॉलोअर्स से बातचीत करने, DM/कमेंट्स संभालने और सही कोलैबोरेशन करने के तरीके।',
        duration_seconds: 195,
        script_text: `परिचय (Intro): लेसन 4 में बात करते हैं ऑर्गेनिक एंगेजमेंट की। याद रखें, सोशल मीडिया सिर्फ पोस्ट करना नहीं बल्कि बातचीत करना भी है।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: अपने कमेंट्स के जवाब कम से कम 2–3 शब्दों के बजाय सार्थक वाक्य में दें — इससे बातचीत आगे बढ़ती है।
स्टेप 2: अपने बराबर स्तर के 2–3 अच्छे क्रिएटर्स के साथ Collab पोस्ट या जॉइंट लाइव सेशन करें ताकि दोनों की ऑडियंस को नया वैल्यू मिले।
स्टेप 3: फॉलो-अनफॉलो या बॉट ट्रिक्स से हमेशा दूर रहें — ये अकाउंट की रीच को स्थायी नुकसान पहुंचाते हैं।

एक्शन टिप्स:
- रोज सिर्फ 15 मिनट अपने निश के अन्य क्रिएटर्स की पोस्ट पर सच्चे, उपयोगी कमेंट करने का समय निकालें।

संक्षेप (Summary): ईमानदार बातचीत और सही कोलैबोरेशन से बना फॉलोअर बेस हमेशा आपके साथ जुड़ा रहता है।`,
        production_plan: 'Visuals: Meaningful comment reply vs spam comparison + Instagram Collab feature guide card. Duration target: 3:15.',
      },
      {
        title: '05. Instagram Insights Reading aur 90-Day Organic Roadmap',
        description: 'Professional Dashboard में डेटा पढ़कर आगे के 90 दिनों की ग्रोथ प्लान करना।',
        duration_seconds: 215,
        script_text: `परिचय (Intro): मास्टरक्लास के आखिरी लेसन में स्वागत है! अब सीखते हैं कि डेटा देखकर अपने पेज को हर महीने बेहतर कैसे बनाएं।

स्टेप-बाय-स्टेप सीखें:
स्टेप 1: Professional Dashboard में हर रविवार देखें — किस कंटेंट से सबसे ज्यादा Profile Visits और Follows आए?
स्टेप 2: जिन टॉपिक्स पर लोग प्रोफाइल पर आ रहे हैं लेकिन फॉलो नहीं कर रहे, तो अपनी बायो और टॉप 3 पिन्ड पोस्ट सुधारें।
स्टेप 3: 90 दिन का नियम — अगले 3 महीनों के लिए हफ्ते में 3–4 क्वालिटी पोस्ट का लक्ष्य रखें और हर 15 दिन में डेटा देखकर थोड़ा सुधार करें।

एक्शन टिप्स:
- अपनी सबसे बेहतरीन 3 जानकारीपूर्ण पोस्ट को प्रोफाइल के ऊपर 'Pin' करके रखें।

संक्षेप (Summary): साफ प्रोफाइल, नियमित कंटेंट और डेटा की समझ के साथ आप Instagram पर एक भरोसेमंद पहचान बना सकते हैं।`,
        production_plan: 'Visuals: Professional Dashboard metrics flow (Reach -> Profile Activity -> Follows per Post) + 90-day milestone roadmap. Duration target: 3:35.',
      },
    ],
  },
];
