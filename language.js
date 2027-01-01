// The website in two languages.
// In HTML: add data-t to an element, and write its Arabic text here.
// In JavaScript: use t("English text").

const ARABIC = {
  "Terbol green land": "تربل الأرض الخضراء",
  Menu: "القائمة",
  Home: "الرئيسية",
  News: "الأخبار",
  Activities: "النشاطات",
  Stores: "المتاجر",
  Events: "المناسبات",
  Comments: "التعليقات",
  Account: "حسابي",
  Map: "الخريطة",
  Gallery: "الصور",
  Numbers: "أرقام مهمة",
  Pages: "الصفحات",
  "News, stores and events of Terbol, Lebanon.": "أخبار ومتاجر ومناسبات تربل، لبنان.",
  "Terbol Municipality": "بلدية تربل",

  // Home
  "Welcome to Terbol": "أهلًا بكم في تربل",
  "See the latest news": "آخر الأخبار",
  "Explore the map": "استكشف الخريطة",
  "Weather in Terbol": "الطقس في تربل",
  "Next event": "المناسبة القادمة",
  "All events": "كل المناسبات",
  "No events planned yet": "لا مناسبات قريبة حاليًا",
  "Latest news": "آخر الأخبار",
  "All news": "كل الأخبار",
  "Explore the village": "اكتشف البلدة",
  "Phone numbers and addresses": "أرقام الهاتف والعناوين",
  "What to do in Terbol": "ماذا تفعل في تربل",
  "Dates and places": "المواعيد والأماكن",
  "Photos of the village": "صور من البلدة",
  "About Terbol": "عن تربل",

  // Weather
  "Weather data:": "بيانات الطقس:",
  Clear: "صافٍ",
  Cloudy: "غائم",
  "Partly cloudy": "غائم جزئيًا",
  Fog: "ضباب",
  Rain: "مطر",
  Snow: "ثلج",
  Storm: "عاصفة رعدية",
  High: "العظمى",
  Low: "الصغرى",
  Wind: "الرياح",
  "km/h": "كم/س",
  "Not available now": "غير متوفر حاليًا",

  // Important numbers
  "Important numbers": "أرقام مهمة",
  "Press a number to call.": "اضغط على الرقم للاتصال.",
  "Red Cross": "الصليب الأحمر",
  Ambulance: "الإسعاف",
  "Civil Defense": "الدفاع المدني",
  "Fire and rescue": "الإطفاء والإنقاذ",
  "Internal Security Forces": "قوى الأمن الداخلي",
  Police: "الشرطة",
  "Municipality office": "مكتب البلدية",

  // Gallery
  "Terbol in photos": "تربل بالصور",
  "Photos of the village, taken by its people.": "صور من البلدة بعدسة أهلها.",
  "Log in or sign up to add your photos": "سجّل الدخول أو أنشئ حسابًا لإضافة صورك",
  "Add your photos": "أضف صورك",
  "Add photos": "أضف الصور",
  "They appear right away for everyone. Add only photos you took or have permission to use.":
    "تظهر فورًا للجميع. أضف فقط صورًا التقطتها أو لديك إذن باستخدامها.",
  "Thank you! Your photos are in the gallery.": "شكرًا! صورك أصبحت في المعرض.",
  "You can add up to 20 photos per day. Please try again tomorrow.":
    "يمكنك إضافة 20 صورة في اليوم كحد أقصى. حاول مجددًا غدًا.",
  "This photo could not be opened. Use a JPG, PNG or WebP photo.":
    "تعذّر فتح هذه الصورة. استخدم صورة JPG أو PNG أو WebP.",
  "Photo of Terbol": "صورة من تربل",
  Previous: "السابقة",
  Next: "التالية",
  Close: "إغلاق",
  "Sunset over the fields": "غروب فوق الحقول",
  "Red lettuce field": "حقل خس أحمر",
  "Horses at sunset": "أحصنة عند الغروب",
  "Old house with wooden shutters": "بيت قديم بنوافذ خشبية",
  "Green field under the clouds": "حقل أخضر تحت الغيوم",
  "Road beside an ivy wall": "طريق بجانب جدار من اللبلاب",
  "Goats in the field": "ماعز في الحقل",
  "Road down to the plain": "طريق نحو السهل",
  "Street under the trees": "شارع تحت الأشجار",
  "House with stone stairs": "بيت بدرج حجري",
  "Garden and trees": "حديقة وأشجار",

  // Lists
  "Latest News from Terbol": "آخر أخبار تربل",
  "Stay updated with the latest news, developments and important events in Terbol.":
    "تابعوا آخر الأخبار والتطورات والأحداث المهمة في تربل.",
  "Activities in Terbol": "النشاطات في تربل",
  "Discover what you can do and see in Terbol.": "اكتشفوا ما يمكنكم فعله ورؤيته في تربل.",
  "Stores in Terbol": "المتاجر في تربل",
  "Find local stores and how to contact them.": "المتاجر المحلية وكيفية التواصل معها.",
  "Events in Terbol": "المناسبات في تربل",
  "See the next events and celebrations in Terbol.": "المناسبات والاحتفالات القادمة في تربل.",
  "Terbol on the map": "تربل على الخريطة",
  All: "الكل",
  Municipality: "البلدية",
  Agriculture: "الزراعة",
  article: "خبر",
  articles: "أخبار",
  "Past event": "مناسبة سابقة",
  "Read more": "اقرأ المزيد",
  "Read less": "عرض أقل",
  Like: "إعجاب",
  Liked: "أعجبني",
  "Nothing here yet.": "لا يوجد شيء هنا بعد.",

  // Comments
  "Log in or sign up to write a comment": "سجّل الدخول أو أنشئ حسابًا لكتابة تعليق",
  "Your comment": "تعليقك",
  "Send comment": "أرسل التعليق",
  "Please write your comment.": "الرجاء كتابة تعليقك.",
  "Thank you! Your comment will appear after an admin approves it.":
    "شكرًا! سيظهر تعليقك بعد موافقة المسؤول.",
  "Waiting for approval": "بانتظار الموافقة",
  "No comments yet. Be the first!": "لا تعليقات بعد. كن الأول!",
  "Delete your comment?": "هل تريد حذف تعليقك؟",

  // Account
  "Loading... If this message stays here, the page is not working. Extract the zip file first, then open this page again from the new folder.":
    "جارٍ التحميل... إذا بقيت هذه الرسالة فالصفحة لا تعمل. فُكّ ملف zip أولًا ثم افتح الصفحة من المجلد الجديد.",
  "My Account": "حسابي",
  "Open the Admin Dashboard": "افتح لوحة الإدارة",
  "Log out": "تسجيل الخروج",
  "Log in": "تسجيل الدخول",
  Email: "البريد الإلكتروني",
  Password: "كلمة المرور",
  "New here? Create an account": "جديد هنا؟ أنشئ حسابًا",
  "Your name": "اسمك",
  "Password (8 characters or more)": "كلمة المرور (8 أحرف أو أكثر)",
  "Sign up": "إنشاء حساب",
  "Please write your name.": "الرجاء كتابة اسمك.",
  "Welcome!": "أهلًا بك!",
  "Almost done! Open the link we sent to your email, then log in.":
    "بقيت خطوة! افتح الرابط الذي أرسلناه إلى بريدك ثم سجّل الدخول.",

  // Admin
  "Admin Login": "دخول المسؤول",
  "Admin Dashboard": "لوحة الإدارة",
  "Code from your phone": "الرمز من هاتفك",
  "Do this once. It protects the website even if somebody knows your password.":
    "افعل هذا مرة واحدة. يحمي الموقع حتى لو عرف أحدهم كلمة المرور.",
  "Install Google Authenticator on your phone.": "ثبّت تطبيق Google Authenticator على هاتفك.",
  "In the app, press + and scan this picture.": "في التطبيق، اضغط + وامسح هذه الصورة.",
  "Write the 6 numbers that the app shows.": "اكتب الأرقام الستة التي يعرضها التطبيق.",
  "You cannot scan? Write this key in the app:": "لا يمكنك المسح؟ اكتب هذا المفتاح في التطبيق:",
  "The 6 numbers from the app": "الأرقام الستة من التطبيق",
  Continue: "متابعة",
  "The code is wrong or too old. Write the new code from the app.":
    "الرمز خاطئ أو قديم. اكتب الرمز الجديد من التطبيق.",
  "You can send up to 10 comments per day. Please try again tomorrow.":
    "يمكنك إرسال 10 تعليقات في اليوم كحد أقصى. حاول مجددًا غدًا.",
  "Welcome to Terbol Green Land Administration": "أهلًا بك في إدارة موقع تربل",
  "News Title": "عنوان الخبر",
  "News Title in Arabic": "عنوان الخبر بالعربية",
  "News Category": "فئة الخبر",
  "News Image": "صورة الخبر",
  "News Content": "نص الخبر",
  "News Content in Arabic": "نص الخبر بالعربية",
  Title: "العنوان",
  "Title in Arabic": "العنوان بالعربية",
  Date: "التاريخ",
  "Date and Time": "التاريخ والوقت",
  Image: "الصورة",
  Description: "الوصف",
  "Description in Arabic": "الوصف بالعربية",
  "Store Name": "اسم المتجر",
  "Store Name in Arabic": "اسم المتجر بالعربية",
  "Type (bakery, pharmacy...)": "النوع (فرن، صيدلية...)",
  Phone: "الهاتف",
  Address: "عنوان المتجر",
  Place: "المكان",
  "(optional)": "(اختياري)",
  "Publish News": "انشر الخبر",
  "Publish Activity": "انشر النشاط",
  "Publish Store": "انشر المتجر",
  "Publish Event": "انشر المناسبة",
  "Save changes": "احفظ التعديلات",
  Cancel: "إلغاء",
  "Already published": "المنشور حاليًا",
  Edit: "تعديل",
  Delete: "حذف",
  Approve: "موافقة",
  "Published!": "تم النشر!",
  "Saved!": "تم الحفظ!",
  "You are editing. Leave the image empty to keep the old one.":
    "أنت تعدّل الآن. اترك الصورة فارغة للاحتفاظ بالقديمة.",
  "Delete this? You cannot undo it.": "هل تريد الحذف؟ لا يمكن التراجع عنه.",
  "This account is not an admin.": "هذا الحساب ليس حساب مسؤول.",
  "Please fill in all the required fields.": "الرجاء ملء كل الحقول المطلوبة.",
  "The image is too big. The maximum is 5 MB.": "الصورة كبيرة جدًا. الحد الأقصى 5 ميغابايت.",

  // Errors
  "Please wait...": "الرجاء الانتظار...",
  "Wrong email or password. If you do not have an account yet, sign up first.":
    "البريد أو كلمة المرور غير صحيحة. إذا لم يكن لديك حساب، أنشئ حسابًا أولًا.",
  "This email already has an account. Log in instead.": "هذا البريد لديه حساب. سجّل الدخول.",
  "Could not reach the database. Check your internet connection.":
    "تعذّر الاتصال بقاعدة البيانات. تحقق من اتصال الإنترنت.",
  "Could not load the database library. Check your internet connection.":
    "تعذّر تحميل مكتبة قاعدة البيانات. تحقق من اتصال الإنترنت.",
  "The database is not connected yet. Fill in supabase-config.js.":
    "قاعدة البيانات غير متصلة بعد. املأ الملف supabase-config.js.",
};

const isArabic = localStorage.getItem("language") === "ar";

function t(text) {
  return (isArabic && ARABIC[text]) || text;
}

document.documentElement.lang = isArabic ? "ar" : "en";
document.documentElement.dir = isArabic ? "rtl" : "ltr";

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-t]").forEach((element) => {
    element.textContent = t(element.textContent.trim());
  });

  const languageButton = document.getElementById("language-btn");
  languageButton.textContent = isArabic ? "English" : "عربي";
  languageButton.lang = isArabic ? "en" : "ar";
  languageButton.addEventListener("click", () => {
    localStorage.setItem("language", isArabic ? "en" : "ar");
    location.reload();
  });

  const menuButton = document.getElementById("menu-btn");
  menuButton.addEventListener("click", () => {
    const isOpen = document.getElementById("menu").classList.toggle("open");
    menuButton.setAttribute("aria-expanded", isOpen);
  });
});
