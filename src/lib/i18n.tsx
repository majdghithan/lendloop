"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

// English is the source language: every key is the English text itself, so a missing
// translation falls back to readable English instead of a key name.
export type Locale = "en" | "ar";
type Vars = Record<string, string | number>;
type Entry = string | ((v: Vars) => string);

// Arabic plural for "N tools": 1 أداة، 2 أداتان، 3-10 أدوات، 11+ أداة.
const tools = (n: number) => (n === 1 ? "أداة واحدة" : n === 2 ? "أداتان" : n >= 3 && n <= 10 ? `${n} أدوات` : `${n} أداة`);

const ar: Record<string, Entry> = {
  // Navigation and chrome
  "All tools": "كل الأدوات",
  "My listings": "أدواتي",
  "My requests": "طلباتي",
  Incoming: "الطلبات الواردة",
  Admin: "الإدارة",
  "Get the app": "حمّل التطبيق",
  "Sign in": "تسجيل الدخول",
  "Start now": "ابدأ الآن",
  "Start now, it's free": "ابدأ الآن مجاناً",
  "Open LendLoop": "افتح LendLoop",
  "How it works": "كيف يعمل",
  Categories: "الفئات",
  Features: "المزايا",
  Language: "اللغة",
  "Your session could not be verified with the backend. Try signing out and in again.":
    "تعذّر التحقق من جلستك. سجّل الخروج ثم ادخل مرة أخرى.",
  Loading: "جارٍ التحميل",

  // Categories and conditions
  "Power tools": "أدوات كهربائية",
  "Hand tools": "أدوات يدوية",
  Garden: "الحديقة",
  Kitchen: "المطبخ",
  Camping: "التخييم",
  Cleaning: "التنظيف",
  Sports: "الرياضة",
  Other: "أخرى",
  "Like new": "كالجديدة",
  Good: "جيدة",
  Fair: "مقبولة",
  "Well used": "مستعملة كثيراً",

  // Status
  Available: "متاحة",
  "On loan": "مُعارة",
  Overdue: "متأخرة",
  Pending: "بانتظار الرد",
  Declined: "مرفوض",
  Returned: "أُعيدت",
  Trusted: "موثوق",
  "Trusted Lender": "مُعير موثوق",
  "Notification sent": "أُرسل الإشعار",
  "Notification failed": "تعذّر إرسال الإشعار",
  "Reminder sent": "أُرسل التذكير",
  "Reminder failed": "تعذّر إرسال التذكير",

  // Tools page
  "Everything your neighbours are lending. Pick a category or browse the map.":
    "كل ما يعيره جيرانك. اختر فئة أو تصفّح الخريطة.",
  "Near you": "بالقرب منك",
  "Locating...": "جارٍ تحديد موقعك...",
  "Sort by distance": "رتّب حسب المسافة",
  Grid: "شبكة",
  Map: "خريطة",
  Everything: "كل الأدوات",
  "Clear filter": "إلغاء التصفية",
  Browse: "تصفّح",
  Showing: "معروضة",
  "Location access was blocked, so tools are shown newest first.": "لم يُسمح بالوصول إلى موقعك، لذلك تظهر الأدوات من الأحدث.",
  "Nothing here yet": "لا شيء هنا بعد",
  "No tools in this category. Try another one, or list something yourself.":
    "لا أدوات في هذه الفئة. جرّب فئة أخرى، أو اعرض أداة لديك.",
  "Load more tools": "عرض المزيد",
  "Loading...": "جارٍ التحميل...",
  "Showing {n}": "عرض {n}",
  "Showing {n} of {total}": "عرض {n} من {total}",
  You: "أنت",
  Remove: "إزالة",
  'Remove "{name}"?': "إزالة «{name}»؟",
  "The listing disappears for everyone and its pending requests are declined. This can't be undone.":
    "ستختفي الأداة عند الجميع وتُرفض طلباتها المعلّقة. لا يمكن التراجع عن ذلك.",
  "Remove listing": "إزالة الأداة",
  'Removed "{name}"': "أُزيلت «{name}»",
  "{d} m away": "على بعد {d} م",
  "{d} km away": "على بعد {d} كم",

  // Request dialog
  "Request to borrow": "اطلب استعارتها",
  "Borrow {name}": "استعارة {name}",
  "Pick the days you need it. The owner approves or declines.": "اختر الأيام التي تحتاجها فيها، وصاحبها يقبل أو يرفض.",
  "No dates selected": "لم تختر أياماً بعد",
  Cancel: "إلغاء",
  "Sending...": "جارٍ الإرسال...",
  "Send request": "أرسل الطلب",
  "Request sent. Track it under My requests.": "أُرسل الطلب. تابعه في «طلباتي».",
  "{start} to {end}": "من {start} إلى {end}",

  // Listings
  "Tools you lend out.": "الأدوات التي تعيرها.",
  "List a tool": "اعرض أداة",
  "Neighbours see it under All tools and can ask to borrow it.": "يراها جيرانك في «كل الأدوات» ويمكنهم طلب استعارتها.",
  "List it": "اعرضها",
  'Listed "{name}"': "عُرضت «{name}»",
  "You haven't listed anything yet": "لم تعرض أي أداة بعد",
  "The drill in your shed could save a neighbour a trip to the shop. Use “List a tool” to add it.":
    "المثقب الذي في مخزنك قد يوفّر على جارك مشواراً إلى المتجر. أضِفه من «اعرض أداة».",
  "Edit {name}": "تعديل {name}",
  "Changes show up for everyone straight away.": "تظهر التعديلات للجميع فوراً.",
  "Save changes": "احفظ التعديلات",
  "Changes saved": "حُفظت التعديلات",
  Edit: "تعديل",
  Delete: "حذف",
  'Delete "{name}"?': "حذف «{name}»؟",
  "It disappears from All tools and any pending requests for it are declined. This can't be undone.":
    "ستختفي من «كل الأدوات» وتُرفض طلباتها المعلّقة. لا يمكن التراجع عن ذلك.",
  "Delete tool": "احذف الأداة",
  'Deleted "{name}"': "حُذفت «{name}»",

  // Tool form
  Name: "الاسم",
  "Cordless drill": "مثقب لاسلكي",
  Category: "الفئة",
  Condition: "الحالة",
  "Short description": "وصف قصير",
  "18V, two batteries, charger included.": "18 فولت، بطاريتان مع الشاحن.",
  "Saving...": "جارٍ الحفظ...",
  "Pickup spot": "مكان الاستلام",
  "Use my location": "استخدم موقعي",
  "Location access was blocked. Click the map instead.": "لم يُسمح بالوصول إلى موقعك. اضغط على الخريطة بدلاً من ذلك.",
  "Click the map to drop a pin. Neighbours see an area within about 100 m, never your exact address.":
    "اضغط على الخريطة لتحديد المكان. يرى جيرانك منطقة تقريبية في حدود 100 م، ولا يرون عنوانك الدقيق أبداً.",

  // Requests and incoming
  "Tools you asked to borrow.": "الأدوات التي طلبت استعارتها.",
  "No requests yet": "لا طلبات بعد",
  "Find something you need under": "ابحث عمّا تحتاجه في",
  "From {name}": "من {name}",
  "Incoming requests": "الطلبات الواردة",
  "Requests for tools you lend out.": "طلبات استعارة أدواتك.",
  "When a neighbour asks to borrow one of your tools, it shows up here.": "عندما يطلب أحد جيرانك استعارة أداة من أدواتك، يظهر طلبه هنا.",
  "Requested by {name}": "طلبها {name}",
  Approve: "قبول",
  Decline: "رفض",
  "Mark returned": "تأكيد الإرجاع",
  "Approved. {name} can pick it up.": "قُبل الطلب. يمكن لـ{name} استلامها.",
  "Request declined": "رُفض الطلب",
  "{name} is back and available again": "أُعيدت {name} وصارت متاحة من جديد",

  // Admin
  "Admins only": "للمشرفين فقط",
  "Ask an admin if you need something removed.": "تواصل مع مشرف إن أردت إزالة شيء.",
  "Mark lenders you trust and keep an eye on every loan. Remove listings from All tools.":
    "وثّق المُعيرين الذين تثق بهم، وتابع كل الإعارات، وأزِل الأدوات من القائمة.",
  Lenders: "المُعيرون",
  "Trusted Lenders get a badge on every tool they list.": "يحصل المُعير الموثوق على شارة على كل أداة يعرضها.",
  "No lenders yet": "لا مُعيرين بعد",
  "People show up here once they list a tool.": "يظهر هنا كل من يعرض أداة.",
  "{tools} listed": (v) => `${tools(Number(v.n))} معروضة`,
  "Remove trust": "إلغاء التوثيق",
  "Mark trusted": "توثيق",
  "{name} is no longer a Trusted Lender": "لم يعد {name} مُعيراً موثوقاً",
  "{name} is now a Trusted Lender": "صار {name} مُعيراً موثوقاً",
  "All loans": "كل الإعارات",
  "No loans yet": "لا إعارات بعد",
  "Every borrow request across LendLoop shows up here.": "تظهر هنا كل طلبات الاستعارة في LendLoop.",
  "{borrower} from {lender}": "{borrower} من {lender}",

  // Notifications
  Notifications: "الإشعارات",
  "Mark all read": "تحديد الكل كمقروء",
  "Nothing yet. Requests and replies show up here.": "لا شيء بعد. تظهر هنا الطلبات والردود.",
  Unread: "غير مقروء",
  "{borrower} wants to borrow your {tool}": "يريد {borrower} استعارة {tool}",
  "Approve or decline it under Incoming.": "اقبل الطلب أو ارفضه من «الطلبات الواردة».",
  "{lender} approved your request": "قبل {lender} طلبك",
  "You can pick up the {tool}.": "يمكنك استلام {tool}.",
  "Request for {tool} declined": "رُفض طلب {tool}",
  "{lender} can't lend it this time.": "لا يستطيع {lender} إعارتها هذه المرة.",
  "{tool} marked as returned": "تأكّد إرجاع {tool}",
  "Thanks for borrowing from {lender}.": "شكراً لاستعارتك من {lender}.",

  // Install modal
  "Install the LendLoop app": "ثبّت تطبيق LendLoop",
  "LendLoop is installed": "LendLoop مثبّت لديك",
  "Borrow and lend with neighbours": "استعر وأعِر مع جيرانك",
  "You're using the installed app. Nice.": "أنت تستخدم التطبيق المثبّت.",
  "Add LendLoop to your home screen. It's free and takes a few seconds.": "أضِف LendLoop إلى شاشتك الرئيسية. مجاناً وفي ثوانٍ.",
  "Opens straight to your tools, no browser bar": "يفتح على أدواتك مباشرة، بلا شريط المتصفح",
  "Keep an eye on requests with one tap": "تابع طلباتك بلمسة واحدة",
  "Find tools around you on the go": "اعثر على الأدوات من حولك أينما كنت",
  "In Safari, tap": "في Safari، اضغط",
  Share: "مشاركة",
  ", then": "، ثم",
  "Add to Home Screen": "إضافة إلى الشاشة الرئيسية",
  "Use the install icon in your browser's address bar, or": "استخدم أيقونة التثبيت في شريط العنوان، أو",
  "Install LendLoop": "تثبيت LendLoop",
  "in the browser menu. (Over plain http, some browsers only offer this on localhost.)":
    "من قائمة المتصفح. (بعض المتصفحات لا تعرض ذلك إلا على localhost عند استخدام http.)",
  Close: "إغلاق",
  "Not now": "ليس الآن",
  "Install app": "ثبّت التطبيق",

  // Landing page
  "A tool library for your street": "مكتبة أدوات لشارعك",
  "Borrow what you need.": "استعر ما تحتاجه.",
  "Lend what you don't.": "وأعِر ما لا تحتاجه.",
  "Most tools spend the year sitting in a shed. Share yours with the people next door, and borrow the tent you only need once a year.":
    "معظم الأدوات تقضي العام في المخزن. شارك أدواتك مع جيرانك، واستعر الخيمة التي لا تحتاجها إلا مرة في السنة.",
  "See how it works": "شاهد كيف يعمل",
  "{n} tools": (v) => tools(Number(v.n)),
  "ready to borrow right now": "جاهزة للاستعارة الآن",
  "Lina approved your request": "قبلت لينا طلبك",
  "Pick it up on Saturday": "استلمها يوم السبت",
  "Three steps, no deposits, no awkward texts": "ثلاث خطوات، بلا تأمين مالي ولا رسائل محرجة",
  "List what you own": "اعرض ما تملكه",
  "Add a tool in a few seconds: a name, a category and where to pick it up.": "أضِف أداة في ثوانٍ: الاسم والفئة ومكان الاستلام.",
  "Request the days you need": "اطلب الأيام التي تحتاجها",
  "Pick dates on a calendar. The owner approves or declines in one tap.": "اختر الأيام من التقويم، وصاحب الأداة يقبل أو يرفض بلمسة.",
  "Pick up, use, return": "استلم واستخدم وأعِد",
  "The owner marks it returned. Running late? A polite reminder goes out for them.":
    "يؤكد صاحب الأداة إرجاعها. وإن تأخرت، يصلك تذكير لطيف نيابة عنه.",
  "From drills to tents": "من المثاقب إلى الخيام",
  "{n} available": (v) => `${tools(Number(v.n))} متاحة`,
  "Be the first to lend": "كن أول من يعير",
  "Everything a street-sized library needs": "كل ما تحتاجه مكتبة بحجم شارع",
  "Tools on a map": "الأدوات على الخريطة",
  "See what's lendable around you and sort by distance.": "شاهد ما يمكن استعارته من حولك ورتّبه حسب المسافة.",
  "Requests, approvals and returns land in your bell instantly.": "تصلك الطلبات والموافقات والإرجاعات في الإشعارات فوراً.",
  "A badge for neighbours with a good track record.": "شارة للجيران أصحاب السجل الجيد.",
  "Private by default": "الخصوصية أولاً",
  "First names only. Pickup spots are rounded to about 100 m.": "الاسم الأول فقط، ومكان الاستلام تقريبي في حدود 100 م.",
  "Overdue reminders": "تذكير بالتأخير",
  "Automatic, friendly nudges so nobody has to chase.": "تذكير تلقائي لطيف، فلا يضطر أحد إلى الملاحقة.",
  "Install as an app": "ثبّته كتطبيق",
  "Add LendLoop to your home screen like a native app.": "أضِف LendLoop إلى شاشتك الرئيسية كأي تطبيق.",
  Live: "مباشر",
  "Available right now": "متاحة الآن",
  "Browse all": "تصفّح الكل",
  "Nothing listed yet. Be the first to lend something.": "لا أدوات معروضة بعد. كن أول من يعير شيئاً.",
  "Your neighbours already own it.": "جيرانك يملكونها أصلاً.",
  "Join in a minute, list one thing you rarely use, and borrow the next thing you need.":
    "انضم في دقيقة، واعرض شيئاً نادراً ما تستخدمه، واستعر ما تحتاجه بعده.",

  // Footer
  Product: "المنتج",
  "Browse tools": "تصفّح الأدوات",
  Learn: "تعرّف",
  Project: "المشروع",
  "Source code": "الشيفرة المصدرية",
  "Image credits": "مصادر الصور",
  "Map data © OpenStreetMap": "بيانات الخريطة © OpenStreetMap",
  "A tool library for your street. Borrow what you need, lend what you don't, and keep good tools out of the landfill.":
    "مكتبة أدوات لشارعك. استعر ما تحتاجه، وأعِر ما لا تحتاجه، وأبقِ الأدوات الجيدة بعيداً عن مكبّ النفايات.",
  "© 2026 LendLoop. Built in Ramallah.": "© 2026 LendLoop. صُنع في رام الله.",
  "Pickup spots are rounded to about 100 m. We never store your email or address.":
    "مكان الاستلام تقريبي في حدود 100 م. لا نحفظ بريدك الإلكتروني ولا عنوانك.",

  // Server errors (ConvexError messages)
  "Something went wrong. Please try again.": "حدث خطأ. حاول مرة أخرى.",
  "Admins only.": "للمشرفين فقط.",
  "Description must be at most 500 characters.": "يجب ألا يتجاوز الوصف 500 حرف.",
  "Listing not found.": "الأداة غير موجودة.",
  "Name must be 2 to 80 characters.": "يجب أن يكون الاسم بين 2 و80 حرفاً.",
  "Notification not found.": "الإشعار غير موجود.",
  "Only an active loan can be marked returned.": "لا يمكن تأكيد الإرجاع إلا لإعارة جارية.",
  "Please sign in first.": "سجّل الدخول أولاً.",
  "Request not found.": "الطلب غير موجود.",
  "That pickup location is not valid.": "مكان الاستلام غير صالح.",
  "The end date is before the start date.": "تاريخ النهاية قبل تاريخ البداية.",
  "The start date is in the past.": "تاريخ البداية في الماضي.",
  "The tool is already lent out for some of those dates.": "الأداة مُعارة في بعض هذه الأيام.",
  "This request has already been handled.": "تمّ الرد على هذا الطلب من قبل.",
  "This tool is lent out. Mark it returned before removing it.": "هذه الأداة مُعارة. أكّد إرجاعها قبل إزالتها.",
  "You already have a request for this tool on those dates.": "لديك طلب لهذه الأداة في هذه الأيام.",
  "You can only edit your own listings.": "يمكنك تعديل أدواتك فقط.",
  "You can only remove your own listings.": "يمكنك إزالة أدواتك فقط.",
  "You can't borrow your own tool.": "لا يمكنك استعارة أداتك.",
};

