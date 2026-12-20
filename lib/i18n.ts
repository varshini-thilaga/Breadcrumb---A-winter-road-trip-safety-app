import { Language } from "./types";

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  hi: "हिन्दी",
  ta: "தமிழ்",
};

export interface Dictionary {
  appName: string;
  tagline: string;
  homeTitle: string;
  homeSubtitle: string;
  nightMode: string;
  dayMode: string;
  offlineBanner: string;
  backHome: string;
  // Home cards
  planTripTitle: string;
  planTripDesc: string;
  strandedTitle: string;
  strandedDesc: string;
  responderTitle: string;
  responderDesc: string;
  resumeTrip: string;
  // Plan My Trip
  planHeading: string;
  planSubheading: string;
  startLabel: string;
  startPlaceholder: string;
  destLabel: string;
  destPlaceholder: string;
  peopleLabel: string;
  vehicleLabel: string;
  vehicles: {
    sedan: string;
    suv: string;
    truck: string;
    minivan: string;
    ev: string;
  };
  fuelLabel: string;
  medicalLabel: string;
  medicalHint: string;
  medicalOptions: {
    asthma: string;
    heart: string;
    infant: string;
    elderly: string;
    diabetic: string;
  };
  contactNameLabel: string;
  contactPhoneLabel: string;
  checkRouteBtn: string;
  useMyLocationBtn: string;
  locatingText: string;
  locationDeniedError: string;
  routingError: string;
  checkingRouteText: string;
  useDemoRouteBtn: string;
  // Dashboard
  dashHeading: string;
  demoModeLabel: string;
  fastForwardBtn: string;
  resetDemoBtn: string;
  mapTitle: string;
  mapSubtitle: string;
  safeStopsTitle: string;
  safeStopsFuel: string;
  safeStopsHospital: string;
  safeStopsShelter: string;
  weatherSegmentsLabel: string;
  lastSavedLocationLabel: string;
  liveGpsActive: string;
  riskTitle: string;
  riskSafe: string;
  riskCareful: string;
  riskDangerous: string;
  checkInTitle: string;
  checkInDueIn: string;
  checkInOverdue: string;
  lastCheckIn: string;
  imOkBtn: string;
  imOkConfirmed: string;
  shareTripBtn: string;
  shareCopied: string;
  overdueBannerTitle: string;
  overdueBannerDesc: string;
  goToStrandedBtn: string;
  // Stranded Mode
  strandedHeading: string;
  strandedSubheading: string;
  tailpipeTitle: string;
  tailpipeDesc: string;
  survivalClockTitle: string;
  survivalHoursSuffix: string;
  survivalFuelLabel: string;
  survivalNote: string;
  guideTitle: string;
  guideSteps: {
    title: string;
    desc: string;
  }[];
  sendRescueBtn: string;
  // Rescue Packet
  packetHeading: string;
  packetSubheading: string;
  packetPrintBtn: string;
  packetCopyBtn: string;
  packetCopied: string;
  packetFields: {
    status: string;
    location: string;
    route: string;
    vehicle: string;
    passengers: string;
    medical: string;
    fuel: string;
    lastCheckIn: string;
    contact: string;
    none: string;
  };
  // Responder View
  responderHeading: string;
  responderSubheading: string;
  responderSilentCount: string;
  responderViewPacket: string;
  responderDispatchBtn: string;
  responderDispatched: string;
  responderLastSeen: string;
  statusLabels: {
    stranded: string;
    overdue: string;
    silent: string;
    dispatched: string;
  };
}

