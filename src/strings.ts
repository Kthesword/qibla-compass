export type Language = 'en' | 'ar';

const en = {
  // Tabs
  compass: 'Compass',
  qibla: 'Qibla',

  // Directions: N, NE, E, SE, S, SW, W, NW
  points: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  qiblaAt: (degrees: number, point: string) => `Qibla ${degrees}° ${point}`,
  fromTrueNorth: 'From true north',
  fromMagneticNorth: 'From magnetic north until your location is known',
  degreesFromNorth: (degrees: number) => `${degrees}° from north`,
  turnRight: (degrees: number) => `Turn right ${degrees}°`,
  turnLeft: (degrees: number) => `Turn left ${degrees}°`,
  facingQibla: 'Facing the Qibla',
  toMecca: 'To Mecca',
  km: (distance: string) => `${distance} km`,

  // Compass problems
  readingCompass: 'Reading the compass…',
  noCompassTitle: 'This phone has no compass',
  noCompassBody: "It doesn't have the magnetic sensor a compass needs. You can still see the Qibla direction, measured from north.",
  showQibla: 'Show the Qibla direction',
  allowTitle: 'Allow location to use the compass',
  allowBody: 'iPhone only shares the compass with apps that can use your location. It never leaves your phone.',
  openSettings: 'Open settings',
  noCompassDial: 'This phone has no compass, so the arrow can’t follow you. Find north another way, then line up N on this dial with it. The gold line shows the Qibla.',
  allowDial: 'Allow location to make this arrow follow your phone. Until then, line up N on this dial with north.',

  // Compass health
  disturbed: 'Metal or a magnet is nearby. Move away from it, or remove a magnetic case.',
  calibrate: 'The compass needs calibrating. Move your phone in a figure 8 a few times.',
  oldLocation: 'Using your last known location. Go near a window or outside to update it.',
  accuracy: ['unreliable', 'low', 'medium', 'high'].map((level) => `Compass accuracy: ${level}`),

  // Location
  chooseCity: 'Choose your city',
  whereTitle: 'Where are you?',
  whereBody: 'The Qibla depends on where you are. Allow location, or choose your city. Your location never leaves your phone.',
  offTitle: 'Location is turned off',
  offBody: "Turn on Location on your phone, or choose your city. You don't need internet for either.",
  unavailableTitle: "Couldn't get your location",
  unavailableBody: "This phone can't share its location with the app. Choose your city instead.",
  finding: 'Finding your location…',
  findingBody: 'Without internet this can take a few minutes, and works best outside. You can also choose your city.',
  near: (place: string) => `Near ${place}`,
  lastSeenNear: (place: string) => `Last seen near ${place}`,
  atGps: 'At your GPS location',
  lastSeenAtGps: 'Last seen at your GPS location',
  locationLabel: (place: string) => `Location: ${place}`,
  opensCities: 'Opens the list of cities',

  // City list
  yourLocation: 'Your location',
  close: 'Close',
  search: 'Search for a city or country',
  useGps: 'Use GPS',
  useGpsDetail: 'Most accurate. Works without internet.',
  inUse: 'In use',
  noCity: 'No city found. Try a larger city nearby: the Qibla barely changes over short distances.',
  cityHelp: 'Or search over 18,000 places, including about 11,000 towns and villages in Ethiopia. The list is stored on your phone.',
  cityCredit: 'City data: GeoNames, CC BY 4.0',
  comma: ', ',

  // Contact us
  contact: 'Contact us',
  topics: ['Problem', 'Idea', 'Question'],
  messageHint: 'Write your message',
  replyHint: 'Email or Telegram, to get a reply',
  alsoSent: 'This is sent with your message to help solve problems. Your location is not sent.',
  send: 'Send',
  sending: 'Sending…',
  tryAgain: 'Try again',
  sentTitle: 'Message sent',
  sentBody: 'Thank you for helping to improve the app.',
  sentReply: 'Thank you. You will get a reply at the contact you gave.',
  sendOffline: "Couldn't connect. Your message is saved on this phone, so you can send it when you have internet.",
  sendBusy: 'Too many messages right now. Your message is saved on this phone. Try again later.',
  sendFailed: "Couldn't send your message. It is saved on this phone. Try again later.",
};

export type Strings = typeof en;