// Server-built notification text: English sentences with names in them. Matched by shape.
const serverPatterns: [RegExp, string][] = [
  [/^(.+) wants to borrow your (.+)$/, "{borrower} wants to borrow your {tool}"],
  [/^(.+) approved your request$/, "{lender} approved your request"],
  [/^You can pick up the (.+)\.$/, "You can pick up the {tool}."],
  [/^Request for (.+) declined$/, "Request for {tool} declined"],
  [/^(.+) can't lend it this time\.$/, "{lender} can't lend it this time."],
  [/^(.+) marked as returned$/, "{tool} marked as returned"],
  [/^Thanks for borrowing from (.+)\.$/, "Thanks for borrowing from {lender}."],
];

function fill(text: string, vars: Vars = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

export function translate(locale: Locale, key: string, vars?: Vars): string {
  if (locale === "en") return fill(key, vars);
  const entry = ar[key];
  if (entry === undefined) return fill(key, vars);
  return typeof entry === "function" ? entry(vars ?? {}) : fill(entry, vars);
}

// Translates a sentence the server wrote in English (notifications), keeping the names in it.
export function translateServer(locale: Locale, text: string): string {
  if (locale === "en") return text;
  // Notification bodies end with the dates in brackets: "... (2026-12-18 to 2026-12-20)".
  const dates = text.match(/^(.*) \((\S+)(?: to (\S+))?\)$/);
  if (dates) {
    // Raw YYYY-MM-DD scrambles inside Arabic text, so show "18 ديسمبر" instead.
    const day = (iso: string) => {
      const [y, m, d] = iso.split("-").map(Number);
      return new Intl.DateTimeFormat("ar-u-nu-latn", { day: "numeric", month: "long" }).format(new Date(y, m - 1, d));
    };
    const range = dates[3] ? translate(locale, "{start} to {end}", { start: day(dates[2]), end: day(dates[3]) }) : day(dates[2]);
    return `${translateServer(locale, dates[1])} (${range})`;
  }
  if (ar[text] !== undefined) return translate(locale, text);
  for (const [re, key] of serverPatterns) {
    const m = text.match(re);
    if (!m) continue;
    const names = key.match(/\{(\w+)\}/g)!.map((k) => k.slice(1, -1));
    return translate(locale, key, Object.fromEntries(names.map((n, i) => [n, m[i + 1]])));
  }
  return text;
}

const STORAGE_KEY = "lendloop:locale";
const LocaleContext = createContext<{ locale: Locale; setLocale: (l: Locale) => void }>({ locale: "en", setLocale: () => {} });

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    // Reading localStorage after mount keeps the server render and first client render identical.
    const saved = localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from browser storage
    if (saved === "ar" || saved === "en") setLocale(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  // Saved only on an explicit switch, so a mount can never overwrite the stored choice.
  const choose = (next: Locale) => {
    localStorage.setItem(STORAGE_KEY, next);
    setLocale(next);
  };

  return <LocaleContext.Provider value={{ locale, setLocale: choose }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function useT() {
  const { locale } = useContext(LocaleContext);
  return Object.assign((key: string, vars?: Vars) => translate(locale, key, vars), {
    server: (text: string) => translateServer(locale, text),
    locale,
    // Dates and relative times in the right language; Latin digits read better next to English names.
    intl: locale === "ar" ? "ar-u-nu-latn" : "en",
  });
}
export type T = ReturnType<typeof useT>;