export const DICTIONARY: Record<Language, Dictionary> = {
  en: {
    appName: "Breadcrumb",
    tagline: "Winter Road-Trip Safety",
    homeTitle: "Stay safe on winter roads",
    homeSubtitle: "Simple steps for every trip. Works even without signal.",
    nightMode: "Night Mode",
    dayMode: "Day Mode",
    offlineBanner: "You are offline. Stranded Mode guide is saved and ready.",
    backHome: "Home",
    planTripTitle: "Plan My Trip",
    planTripDesc: "Check road risk and set up safety check-ins before you drive.",
    strandedTitle: "I'm Stranded",
    strandedDesc: "Car stuck or broken down? Get warm-stay steps and send help.",
    responderTitle: "I'm a Responder",
    responderDesc: "See drivers who missed check-ins and view their rescue details.",
    resumeTrip: "Open Active Trip",
    planHeading: "Plan My Trip",
    planSubheading: "Tell us about your drive so we can watch out for you.",
    startLabel: "Where are you starting?",
    startPlaceholder: "e.g., Denver, CO",
    destLabel: "Where are you going?",
    destPlaceholder: "e.g., Breckenridge, CO",
    peopleLabel: "How many people in the car?",
    vehicleLabel: "What kind of vehicle?",
    vehicles: {
      sedan: "Car / Sedan",
      suv: "SUV / 4-Wheel Drive",
      truck: "Pickup Truck",
      minivan: "Minivan",
      ev: "Electric Car",
    },
    fuelLabel: "Fuel or battery level right now",
    medicalLabel: "Any medical needs in your group?",
    medicalHint: "Tap all that apply. Helps rescuers prepare.",
    medicalOptions: {
      asthma: "Asthma",
      heart: "Heart condition",
      infant: "Infant / Baby",
      elderly: "Elderly person",
      diabetic: "Diabetic",
    },
    contactNameLabel: "Emergency contact name",
    contactPhoneLabel: "Emergency contact phone",
    checkRouteBtn: "Check My Route",
    useMyLocationBtn: "Use My Location",
    locatingText: "Finding your location...",
    locationDeniedError: "Could not get your GPS location. Please type your starting place.",
    routingError: "We couldn't find a road route. Please check the place names.",
    checkingRouteText: "Finding road route & safe stops...",
    useDemoRouteBtn: "Load Sample Mountain Route",
    dashHeading: "Your Trip Dashboard",
    demoModeLabel: "Demo Mode",
    fastForwardBtn: "Fast-forward 2 hours",
    resetDemoBtn: "Reset Timer",
    mapTitle: "Live Route & Safe Stops",
    mapSubtitle: "Road path, 20 km weather checkpoints, and nearby help",
    safeStopsTitle: "Safe Stops Along Route",
    safeStopsFuel: "Fuel",
    safeStopsHospital: "Hospital",
    safeStopsShelter: "Shelter",
    weatherSegmentsLabel: "20 km weather checkpoints",
    lastSavedLocationLabel: "Last known location saved",
    liveGpsActive: "Live GPS active",
    riskTitle: "Trip Risk Score",
    riskSafe: "Safe",
    riskCareful: "Be Careful",
    riskDangerous: "Dangerous",
    checkInTitle: "Safety Check-In",
    checkInDueIn: "Next check-in in",
    checkInOverdue: "Check-in overdue by",
    lastCheckIn: "Last check-in",
    imOkBtn: "I'm OK",
    imOkConfirmed: "Check-in saved! Stay safe.",
    shareTripBtn: "Share Trip Link",
    shareCopied: "Trip link copied for your emergency contact!",
    overdueBannerTitle: "Missed Check-In Alert",
    overdueBannerDesc: "Your check-in time has passed. Tap 'I'm OK' if you are safe, or open Stranded Mode if you need help.",
    goToStrandedBtn: "Open Stranded Mode",
    strandedHeading: "Stranded Mode",
    strandedSubheading: "Stay calm. Follow these steps inside your car.",
    tailpipeTitle: "CHECK YOUR TAILPIPE FIRST",
    tailpipeDesc: "Before turning on the heater, step out and clear snow from the exhaust pipe at the back of your car. A blocked pipe can trap deadly fumes inside.",
    survivalClockTitle: "Survival Clock",
    survivalHoursSuffix: "hours of warmth",
    survivalFuelLabel: "Adjust fuel/battery level:",
    survivalNote: "Estimated warmth if you run the heater 10 minutes every hour.",
    guideTitle: "Step-by-Step Safety Guide",
    guideSteps: [
      {
        title: "1. Stay with your vehicle",
        desc: "Do not walk away in the snow. Your car gives shelter and is much easier for rescuers to spot.",
      },
      {
        title: "2. Clear the tailpipe",
        desc: "Make sure snow and ice are completely cleared around the exhaust pipe before running the engine.",
      },
      {
        title: "3. Run engine 10 min per hour",
        desc: "Turn on the heater for only 10 minutes each hour to stay warm and save fuel. Crack a window slightly.",
      },
      {
        title: "4. Signal for help",
        desc: "Turn on your hazard lights while the engine runs. Tie a bright cloth to your antenna or door handle.",
      },
      {
        title: "5. Conserve phone battery",
        desc: "Lower screen brightness, close other apps, and turn on Low Power Mode so you can call or send your location.",
      },
    ],
    sendRescueBtn: "Send Rescue Packet",
    packetHeading: "Rescue Packet",
    packetSubheading: "One-page emergency summary for responders and family.",
    packetPrintBtn: "Print / Save PDF",
    packetCopyBtn: "Copy Details",
    packetCopied: "Rescue details copied!",
    packetFields: {
      status: "Current Status",
      location: "Last Known Location",
      route: "Planned Route",
      vehicle: "Vehicle",
      passengers: "People in Vehicle",
      medical: "Medical Needs",
      fuel: "Fuel / Battery",
      lastCheckIn: "Time of Last Check-In",
      contact: "Emergency Contact",
      none: "None reported",
    },
    responderHeading: "Responder View",
    responderSubheading: "Drivers who have gone silent or missed a safety check-in.",
    responderSilentCount: "Active silent trips",
    responderViewPacket: "View Rescue Packet",
    responderDispatchBtn: "Mark Help Dispatched",
    responderDispatched: "Help Dispatched",
    responderLastSeen: "Last check-in",
    statusLabels: {
      stranded: "Stranded Alert",
      overdue: "Missed Check-In",
      silent: "Silent Trip",
      dispatched: "Help Dispatched",
    },
  },
  hi: {
    appName: "ब्रेडक्रंब",
    tagline: "सर्दियों में सुरक्षित यात्रा",
    homeTitle: "सर्दियों की सड़कों पर सुरक्षित रहें",
    homeSubtitle: "हर यात्रा के लिए आसान कदम। बिना नेटवर्क के भी काम करता है।",
    nightMode: "नाइट मोड",
    dayMode: "डे मोड",
    offlineBanner: "आप ऑफ़लाइन हैं। फंसे होने पर मदद गाइड उपलब्ध है।",
    backHome: "होम",
    planTripTitle: "मेरी यात्रा की योजना",
    planTripDesc: "गाड़ी चलाने से पहले सड़क का जोखिम जांचें और चेक-इन सेट करें।",
    strandedTitle: "मैं फंस गया हूँ",
    strandedDesc: "गाड़ी फंस गई या खराब हो गई? सुरक्षित रहने के कदम देखें और मदद भेजें।",
    responderTitle: "मैं मददगार (रेस्पॉन्डर) हूँ",
    responderDesc: "उन चालकों को देखें जिनका चेक-इन छूट गया है।",
    resumeTrip: "चालू यात्रा खोलें",
    planHeading: "यात्रा की योजना बनाएं",
    planSubheading: "अपनी यात्रा के बारे में बताएं ताकि हम आपका ध्यान रख सकें।",
    startLabel: "आप कहाँ से शुरू कर रहे हैं?",
    startPlaceholder: "जैसे: शिमला",
    destLabel: "आप कहाँ जा रहे हैं?",
    destPlaceholder: "जैसे: मनाली",
    peopleLabel: "गाड़ी में कितने लोग हैं?",
    vehicleLabel: "गाड़ी किस प्रकार की है?",
    vehicles: {
      sedan: "कार / सेडान",
      suv: "एसयूवी / 4WD",
      truck: "पिकअप ट्रक",
      minivan: "मिनीवैन",
      ev: "इलेक्ट्रिक कार",
    },
    fuelLabel: "अभी ईंधन या बैटरी का स्तर",
    medicalLabel: "क्या किसी को स्वास्थ्य संबंधी जरूरत है?",
    medicalHint: "जो लागू हो उसे चुनें। यह बचाव दल की मदद करता है।",
    medicalOptions: {
      asthma: "दमा (अस्थमा)",
      heart: "हृदय रोग",
      infant: "छोटा शिशु",
      elderly: "बुजुर्ग व्यक्ति",
      diabetic: "मधुमेह (शुगर)",
    },
    contactNameLabel: "आपातकालीन संपर्क का नाम",
    contactPhoneLabel: "आपातकालीन संपर्क का फोन",
    checkRouteBtn: "मेरा रास्ता जांचें",
    useMyLocationBtn: "मेरी लोकेशन चुनें",
    locatingText: "आपकी लोकेशन खोजी जा रही है...",
    locationDeniedError: "GPS लोकेशन नहीं मिल सकी। कृपया शुरुआती जगह का नाम लिखें।",
    routingError: "हमें सड़क का रास्ता नहीं मिला। कृपया जगहों के नाम जांचें।",
    checkingRouteText: "सड़क का रास्ता और सुरक्षित स्थान खोजे जा रहे हैं...",
    useDemoRouteBtn: "नमूना पहाड़ी रास्ता लोड करें",
    dashHeading: "आपका यात्रा डैशबोर्ड",
    demoModeLabel: "डेमो मोड",
    fastForwardBtn: "2 घंटे आगे बढ़ाएं",
    resetDemoBtn: "टाइमर रीसेट करें",
    mapTitle: "रास्ता और सुरक्षित स्थान",
    mapSubtitle: "सड़क का नक्शा, 20 किमी चेकपॉइंट और आस-पास मदद",
    safeStopsTitle: "रास्ते में सुरक्षित स्थान",
    safeStopsFuel: "ईंधन",
    safeStopsHospital: "अस्पताल",
    safeStopsShelter: "आश्रय (शेल्टर)",
    weatherSegmentsLabel: "20 किमी मौसम चेकपॉइंट",
    lastSavedLocationLabel: "अंतिम लोकेशन सहेजी गई",
    liveGpsActive: "लाइव GPS चालू",
    riskTitle: "यात्रा जोखिम स्कोर",
    riskSafe: "सुरक्षित",
    riskCareful: "सावधान रहें",
    riskDangerous: "खतरनाक",
    checkInTitle: "सुरक्षा चेक-इन",
    checkInDueIn: "अगला चेक-इन:",
    checkInOverdue: "चेक-इन में देरी:",
    lastCheckIn: "पिछला चेक-इन",
    imOkBtn: "मैं ठीक हूँ",
    imOkConfirmed: "चेक-इन सहेजा गया! सुरक्षित रहें।",
    shareTripBtn: "यात्रा लिंक साझा करें",
    shareCopied: "आपातकालीन संपर्क के लिए लिंक कॉपी हो गया!",
    overdueBannerTitle: "चेक-इन छूटने की चेतावनी",
    overdueBannerDesc: "चेक-इन का समय बीत चुका है। सुरक्षित हैं तो 'मैं ठीक हूँ' दबाएं।",
    goToStrandedBtn: "आपातकालीन मोड खोलें",
    strandedHeading: "आपातकालीन (फंसे होने का) मोड",
    strandedSubheading: "शांत रहें। अपनी गाड़ी के अंदर इन कदमों का पालन करें।",
    tailpipeTitle: "पहले साइलेंसर (टेलपाइप) साफ करें",
    tailpipeDesc: "हीटर चलाने से पहले बाहर निकलकर गाड़ी के पीछे के धुएं वाले पाइप से बर्फ हटाएं। बंद पाइप से अंदर जहरीली गैस भर सकती है।",
    survivalClockTitle: "गर्मी का अनुमान (सर्वाइवल क्लॉक)",
    survivalHoursSuffix: "घंटे की गर्मी",
    survivalFuelLabel: "ईंधन/बैटरी स्तर बदलें:",
    survivalNote: "हर घंटे केवल 10 मिनट हीटर चलाने पर अनुमानित समय।",
    guideTitle: "कदम-दर-कदम सुरक्षा गाइड",
    guideSteps: [
      {
        title: "1. अपनी गाड़ी के साथ ही रहें",
        desc: "बर्फ में पैदल दूर न जाएं। गाड़ी आपको ठंड से बचाती है और मददगारों को आसानी से दिखती है।",
      },
      {
        title: "2. टेलपाइप (साइलेंसर) साफ करें",
        desc: "इंजन चलाने से पहले पीछे के एग्जॉस्ट पाइप के आसपास की बर्फ पूरी तरह हटा दें।",
      },
      {
        title: "3. हर घंटे 10 मिनट इंजन चलाएं",
        desc: "ईंधन बचाने के लिए हर घंटे केवल 10 मिनट हीटर चलाएं। खिड़की थोड़ी सी खुली रखें।",
      },
      {
        title: "4. मदद के लिए संकेत दें",
        desc: "इंजन चलते समय हैज़र्ड लाइट चालू रखें। दरवाजे पर कोई चमकीला कपड़ा बांधें।",
      },
      {
        title: "5. फोन की बैटरी बचाएं",
        desc: "स्क्रीन की रोशनी कम करें और लो पावर मोड चालू करें ताकि आप कॉल या लोकेशन भेज सकें।",
      },
    ],
    sendRescueBtn: "रेस्क्यू पैकेट भेजें",
    packetHeading: "रेस्क्यू पैकेट",
    packetSubheading: "बचाव दल और परिवार के लिए एक पेज की पूरी जानकारी।",
    packetPrintBtn: "प्रिंट / PDF सहेजें",
    packetCopyBtn: "जानकारी कॉपी करें",
    packetCopied: "जानकारी कॉपी हो गई!",
    packetFields: {
      status: "वर्तमान स्थिति",
      location: "अंतिम ज्ञात स्थान",
      route: "यात्रा का रास्ता",
      vehicle: "वाहन",
      passengers: "वाहन में लोग",
      medical: "स्वास्थ्य जरूरतें",
      fuel: "ईंधन / बैटरी",
      lastCheckIn: "अंतिम चेक-इन समय",
      contact: "आपातकालीन संपर्क",
      none: "कोई नहीं",
    },
    responderHeading: "रेस्पॉन्डर व्यू",
    responderSubheading: "वे चालक जिनका संपर्क टूट गया है या चेक-इन छूट गया है।",
    responderSilentCount: "सक्रिय साइलेंट यात्राएं",
    responderViewPacket: "रेस्क्यू पैकेट देखें",
    responderDispatchBtn: "मदद भेजी गई चिह्नित करें",
    responderDispatched: "मदद भेजी गई",
    responderLastSeen: "अंतिम चेक-इन",
    statusLabels: {
      stranded: "फंसे होने की चेतावनी",
      overdue: "चेक-इन छूटा",
      silent: "संपर्क टूटा",
      dispatched: "मदद भेजी गई",
    },
  },
  ta: {
    appName: "பிரெட்க்ரம்ப்",
    tagline: "குளிர்கால சாலை பாதுகாப்பு",
    homeTitle: "குளிர்கால சாலைகளில் பாதுகாப்பாக இருங்கள்",
    homeSubtitle: "எளிய பாதுகாப்பு வழிகள். இணையம் இல்லாமலும் இயங்கும்.",
    nightMode: "இரவு முறை",
    dayMode: "பகல் முறை",
    offlineBanner: "நீங்கள் ஆஃப்லைனில் உள்ளீர்கள். அவசர வழிகாட்டி தயாராக உள்ளது.",
    backHome: "முகப்பு",
    planTripTitle: "பயணத்தைத் திட்டமிடு",
    planTripDesc: "பயணத்திற்கு முன் சாலை ஆபத்தைச் சரிபார்த்து தகவல் நேரத்தை அமைக்கவும்.",
    strandedTitle: "நான் சிக்கிக்கொண்டேன்",
    strandedDesc: "வாகனம் நின்றுவிட்டதா? பாதுகாப்பாக இருக்க வழிகளைப் பார்த்து உதவி அனுப்பவும்.",
    responderTitle: "நான் மீட்பு உதவியாளர்",
    responderDesc: "தகவல் தெரிவிக்கத் தவறிய ஓட்டுநர்களின் விவரங்களைப் பார்க்கவும்.",
    resumeTrip: "தற்போதைய பயணத்தைத் திற",
    planHeading: "பயணத் திட்டம்",
    planSubheading: "நாங்கள் உங்களைக் கண்காணிக்க உங்கள் பயண விவரங்களை உள்ளிடவும்.",
    startLabel: "எங்கிருந்து புறப்படுகிறீர்கள்?",
    startPlaceholder: "எ.கா: ஊட்டி",
    destLabel: "எங்கே செல்கிறீர்கள்?",
    destPlaceholder: "எ.கா: கொடைக்கானல்",
    peopleLabel: "வாகனத்தில் எத்தனை பேர்?",
    vehicleLabel: "வாகனத்தின் வகை என்ன?",
    vehicles: {
      sedan: "கார் / செடான்",
      suv: "எஸ்யூவி / 4WD",
      truck: "பிக்அப் டிரக்",
      minivan: "மினிவேன்",
      ev: "மின்சார கார்",
    },
    fuelLabel: "தற்போதைய எரிபொருள் / பேட்டரி அளவு",
    medicalLabel: "மருத்துவத் தேவைகள் உள்ளதா?",
    medicalHint: "பொருந்தும் அனைத்தையும் தேர்ந்தெடுக்கவும்.",
    medicalOptions: {
      asthma: "ஆஸ்துமா",
      heart: "இதய நோய்",
      infant: "கைக்குழந்தை",
      elderly: "முதியவர்",
      diabetic: "சர்க்கரை நோய்",
    },
    contactNameLabel: "அவசரத் தொடர்பு பெயர்",
    contactPhoneLabel: "அவசரத் தொடர்பு எண்",
    checkRouteBtn: "பாதையைச் சரிபார்",
    useMyLocationBtn: "என் இருப்பிடத்தைப் பயன்படுத்து",
    locatingText: "உங்கள் இருப்பிடம் கண்டறியப்படுகிறது...",
    locationDeniedError: "GPS இருப்பிடம் கிடைக்கவில்லை. தொடங்கும் இடத்தைத் தட்டச்சு செய்யவும்.",
    routingError: "சாலைப் பாதையைக் கண்டறிய முடியவில்லை. இடங்களின் பெயர்களைச் சரிபார்க்கவும்.",
    checkingRouteText: "சாலைப் பாதை & பாதுகாப்பான இடங்கள் தேடப்படுகின்றன...",
    useDemoRouteBtn: "மாதிரி மலைப் பாதையை ஏற்று",
    dashHeading: "உங்கள் பயணப் பலகை",
    demoModeLabel: "டெமோ முறை",
    fastForwardBtn: "2 மணி நேரம் முன்செல்",
    resetDemoBtn: "மீட்டமை",
    mapTitle: "பாதை & பாதுகாப்பான இடங்கள்",
    mapSubtitle: "சாலை வரைபடம், 20 கி.மீ சோதனைப் புள்ளிகள் & அருகிலுள்ள உதவி",
    safeStopsTitle: "பாதையில் உள்ள பாதுகாப்பான இடங்கள்",
    safeStopsFuel: "எரிபொருள்",
    safeStopsHospital: "மருத்துவமனை",
    safeStopsShelter: "தங்குமிடம்",
    weatherSegmentsLabel: "20 கி.மீ வானிலை புள்ளிகள்",
    lastSavedLocationLabel: "கடைசி இருப்பிடம் சேமிக்கப்பட்டது",
    liveGpsActive: "நேரடி GPS இயக்கத்தில்",
    riskTitle: "பயண ஆபத்து மதிப்பெண்",
    riskSafe: "பாதுகாப்பு",
    riskCareful: "கவனமாக இருங்கள்",
    riskDangerous: "ஆபத்தானது",
    checkInTitle: "பாதுகாப்பு உறுதிப்படுத்தல்",
    checkInDueIn: "அடுத்த உறுதிப்படுத்தல்:",
    checkInOverdue: "தாமதமான நேரம்:",
    lastCheckIn: "கடைசி உறுதிப்படுத்தல்",
    imOkBtn: "நான் நலமாக உள்ளேன்",
    imOkConfirmed: "பதிவு செய்யப்பட்டது! பாதுகாப்பாக இருங்கள்.",
    shareTripBtn: "பயண இணைப்பைப் பகிர்",
    shareCopied: "அவசரத் தொடர்புக்கான இணைப்பு நகலெடுக்கப்பட்டது!",
    overdueBannerTitle: "உறுதிப்படுத்தல் தவறியது",
    overdueBannerDesc: "நேரம் கடந்துவிட்டது. நலமாக இருந்தால் 'நான் நலமாக உள்ளேன்' என்பதைத் தட்டவும்.",
    goToStrandedBtn: "அவசர நிலையைத் திற",
    strandedHeading: "அவசர உதவி முறை",
    strandedSubheading: "பதற வேண்டாம். வாகனத்திற்குள் இந்த படிகளைப் பின்பற்றவும்.",
    tailpipeTitle: "முதலில் புகைக் குழாயைச் சுத்தம் செய்யுங்கள்",
    tailpipeDesc: "ஹீட்டரை இயக்குவதற்கு முன் வாகனத்தின் பின்புறம் உள்ள புகைக் குழாயில் பனி அடைத்திருந்தால் சுத்தம் செய்யுங்கள்.",
    survivalClockTitle: "வெப்ப நேரக் கணிப்பு",
    survivalHoursSuffix: "மணி நேர வெப்பம்",
    survivalFuelLabel: "எரிபொருள் அளவை மாற்றவும்:",
    survivalNote: "மணிக்கு 10 நிமிடம் ஹீட்டர் இயக்கினால் கிடைக்கும் தோராய நேரம்.",
    guideTitle: "படிப்படியான பாதுகாப்பு வழிகாட்டி",
    guideSteps: [
      {
        title: "1. வாகனத்துடனே இருங்கள்",
        desc: "பனியில் நடந்து செல்ல வேண்டாம். வாகனம் உங்களைப் பாதுகாக்கும் மற்றும் மீட்பவர்களுக்கு எளிதில் தெரியும்.",
      },
      {
        title: "2. புகைக் குழாயைச் சுத்தம் செய்யுங்கள்",
        desc: "எஞ்சினை இயக்குவதற்கு முன் புகைக் குழாயைச் சுற்றியுள்ள பனியை முழுமையாக அகற்றவும்.",
      },
      {
        title: "3. மணிக்கு 10 நிமிடம் எஞ்சினை இயக்கவும்",
        desc: "எரிபொருளைச் சேமிக்க மணிக்கு 10 நிமிடம் மட்டும் ஹீட்டரை இயக்கவும். ஜன்னலைச் சிறிது திறந்து வைக்கவும்.",
      },
      {
        title: "4. உதவிக்கு சைகை காட்டுங்கள்",
        desc: "அபாய விளக்குகளை (Hazard lights) ஒளிர விடுங்கள். கதவில் பிரகாசமான துணியைக் கட்டுங்கள்.",
      },
      {
        title: "5. போன் பேட்டரியைச் சேமிக்கவும்",
        desc: "திரை வெளிச்சத்தைக் குறைத்து, Low Power Mode-ஐ இயக்கவும்.",
      },
    ],
    sendRescueBtn: "மீட்புத் தகவலை அனுப்பு",
    packetHeading: "மீட்புத் தகவல் (Rescue Packet)",
    packetSubheading: "மீட்புக் குழு மற்றும் குடும்பத்தினருக்கான ஒரு பக்க விவரம்.",
    packetPrintBtn: "அச்சிடு / PDF சேமி",
    packetCopyBtn: "விவரங்களை நகலெடு",
    packetCopied: "விவரங்கள் நகலெடுக்கப்பட்டன!",
    packetFields: {
      status: "தற்போதைய நிலை",
      location: "கடைசி இடம்",
      route: "பயணப் பாதை",
      vehicle: "வாகனம்",
      passengers: "பயணிகள் எண்ணிக்கை",
      medical: "மருத்துவத் தேவைகள்",
      fuel: "எரிபொருள் / பேட்டரி",
      lastCheckIn: "கடைசி உறுதிப்படுத்தல் நேரம்",
      contact: "அவசரத் தொடர்பு",
      none: "ஏதுமில்லை",
    },
    responderHeading: "மீட்பு உதவியாளர் பார்வை",
    responderSubheading: "உறுதிப்படுத்தல் தவறிய அல்லது தொடர்பு அறுந்த பயணங்கள்.",
    responderSilentCount: "செயலில் உள்ள பயணங்கள்",
    responderViewPacket: "மீட்புத் தகவலைப் பார்",
    responderDispatchBtn: "உதவி அனுப்பப்பட்டதாகக் குறி",
    responderDispatched: "உதவி அனுப்பப்பட்டது",
    responderLastSeen: "கடைசி தகவல்",
    statusLabels: {
      stranded: "அவசர உதவி தேவை",
      overdue: "நேரம் தவறியது",
      silent: "தொடர்பு இல்லை",
      dispatched: "உதவி அனுப்பப்பட்டது",
    },
  },
};