const ar: Strings = {
  compass: 'البوصلة',
  qibla: 'القبلة',

  points: ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'],
  qiblaAt: (degrees, point) => `القبلة ${degrees}° ${point}`,
  fromTrueNorth: 'من الشمال الحقيقي',
  fromMagneticNorth: 'من الشمال المغناطيسي حتى يُعرف موقعك',
  degreesFromNorth: (degrees) => `${degrees}° من الشمال`,
  turnRight: (degrees) => `استدر يمينًا ${degrees}°`,
  turnLeft: (degrees) => `استدر يسارًا ${degrees}°`,
  facingQibla: 'أنت باتجاه القبلة',
  toMecca: 'إلى مكة',
  km: (distance) => `${distance} كم`,

  readingCompass: 'جارٍ قراءة البوصلة…',
  noCompassTitle: 'لا توجد بوصلة في هذا الهاتف',
  noCompassBody: 'لا يحتوي الهاتف على المستشعر المغناطيسي الذي تحتاجه البوصلة. ما زال بإمكانك معرفة اتجاه القبلة مقيسًا من الشمال.',
  showQibla: 'عرض اتجاه القبلة',
  allowTitle: 'اسمح بالوصول إلى الموقع لاستخدام البوصلة',
  allowBody: 'لا يتيح iPhone البوصلة إلا للتطبيقات المسموح لها باستخدام موقعك. لا يغادر موقعك هاتفك أبدًا.',
  openSettings: 'فتح الإعدادات',
  noCompassDial: 'لا توجد بوصلة في هذا الهاتف، لذلك لا يمكن للسهم أن يتبع حركتك. حدّد الشمال بطريقة أخرى، ثم وجّه حرف «ش» نحوه. يشير الخط الذهبي إلى القبلة.',
  allowDial: 'اسمح بالوصول إلى الموقع ليتبع السهم حركة هاتفك. وحتى ذلك الحين، وجّه حرف «ش» نحو الشمال.',

  disturbed: 'يوجد معدن أو مغناطيس قريب. ابتعد عنه أو انزع الغطاء المغناطيسي.',
  calibrate: 'تحتاج البوصلة إلى معايرة. حرّك هاتفك على شكل الرقم 8 عدة مرات.',
  oldLocation: 'يُستخدم آخر موقع معروف. اقترب من نافذة أو اخرج إلى مكان مفتوح لتحديثه.',
  accuracy: ['غير موثوقة', 'منخفضة', 'متوسطة', 'عالية'].map((level) => `دقة البوصلة: ${level}`),

  chooseCity: 'اختر مدينتك',
  whereTitle: 'أين أنت؟',
  whereBody: 'يعتمد اتجاه القبلة على مكانك. اسمح بالوصول إلى الموقع أو اختر مدينتك. لا يغادر موقعك هاتفك أبدًا.',
  offTitle: 'خدمة الموقع متوقفة',
  offBody: 'شغّل خدمة الموقع في هاتفك أو اختر مدينتك. لا تحتاج إلى الإنترنت في الحالتين.',
  unavailableTitle: 'تعذّر تحديد موقعك',
  unavailableBody: 'لا يستطيع هذا الهاتف مشاركة موقعه مع التطبيق. اختر مدينتك بدلًا من ذلك.',
  finding: 'جارٍ تحديد موقعك…',
  findingBody: 'قد يستغرق ذلك بضع دقائق بدون إنترنت، ويعمل بشكل أفضل في مكان مفتوح. يمكنك أيضًا اختيار مدينتك.',
  near: (place) => `قرب ${place}`,
  lastSeenNear: (place) => `آخر موقع: قرب ${place}`,
  atGps: 'موقعك حسب GPS',
  lastSeenAtGps: 'آخر موقع حسب GPS',
  locationLabel: (place) => `الموقع: ${place}`,
  opensCities: 'يفتح قائمة المدن',

  yourLocation: 'موقعك',
  close: 'إغلاق',
  search: 'ابحث عن مدينة أو دولة',
  useGps: 'استخدام GPS',
  useGpsDetail: 'الأكثر دقة. يعمل بدون إنترنت.',
  inUse: 'مستخدم',
  noCity: 'لم يُعثر على مدينة. جرّب مدينة أكبر قريبة منك، فاتجاه القبلة لا يكاد يتغير في المسافات القصيرة.',
  cityHelp: 'أو ابحث في أكثر من 18,000 مكان، منها نحو 11,000 مدينة وقرية في إثيوبيا. القائمة محفوظة في هاتفك.',
  cityCredit: 'بيانات المدن: GeoNames، بترخيص CC BY 4.0',
  comma: '، ',

  contact: 'تواصل معنا',
  topics: ['مشكلة', 'اقتراح', 'سؤال'],
  messageHint: 'اكتب رسالتك',
  replyHint: 'بريدك أو حسابك في تيليجرام للرد عليك',
  alsoSent: 'تُرسل هذه المعلومات مع رسالتك للمساعدة في حل المشكلات. لا يُرسل موقعك.',
  send: 'إرسال',
  sending: 'جارٍ الإرسال…',
  tryAgain: 'حاول مرة أخرى',
  sentTitle: 'أُرسلت الرسالة',
  sentBody: 'شكرًا لمساعدتك في تحسين التطبيق.',
  sentReply: 'شكرًا لك. سيصلك الرد على وسيلة التواصل التي كتبتها.',
  sendOffline: 'تعذّر الاتصال. رسالتك محفوظة في هذا الهاتف، ويمكنك إرسالها عند توفر الإنترنت.',
  sendBusy: 'الرسائل كثيرة الآن. رسالتك محفوظة في هذا الهاتف. حاول لاحقًا.',
  sendFailed: 'تعذّر إرسال رسالتك. هي محفوظة في هذا الهاتف. حاول لاحقًا.',
};

export const STRINGS: Record<Language, Strings> = { en, ar };

/** Single letters for the dial, in the order N, E, S, W. */
export const DIAL_LETTERS: Record<Language, string[]> = {
  en: ['N', 'E', 'S', 'W'],
  ar: ['ش', 'ق', 'ج', 'غ'],
};
