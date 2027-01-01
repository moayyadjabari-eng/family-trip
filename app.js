/* Family Trip app — plain JavaScript, no build step. Talks to Supabase through one RPC: public.api(token, action, data). */
(() => {
'use strict';
const CFG = window.TRIP_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem('trip.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('trip.' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('trip.' + k); } catch {} }
};

const S = {
  token: LS.get('token', null), lang: LS.get('lang', 'en'), tab: LS.get('tab', 'home'), data: null,
  cur: LS.get('cur2', 'USD'), moneyTab: 'overview', q: '', ideasSort: 'top', city: 'all', placesSeg: 'places',
  byHouse: LS.get('byHouse', false), trOn: new Set(), openAnn: new Set(), preview: false, planDay: 'all', openIdeas: new Set(), mode: 'login', status: null
};
let F = null;            // the form currently open in a sheet
let sheetRender = null;  // function that renders the open sheet

/* ---------------- i18n ---------------- */
const AR = {
  days: "يوم", hours: "ساعة", min: "دقيقة", sec: "ثانية", "Family trip": "رحلة العائلة", Upcoming: "قادمة", Now: "الآن", Done: "انتهت", "Until the trip": "باقي على الرحلة",
  'Home':'الرئيسية','Plan':'البرنامج','Places':'الأماكن','Ideas':'اقتراحات','Money':'المصاريف','More':'المزيد',
  'Username':'اسم المستخدم','Password':'كلمة المرور','Log in':'تسجيل الدخول','Log out':'تسجيل الخروج',
  'Your name':'اسمك','Create organizer account':'إنشاء حساب المنظم','Welcome! Create the organizer account first. Only you will be able to add family members.':'أهلاً! أنشئ حساب المنظم أولاً. أنت فقط من يستطيع إضافة أفراد العائلة.',
  'Ask the trip organizer for your username and password.':'اطلب اسم المستخدم وكلمة المرور من منظم الرحلة.',
  'days to go':'يوم متبقي','Day {a} of {b}':'اليوم {a} من {b}','The trip is over. What a trip!':'انتهت الرحلة. كانت رحلة رائعة!','Starts today!':'الرحلة تبدأ اليوم!',
  "Today's brief":'ملخص اليوم',"Tomorrow's brief":'ملخص الغد','First day brief':'ملخص اليوم الأول','Meet at':'التجمع','Wear':'اللبس','Bring':'أحضر معك',
  'Announcements':'الإعلانات','New announcement':'إعلان جديد','No announcements yet.':'لا توجد إعلانات بعد.','Pinned':'مثبت','NEW':'جديد',
  'Who is coming':'المسافرون','people':'أشخاص','Your balance':'رصيدك','You are owed':'لك','You owe':'عليك','All settled':'لا شيء عليك',
  'All days':'كل الأيام','Day':'اليوم','Edit day':'تعديل اليوم','Add activity':'إضافة نشاط','Nothing planned yet.':'لا يوجد شيء مخطط بعد.',
  'Title':'العنوان','Time':'الوقت','Details':'التفاصيل','Place':'المكان','Location note':'ملاحظة عن الموقع','Save':'حفظ','Cancel':'إلغاء','Delete':'حذف','Edit':'تعديل','Close':'إغلاق',
  'Brief':'الملخص','Meeting time':'وقت التجمع','Meeting point':'مكان التجمع','What to wear':'ماذا نلبس','What to bring':'ماذا نحضر','Cover photo':'صورة الغلاف','Upload photo':'رفع صورة','Remove cover':'إزالة الغلاف',
  'Photos':'الصور','Add photos':'إضافة صور','All':'الكل','Open in Maps':'افتح في الخرائط','Good to know':'معلومات مهمة','When we go':'متى نذهب','New place':'مكان جديد','Name':'الاسم','City':'المدينة','Short description':'وصف قصير','Map link':'رابط الخريطة','No photos yet.':'لا توجد صور بعد.','Caption (optional)':'تعليق (اختياري)','Upload':'رفع','Set as cover':'اجعلها غلافاً','Uploading…':'جارٍ الرفع…',
  'Top':'الأعلى','Newest':'الأحدث','New idea':'اقتراح جديد','Suggest something':'اقترح شيئاً','For which day? (optional)':'لأي يوم؟ (اختياري)','Any day':'أي يوم','Write a comment…':'اكتب تعليقاً…','Send':'إرسال','comments':'تعليقات','Open':'مفتوح','Planned':'في البرنامج','Declined':'مرفوض','Add to plan':'أضف للبرنامج','No ideas yet. Be the first!':'لا توجد اقتراحات. كن الأول!',
  'Expenses':'المصاريف','Balances':'الأرصدة','Settle up':'التسوية','Add expense':'إضافة مصروف','Amount':'المبلغ','Currency':'العملة','Paid by':'دفع','Date':'التاريخ','Category':'الفئة','Note':'ملاحظة',
  'Split':'التقسيم','Equally':'بالتساوي','Who ate what':'مين أكل شو','By shares':'بالحصص','Exact amounts':'مبالغ محددة','Everyone':'الجميع','Nobody':'لا أحد',
  'Item':'الصنف','Price':'السعر','Add item':'إضافة صنف','Bill total incl. tax, service and tip (optional)':'المجموع مع الضريبة والخدمة والبقشيش (اختياري)','Items add up to {a}. The extra {b} is shared in proportion.':'مجموع الأصناف {a}. الفرق {b} يُقسم بالنسبة.',
  'Each person pays':'حصة كل شخص','Left to assign':'المتبقي','Total':'المجموع','your share':'حصتك','paid':'دفع','No expenses yet.':'لا توجد مصاريف بعد.',
  'Group by family':'حسب العائلة','Suggested payments':'الدفعات المقترحة','Everyone is settled up.':'الكل متساوٍ، لا ديون.','Mark as paid':'تم الدفع','Payment history':'سجل الدفعات','pays':'يدفع لـ','Record payment':'تسجيل دفعة','From':'من','To':'إلى',
  'Statement':'كشف حساب','Send bills':'إرسال الفواتير','Email':'إيميل','WhatsApp':'واتساب','Copy':'نسخ','Copied':'تم النسخ','Print':'طباعة','Share':'مشاركة','Final statements':'الكشوفات النهائية','Export CSV':'تصدير CSV',
  'Total share':'مجموع الحصص','Total paid':'مجموع ما دفع','Payments sent':'دفعات أرسلها','Payments received':'دفعات استلمها','Net':'الصافي','No email saved':'لا يوجد إيميل',
  'Profile':'الملف الشخصي','Change password':'تغيير كلمة المرور','Current password':'كلمة المرور الحالية','New password':'كلمة المرور الجديدة','Language':'اللغة','Appearance':'المظهر','Auto':'تلقائي','Light':'فاتح','Dark':'داكن',
  'Install on your phone':'ثبّت التطبيق على هاتفك','Family':'العائلة','Organizer tools':'أدوات المنظم','Members':'الأعضاء','Add member':'إضافة عضو','Family / household':'العائلة / الأسرة','Organizer (full access)':'منظم (صلاحيات كاملة)','Member':'عضو',
  'Permissions':'الصلاحيات','Trip settings':'إعدادات الرحلة','Trip name':'اسم الرحلة','Start date':'تاريخ البداية','End date':'تاريخ النهاية','Welcome message':'رسالة الترحيب','App color':'لون التطبيق','Exchange rates':'أسعار الصرف','1 JOD equals':'1 دينار يساوي',
  'Set a new password (leave empty to keep)':'كلمة مرور جديدة (اتركها فارغة للإبقاء)','Saved':'تم الحفظ','Deleted':'تم الحذف','Are you sure?':'هل أنت متأكد؟','Yes, delete':'نعم، احذف',
  'See the plan':'رؤية البرنامج','See places':'رؤية الأماكن','See photos':'رؤية الصور','See ideas':'رؤية الاقتراحات','See money':'رؤية المصاريف','See everyone\'s money (off = only their own)':'رؤية مصاريف الجميع (إيقاف = مصاريفه فقط)',
  'Add expenses':'إضافة مصاريف','Suggest ideas':'تقديم اقتراحات','Comment':'التعليق','Upload photos':'رفع صور','Edit plan and briefs':'تعديل البرنامج والملخصات','Edit places':'تعديل الأماكن','Post announcements':'نشر إعلانات',
  'Food':'أكل','Transport':'مواصلات','Tickets':'تذاكر','Hotel':'فندق','Shopping':'تسوق','Other':'أخرى','Display currency':'عملة العرض',
  'App not connected yet':'التطبيق غير متصل بعد','Refresh':'تحديث','Pay {a} to {b}':'ادفع {a} لـ {b}','{a} pays you {b}':'{a} يدفع لك {b}','by':'بواسطة','Hi {a},':'مرحباً {a}،',
  'Only you can see this.':'أنت فقط تستطيع رؤية هذا.','Your money':'مصاريفك','Ask the organizer who to pay at the end of the trip.':'سيخبرك المنظم لمن تدفع في نهاية الرحلة.','Tap Share then "Add to Home Screen" on iPhone, or the menu then "Install app" on Android.':'على الآيفون: اضغط مشاركة ثم "إضافة إلى الشاشة الرئيسية". على أندرويد: القائمة ثم "تثبيت التطبيق".',
  'Need at least 6 characters':'6 أحرف على الأقل','Choose from photos':'اختر من الصور','Saving…':'جارٍ الحفظ…','you':'أنت','Weight':'الحصة','Payment method':'طريقة الدفع','Cash':'نقداً','Card':'بطاقة','Bank transfer':'تحويل بنكي','Receipt photo':'صورة الإيصال','Add receipt':'إضافة إيصال','Flights':'طيران','bills':'فواتير','Days':'الأيام','Groups':'المجموعات','To-dos':'المهام','New grouping (cars, rooms, activity)':'تقسيم جديد (سيارات، غرف، نشاط)','No groups yet.':'لا توجد مجموعات بعد.','New to-do for the family':'مهمة جديدة للعائلة','Nothing to do yet.':'لا توجد مهام بعد.','Cars':'السيارات','Hotel rooms':'غرف الفندق','Activity':'نشاط','You are in':'أنت في','done':'تم','Due date':'آخر موعد','Who must do it':'من عليه القيام بها','Who has done it':'من أنجزها','Split by family':'قسّم حسب العائلة','Notes':'ملاحظات','tap a group, then tap people to put them in it':'اختر مجموعة ثم اضغط على الأشخاص لإضافتهم','Add group':'إضافة مجموعة','Note (driver, phone, room number…)':'ملاحظة (السائق، الهاتف، رقم الغرفة…)','Not placed yet':'لم يُوزّع بعد','Everyone is placed':'تم توزيع الجميع','Car':'سيارة','Room':'غرفة','Group':'مجموعة','copy':'نسخة','Copied. Change the day and save.':'تم النسخ. غيّر اليوم واحفظ.','Add trip info':'إضافة معلومة','Your to-dos':'مهامك','See all':'عرض الكل','Your groups':'مجموعاتك','Trip info':'معلومات الرحلة','Add flights, hotel addresses, emergency numbers and anything the family should be able to find quickly.':'أضف الرحلات وعناوين الفنادق وأرقام الطوارئ وكل ما تحتاجه العائلة بسرعة.','Who can see this announcement':'من يرى هذا الإعلان','Most liked':'الأكثر دعماً','Shared with everyone':'للجميع','Private to me':'خاصة بي','Mine':'اقتراحاتي','Alone':'وحدي','With a group':'مع مجموعة','Only the organizer sees this':'يراها المنظم فقط','Why':'لماذا','Organizer reply':'رد المنظم','Support':'أدعم','Reply / status':'رد / حالة','Suggest a place':'اقترح مكاناً','Name of the place':'اسم المكان','Why do you want to go?':'لماذا تريد الذهاب؟','Do you want to do it alone or with a group?':'تريد الذهاب وحدك أم مع مجموعة؟','Who should see it?':'من يرى الاقتراح؟','Only the organizer':'المنظم فقط','A private request just for the organizer':'طلب خاص للمنظم فقط','The family can see it, support it and comment':'العائلة تراه وتدعمه وتعلّق عليه','Your reply (everyone who can see the idea will read it)':'ردك (يراه كل من يرى الاقتراح)','Write the name of the place':'اكتب اسم المكان','Address':'العنوان','Opening hours':'ساعات العمل','Tickets & prices':'التذاكر والأسعار','Phone':'الهاتف','Website':'الموقع','Booking / reservation':'الحجز','How long we stay':'مدة البقاء','Best time to go':'أفضل وقت','How we get there':'كيف نصل','Dress code':'اللباس','For the kids':'للأطفال','Food & drinks':'الأكل والشرب','Walking / accessibility':'المشي وسهولة الوصول','Rules & warnings':'قواعد وتحذيرات','Our contact person':'الشخص المسؤول','Map':'الخريطة','Links':'روابط','(leave empty what you do not need)':'(اترك الفارغ إن لم تحتجه)','Your own fields':'حقول إضافية','Label':'العنوان','Value':'القيمة','Add field':'إضافة حقل','Add link':'إضافة رابط','Add your photo':'أضف صورتك','So the family can see who is who.':'حتى تعرف العائلة من هو من.','Add':'إضافة','Change photo':'تغيير الصورة','Add photo':'إضافة صورة','Remove':'إزالة','Bill for':'فاتورة','Shares':'الحصص','Visible to':'من يرى','Everything':'كل شيء'
};
const t = (s, v) => { let r = S.lang === 'ar' ? (AR[s] || s) : s; if (v) for (const k in v) r = r.replace('{' + k + '}', v[k]); return r; };
/* reviewed Arabic wording (natural, not word-for-word) */
const AR_FIX = {"Share of bill of {a}": "حصتك من فاتورة {a}", "Bill paid by {a}": "فاتورة دفعها {a}", "Bill paid by you": "فاتورة دفعتها أنت", "you owe": "عليك", "owed to you": "لك", "all even": "خالص", "You owe": "المبلغ الذي عليك", "You are owed": "المبلغ الذي لك", "Same in": "بالـ", "Trip money": "حساب الرحلة", "Family statement": "كشف حساب العائلة", "Money statement": "كشف حساب", "Number": "الرقم", "Dates covered": "الفترة", "Summary": "الملخص", "Start": "البداية", "Family share of the bills": "حصة العائلة من الفواتير", "Your share of the bills": "حصتك من الفواتير", "Bills the family paid": "فواتير دفعتها العائلة", "Bills you paid": "فواتير دفعتها", "Money you sent": "مبالغ أرسلتها", "Money you got": "مبالغ استلمتها", "Final result": "النتيجة النهائية", "Who you need to pay": "لمن تدفع", "Who needs to pay you": "من يدفع لك", "From": "من", "You are all even. Nobody needs to pay anything.": "حسابك خالص. لا أحد يدفع شيئاً.", "Share of bills": "الحصة من الفواتير", "Bills paid": "الفواتير المدفوعة", "Everything in detail": "كل الحركات بالتفصيل", "No.": "رقم", "Your share": "حصتك", "You paid": "دفعت", "Good to know": "معلومات مهمة", "“Your share” is what you owe for each bill. “You paid” is bills you paid and money you sent.": "«حصتك» هي ما عليك من كل فاتورة. «دفعت» هي الفواتير التي دفعتها والمبالغ التي أرسلتها.", "Other currencies are changed using the rate at the top.": "العملات الأخرى محسوبة بسعر الصرف المكتوب في الأعلى.", "You pay back the exact people who paid for you.": "تردّ المال لنفس الأشخاص الذين دفعوا عنك.", "If something looks wrong, tell the trip organizer.": "إذا لاحظت خطأ، أخبر منظم الرحلة.", "Made on": "تاريخ الإصدار", "Print or save as PDF": "طباعة أو حفظ PDF", "{a} paid the bill": "{a} دفع الفاتورة", "Family share": "حصة العائلة", "Your family needs to pay": "على عائلتك أن تدفع", "Your family gets money back": "لعائلتك مبلغ تستردّه", "Family statement": "كشف حساب العائلة", "Family share of all bills": "حصة العائلة من كل الفواتير", "Family members": "أفراد العائلة", "Share": "الحصة", "Paid": "المدفوع", "Family total": "مجموع العائلة", "Family statements": "كشوفات العائلات", "Download all family statements": "تنزيل كل كشوفات العائلات", "Personal statements": "الكشوفات الشخصية", "you owe": "عليك", "owed to you": "لك", "Each line shows your share of a bill (−) or what you paid (+). The balance after each line shows where you stand.": "كل سطر يبيّن حصتك من فاتورة (−) أو ما دفعته (+). الرصيد بعد كل سطر يبيّن وضعك.", "At a glance": "باختصار", "Nothing to pay and nothing to receive.": "لا شيء عليك ولا شيء لك.", "Your share of all bills": "حصتك من كل الفواتير", "You paid the bill": "دفعت الفاتورة", "paid by {a}": "دفعها {a}", "Payment to {a}": "دفعة إلى {a}", "Payment from {a}": "دفعة من {a}", "DR": "مدين", "CR": "دائن", "Amount due": "المبلغ المستحق عليك", "Amount owed to you": "المبلغ المستحق لك", "Family trip account": "حساب رحلة العائلة", "Account statement": "كشف حساب", "Statement no.": "رقم الكشف", "Account holder": "صاحب الحساب", "Statement date": "تاريخ الكشف", "Period": "الفترة", "Exchange rate": "سعر الصرف", "Opening balance": "الرصيد الافتتاحي", "Charges (your share)": "الخصومات (حصتك)", "Credits (you paid)": "الإضافات (ما دفعته)", "Transactions": "الحركات", "Description": "البيان", "Debit": "مدين", "Credit": "دائن", "Totals and closing balance": "المجاميع والرصيد الختامي", "Settlement instructions": "تعليمات التسوية", "Pay to": "ادفع إلى", "To receive from": "تستلم من", "How to read this statement": "كيف تقرأ هذا الكشف:", "Debit is your share of a bill or money you received. Credit is a bill you paid or money you sent. A balance marked DR means you owe money, CR means money is owed to you.": "المدين هو حصتك من فاتورة أو مبلغ استلمته. الدائن هو فاتورة دفعتها أو مبلغ أرسلته. الرصيد المعلَّم «مدين» يعني أن عليك مالاً، و«دائن» يعني أن لك مالاً.", "This statement was made by the trip app and needs no signature.": "صدر هذا الكشف من تطبيق الرحلة ولا يحتاج إلى توقيع.", "Stay": "الإقامة", "Activities": "الأنشطة", "You pay {a} and receive {b}": "تدفع {a} وتستلم {b}", "Made on": "تاريخ الإصدار", "All amounts in": "كل المبالغ بـ", "Your share of each bill": "حصتك من كل فاتورة", "Bill": "الفاتورة", "Bill total": "مجموع الفاتورة", "Bills you paid": "فواتير دفعتها أنت", "Amount paid": "المبلغ المدفوع", "Your own share": "حصتك أنت", "For the others": "عن الآخرين", "Payments made": "الدفعات التي تمّت", "How your balance is worked out": "كيف حُسب رصيدك", "Your share of the bills": "حصتك من الفواتير", "Payments you sent": "دفعات أرسلتها", "Payments you received": "دفعات استلمتها", "Balance": "الرصيد", "Bills in other currencies are converted at the rate above. Each person pays back exactly the people who paid for them.": "الفواتير بعملات أخرى محوّلة بسعر الصرف المذكور أعلاه. كل شخص يردّ المبلغ لمن دفع عنه بالضبط.", "Print or save as PDF": "اطبع أو احفظ كملف PDF", "Download file": "تنزيل الملف", "Download all statements": "تنزيل كل الكشوفات", "Wants back from": "يريد أن يسترد من", "Preview only. Go back to organizer to make changes.": "هذه معاينة فقط. ارجع لحساب المنظم لإجراء أي تغيير.", "You are seeing the app as {a}": "أنت ترى التطبيق كما يراه {a}", "Switch": "تبديل", "Open a member account": "افتح حساب أحد الأفراد", "See the app as any family member": "شاهد التطبيق كما يراه أي فرد من العائلة", "See the app exactly as any family member sees it, then come back.": "شاهد التطبيق تماماً كما يراه أي فرد من العائلة، ثم ارجع.", "See the app exactly as this person sees it: their plan, groups, bills and what they owe. Nothing can be changed while you look.": "شاهد التطبيق تماماً كما يراه هذا الشخص: برنامجه ومجموعاته وفواتيره وما عليه. لا يمكن تغيير أي شيء أثناء المعاينة.", "Open account": "افتح الحساب", "Payer accounts": "حسابات من دفعوا", "What each payer wants back, and from whom": "كم يريد كل من دفع، ومِن مَن", "Payer account": "حساب الدافع", "Paid for others": "دفع عن الآخرين", "Already paid back": "رُدّ له حتى الآن", "Still wants back": "المتبقي له", "From {a}": "من {a}", "Everyone has paid them back.": "الجميع ردّوا له المبلغ.", "Share account": "مشاركة الحساب", "Each person who paid for others gets an account here: how much they want back and exactly who owes them.": "لكل شخص دفع عن غيره حساب هنا: كم يريد أن يسترد، ومن عليه أن يدفع له بالضبط.", "No one has paid for others yet.": "لم يدفع أحد عن غيره بعد.", "When someone pays a bill for others, their account shows up here.": "عندما يدفع شخص فاتورة عن غيره، يظهر حسابه هنا.", "Each person pays back exactly who paid for them. Tap ✓ when a payment is made, or 🔔 to send a reminder.": "كل شخص يردّ المبلغ لمن دفع عنه بالضبط. اضغط ✓ عند الدفع، أو 🔔 لإرسال تذكير.", "Who pays whom": "من يدفع لمن", "Dinner at the marina": "عشاء في المارينا", "Upcoming": "قريباً", "days to go": "يوم على الرحلة", "days left": "يوم على الرحلة", "All settled": "لا لك ولا عليك", "Top": "الأكثر إعجاباً", "Most liked": "الأكثر إعجاباً", "Support": "أعجبني", "The family can see it, support it and comment": "تراه العائلة وتُعجب به وتعلّق عليه", "Open": "قيد النظر", "No ideas yet. Be the first!": "لا توجد اقتراحات بعد. كن أول من يقترح!", "Category": "النوع", "Who ate what": "حسب ما أكله كل شخص", "Items add up to {a}. The extra {b} is shared in proportion.": "مجموع الأصناف {a}، والفرق {b} يُوزَّع بنسبة ما أكله كل شخص.", "Left to assign": "المتبقي بلا توزيع", "Group by family": "التجميع حسب العائلة", "Everyone is settled up.": "الحسابات كلها مسوّاة، لا أحد مدين لأحد.", "Total share": "إجمالي الحصة", "Total paid": "إجمالي المدفوع", "Payments sent": "دفعات سدّدها", "Payments received": "دفعات استلمها", "No email saved": "لا يوجد إيميل محفوظ", "Set a new password (leave empty to keep)": "كلمة مرور جديدة (اتركها فارغة لتبقى كما هي)", "That username is taken": "اسم المستخدم هذا محجوز لشخص آخر", "See the plan": "يرى البرنامج", "See places": "يرى الأماكن", "See photos": "يرى الصور", "See ideas": "يرى الاقتراحات", "See money": "يرى المصاريف", "See everyone's money (off = only their own)": "يرى مصاريف الجميع (عند الإيقاف يرى مصاريفه فقط)", "Add expenses": "يضيف مصاريف", "Suggest ideas": "يقدّم اقتراحات", "Comment": "تعليق", "Upload photos": "يرفع صوراً", "Edit plan and briefs": "يعدّل البرنامج والملخصات", "Edit places": "يعدّل الأماكن", "Post announcements": "ينشر إعلانات", "Food": "أكل", "Need at least 6 characters": "يجب أن تكون 6 أحرف على الأقل", "Weight": "عدد الحصص", "New grouping (cars, rooms, activity)": "توزيع جديد (سيارات، غرف، نشاط)", "Who must do it": "مطلوبة من", "Not placed yet": "لم يُوزَّعوا بعد", "Mine": "قسمي", "Why": "السبب", "(leave empty what you do not need)": "(اترك فارغاً ما لا تحتاجه)", "Label": "اسم الحقل", "Make groups for each car ride, hotel rooms or an activity. Everyone will see which group they are in.": "أنشئ مجموعات لكل مشوار بالسيارة أو لغرف الفندق أو لنشاط. سيرى كل شخص مجموعته.", "Make the first groups": "أنشئ أول مجموعة", "Per person": "متوسط الفرد", "{a} left": "المتبقي {a}", "Where the money goes": "على ماذا صرفنا", "Spending by day": "المصروف يومياً", "See it as family": "شاهده كما تراه العائلة", "You will get money back": "لك مبلغ تستردّه", "What to do": "المطلوب منك", "Tell us where you want to go. The family can like it.": "أخبرنا أين تريد الذهاب، ويمكن للعائلة الإعجاب باقتراحك.", "Changing the options keeps the votes by number.": "عند تغيير الخيارات تبقى الأصوات مرتبطة برقم الخيار.", "Plan builder": "إعداد البرنامج", "Next up": "القادم", "Groups, to-dos, profile": "المجموعات والمهام والملف الشخصي", "Days, places, trip info": "الأيام والأماكن ومعلومات الرحلة", "Photo, password, language": "الصورة وكلمة المرور واللغة", "Days, places, groups, to-dos": "الأيام والأماكن والمجموعات والمهام", "News, votes, trip info": "الأخبار والتصويت ومعلومات الرحلة", "New, planned, declined": "جديدة ومخططة ومرفوضة", "Bills, balances, settle up": "الفواتير والأرصدة والتسوية", "Trip, account, preview": "الرحلة والحساب والمعاينة", "Name, dates, welcome message": "الاسم والتواريخ ورسالة الترحيب", "Who owes what": "من عليه ومن له", "Check exactly what your family sees": "شاهد بالضبط ما تراه عائلتك", "e.g. Dolphin House, Hurghada Marina, Al-Azhar Park": "مثلاً: بيت الدلافين، مارينا الغردقة، حديقة الأزهر", "JOD": "دينار", "EGP": "جنيه", "USD": "دولار"};
const ERR = {
  bad_login: 'Wrong username or password', password_too_short: 'Need at least 6 characters', username_taken: 'That username is taken',
  not_allowed: 'You do not have permission for this', admin_only: 'Only the organizer can do this', shares_do_not_add_up: 'The split does not add up to the total',
  no_people: 'Choose who shares this', bad_amount: 'Enter an amount', missing_title: 'Add a title', member_has_expenses: 'This person has expenses. Delete those first.',
  photo_too_big: 'Photo is too big', cannot_demote_self: 'You cannot remove your own organizer role', cannot_change_main_organizer: 'The main organizer cannot be removed', main_organizer_only: 'Only the main organizer can do this', missing_name: 'Fill in name and username', already_set_up: 'Already set up. Please log in.'
};
Object.assign(AR, { 'Wrong username or password':'اسم المستخدم أو كلمة المرور غير صحيحة','That username is taken':'اسم المستخدم مستخدم','You do not have permission for this':'ليس لديك صلاحية','Only the organizer can do this':'فقط المنظم يستطيع ذلك','The split does not add up to the total':'التقسيم لا يساوي المجموع','Choose who shares this':'اختر من يشارك','Enter an amount':'أدخل المبلغ','Add a title':'أضف عنواناً','This person has expenses. Delete those first.':'لهذا الشخص مصاريف. احذفها أولاً.','Photo is too big':'الصورة كبيرة جداً','Fill in name and username':'أدخل الاسم واسم المستخدم' });

/* ---------------- helpers ---------------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const locale = () => S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
const fmtDay = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(locale(), o).format(pd(s));
const today = () => iso(new Date());
const ago = ts => { const s = (Date.now() - new Date(ts)) / 1000; const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
  if (s < 60) return rtf.format(0, 'second'); if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour'); return rtf.format(-Math.round(s / 86400), 'day'); };
let PV = { src: null, id: null, v: null };
/* "View as": the organizer sees exactly the data that member would get from the server */
function asMember(d, id) {
  const base = id && d.members.find(m => m.id === id) || { ...d.me, perms: {} };
  const meV = { ...base, role: 'member', perms: base.perms || {} }; const c = k => canM(meV, k); const mid = meV.id;
  return { ...d, me: meV,
    members: d.members.map(m => m.id === mid ? m : { ...m, email: '', perms: {} }),
    itinerary: c('view_plan') ? d.itinerary : [], days: c('view_plan') ? d.days : [],
    announcements: d.announcements.filter(a => !(a.audience || []).length || (a.audience || []).includes(mid) || a.author === mid),
    suggestions: c('view_ideas') ? d.suggestions.filter(x => x.visibility === 'public' || x.author === mid) : [],
    expenses: !c('view_money') ? [] : d.expenses.filter(e => c('money_all') || e.paid_by === mid || e.shares[mid] != null || e.created_by === mid),
    settlements: !c('view_money') ? [] : d.settlements.filter(x => c('money_all') || x.from_member === mid || x.to_member === mid),
    places: c('view_places') ? d.places : [], photos: c('view_photos') || c('view_places') ? d.photos : [] };
}
const D = () => { const d = S.data; if (!d || !S.preview || d.me?.role !== 'admin') return d; const id = S.preview === true ? null : S.preview;
  if (PV.src !== d || PV.id !== id) PV = { src: d, id, v: asMember(d, id) }; return PV.v; };
const trip = () => Object.assign({ name: 'Family Trip', start: '2026-12-18', end: '2026-12-25' }, D()?.settings?.trip);
const OLD_SW = ['#0f766e', '#0e7490', '#1d4ed8', '#6d28d9', '#be185d', '#b45309', '#15803d', '#334155', '#0f5e6e', '#1b6f8a', '#2e4a8c', '#6b4c9a', '#b4536a', '#b7791f', '#2f7d4f', '#3b4252'];
const SWATCHES = [['#1d4ed8', 'Royal'], ['#0e6ba8', 'Nile'], ['#0f766e', 'Teal'], ['#047857', 'Palm'], ['#4338ca', 'Indigo'], ['#9f1239', 'Burgundy'], ['#a16207', 'Gold'], ['#1e293b', 'Night']];
const theme = () => { const th = Object.assign({ color: '#0e6ba8', welcome: '', cover: '' }, D()?.settings?.theme); if (!th.color || OLD_SW.includes(th.color.toLowerCase()) || th.color.toLowerCase() === '#0a74da') th.color = '#0e6ba8'; return th; };
// Official rates per 1 USD (checked 15 Dec 2026): CBJ peg JOD 0.709, CBE mid EGP 54.25 (54.18 buy / 54.32 sell, 13 Dec), SAMA peg SAR 3.75, SNB CHF 0.8646 (14 Dec).
// Fallback official rates per 1 USD. The live ones come from rates.json, which a GitHub Action refreshes every day
// from the central banks (CBJ, CBE, SAMA, SNB, Bank of Israel).
let OFFICIAL = Object.assign({ date: '2026-12-15', perUsd: { JOD: 0.709, EGP: 54.25, SAR: 3.75, CHF: 0.8646, ILS: 3.314 }, sources: {} }, LS.get('offRates', {}));
async function loadOfficialRates() {
  for (const u of ['https://raw.githubusercontent.com/moayyadjabari-eng/family-trip/main/rates.json', 'rates.json']) {
    try { const r = await fetch(u + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) continue; const j = await r.json();
      if (j && j.perUsd && ['JOD', 'EGP', 'SAR', 'CHF'].every(c => +j.perUsd[c] > 0) && (!OFFICIAL.date || j.date >= OFFICIAL.date)) { j.perUsd = Object.assign({}, OFFICIAL.perUsd, j.perUsd); OFFICIAL = j; LS.set('offRates', j); if (S.data) { render(); if (sheetRender) rerenderSheet(); } }
      return; } catch {}
  }
}
loadOfficialRates(); setInterval(loadOfficialRates, 6 * 3600 * 1000);
const manualRates = () => { const r = D()?.settings?.rates; return r && r.mode === 'manual' ? r : null; };
const perUsdToJod = p => { const usd = 1 / p.JOD; const o = { JOD: 1, USD: usd }; for (const c of ['EGP', 'SAR', 'CHF', 'ILS']) if (+p[c] > 0) o[c] = p[c] * usd; return o; };
const rates = () => { const m = manualRates(); return Object.assign(perUsdToJod(OFFICIAL.perUsd), m ? Object.fromEntries(Object.entries(m).filter(([k, v]) => k !== 'mode' && +v > 0)) : {}); };
const CURS = ['USD', 'JOD', 'ILS', 'EGP', 'SAR', 'CHF'];
const rateNum = x => new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(x);
const perUsd = c => { const r = rates(); return (r[c] || 1) / (r.USD || 1); };
const CATS = { food: '🍽️', transport: '🚐', tickets: '🎟️', hotel: '🏨', flights: '✈️', shopping: '🛍️', other: '💸' };
const METHODS = { cash: ['💵', 'Cash'], card: ['💳', 'Card'], cliq: ['📲', 'CliQ'], transfer: ['🏦', 'Bank transfer'], instapay: ['📱', 'InstaPay'], other: ['🔹', 'Other'] };
const CAT_NAME = { flights: 'Flights', food: 'Food', transport: 'Transport', tickets: 'Tickets', hotel: 'Hotel', shopping: 'Shopping', other: 'Other' };
const tripDays = () => { const out = []; const e = pd(trip().end); for (let d = pd(trip().start); d <= e; d.setDate(d.getDate() + 1)) out.push(iso(d)); return out; };
const member = id => D().members.find(m => m.id === id);
const nameOf = id => { const n = member(id)?.name; if (!n) return '—'; const id2 = S.docIds && S.ids && S.ids[id]; return trName(n) + (id2 ? ` (${t('ID')} ${id2})` : ''); };
const hue = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const avatar = (id, cls = '') => { const n = nameOf(id); const ph = member(id)?.avatar;
  return `<span class="avatar ${cls}" style="background:hsl(${hue(id)} 32% 42%)" title="${esc(n)}">${ph ? `<img data-photo="${esc(ph)}" alt="${esc(n)}">` : esc(n.trim().charAt(0).toUpperCase())}</span>`; };
const DEF_ON = ['view_plan', 'view_places', 'view_ideas', 'view_money', 'view_photos', 'money_all', 'suggest', 'comment', 'add_photos'];
const canM = (m, k) => { if (!m) return false; if (m.role === 'admin') return true; const v = (m.perms || {})[k]; return v == null ? DEF_ON.includes(k) : !!v; };
const realAdmin = () => S.data?.me?.role === 'admin';
const can = k => canM(D()?.me, k);
const isAdmin = () => realAdmin() && !S.preview;
const isMain = () => isAdmin() && S.data?.main_organizer === S.data?.me?.id;
const me = () => D().me.id;
const round2 = x => Math.round((Number(x) + Number.EPSILON * Math.sign(x || 0)) * 100) / 100;
const money = (x, cur = S.cur) => {
  const v = round2(x);
  const n = new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(v) < 0.005 ? 0 : v);
  return `${n} ${t(cur)}`;
};
const otherCurs = (base, skip = S.cur) => CURS.filter(c => c !== skip).map(c => money(fromBase(base, c), c)).join(' · ');
const inCur = (a, c) => c === S.cur ? '' : ` ≈ ${money(fromBase(toBase(a, c)))}`;
const CUR_NAME = { USD: 'US dollar', JOD: 'Jordanian dinar', EGP: 'Egyptian pound', SAR: 'Saudi riyal', CHF: 'Swiss franc', ILS: 'Israeli shekel' };
let DOC = null; // { curs, main } while a PDF is being built
const docCurs = () => DOC?.curs || CURS;
const rateLine = (list = CURS) => { const l = list.filter(c => c !== 'USD'); return l.length ? `1 ${t('USD')} = ${l.map(c => `${rateNum(perUsd(c))} ${t(c)}`).join(' = ')}` : ''; };
const toBase = (a, c) => Number(a) / (rates()[c] || 1);
const fromBase = (a, c = S.cur) => a * (rates()[c] || 1);
const nl2br = s => esc(s).replace(/\n/g, '<br>');
const linkify = s => nl2br(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');

const ICON = {
  home: '<path d="M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10"/>',
  plan: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  places: '<path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  ideas: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  money: '<rect x="2.5" y="6" width="19" height="13" rx="3"/><path d="M2.5 10h19M16 15h2"/>',
  more: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 4-5 7-5s5.8 1.4 7 5"/>',
  photos: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  organize: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plane: '<path d="M10.5 13.5 3 11l1.5-1.5 7.5 1L16 6c1-1 2.6-1.3 3.2-.7.6.6.3 2.2-.7 3.2l-4.5 4 1 7.5L13.5 21l-2.5-7.5z"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.8-3.4 3.2-5 6-5s5.2 1.6 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.6-.2 4.4 1.4 5 4.3"/>',
  megaphone: '<path d="M4 10v4h3l7 4V6L7 10H4z"/><path d="M17.5 9a4 4 0 0 1 0 6"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', chev: '<path d="M9 6l6 6-6 6"/>',
  dash: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
  todo: '<path d="M4 6h2l1 1 2-2M11 6h9M4 12h2l1 1 2-2M11 12h9M4 18h2M11 18h9"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  vote: '<path d="M4 20h16M7 16V9M12 16V5M17 16v-4"/>', rate: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'
};
const ico = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;

function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2400); }
const errText = e => t(ERR[e.message] || e.message || 'Error');

/* ---------------- API ---------------- */
async function api(action, data) {
  if (S.preview && S.data?.me?.role === 'admin' && !['state', 'photo', 'status', 'logout'].includes(action)) { toast('👁️ ' + t('Preview only. Go back to organizer to make changes.')); throw new Error('preview'); }
  const r = await fetch(String(CFG.supabaseUrl).replace(/\/$/, '') + '/rest/v1/rpc/api', {
    method: 'POST',
    // Legacy anon keys are JWTs and go in both headers; new "sb_publishable_" keys go only in apikey.
    headers: Object.assign({ 'Content-Type': 'application/json', apikey: CFG.supabaseAnonKey },
      String(CFG.supabaseAnonKey).startsWith('eyJ') ? { Authorization: 'Bearer ' + CFG.supabaseAnonKey } : {}),
    body: JSON.stringify({ p_token: S.token, p_action: action, p_data: data || {} })
  });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) { const m = (j && j.message) || ('HTTP ' + r.status); if (m === 'not_logged_in') { logoutLocal(); } throw new Error(m); }
  return j;
}
/* other database functions: sign-in list, sign-in by ID, organizer ID list */
async function rpcFn(fn, body) {
  const r = await fetch(String(CFG.supabaseUrl).replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: Object.assign({ 'Content-Type': 'application/json', apikey: CFG.supabaseAnonKey },
      String(CFG.supabaseAnonKey).startsWith('eyJ') ? { Authorization: 'Bearer ' + CFG.supabaseAnonKey } : {}),
    body: JSON.stringify(body || {})
  });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) throw new Error((j && j.message) || ('HTTP ' + r.status));
  return j;
}
async function loadIds() {
  if (!S.token) return;
  try { S.ids = await rpcFn('login_ids', { p_token: S.token }); } catch { S.ids = null; }
}
async function refresh() {
  if (!S.token) return;
  S.data = billSettles(await api('state'));
  if (!S.ids) await loadIds();
  applyTheme();
  const a = document.activeElement;
  if (!(a && $('#app').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
  if (sheetRender && !F) rerenderSheet();
}
async function act(action, data, okMsg) {
  try { const r = await api(action, data); await refresh(); if (okMsg) toast(t(okMsg)); return r; }
  catch (e) { if (e.message !== 'preview') toast(errText(e)); throw e; }
}
function logoutLocal() { S.token = null; S.data = null; S.ids = null; S.pick = null; S.pwLogin = false; LS.del('token'); closeSheet(); render(); }

/* ---------------- photos ---------------- */
const photoCache = new Map();
function getPhoto(id) {
  if (!photoCache.has(id)) {
    photoCache.set(id, (async () => {
      const key = new Request(location.origin + '/__photo/' + id);
      try { const c = await caches.open('trip-photos'); const hit = await c.match(key); if (hit) return await hit.text(); } catch {}
      const r = await api('photo', { id }); if (!r.data) throw new Error('missing');
      try { const c = await caches.open('trip-photos'); await c.put(key, new Response(r.data)); } catch {}
      return r.data;
    })().catch(e => { photoCache.delete(id); throw e; }));
  }
  return photoCache.get(id);
}
function hydratePhotos(root = document) {
  $$('img[data-photo]:not([src])', root).forEach(img => getPhoto(img.dataset.photo).then(src => { img.src = src; }).catch(() => {}));
}
const pimg = (id, alt = '') => id ? `<img data-photo="${esc(id)}" alt="${esc(alt)}" loading="lazy">` : '';
function resizeImage(file, max = 1400, q = 0.82) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let out = c.toDataURL('image/jpeg', q);
      if (out.length > 1400000) out = c.toDataURL('image/jpeg', 0.6);
      res(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad_photo')); };
    img.src = url;
  });
}
function squarePhoto(file, size = 400) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height); const c = document.createElement('canvas'); c.width = c.height = size;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad_photo')); };
    img.src = url;
  });
}
async function changeAvatar(memberId) {
  const [f] = await pickFiles(false); if (!f) return;
  toast(t('Uploading…'));
  try { const data = await squarePhoto(f); await act('set_avatar', { member_id: memberId || '', data }, 'Saved'); rerenderSheet(); } catch (e) { toast(errText(e)); }
}
function pickFiles(multiple = true) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = multiple;
    i.onchange = () => res([...i.files]); i.click();
  });
}
async function uploadPhotos({ place_id = '', day = '', multiple = true } = {}) {
  const files = await pickFiles(multiple); if (!files.length) return [];
  toast(t('Uploading…')); const ids = [];
  for (const f of files) {
    try { const data = await resizeImage(f); const r = await api('add_photo', { data, place_id, day }); ids.push(r.id); }
    catch (e) { toast(errText(e)); }
  }
  await refresh(); if (ids.length) toast(t('Saved'));
  return ids;
}

/* ---------------- money math ---------------- */
function splitCents(total, weights) {
  const ids = Object.keys(weights).filter(i => weights[i] > 0); const W = ids.reduce((a, i) => a + weights[i], 0);
  if (!ids.length || W <= 0 || total <= 0) return null;
  const raw = ids.map(i => ({ i, v: total * weights[i] / W })); const out = {}; let used = 0;
  raw.forEach(r => { out[r.i] = Math.floor(r.v + 1e-9); used += out[r.i]; });
  raw.sort((a, b) => (b.v - Math.floor(b.v)) - (a.v - Math.floor(a.v)));
  for (let k = 0; k < total - used; k++) out[raw[k % raw.length].i]++;
  return out;
}
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
function computeSplit(f) {
  let weights = {}, total = Math.round(num(f.amount) * 100), info = '';
  if (f.mode === 'equal') f.people.forEach(id => weights[id] = 1);
  else if (f.mode === 'weights') f.people.forEach(id => weights[id] = num(f.weights[id] ?? 1));
  else if (f.mode === 'items') {
    let itemSum = 0;
    for (const it of f.items) {
      const p = Math.round(num(it.price) * 100); if (!p) continue;
      if (!it.people.length) return { error: t('Choose who shares this') + ': ' + (it.name || t('Item')) };
      itemSum += p; it.people.forEach(id => weights[id] = (weights[id] || 0) + p / it.people.length);
    }
    if (!total) total = itemSum;
    if (itemSum && total !== itemSum) info = t('Items add up to {a}. The extra {b} is shared in proportion.', { a: money(itemSum / 100, f.currency), b: money((total - itemSum) / 100, f.currency) });
  } else if (f.mode === 'exact') {
    const shares = {}; let sum = 0;
    for (const id in f.exact) { const c = Math.round(num(f.exact[id]) * 100); if (c > 0) { shares[id] = c; sum += c; } }
    return { shares, total, left: total - sum, error: total - sum !== 0 ? t('Left to assign') + ': ' + money((total - sum) / 100, f.currency) : null };
  }
  const shares = splitCents(total, weights);
  if (!total) return { error: t('Enter an amount'), total };
  if (!shares) return { error: t('Choose who shares this'), total };
  return { shares, total, info };
}
/* Payments settled per bill: stored on the bill as split.settled = {member_id: date}.
   Each ticked share counts as a payment from that person to the payer, so it drops out of what is still owed. */
function billSettles(d) {
  if (!d || !Array.isArray(d.expenses)) return d;
  d.settlements = (d.settlements || []).filter(x => !x.bill);
  for (const e of d.expenses) { const st = (e.split || {}).settled || {};
    for (const id in st) { const v = +e.shares[id]; if (!st[id] || id === e.paid_by || !(v > 0)) continue;
      d.settlements.push({ id: 'b' + String(e.id).replace(/-/g, '').slice(0, 5) + String(id).replace(/-/g, '').slice(0, 3), bill: e.id, from_member: id, to_member: e.paid_by, amount: v, currency: e.currency,
        note: e.title, created_by: null, created_at: typeof st[id] === 'string' ? st[id] : e.created_at }); } }
  return d;
}
/* who owes the payer on one bill: [member_id, amount, settled] */
const billDebts = e => Object.entries(e.shares || {}).filter(([p, v]) => p !== e.paid_by && +v > 0).sort((a, b) => b[1] - a[1]).map(([p, v]) => [p, +v, !!((e.split || {}).settled || {})[p]]);
const openDebts = () => D().expenses.reduce((a, e) => a + billDebts(e).filter(x => !x[2]).length, 0);
const canSettle = e => !S.preview && (isAdmin() || e.paid_by === me());
function settleRows(e, inSheet) {
  const rows = billDebts(e); if (!rows.length) return '';
  const done = rows.filter(x => x[2]).length, ok = canSettle(e);
  return `<div class="bill-settle${inSheet ? ' in-sheet' : ''}"><div class="bs-h"><span>${t('Payments to settle')}</span><span class="${done === rows.length ? 'good' : 'muted'}">${done === rows.length ? '✓ ' + t('Everyone settled') : t('{a} of {b} settled', { a: done, b: rows.length })}</span></div>
    ${rows.map(([p, v, st]) => `<div class="bs-row${st ? ' done' : ''}${ok ? ' can' : ''}" ${ok ? `data-a="billsettle" data-k="${e.id}" data-p="${p}" role="checkbox" aria-checked="${st}"` : ''}>
      <span class="bs-ck">${st ? '✓' : ''}</span>${avatar(p, 'sm')}<span class="grow"><b>${esc(nameOf(p).split(' (')[0])}</b> <span class="muted">${t('pays')}</span> ${esc(nameOf(e.paid_by).split(' (')[0])}<span class="bs-st small">${st ? t('Settled') : t('Not settled')}</span></span>
      <span class="amount">${money(v, e.currency)}</span></div>`).join('')}</div>`;
}
async function toggleBillSettle(id, pid) {
  const e = S.data.expenses.find(x => x.id === id); if (!e || !canSettle(e)) return;
  const sp = JSON.parse(JSON.stringify(e.split || {})); const st = sp.settled = Object.assign({}, sp.settled);
  if (st[pid]) delete st[pid]; else st[pid] = new Date().toISOString();
  const was = e.split; e.split = sp; billSettles(S.data); render(); if (sheetRender) rerenderSheet();
  try { await api('save_expense', { id: e.id, title: e.title, amount: e.amount, currency: e.currency, category: e.category, paid_by: e.paid_by, spent_on: e.spent_on, note: e.note || '', method: e.method || '', receipt: e.receipt || '', split: sp, shares: e.shares });
    toast(st[pid] ? '✓ ' + t('Settled') : t('Not settled')); await refresh(); }
  catch (er) { e.split = was; billSettles(S.data); render(); if (sheetRender) rerenderSheet(); if (er.message !== 'preview') toast(errText(er)); }
}
Object.assign(AR, {"Payments to settle": "دفعات للتسوية", "{a} of {b} settled": "تمت تسوية {a} من {b}", "Settled": "تمت التسوية", "Not settled": "لم تتم التسوية", "{a} to settle": "{a} للتسوية", "Tick them under each bill": "علِّم عليها تحت كل فاتورة", "Bill settled: {a}": "تسوية فاتورة: {a}", "Everyone settled": "تمت تسوية الكل", "Other payments": "دفعات أخرى"});
function balances() {
  const b = {}; const get = id => b[id] || (b[id] = { paid: 0, share: 0, sent: 0, recv: 0 });
  D().members.forEach(m => get(m.id));
  for (const e of D().expenses) {
    get(e.paid_by).paid += toBase(e.amount, e.currency);
    for (const id in e.shares) get(id).share += toBase(e.shares[id], e.currency);
  }
  for (const s of D().settlements) { get(s.from_member).sent += toBase(s.amount, s.currency); get(s.to_member).recv += toBase(s.amount, s.currency); }
  for (const id in b) b[id].net = b[id].paid - b[id].share + b[id].sent - b[id].recv;
  return b;
}
const houseKey = id => { const m = member(id); return m && m.household ? 'h:' + m.household : id; };
const houseName = k => k.startsWith('h:') ? trT(k.slice(2)) : nameOf(k);
function grouped(b) {
  if (!S.byHouse) return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.net]));
  const g = {}; for (const id in b) { const k = houseKey(id); g[k] = (g[k] || 0) + b[id].net; } return g;
}
function transfers(nets) {
  const cr = [], dr = []; for (const k in nets) { const v = Math.round(nets[k] * 1000) / 1000; if (v > 0.005) cr.push([k, v]); else if (v < -0.005) dr.push([k, -v]); }
  cr.sort((a, b) => b[1] - a[1]); dr.sort((a, b) => b[1] - a[1]); const out = []; let i = 0, j = 0;
  while (i < dr.length && j < cr.length) {
    const x = Math.min(dr[i][1], cr[j][1]); if (x > 0.005) out.push({ from: dr[i][0], to: cr[j][0], amount: x });
    dr[i][1] -= x; cr[j][1] -= x; if (dr[i][1] < 0.005) i++; if (cr[j][1] < 0.005) j++;
  }
  return out;
}
/* who pays whom: each person pays back exactly the people who paid for them (no netting through others) */
function payBack(byHouse = S.byHouse) {
  const key = id => byHouse ? houseKey(id) : id; const m = {};
  const add = (from, to, v) => { const a = key(from), b = key(to); if (a === b || !v) return; const p = a < b ? a + '|' + b : b + '|' + a; m[p] = (m[p] || 0) + (a < b ? v : -v); };
  for (const e of D().expenses) for (const id in e.shares) add(id, e.paid_by, toBase(e.shares[id], e.currency));
  for (const s of D().settlements) add(s.from_member, s.to_member, -toBase(s.amount, s.currency));
  const out = [];
  for (const p in m) { const [a, b] = p.split('|'); const v = Math.round(m[p] * 1e6) / 1e6; if (v > 0.005) out.push({ from: a, to: b, amount: v }); else if (v < -0.005) out.push({ from: b, to: a, amount: -v }); }
  return out.sort((x, y) => y.amount - x.amount);
}
const labelOf = k => S.byHouse ? houseName(k) : nameOf(k);
/* who a group key pays to: settlements are recorded between people, so pick the first member of a household */
const personOf = k => k.startsWith('h:') ? (D().members.find(m => 'h:' + m.household === k) || {}).id : k;

/* ---------------- theme ---------------- */
function applyTheme() {
  $('meta[name=theme-color]').setAttribute('content', '#1e3a5f');
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  const ap = LS.get('appearance', 'auto'); if (ap === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = ap;
  document.title = D() ? trT(trip().name) : 'Family Trip';
}

/* ---------------- render ---------------- */
function tabs() {
  const list = [['home', 'Home']];
  if (can('view_plan') || can('view_places')) list.push(['plan', 'Plan']);
  if (can('view_ideas')) list.push(['ideas', 'Ideas']);
  if (can('view_money')) list.push(['money', 'Money']);
  list.push(['more', isAdmin() ? 'Organize' : 'Me']);
  return list;
}
function unseenAnnouncements() { const seen = LS.get('seenAnn', ''); return D().announcements.filter(a => a.created_at > seen && a.author !== me()); }

function render() {
  applyTheme();
  const app = $('#app');
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) { app.innerHTML = notConfigured(); return; }
  if (!S.token || !D()) { app.innerHTML = loginView(); if (!S.status) checkStatus(); return; }
  navFix();
  const route = curRoute(), R = routeInfo(route), org = isAdmin();
  S.tab = (route === 'home' || route === 'dash') ? 'home' : route.split(/[.:]/)[0];
  const enter = S.anim ? ' enter' : ''; S.anim = false;
  const unseen = unseenAnnouncements().length;
  const tl = navTabs(), deep = S.nav.length > 1;
  app.innerHTML = `
  <header class="top ${org ? 'org' : ''}"><div class="in">
    ${deep ? `<button class="icon-btn back" data-a="back" aria-label="${t('Back')}"><span class="flip">${ico('back', 20)}</span></button>` : `<div class="logo">${esc(trip().name.trim().charAt(0) || '✈')}</div>`}
    <div class="ttl"><div class="crumb">${esc(deep ? S.nav.slice(0, -1).map(r => routeInfo(r).title).join(' › ') : org ? t('Organizer') + ' · ' + trT(trip().name) : new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))}</div>
      <h1>${esc(R.title)}</h1></div>
    ${realAdmin() ? `<button class="icon-btn eye ${S.preview ? 'on' : ''}" data-a="preview" title="${t('See the app like a family member')}">👁️</button>` : ''}
    <button class="icon-btn" data-a="lang" title="${t('Language')}" style="font-weight:800">${S.lang === 'ar' ? 'EN' : 'ع'}</button>
    <button class="icon-btn" data-a="refresh" title="${t('Refresh')}">${ico('refresh')}</button>
  </div></header>
  ${S.preview ? `<div class="preview-bar"><span>👁️ ${S.preview === true ? t('You are seeing the app like a family member') : t('You are seeing the app as {a}', { a: esc(nameOf(S.preview)) })}</span><span class="row" style="gap:6px"><button class="btn sec sm" data-a="viewas">${t('Switch')}</button><button class="btn sm" data-a="preview">${t('Back to organizer')}</button></span></div>` : ''}
  <main class="wrap${enter} ${org ? 'org' : ''}" data-route="${esc(route)}">${R.render()}</main>
  <nav class="tabs ${org ? 'org' : ''}"><div class="in" style="--n:${tl.length}">
    ${tl.map(([k, ic, l]) => `<button class="${S.nav[0] === k ? 'on' : ''}" data-a="tab" data-k="${k}"><span class="ti">${ico(ic, 24)}</span><span>${t(l)}</span>${(k === 'news' || k === 'dash') && unseen && route !== 'news' ? '<i class="dot"></i>' : ''}</button>`).join('')}
  </div></nav>`;
  hydratePhotos(app);
  if (typeof planMount === 'function') planMount(route);
  celebrate();
  if ((route === 'news' || route === 'msgs.ann') && unseen) setTimeout(() => LS.set('seenAnn', D().announcements.reduce((m, a) => a.created_at > m ? a.created_at : m, LS.get('seenAnn', ''))), 4000);
}

function notConfigured() {
  return `<div class="login"><div class="box card"><h2>${t('App not connected yet')}</h2>
  <p class="muted">Open <b>config.js</b> and paste your Supabase project URL and anon key, then upload the site again. The setup guide (SETUP.md) has the steps.</p></div></div>`;
}
async function checkStatus() {
  try { S.status = await api('status'); S.mode = S.status.needs_setup ? 'setup' : 'login'; } catch (e) { S.status = { error: e.message }; render(); return; }
  try { const r = await rpcFn('roster'); S.roster = Array.isArray(r) && r.length ? r : null; } catch { S.roster = null; }
  render();
}
const ROSTER_COLORS = ['#0E4F55', '#14294A', '#B4532A', '#5856D6', '#2E7D5B', '#9A3B6B', '#8A6D1F', '#2F6FB2'];
function rosterAvatar(p, big) {
  const name = S.lang === 'ar' ? trName(p.name) : p.name;
  const n = [...String(p.id)].reduce((a, c) => a + c.charCodeAt(0), 0);
  const ph = p.photo && S.rphotos && S.rphotos[p.id];
  return `<span class="ravatar${big ? ' big' : ''}" data-rp="${p.photo ? esc(p.id) : ''}" style="background:${ROSTER_COLORS[n % ROSTER_COLORS.length]}${ph ? `;background-image:url('${ph}')` : ''}">${ph ? '' : esc((name.trim().charAt(0) || '?').toUpperCase())}</span>`;
}
function loadRosterPhotos() {
  S.rphotos = S.rphotos || {};
  (S.roster || []).filter(p => p.photo && !(p.id in S.rphotos)).forEach(p => {
    S.rphotos[p.id] = '';
    rpcFn('roster_photo', { p_member: p.id }).then(src => {
      if (typeof src !== 'string' || !src.startsWith('data:image/')) return;
      S.rphotos[p.id] = src;
      $$(`[data-rp="${p.id}"]`).forEach(el => { el.style.backgroundImage = `url('${src}')`; el.textContent = ''; });
    }).catch(() => {});
  });
}
function idLoginView() {
  const p = S.roster.find(x => x.id === S.pick);
  const top = `<div class="row" style="justify-content:center;margin-bottom:8px"><div class="logo" style="width:64px;height:64px;font-size:30px;border-radius:20px">✈</div></div>
    <h2 style="text-align:center;margin-top:8px">${esc(LS.get('tripName', 'Family Trip'))}</h2>`;
  const foot = `<p style="text-align:center"><button type="button" class="btn ghost" data-a="lang">${S.lang === 'ar' ? 'English' : 'العربية'}</button></p>`;
  if (p) return `<div class="login"><form class="box" data-form="idlogin">${top}
    <div class="card" style="text-align:center">
      ${rosterAvatar(p, true)}
      <h3 style="margin:10px 0 2px">${esc(S.lang === 'ar' ? trName(p.name) : p.name)}</h3>
      ${p.household ? `<div class="small muted">${esc(trT(p.household))}</div>` : ''}
      <label class="f" style="text-align:start;margin-top:16px"><span>${t('Your ID')}</span>
        <input class="i id-in" name="code" required inputmode="numeric" pattern="[0-9 ]*" maxlength="11" autocomplete="one-time-code" placeholder="90026 ····" dir="ltr" autofocus></label>
      <div class="small muted" style="text-align:start">${t('Your ID has 9 numbers and starts with 90026. Ask the trip organizer if you do not know it.')}</div>
      <button class="btn block" style="margin-top:16px">${t('Sign in')}</button>
      <button type="button" class="btn ghost block" style="margin-top:6px" data-a="unpick">${t('Not you? Choose another account')}</button>
    </div>${foot}</form></div>`;
  const last = LS.get('lastPick', '');
  const list = [...S.roster].sort((a, b) => (b.id === last) - (a.id === last));
  return `<div class="login"><div class="box">${top}
    <p class="muted" style="text-align:center">${t('Choose your account')}</p>
    <div class="card list roster">${list.map(x => `<button class="navrow" data-a="pick" data-k="${esc(x.id)}"><span class="lead">${rosterAvatar(x)}</span><span class="tx"><b>${esc(S.lang === 'ar' ? trName(x.name) : x.name)}</b>${x.household ? `<small>${esc(trT(x.household))}</small>` : ''}</span><span class="chev flip">${ico('chev', 18)}</span></button>`).join('')}</div>
    ${foot}</div></div>`;
}
function loginView() {
  const setup = S.mode === 'setup';
  if (!setup && S.roster && !S.pwLogin) { setTimeout(loadRosterPhotos, 0); return idLoginView(); }
  return `<div class="login"><form class="box" data-form="${setup ? 'setup' : 'login'}">
    <div class="row" style="justify-content:center;margin-bottom:8px"><div class="logo" style="width:64px;height:64px;font-size:30px;border-radius:20px">✈</div></div>
    <h2 style="text-align:center;margin-top:8px">${setup ? t('Create organizer account') : esc(LS.get('tripName', 'Family Trip'))}</h2>
    <p class="muted" style="text-align:center">${setup ? t('Welcome! Create the organizer account first. Only you will be able to add family members.') : t('Ask the trip organizer for your username and password.')}</p>
    <div class="card">
      ${setup ? `<label class="f"><span>${t('Your name')}</span><input class="i" name="name" required autocomplete="name"></label>` : ''}
      <label class="f"><span>${t('Username')}</span><input class="i" name="username" required autocapitalize="none" autocomplete="username" spellcheck="false"></label>
      <label class="f"><span>${t('Password')}</span><input class="i" name="password" type="password" required autocomplete="${setup ? 'new-password' : 'current-password'}" minlength="${setup ? 6 : 1}"></label>
      <button class="btn block" style="margin-top:16px">${setup ? t('Create organizer account') : t('Log in')}</button>
    </div>
    ${!setup && S.roster ? `<p style="text-align:center;margin:10px 0 0"><button type="button" class="btn ghost sm" data-a="pwlogin">${t('Choose your account')}</button></p>` : ''}
    <p style="text-align:center"><button type="button" class="btn ghost" data-a="lang">${S.lang === 'ar' ? 'English' : 'العربية'}</button></p>
    ${S.status?.error ? `<p class="bad small" style="text-align:center">${esc(S.status.error)}</p>` : ''}
  </form></div>`;
}

Object.assign(AR, {"Photos": "الصور", "Organize": "التنظيم", "Me": "حسابي", "Got it": "فهمت", "This is your trip home. The day brief, your to-dos, your groups and news from the organizer all show up here.": "هذه صفحة الرحلة الرئيسية. ملخص اليوم ومهامك ومجموعاتك وأخبار المنظم تظهر هنا.", "The day-by-day schedule. Each day has a brief: when and where we meet, what to wear and what to bring.": "برنامج الرحلة يوماً بيوم. لكل يوم ملخص: متى وأين نتجمع، ماذا نلبس وماذا نحضر.", "Tap ✏️ on a day to write its brief, then \"Add activity\" to add times. Everyone sees it right away.": "اضغط ✏️ على اليوم لكتابة الملخص، ثم \"إضافة نشاط\" لإضافة الأوقات. الجميع يراه فوراً.", "Every place we will visit, with address, hours, prices and tips. Tap a place to see everything.": "كل الأماكن التي سنزورها مع العنوان والمواعيد والأسعار والنصائح. اضغط على المكان لرؤية كل شيء.", "Who rides in which car, who sleeps in which room, and who joins which activity. Look for your name.": "من يركب في أي سيارة، ومن ينام في أي غرفة، ومن يشارك في أي نشاط. ابحث عن اسمك.", "Things to get done before and during the trip. Flip the switch when you finish one.": "أشياء يجب إنجازها قبل الرحلة وخلالها. فعّل المفتاح عندما تنهي واحدة.", "Share your trip photos with the whole family. Tap a photo to see it big.": "شارك صور الرحلة مع كل العائلة. اضغط على الصورة لتكبيرها.", "Want to go somewhere? Suggest it here. Tap ❤️ on the ideas you love so the organizer sees what is popular.": "تريد الذهاب لمكان؟ اقترحه هنا. اضغط ❤️ على الأفكار التي تحبها ليعرف المنظم ما يحبه الجميع.", "Every bill, who paid and what each person owes. \"Settle up\" shows the easiest way to pay each other back.": "كل فاتورة، من دفع، وكم على كل شخص. \"التسوية\" تعرض أسهل طريقة لتسديد المبالغ.", "Your profile, photo, password and language.": "ملفك الشخصي وصورتك وكلمة المرور واللغة.", "Everything you control as the organizer is here. Follow the steps at the top, then use the big buttons below.": "كل ما تتحكم به كمنظم موجود هنا. اتبع الخطوات في الأعلى ثم استخدم الأزرار الكبيرة بالأسفل.", "Good morning": "صباح الخير", "Good afternoon": "مساء الخير", "Good evening": "مساء الخير", "Start here": "ابدأ من هنا", "All set! Your trip is ready 🎉": "كل شيء جاهز! رحلتك جاهزة 🎉", "{a} of {b} done. Tap a step to do it.": "تم {a} من {b}. اضغط على خطوة لتنفيذها.", "Hide": "إخفاء", "Next": "التالي", "Name the trip, set the dates and colours": "سمِّ الرحلة وحدد التواريخ والألوان", "Add your family members": "أضف أفراد العائلة", "Plan the days": "خطط الأيام", "Add the places you will visit": "أضف الأماكن التي ستزورونها", "Split people into cars and rooms": "وزّع الناس على السيارات والغرف", "Add trip info (flights, hotels, phone numbers)": "أضف معلومات الرحلة (الطيران، الفنادق، الأرقام)", "Send your first announcement": "أرسل أول إعلان", "Tell the family what is coming up. You choose who sees each one.": "أخبر العائلة بما هو قادم. أنت تختار من يرى كل إعلان.", "News from the organizer will show up here.": "أخبار المنظم ستظهر هنا.", "Days": "الأيام", "Groups": "المجموعات", "To-dos": "المهام", "Make groups for each car ride, hotel rooms or an activity. Everyone will see which group they are in.": "اعمل مجموعات لكل مشوار سيارة أو غرف الفندق أو نشاط. كل شخص سيرى مجموعته.", "Make the first groups": "اعمل أول مجموعات", "For example: renew passports, bring sunscreen, pay the hotel deposit.": "مثلاً: تجديد الجوازات، إحضار واقي الشمس، دفع عربون الفندق.", "Add the first to-do": "أضف أول مهمة", "No places yet.": "لا توجد أماكن بعد.", "Add the hotels, beaches and sights you will visit, with address, hours, prices and tips.": "أضف الفنادق والشواطئ والمعالم مع العنوان والمواعيد والأسعار والنصائح.", "Add the first place": "أضف أول مكان", "Snap the fun moments and share them with the whole family.": "صوّر اللحظات الحلوة وشاركها مع العائلة.", "Tell us a place you would love to visit and why.": "أخبرنا عن مكان تحب زيارته ولماذا.", "Organize the trip": "نظّم الرحلة", "People": "الأشخاص", "Add a family member": "أضف فرداً من العائلة", "Co-organizers": "المنظمون المشاركون", "organizers": "منظمين", "Cars, rooms & groups": "السيارات والغرف والمجموعات", "groupings": "توزيعات", "to-dos": "مهام", "Days & activities": "الأيام والأنشطة", "activities": "أنشطة", "places": "أماكن", "Trip info": "معلومات الرحلة", "cards": "بطاقات", "photos": "صور", "Talk to the family": "تواصل مع العائلة", "sent": "مرسلة", "Ideas inbox": "صندوق الاقتراحات", "waiting for you": "بانتظارك", "Add a bill": "أضف فاتورة", "bills": "فواتير", "Trip": "الرحلة", "Name, dates, colours, cover": "الاسم والتواريخ والألوان والغلاف", "My account": "حسابي", "Co-organizers have the same powers as you: they can add members, edit the plan, places, groups, bills and announcements. Switch someone on to make them a co-organizer.": "المنظم المشارك له نفس صلاحياتك: يضيف أعضاء ويعدل البرنامج والأماكن والمجموعات والفواتير والإعلانات. فعّل المفتاح لتجعل شخصاً منظماً مشاركاً.", "Organizer": "منظم", "You": "أنت", "Co-organizer added": "تمت إضافة منظم مشارك", "Tips on each screen": "نصائح في كل صفحة", "Show tips again": "أظهر النصائح مجدداً", "Tips are back on every screen": "عادت النصائح لكل الصفحات", "You can find the steps in the Organize tab": "تجد الخطوات في تبويب التنظيم", "Role": "الدور", "Family member": "فرد من العائلة", "Sees what you allow below": "يرى ما تسمح به بالأسفل", "Co-organizer": "منظم مشارك", "Same powers as you": "نفس صلاحياتك", "Co-organizers can do everything you can, except remove you.": "المنظم المشارك يستطيع فعل كل ما تفعله، إلا حذفك."});
/* ----- translation (organizer writes in English, anyone can read it in Arabic) ----- */
const TR = LS.get('tr', {}); const TRQ = {};
function hashS(x) { let h = 0; for (const c of x) h = (h * 31 + c.codePointAt(0)) | 0; return 'h' + (h >>> 0).toString(36) + x.length; }
// Auto translation: anything people write is shown in the reader's language (Arabic or English).
// Uses the free Google endpoint (MyMemory as backup); results are cached on the phone.
// "Show original" on a card switches that card back. Can be turned off in My profile.
S.autoTr = LS.get('autoTr', true); S.trOff = new Set();
const TRP = {}; let trTimer = null, trBusy = false;
function needsTr(x) { const s = String(x); if ((s.match(/[A-Za-z؀-ۿ]/g) || []).length < 2) return false; if (/^\s*https?:\/\/\S+\s*$/.test(s)) return false; return isArabic(s) !== (S.lang === 'ar'); }
/* hand-checked Arabic for names, places and common trip words, used before machine translation */
const NAMES_AR = { moayyad: 'مؤيد', muayyad: 'مؤيد', manal: 'منال', waddah: 'وضّاح', mahmoud: 'محمود', mahmud: 'محمود', razan: 'رزان', shahd: 'شهد', hashim: 'هاشم', hashem: 'هاشم',
  mohammed: 'محمد', mohammad: 'محمد', muhammad: 'محمد', furat: 'فرات', ghassan: 'غسان', gassan: 'غسان', ahmad: 'أحمد', ahmed: 'أحمد', jabari: 'الجعبري', ali: 'علي', omar: 'عمر', sara: 'سارة', sarah: 'سارة', lina: 'لينا', yousef: 'يوسف', khaled: 'خالد', abu: 'أبو', um: 'أم', umm: 'أم' };
const GLOSS_AR = { 'egypt': 'مصر', 'family trip': 'رحلة العائلة', 'cairo': 'القاهرة', 'hurghada': 'الغردقة', 'giza': 'الجيزة', 'el gouna': 'الجونة', 'downtown cairo': 'وسط القاهرة', 'giza pyramids': 'أهرامات الجيزة', 'the pyramids': 'الأهرامات', 'pyramids': 'الأهرامات', 'pyramids day': 'يوم الأهرامات',
  'grand egyptian museum': 'المتحف المصري الكبير', 'gem': 'المتحف المصري الكبير', 'egyptian museum': 'المتحف المصري', 'khan el-khalili': 'خان الخليلي', 'khan el-khalili bazaar': 'سوق خان الخليلي', 'al-azhar park': 'حديقة الأزهر', 'azhar park': 'حديقة الأزهر',
  'tahrir square': 'ميدان التحرير', 'tahrir': 'التحرير', 'talaat harb': 'طلعت حرب', 'zamalek': 'الزمالك', 'abou tarek': 'كشري أبو طارق', 'abu tarek': 'كشري أبو طارق', 'koshary': 'كشري', 'koshari': 'كشري', 'felucca': 'فلوكة', 'nile': 'النيل', 'the nile': 'النيل',
  'abu tig marina': 'مارينا أبو تيج', 'hurghada marina': 'مارينا الغردقة', 'red sea': 'البحر الأحمر', 'the red sea': 'البحر الأحمر', 'dolphin house': 'بيت الدلافين', 'soma bay': 'سوما باي', 'makadi bay': 'مكادي باي', 'sahl hasheesh': 'سهل حشيش', 'giftun island': 'جزيرة الجفتون',
  'fairmont nile city': 'فيرمونت نايل سيتي', 'airport': 'المطار', 'cairo airport': 'مطار القاهرة', 'hurghada airport': 'مطار الغردقة', 'amman': 'عمّان', 'hotel lobby': 'لوبي الفندق', 'lobby': 'اللوبي', 'beach': 'الشاطئ', 'pool': 'المسبح', 'water park': 'الملاهي المائية', 'aqua park': 'الملاهي المائية',
  'boat trip': 'رحلة بالقارب', 'snorkeling': 'الغطس السطحي', 'camel ride': 'ركوب الجمل', 'free day': 'يوم حر', 'check in': 'تسجيل الدخول للفندق', 'check out': 'تسجيل الخروج من الفندق', 'arrive in cairo': 'الوصول إلى القاهرة', 'breakfast': 'الفطور', 'lunch': 'الغداء', 'dinner': 'العشاء',
  'stay': 'الإقامة', 'activities': 'الأنشطة', 'cairo rooms': 'غرف القاهرة', 'hurghada rooms': 'غرف الغردقة' };
const GLOSS_RE = [[/^egypt\s*(\d{4})$/i, 'مصر $1'], [/^egypt\s+trip\s*(\d{4})?$/i, 'رحلة مصر $1'], [/^room\s*(\d+)$/i, 'غرفة $1'], [/^car\s*(\d+)$/i, 'سيارة $1'], [/^bus\s*(\d+)$/i, 'باص $1'], [/^group\s*(\d+)$/i, 'مجموعة $1'], [/^day\s*(\d+)$/i, 'اليوم $1'], [/^option\s*(\d+)$/i, 'الخيار $1']];
const GLOSS_EN = Object.fromEntries(Object.entries(GLOSS_AR).map(([k, v]) => [v, k.replace(/\b\w/g, c => c.toUpperCase())]));
function glossAr(x) {
  const k = String(x).trim().toLowerCase().replace(/[!.]+$/, ''); if (GLOSS_AR[k]) return GLOSS_AR[k] + (/!$/.test(String(x).trim()) ? '!' : '');
  for (const [re, r] of GLOSS_RE) if (re.test(k)) return k.replace(re, r);
  const fam = k.match(/^(.+?)\s+family$/); if (fam) { const n = nameAr(fam[1]); if (n) return 'عائلة ' + n; }
  return null;
}
function nameAr(n) { const parts = String(n).trim().split(/\s+/); const out = parts.map(w => NAMES_AR[w.toLowerCase().replace(/^al-/, '')]); return out.every(Boolean) ? out.join(' ') : null; }
function trName(n) { if (S.lang !== 'ar' || !S.autoTr || isArabic(n)) return n; return nameAr(n) || trT(n); }
function trT(x) {
  if (!x) return x;
  const k0 = hashS(x); if (S.autoTr && !S.trOff.has(k0)) { if (S.lang === 'ar' && !isArabic(String(x))) { const g = glossAr(x); if (g) return g; } else if (S.lang !== 'ar' && GLOSS_EN[String(x).trim()]) return GLOSS_EN[String(x).trim()]; }
  const k = hashS(x);
  if (S.trOn.has(k) && TR[k]) return TR[k];
  if (!S.autoTr || S.trOff.has(k) || !needsTr(x)) return x;
  if (TR[k]) return TR[k];
  if (!TRP[k]) { TRP[k] = String(x); clearTimeout(trTimer); trTimer = setTimeout(trRun, 60); }
  return x;
}
async function trRun() {
  if (trBusy) return; trBusy = true; let got = 0;
  try {
    while (Object.keys(TRP).length) {
      const batch = Object.entries(TRP).slice(0, 6);
      await Promise.all(batch.map(async ([k, x]) => { try { const r = await translateText(x, isArabic(x) ? 'en' : 'ar'); if (r) { TR[k] = r; got++; } } catch {} delete TRP[k]; }));
    }
    if (got) LS.set('tr', TR);
  } finally { trBusy = false; }
  if (got) trPaint();
}
function trPaint() {
  const a = document.activeElement;
  if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { clearTimeout(trTimer); trTimer = setTimeout(trPaint, 1500); return; }
  const y = window.scrollY; render(); rerenderSheet(); window.scrollTo(0, y);
}
function trBtn(...texts) {
  const list = texts.filter(x => x && String(x).trim()); if (!list.length) return '';
  const g = hashS(list.join('\u0001')); TRQ[g] = list;
  if (S.autoTr) {
    const ks = list.filter(needsTr).map(hashS).filter(k => TR[k]);
    if (!ks.length) return '';
    const off = ks.every(k => S.trOff.has(k));
    return `<button class="trbtn" data-a="troff" data-k="${g}">🌐 ${off ? t('Show translation') : t('Show original')}</button>`;
  }
  const on = S.trOn.has(g);
  return `<button class="trbtn" data-a="translate" data-k="${g}">🌐 ${on ? t('Show original') : t('Translate')}</button>`;
}
const isArabic = x => (x.match(/[\u0600-\u06FF]/g) || []).length > (x.match(/[A-Za-z]/g) || []).length;
async function translateText(x, to) {
  try {
    const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + to + '&dt=t&q=' + encodeURIComponent(x));
    if (!r.ok) throw 0; const j = await r.json(); return j[0].map(y => y[0]).join('');
  } catch {
    const r = await fetch('https://api.mymemory.translated.net/get?langpair=' + (to === 'ar' ? 'en|ar' : 'ar|en') + '&q=' + encodeURIComponent(x.slice(0, 480)));
    const j = await r.json(); return j.responseData.translatedText;
  }
}

Object.assign(AR, {"Show original": "عرض النص الأصلي", "Translate": "ترجمة", "Family trip to Cairo and Hurghada": "رحلة العائلة إلى القاهرة والغردقة", "Sections": "الأقسام", "Manage": "الإدارة", "Show translation": "عرض الترجمة", "Auto translate": "الترجمة التلقائية", "Show what others write in your language": "اعرض ما يكتبه الآخرون بلغتك", "On": "تشغيل", "Off": "إيقاف", "Translating…": "جارٍ الترجمة…", "Translation is not available right now": "الترجمة غير متاحة الآن", "Nothing here yet": "لا يوجد شيء بعد", "Add what the family needs to know before coming: internet and SIM cards, money and cash, visa and passports, weather and clothes, power plugs, emergency numbers.": "أضف ما تحتاج العائلة معرفته قبل السفر: الإنترنت وشرائح الاتصال، المال والكاش، التأشيرة والجوازات، الطقس والملابس، القوابس الكهربائية، أرقام الطوارئ.", "Add the first card": "أضف أول بطاقة", "Before you travel & trip info": "قبل السفر ومعلومات الرحلة", "Before you travel": "قبل السفر", "Write \"Before you travel\" (internet, money, visa…)": "اكتب \"قبل السفر\" (الإنترنت، المال، التأشيرة…)"});
Object.assign(AR, {"📊 Overview": "📊 نظرة عامة", "🧾 Bills": "🧾 الفواتير", "⚖️ Balances": "⚖️ الأرصدة", "🤝 Settle up": "🤝 التسوية", "Search bills…": "ابحث في الفواتير…", "Add every bill: who paid, how they paid, and who it was for. The app works out who owes whom.": "أضف كل فاتورة: من دفع، وكيف دفع، ولمن كانت. التطبيق يحسب من يدين لمن.", "Green = gets money back. Red = still has to pay. Tap a person to see their full statement.": "الأخضر = له مال. الأحمر = عليه أن يدفع. اضغط على الشخص لرؤية كشف حسابه.", "Send a reminder": "أرسل تذكيراً", "Copy all": "نسخ الكل", "The fewest payments that settle everyone. Tap ✓ when a payment is made, or 🔔 to send a reminder.": "أقل عدد من الدفعات لتسوية الجميع. اضغط ✓ عند الدفع، أو 🔔 لإرسال تذكير.", "Trip total": "مجموع الرحلة", "Per person": "للشخص", "Bills": "فواتير", "Spent today": "مصروف اليوم", "Budget": "الميزانية", "Set a budget": "حدد ميزانية", "of": "من", "Over budget by {a}": "تجاوزنا الميزانية بـ {a}", "{a} left": "متبقٍ {a}", "Set a total budget (and per category if you like) to see how much is left at a glance.": "حدد ميزانية إجمالية (ولكل فئة إن أردت) لترى المتبقي بلمحة.", "No budget set yet.": "لم تُحدد ميزانية بعد.", "Where the money goes": "أين تذهب الأموال", "Spending by day": "المصروف حسب اليوم", "Before": "قبل", "After": "بعد", "Who paid so far": "من دفع حتى الآن", "Trip budget": "ميزانية الرحلة", "Total budget": "الميزانية الإجمالية", "Per category (optional)": "لكل فئة (اختياري)", "Hi {a}, a friendly reminder from the {trip} app: please pay {b} {c}. Thank you!": "مرحباً {a}، تذكير لطيف من تطبيق {trip}: الرجاء دفع {c} لـ {b}. شكراً!", "Copied. Paste it in WhatsApp.": "تم النسخ. الصقه في واتساب.", "Food": "طعام", "Transport": "مواصلات", "Tickets": "تذاكر", "Hotel": "فندق", "Flights": "طيران", "Shopping": "تسوق", "Other": "أخرى"});
Object.assign(AR, {"You are seeing the app like a family member": "أنت ترى التطبيق كفرد من العائلة", "Back to organizer": "العودة للمنظم", "This is what your family sees": "هذا ما تراه عائلتك", "See the app like a family member": "شاهد التطبيق كفرد من العائلة", "Check exactly what your family sees, then come back.": "تحقق مما تراه عائلتك بالضبط ثم ارجع.", "See it as family": "شاهده كالعائلة", "Preview the member view": "معاينة واجهة الأعضاء", "You will get money back": "سيُعاد لك مال", "You need to pay": "عليك أن تدفع", "You are all settled 🎉": "حسابك مسوّى 🎉", "Your share": "حصتك", "You paid": "دفعت", "My full statement": "كشف حسابي الكامل", "What to do": "ماذا تفعل", "Pay": "ادفع لـ", "pays you": "يدفع لك", "Your bills": "فواتيرك", "No bills yet.": "لا توجد فواتير بعد.", "When the organizer adds a bill you are part of, it shows up here with your share.": "عندما يضيف المنظم فاتورة تخصك ستظهر هنا مع حصتك.", "Your share of every bill and who you need to pay. Tap a bill to see the details.": "حصتك من كل فاتورة ولمن تدفع. اضغط على الفاتورة لرؤية التفاصيل."});
Object.assign(AR, {"Four quick questions. It takes less than a minute.": "أربعة أسئلة سريعة. أقل من دقيقة.", "Where do you want to go?": "إلى أين تريد الذهاب؟", "e.g. The kids would love to see the dolphins": "مثلاً: الأطفال سيحبون رؤية الدلافين", "Alone or with a group?": "وحدك أم مع مجموعة؟", "Send my idea": "أرسل اقتراحي", "Sent to the organizer": "تم الإرسال للمنظم", "Idea shared! The family can now like it": "تمت مشاركة الاقتراح! يمكن للعائلة الإعجاب به", "Have an idea? Suggest a place": "عندك فكرة؟ اقترح مكاناً", "Tell us where you want to go. The family can like it.": "أخبرنا أين تريد الذهاب. العائلة تستطيع الإعجاب به.", "Suggest": "اقترح"});
Object.assign(AR, {"Add a vote": "أضف تصويتاً", "Everyone picks one option. They can change it any time. You see who chose what.": "كل شخص يختار خياراً واحداً ويمكنه تغييره في أي وقت. وأنت ترى من اختار ماذا.", "Option": "خيار", "Add option": "أضف خياراً", "Changing the options keeps the votes by number.": "تغيير الخيارات يحتفظ بالأصوات حسب الرقم.", "A vote needs at least 2 options": "التصويت يحتاج خيارين على الأقل", "Tap your choice": "اضغط على اختيارك", "Your vote is saved. Tap another to change it.": "تم حفظ صوتك. اضغط على خيار آخر لتغييره.", "voted": "صوّتوا", "Not voted yet": "لم يصوّت بعد"});
Object.assign(AR, {"Price (optional), e.g. about $3,000": "السعر (اختياري)، مثلاً حوالي 3,000$", "Add photos": "أضف صوراً", "Remove this vote? The options and photos will be removed when you save.": "حذف هذا التصويت؟ ستُحذف الخيارات والصور عند الحفظ."});
/* ----- guidance & joy ----- */
const HINTS = {
  home: 'This is your trip home. The day brief, your to-dos, your groups and news from the organizer all show up here.',
  'plan-days': 'The day-by-day schedule. Each day has a brief: when and where we meet, what to wear and what to bring.',
  'plan-days-org': 'Tap ✏️ on a day to write its brief, then "Add activity" to add times. Everyone sees it right away.',
  'plan-places': 'Every place we will visit, with address, hours, prices and tips. Tap a place to see everything.',
  'plan-groups': 'Who rides in which car, who sleeps in which room, and who joins which activity. Look for your name.',
  'plan-todo': 'Things to get done before and during the trip. Flip the switch when you finish one.',
  photos: 'Share your trip photos with the whole family. Tap a photo to see it big.',
  ideas: 'Want to go somewhere? Suggest it here. Tap ❤️ on the ideas you love so the organizer sees what is popular.',
  'money-member': 'Your share of every bill and who you need to pay. Tap a bill to see the details.',
  money: 'Every bill, who paid and what each person owes. "Settle up" shows the easiest way to pay each other back.',
  more: 'Your profile, photo, password and language.',
  'more-org': 'Everything you control as the organizer is here. Follow the steps at the top, then use the big buttons below.'
};
function tabHint() {
  let k = S.tab;
  if (k === 'plan') k = 'plan-' + planSeg();
  if (isAdmin() && HINTS[k + '-org']) k += '-org';
  if (k === 'money' && !isAdmin() && !can('add_expense')) k = 'money-member';
  if (!HINTS[k] || LS.get('hints', {})[k]) return '';
  return `<div class="hint"><span class="he">💡</span><div class="grow small">${t(HINTS[k])}</div><button class="btn ghost sm" data-a="hint" data-k="${k}">${t('Got it')}</button></div>`;
}
const emptyState = (e, title, sub = '', btn = '') => `<div class="empty card"><div class="e bob">${e}</div><b>${title}</b>${sub ? `<p class="small muted" style="margin:6px auto 12px;max-width:340px">${sub}</p>` : ''}${btn}</div>`;
function confetti(n = 90) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  const em = ['🎉', '🌴', '☀️', '🐪', '⭐', '💛', '🏝️', '🐬'], cols = ['#f59e0b', '#0ea5e9', '#ef4444', '#22c55e', '#a855f7', '#eab308', '#ec4899'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    if (i % 5 === 0) { s.textContent = em[i % em.length]; s.className = 'em'; } else s.style.background = cols[i % cols.length];
    s.style.left = Math.random() * 100 + 'vw'; s.style.animationDelay = Math.random() * .5 + 's'; s.style.animationDuration = 1.8 + Math.random() * 1.6 + 's';
    s.style.setProperty('--x', (Math.random() * 200 - 100) + 'px'); s.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
    box.appendChild(s);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 4200);
}
function celebrate() {
  // once a day near the trip, and once when the organizer finishes the setup steps
  const p = tripPhase(), key = today();
  if (S.tab === 'home' && ((p.phase === 'before' && [100, 60, 30, 14, 7, 3, 2, 1].includes(p.days)) || p.phase === 'during') && LS.get('party', '') !== key) { LS.set('party', key); setTimeout(() => confetti(), 400); }
  if (isAdmin()) { const st = setupSteps(); if (st.every(x => x[4]) && !LS.get('setupParty', false)) { LS.set('setupParty', true); setTimeout(() => { confetti(140); toast(t('All set! Your trip is ready 🎉')); }, 400); } }
}
function greet() { const h = new Date().getHours(); return h < 12 ? t('Good morning') : h < 18 ? t('Good afternoon') : t('Good evening'); }
function setupSteps() {
  const d = D();
  return [
    ['🎨', 'Name the trip, set the dates and colours', 'tripsettings', '', !!(d.settings?.trip?.name && d.settings.trip.name !== 'Family Trip')],
    ['👨‍👩‍👧', 'Add your family members', 'member', '', d.members.length > 1],
    ['🗓️', 'Plan the days', 'planseg', 'days', d.days.length > 0 || d.itinerary.length > 0],
    ['📍', 'Add the places you will visit', 'planseg', 'places', d.places.length > 0],
    ['🚐', 'Split people into cars and rooms', 'planseg', 'groups', d.arrangements.length > 0],
    ['🧳', 'Write "Before you travel" (internet, money, visa…)', 'editinfo', '', d.info.length > 0],
    ['📣', 'Send your first announcement', 'announce', '', d.announcements.length > 0]
  ];
}
function startHere(full) {
  if (!isAdmin()) return '';
  const st = setupSteps(); const done = st.filter(x => x[4]).length; const all = done === st.length;
  if (!full && (all || LS.get('hideStart', false))) return '';
  const next = st.find(x => !x[4]);
  return `<div class="card start">
    <div class="row between"><div><b style="font-size:18px">🚀 ${t('Start here')}</b><div class="small muted">${all ? t('All set! Your trip is ready 🎉') : t('{a} of {b} done. Tap a step to do it.', { a: done, b: st.length })}</div></div>
    ${!full ? `<button class="btn ghost sm" data-a="hidestart">${t('Hide')}</button>` : ''}</div>
    <div class="progress"><i style="width:${Math.round(done / st.length * 100)}%"></i></div>
    ${st.map(x => `<div class="step tap ${x[4] ? 'ok' : ''} ${x === next ? 'next' : ''}" data-a="${x[2]}" ${x[3] ? `data-k="${x[3]}"` : ''}><span class="se">${x[4] ? '✅' : x[0]}</span><span class="grow">${t(x[1])}</span>${x === next ? `<span class="badge brand">${t('Next')}</span>` : x[4] ? '' : '<span class="muted">›</span>'}</div>`).join('')}
  </div>`;
}
const EGYPT = `<svg class="scene" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e6ba8"/><stop offset=".75" stop-color="#5ec8e5"/><stop offset="1" stop-color="#a7e8f0"/></linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#0e6ba8"/></linearGradient></defs>
  <rect width="400" height="200" fill="url(#sky)"/>
  <circle cx="300" cy="54" r="36" fill="#fff3c4" opacity=".3"/><circle class="sun" cx="300" cy="54" r="22" fill="#ffe08a"/>
  <g class="cloud" fill="#fff" opacity=".9"><ellipse cx="80" cy="40" rx="26" ry="9"/><ellipse cx="98" cy="34" rx="16" ry="9"/></g>
  <path d="M0 120Q50 113 100 120T200 120T300 120T400 120V200H0Z" fill="url(#sea)"/>
  <path class="wave" d="M0 136Q25 129 50 136T100 136T150 136T200 136T250 136T300 136T350 136T400 136T450 136V200H0Z" fill="#2dd4bf" opacity=".45"/>
  <g class="boat" transform="translate(200 96)"><path d="M0 22h40l-6 8H6z" fill="#fff"/><path d="M20 0v22M20 2l14 18H20z" stroke="#fff" stroke-width="2" fill="#ff8a65"/></g>
  <path d="M0 168Q100 150 200 160T400 156V200H0Z" fill="#f7e3b5"/>
  <path d="M0 176Q100 162 200 170T400 166" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>
  <g transform="translate(352 104) scale(1)"><path d="M6 60C9 40 9 22 3 4" stroke="#7c4a1e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M3 4C-14-3-26 5-30 13M3 4C18-6 30-1 35 7M3 4C-6-10-3-19 2-24M3 4C13-8 23-10 30-7M3 4C-8 4-14 14-14 22" stroke="#22a04b" stroke-width="6" fill="none" stroke-linecap="round"/></g><g transform="translate(392 118) scale(0.8)"><path d="M6 60C9 40 9 22 3 4" stroke="#7c4a1e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M3 4C-14-3-26 5-30 13M3 4C18-6 30-1 35 7M3 4C-6-10-3-19 2-24M3 4C13-8 23-10 30-7M3 4C-8 4-14 14-14 22" stroke="#22a04b" stroke-width="6" fill="none" stroke-linecap="round"/></g>
</svg>`;

function annSection() {
  const anns = D().announcements, seen = LS.get('seenAnn', '');
  return `<div class="row between"><h2>📣 ${t('Announcements')}</h2>${can('announce') ? `<button class="btn sm" data-a="announce">${ico('plus', 16)} ${t('New announcement')}</button>` : ''}</div>
  ${anns.length ? anns.map(a => `<div class="card">
      <div class="row between"><h3>${a.pinned ? '📌 ' : ''}${esc(trT(a.title))}</h3>${a.created_at > seen && a.author !== me() ? `<span class="badge new">${t('NEW')}</span>` : ''}</div>
      ${a.body ? `<div class="pre" style="margin-top:4px">${linkify(trT(a.body))}</div>` : ''}${trBtn(a.title, a.body)}
      <div class="row between" style="margin-top:8px"><span class="small muted">${esc(nameOf(a.author))} · ${ago(a.created_at)}${(a.audience || []).length ? ` · 👁️ ${(a.audience || []).length} ${t('people')}` : ''}</span>
      ${can('announce') ? `<button class="btn ghost sm" data-a="announce" data-k="${a.id}">${t('Edit')}</button>` : ''}</div>
      ${pollBlock(a)}${annReactions(a)}</div>`).join('')
    : emptyState('📣', t('No announcements yet.'), can('announce') ? t('Tell the family what is coming up. You choose who sees each one.') : t('News from the organizer will show up here.'), can('announce') ? `<button class="btn" data-a="announce">${ico('plus', 16)} ${t('New announcement')}</button>` : '')}`;
}
/* ----- Home ----- */
function tripPhase() {
  const td = today(), s = trip().start, e = trip().end;
  if (td < s) return { phase: 'before', days: Math.round((pd(s) - pd(td)) / 864e5) };
  if (td > e) return { phase: 'after' };
  return { phase: 'during', n: tripDays().indexOf(td) + 1, of: tripDays().length };
}
function briefCard(day, label) {
  const d = D().days.find(x => x.day === day) || { day };
  const items = D().itinerary.filter(i => i.day === day);
  const n = tripDays().indexOf(day) + 1;
  return `<div class="card brief tap" data-a="goday" data-k="${day}">
    <div class="row between"><span class="badge brand">${esc(label)}</span><span class="muted small">${t('Day')} ${n} · ${fmtDay(day)}</span></div>
    ${d.cover ? `<div class="day-cover" style="margin-top:10px">${pimg(d.cover)}</div>` : ''}
    <h3 style="margin-top:8px;font-size:18px">${esc(trT(d.title || items[0]?.title || ''))}</h3>
    ${d.brief ? `<div class="pre">${linkify(trT(d.brief))}</div>` : ''}
    <div class="grid">
      ${d.meet_time || d.meet_place ? `<div><div class="k">${t('Meet at')}</div><b>${esc(d.meet_time)}</b> ${esc(trT(d.meet_place))}</div>` : ''}
      ${d.wear ? `<div><div class="k">${t('Wear')}</div>${esc(trT(d.wear))}</div>` : ''}
      ${d.bring ? `<div style="grid-column:1/-1"><div class="k">${t('Bring')}</div>${esc(trT(d.bring))}</div>` : ''}
    </div>
    ${items.length ? `<div class="timeline">${items.map(i => `<div class="tl" style="padding-bottom:4px"><span class="time">${esc(i.time)}</span> ${esc(trT(i.title))}</div>`).join('')}</div>` : ''}
  </div>`;
}
function homeView() {
  const p = tripPhase(), th = theme(), td = today();
  LS.set('tripName', trip().name);
  let big = '', sub = '';
  if (p.phase === 'before') { big = p.days; sub = t('days to go'); }
  else if (p.phase === 'during') { big = '🌴'; sub = t('Day {a} of {b}', { a: p.n, b: p.of }); }
  else { big = '❤️'; sub = t('The trip is over. What a trip!'); }
  let briefs = '';
  if (can('view_plan')) {
    if (p.phase === 'before') briefs = briefCard(trip().start, t('First day brief'));
    if (p.phase === 'during') {
      briefs = briefCard(td, t("Today's brief"));
      const tm = new Date(); tm.setDate(tm.getDate() + 1);
      if (new Date().getHours() >= 16 && iso(tm) <= trip().end) briefs = briefCard(iso(tm), t("Tomorrow's brief")) + briefs;
    }
  }
  const seen = LS.get('seenAnn', '');
  const anns = D().announcements;
  let bal = '';
  if (can('view_money')) {
    const b = balances()[me()]; const n = b ? fromBase(b.net) : 0;
    bal = `<div class="card tap balcard ${n > 0.01 ? 'pos' : n < -0.01 ? 'neg' : ''}" data-a="tab" data-k="money"><div class="muted small">💳 ${t('Your balance')}</div>
      <div class="money-big ${n > 0.01 ? 'good' : n < -0.01 ? 'bad' : ''}">${money(Math.abs(n))}</div>
      <div class="small muted">${n > 0.01 ? t('You are owed') : n < -0.01 ? t('You owe') : t('All settled')}</div></div>`;
  }
  return `
  <div class="greet2"><div class="grow"><div class="gd">${esc(new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))}</div>
    <div class="gn">${greet()}${S.lang === 'ar' ? '،' : ','} ${esc(nameOf(D().me.id).split(' ')[0])} 👋</div></div><button class="gav" data-a="tab" data-k="more" aria-label="${t('Me')}">${avatar(me(), 'lg')}</button></div>
  ${startHere(false)}
  <div class="ticket tap ${th.cover ? 'has-cover' : ''}" data-a="party">${th.cover ? pimg(th.cover) + '<div class="tshade"></div>' : ''}
    <div class="tk-top">
      <div><div class="tk-label">${t('Family trip')}</div><div class="tk-name">${esc(trT(trip().name))}</div></div>
      <div class="tk-status">${p.phase === 'before' ? t('Upcoming') : p.phase === 'during' ? t('Now') : t('Done')}</div>
    </div>
    <div class="tk-mid">${p.phase === 'before' && p.days <= 60
      ? `<div class="tk-label">${t('Until the trip')}</div><div class="cdwrap" data-cd="${esc(trip().start)}">${countdownHtml(trip().start)}</div>`
      : `<div class="tk-big">${esc(big)}</div><div class="tk-sub">${esc(sub)}</div>`}</div>
    <div class="tk-perf" aria-hidden="true"></div>
    <div class="tk-bot">
      <div><div class="tk-label">${t('Start date')}</div><b>${fmtDay(trip().start, { weekday: 'short', day: 'numeric', month: 'short' })}</b></div>
      <div class="tk-line" aria-hidden="true">${ico('plane', 18)}</div>
      <div style="text-align:end"><div class="tk-label">${t('End date')}</div><b>${fmtDay(trip().end, { weekday: 'short', day: 'numeric', month: 'short' })}</b></div>
    </div>
  </div>
  ${quickActions()}
  ${th.welcome ? `<div class="card note"><div class="row" style="align-items:flex-start"><span class="nicon">${ico('megaphone', 20)}</span><div class="grow"><div class="pre">${linkify(trT(th.welcome))}</div>${trBtn(th.welcome)}</div></div></div>` : ''}
  ${!D().me.avatar ? `<div class="card tap" data-a="myavatar"><div class="row">${avatar(me(), 'lg')}<div class="grow"><b>📸 ${t('Add your photo')}</b><div class="small muted">${t('So the family can see who is who.')}</div></div><span class="btn sm">${t('Add')}</span></div></div>` : ''}
  ${briefs}
  ${!isAdmin() ? annSection() + ideaCTA() : ''}
  ${(() => { const open = myTasks().filter(tk => !tk.done[me()]); return open.length ? `<div class="row between"><h2>✅ ${t('Your to-dos')}</h2><button class="btn ghost sm" data-a="planseg" data-k="todo">${t('See all')}</button></div><div class="card list">${open.slice(0, 4).map(taskRow).join('')}</div>` : ''; })()}
  ${(() => { const up = D().arrangements.filter(a => myGroup(a) && (!a.day || a.day >= today())).slice(0, 3); return up.length ? `<div class="row between"><h2>👥 ${t('Your groups')}</h2><button class="btn ghost sm" data-a="planseg" data-k="groups">${t('See all')}</button></div>${up.map(a => arrangementCard(a, true)).join('')}` : ''; })()}
  ${D().info.length || can('announce') ? `<div class="row between"><h2>🧳 ${t('Before you travel & trip info')}</h2>${can('announce') ? `<button class="btn sm" data-a="editinfo">${ico('plus', 16)} ${t('Add')}</button>` : ''}</div>
    ${D().info.map(ic => `<details class="card" ${S.trOn.has(hashS([ic.title, ic.body].filter(x => x && String(x).trim()).join('\u0001'))) ? 'open' : ''}><summary class="row" style="cursor:pointer;list-style:none"><span style="font-size:22px">${esc(ic.icon)}</span><b class="grow">${esc(trT(ic.title))}</b>${can('announce') ? `<button class="btn ghost sm" data-a="editinfo" data-k="${ic.id}">${t('Edit')}</button>` : '›'}</summary><div class="pre" style="margin-top:8px">${linkify(trT(ic.body))}</div>${trBtn(ic.title, ic.body)}</details>`).join('') || (can('announce') ? emptyState('🧳', t('Nothing here yet'), t('Add what the family needs to know before coming: internet and SIM cards, money and cash, visa and passports, weather and clothes, power plugs, emergency numbers.'), `<button class="btn" data-a="editinfo">${ico('plus', 16)} ${t('Add the first card')}</button>`) : '')}` : ''}
  ${bal}
  ${isAdmin() ? annSection() : ''}
  <h2>${t('Who is coming')} <span class="muted small">${D().members.length} ${t('people')}</span></h2>
  <div class="card who"><div class="row wrap-r" style="gap:12px">${D().members.map(m => `<div class="whoi" style="text-align:center;width:62px">${avatar(m.id, 'lg')}<div class="small" style="margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(nameOf(m.id).split(' ')[0])}</div></div>`).join('')}</div></div>`;
}


/* ---- home: live countdown + quick actions ---- */
function countdownHtml(start) {
  const ms = Math.max(0, pd(start).getTime() - Date.now());
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1e3) % 60;
  const u = (v, l) => `<div class="cdu"><b>${String(v).padStart(2, '0')}</b><small>${t(l)}</small></div>`;
  return u(d, 'days') + u(h, 'hours') + u(m, 'min') + u(sec, 'sec');
}
setInterval(() => { document.querySelectorAll('[data-cd]').forEach(el => { el.innerHTML = countdownHtml(el.dataset.cd); }); }, 1000);
function quickActions() {
  const tl = tabs().map(x => x[0]), q = [];
  if (tl.includes('plan')) q.push(['planseg', 'days', 'plan', 'Plan']);
  if (tl.includes('plan')) q.push(['planseg', 'groups', 'people', 'Groups']);
  if (tl.includes('ideas')) q.push(['tab', 'ideas', 'ideas', 'Ideas']);
  if (tl.includes('money')) q.push(['tab', 'money', 'money', 'Money']);
  return q.length ? `<div class="qa">${q.map(([a, k, i, l]) => `<button class="qai" data-a="${a}" data-k="${k}"><span>${ico(i, 22)}</span><b>${t(l)}</b></button>`).join('')}</div>` : '';
}
const ideaCTA = () => can('suggest') ? `<div class="card cta tap" data-a="newidea"><span class="cta-e">💡</span><div class="grow"><b>${t('Have an idea? Suggest a place')}</b><div class="small muted">${t('Tell us where you want to go. The family can like it.')}</div></div><span class="btn sm">${t('Suggest')}</span></div>` : '';
const po = o => (o && typeof o === 'object') ? { text: o.text || '', price: o.price || '', photos: Array.isArray(o.photos) ? o.photos : [] } : { text: String(o || ''), price: '', photos: [] };
const isUrl = x => /^https:\/\//.test(x || '');
const pthumb = x => isUrl(x) ? `<img src="${esc(x)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : pimg(x);
function optGallery(list, i, title) {
  const x = list[i]; if (!x) return;
  const root = document.createElement('div'); root.className = 'lightbox';
  root.innerHTML = `<div class="row between" style="padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px;color:#fff">
      <span class="small">${esc(title || '')} · ${i + 1} / ${list.length}</span><button class="icon-btn" data-lb="x" style="background:#333;color:#fff">${ico('x', 18)}</button></div>
    ${pthumb(x)}
    <div class="cap"><div class="grow"></div>${i > 0 ? `<button class="icon-btn" data-lb="prev" style="background:#333;color:#fff"><span class="flip">‹</span></button>` : ''}
      ${i < list.length - 1 ? `<button class="icon-btn" data-lb="next" style="background:#333;color:#fff"><span class="flip">›</span></button>` : ''}</div>`;
  document.body.appendChild(root); hydratePhotos(root);
  let x0 = null; root.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; const rtl = S.lang === 'ar';
    if (Math.abs(dx) > 60) { const n = (dx < 0) !== rtl ? i + 1 : i - 1; if (list[n]) { root.remove(); optGallery(list, n, title); } } x0 = null; });
  root.addEventListener('click', e => { const b = e.target.closest('[data-lb]'); if (!b) return; const k = b.dataset.lb; root.remove();
    if (k === 'prev') optGallery(list, i - 1, title); if (k === 'next') optGallery(list, i + 1, title); });
}
function pollBlock(a) {
  if (!a.poll || !a.poll.length) return '';
  const votes = a.votes || {}, mine = votes[me()], total = Object.keys(votes).length, org = can('announce');
  const who = i => Object.entries(votes).filter(([, c]) => c === i).map(([id]) => id);
  const aud = (a.audience || []).length ? a.audience : D().members.map(m => m.id);
  const missing = aud.filter(id => votes[id] == null);
  return `<div class="poll"><div class="small muted" style="font-weight:700;margin-bottom:6px">🗳️ ${mine == null ? t('Tap your choice') : t('Your vote is saved. Tap another to change it.')}</div>
    ${a.poll.map((o, i) => { const n = who(i).length, pc = total ? Math.round(n / total * 100) : 0;
      const q = po(o);
      return `${q.photos.length ? `<div class="pgal">${q.photos.map((x, j) => `<div class="g" data-a="optphoto" data-k="${a.id}" data-v="${i}" data-i="${j}">${pthumb(x)}</div>`).join('')}</div>` : ''}
        <button class="popt ${mine === i ? 'on' : ''} ${q.photos.length ? 'big' : ''}" data-a="pollvote" data-k="${a.id}" data-v="${i}"><i style="width:${pc}%"></i>
        <span class="stepn">${i + 1}</span><span class="grow"><span class="ptext">${esc(trT(q.text))}</span>${q.price ? `<span class="pprice">${esc(trT(q.price))}</span>` : ''}</span>${mine === i ? '✅' : ''}<b>${n ? n + ' · ' + pc + '%' : ''}</b></button>
        ${org && n ? `<div class="row" style="gap:2px;margin:2px 0 6px 32px">${who(i).map(id => avatar(id, 'sm')).join('')}</div>` : ''}`; }).join('')}
    <div class="small muted" style="margin-top:6px">${total} ${t('voted')}${org && missing.length ? ` · ${t('Not voted yet')}: ${missing.map(id => esc(nameOf(id).split(' ')[0])).join(', ')}` : ''}</div>
    ${trBtn(...a.poll.flatMap(o => { const q = po(o); return [q.text, q.price]; }))}</div>`;
}
const REACTS = ['❤️', '👍', '😂', '😮', '🙏', '🎉'];
function annReactions(a) {
  const r = a.reactions || {}, mine = r[me()], cs = a.comments || [], open = S.openAnn.has(a.id);
  const counts = {}; Object.values(r).forEach(e => counts[e] = (counts[e] || 0) + 1);
  return `<div class="reacts">${REACTS.map(e => `<button class="react ${mine === e ? 'on' : ''}" data-a="annreact" data-k="${a.id}" data-v="${e}">${e}${counts[e] ? `<b>${counts[e]}</b>` : ''}</button>`).join('')}
    <button class="react cm" data-a="anncomments" data-k="${a.id}">💬 ${cs.length || ''}</button></div>
    ${Object.keys(r).length && can('announce') ? `<div class="small muted" style="margin-top:4px">${Object.entries(r).map(([id, e]) => `${e} ${esc(nameOf(id).split(' ')[0])}`).join(' · ')}</div>` : ''}
    ${open ? `<div>${cs.map(c => `<div class="comment row" style="align-items:flex-start">${avatar(c.author, 'sm')}<div class="grow"><b>${esc(nameOf(c.author))}</b> <span class="muted small">${ago(c.created_at)}</span><div class="pre">${linkify(trT(c.body))}</div></div>
        ${c.author === me() || can('announce') ? `<button class="btn danger sm" style="min-height:0;padding:0 4px" data-a="delanncomment" data-k="${c.id}">×</button>` : ''}</div>`).join('')}
      <form class="row" style="margin-top:8px" data-form="anncomment" data-k="${a.id}"><input class="i grow" name="body" placeholder="${t('Write a comment…')}" required><button class="btn sm">${t('Send')}</button></form></div>` : ''}`;
}
/* ----- groups, to-dos, info helpers ----- */
const KINDS = { car: ['🚐', 'Cars'], room: ['🏨', 'Hotel rooms'], activity: ['🎯', 'Activity'], other: ['👥', 'Other'] };
function myGroup(ar) { return (ar.groups || []).find(g => (g.members || []).includes(me())); }
function myTasks() { return D().tasks.filter(tk => !tk.assignees.length || tk.assignees.includes(me())); }
function taskPeople(tk) { return tk.assignees.length ? tk.assignees : D().members.map(m => m.id); }
function taskRow(tk) {
  const ppl = taskPeople(tk); const doneN = ppl.filter(id => tk.done[id]).length; const mineDone = !!tk.done[me()]; const assigned = ppl.includes(me());
  const overdue = tk.due && tk.due < today() && !mineDone && assigned;
  return `<div class="li">
    ${assigned ? `<input type="checkbox" class="switch" data-a2="tasktoggle" data-k="${tk.id}" ${mineDone ? 'checked' : ''}>` : '<span style="width:44px"></span>'}
    <div class="grow ${can('edit_plan') ? 'tap' : ''}" ${can('edit_plan') ? `data-a="edittask" data-k="${tk.id}" style="cursor:pointer"` : ''}>
      <b style="${mineDone ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(trT(tk.title))}</b>
      ${tk.notes ? `<div class="small muted pre">${linkify(trT(tk.notes))}</div>${trBtn(tk.notes)}` : ''}
      <div class="small ${overdue ? 'bad' : 'muted'}">${tk.due ? '⏰ ' + fmtDay(tk.due) + ' · ' : ''}${doneN}/${ppl.length} ${t('done')}</div>
      ${can('edit_plan') ? `<div class="bar" style="margin-top:4px"><i style="width:${ppl.length ? doneN / ppl.length * 100 : 0}%"></i></div>` : ''}
    </div></div>`;
}
function arrSheet(id) {
  const ar = D().arrangements.find(x => x.id === id) || { kind: 'car', title: '', day: '', notes: '', groups: [] };
  F = { id: ar.id || '', kind: ar.kind, title: ar.title, day: ar.day || '', notes: ar.notes, groups: JSON.parse(JSON.stringify(ar.groups || [])), cur: 0 };
  if (!F.groups.length) F.groups.push({ name: t('Car') + ' 1', note: '', members: [] });
  openSheet(() => {
    const assigned = new Set(F.groups.flatMap(g => g.members)); const free = D().members.filter(m => !assigned.has(m.id));
    const g = F.groups[F.cur];
    return `${sheetHead(id ? t('Edit') : t('New grouping (cars, rooms, activity)'))}
    <div class="chips wrapc">${Object.entries(KINDS).map(([k, [ic, l]]) => `<span class="chip ${F.kind === k ? 'on' : ''}" data-a="arrkind" data-k="${k}">${ic} ${t(l)}</span>`).join('')}</div>
    ${field(t('Title'), inp('title', F.title, 'placeholder="e.g. Airport → Hotel, Rooms at the Hurghada resort, Desert safari"'))}
    <div class="two">${field(t('Day'), `<select class="i" data-bind="day"><option value="">—</option>${tripDays().map(d => `<option value="${d}" ${F.day === d ? 'selected' : ''}>${fmtDay(d)}</option>`).join('')}</select>`)}
    <div style="display:flex;align-items:flex-end;gap:6px"><button class="btn sec sm" data-a="byfamily">👪 ${t('Split by family')}</button></div></div>
    ${field(t('Notes'), txt('notes', F.notes, 'rows="2"'))}
    <label class="f"><span>${t('Groups')} · ${t('tap a group, then tap people to put them in it')}</span></label>
    <div class="chips wrapc">${F.groups.map((x, n) => `<span class="chip ${F.cur === n ? 'on' : ''}" data-a="arrgroup" data-n="${n}">${esc(x.name)} · ${x.members.length}</span>`).join('')}
      <span class="chip" data-a="addgroup">＋ ${t('Add group')}</span></div>
    ${g ? `<div class="item-row"><div class="row"><input class="i grow" data-bind="groups.${F.cur}.name" value="${esc(g.name)}"><button class="icon-btn" data-a="delgroup" data-n="${F.cur}">${ico('x', 16)}</button></div>
      <input class="i" style="margin-top:6px" placeholder="${t('Note (driver, phone, room number…)')}" data-bind="groups.${F.cur}.note" value="${esc(g.note || '')}">
      <div class="chips wrapc" style="margin-top:8px">${D().members.map(m => { const inG = g.members.includes(m.id); const other = !inG && assigned.has(m.id);
        return `<span class="chip ${inG ? 'on' : ''}" style="${other ? 'opacity:.45' : ''}" data-a="arrmember" data-k="${m.id}">${esc(nameOf(m.id).split(' ')[0])}</span>`; }).join('')}</div></div>` : ''}
    ${free.length ? `<p class="small muted">${t('Not placed yet')}: ${free.map(m => esc(nameOf(m.id).split(' ')[0])).join(', ')}</p>` : `<p class="small good">✓ ${t('Everyone is placed')}</p>`}
    <div class="actions">${id ? `<button class="btn danger" data-a="delarr">${t('Delete')}</button><button class="btn sec" data-a="copyarr">${t('Copy')}</button>` : ''}<button class="btn" data-a="savearr">${t('Save')}</button></div>`;
  });
}
function infoSheet(id) {
  const ic = D().info.find(x => x.id === id) || { icon: 'ℹ️', title: '', body: '', sort: D().info.length + 1 };
  F = { id: ic.id || '', icon: ic.icon, title: ic.title, body: ic.body, sort: ic.sort };
  const icons = ['ℹ️', '✈️', '🏨', '🚐', '📞', '🆘', '🛂', '💊', '💵', '🧳', '📶', '🕌', '🍽️', '⚠️'];
  openSheet(() => `${sheetHead(id ? t('Edit') : t('Add trip info'))}
    <div class="chips wrapc">${icons.map(x => `<span class="chip ${F.icon === x ? 'on' : ''}" data-a="infoicon" data-k="${x}">${x}</span>`).join('')}</div>
    ${field(t('Title'), inp('title', F.title, 'placeholder="e.g. Flights, Hotel addresses, Emergency numbers"'))}
    ${field(t('Details'), txt('body', F.body, 'rows="6"'))}
    <div class="actions">${id ? `<button class="btn danger" data-a="delinfo">${t('Delete')}</button>` : ''}<button class="btn" data-a="saveinfo">${t('Save')}</button></div>`);
}
function taskSheet(id) {
  const tk = D().tasks.find(x => x.id === id) || { title: '', notes: '', due: '', assignees: [], done: {} };
  F = { id: tk.id || '', title: tk.title, notes: tk.notes, due: tk.due || '', assignees: [...tk.assignees] };
  openSheet(() => {
    const cur = D().tasks.find(x => x.id === id) || tk;
    return `${sheetHead(id ? t('Edit') : t('New to-do for the family'))}
    ${field(t('Title'), inp('title', F.title, 'placeholder="e.g. Send me a photo of your passport"'))}
    ${field(t('Details'), txt('notes', F.notes, 'rows="2"'))}
    ${field(t('Due date'), inp('due', F.due, 'type="date"'))}
    <label class="f"><span>${t('Who must do it')}</span></label>${audiencePicker('assignees')}
    ${id ? `<h3 style="margin-top:16px">${t('Who has done it')}</h3><div class="card list">${taskPeople(cur).map(pid => `<div class="li">${avatar(pid)}<span class="grow">${esc(nameOf(pid))}</span>
      ${isAdmin() ? `<input type="checkbox" class="switch" data-a2="tasktoggle" data-k="${cur.id}" data-m="${pid}" ${cur.done[pid] ? 'checked' : ''}>` : (cur.done[pid] ? '✅' : '⏳')}</div>`).join('')}</div>` : ''}
    <div class="actions">${id ? `<button class="btn danger" data-a="deltask">${t('Delete')}</button>` : ''}<button class="btn" data-a="savetask">${t('Save')}</button></div>`;
  });
}
/* audience/assignee picker: F[key] = [] means everyone */
function audiencePicker(key) {
  const sel = F[key]; const houses = [...new Set(D().members.map(m => m.household).filter(Boolean))];
  return `<div class="chips wrapc"><span class="chip ${!sel.length ? 'on' : ''}" data-a="aud" data-f="${key}" data-k="__all">👥 ${t('Everyone')}</span>
    ${houses.map(h => `<span class="chip" data-a="aud" data-f="${key}" data-k="h:${esc(h)}">👪 ${esc(trT(h))}</span>`).join('')}</div>
    <div class="chips wrapc">${D().members.map(m => `<span class="chip ${sel.includes(m.id) ? 'on' : ''}" data-a="aud" data-f="${key}" data-k="${m.id}">${esc(nameOf(m.id).split(' ')[0])}</span>`).join('')}</div>
    <div class="small muted">${sel.length ? sel.length + ' ' + t('people') : t('Everyone')}</div>`;
}
function arrangementCard(ar, compact = false) {
  const mine = myGroup(ar); const [icon, kindName] = KINDS[ar.kind] || KINDS.other;
  return `<div class="card">
    <div class="row between"><div class="grow"><span class="badge brand">${icon} ${t(kindName)}</span>${ar.day ? ` <span class="small muted">${fmtDay(ar.day)}</span>` : ''}<h3 style="margin-top:6px">${esc(trT(ar.title))}</h3></div>
      ${can('edit_plan') ? `<button class="icon-btn" data-a="editarr" data-k="${ar.id}">${ico('edit', 18)}</button>` : ''}</div>
    ${ar.notes ? `<div class="small pre muted">${linkify(trT(ar.notes))}</div>${trBtn(ar.notes)}` : ''}
    ${mine ? `<div class="comment" style="border-inline-start:4px solid var(--brand);margin-top:8px"><b>⭐ ${t('You are in')}: ${esc(trT(mine.name))}</b>${mine.note ? `<div class="small pre">${linkify(mine.note)}</div>` : ''}</div>` : ''}
    ${compact ? '' : (ar.groups || []).map(g => `<div style="margin-top:10px"><div class="row between"><b>${esc(trT(g.name))}</b><span class="small muted">${(g.members || []).length} ${t('people')}</span></div>
      ${g.note ? `<div class="small muted pre">${linkify(g.note)}</div>` : ''}
      <div class="row wrap-r" style="gap:8px;margin-top:6px">${(g.members || []).map(id => `<div style="text-align:center;width:52px">${avatar(id)}<div class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${id === me() ? 'font-weight:800' : ''}">${esc(nameOf(id).split(' ')[0])}</div></div>`).join('')}</div></div>`).join('')}
  </div>`;
}

/* ----- Plan ----- */
function dayBlock(day) {
  const d = D().days.find(x => x.day === day) || { day };
  const items = D().itinerary.filter(i => i.day === day);
  const photos = D().photos.filter(p => p.day === day);
  const n = tripDays().indexOf(day) + 1; const isToday = day === today();
  return `<div class="card brief" id="day-${day}">
    <div class="row between"><div><span class="badge ${isToday ? 'good' : 'brand'}">${n > 0 ? t('Day') + ' ' + n : ''}</span> <b>${fmtDay(day, { weekday: 'long', day: 'numeric', month: 'short' })}</b></div>
    ${can('edit_plan') ? `<button class="icon-btn" data-a="editday" data-k="${day}" title="${t('Edit day')}">${ico('edit', 18)}</button>` : ''}</div>
    ${d.cover ? `<div class="day-cover" style="margin-top:10px">${pimg(d.cover)}</div>` : ''}
    ${d.title ? `<h3 style="margin-top:8px;font-size:18px">${esc(trT(d.title))}</h3>` : ''}
    ${d.brief ? `<div class="pre">${linkify(trT(d.brief))}</div>` : ''}${trBtn(d.title, d.brief, d.wear, d.bring, ...items.map(i => i.title), ...items.map(i => i.details))}
    ${d.meet_time || d.meet_place || d.wear || d.bring ? `<div class="grid">
      ${d.meet_time || d.meet_place ? `<div><div class="k">${t('Meet at')}</div><b>${esc(d.meet_time)}</b> ${esc(trT(d.meet_place))}</div>` : ''}
      ${d.wear ? `<div><div class="k">${t('Wear')}</div>${esc(trT(d.wear))}</div>` : ''}
      ${d.bring ? `<div style="grid-column:1/-1"><div class="k">${t('Bring')}</div>${esc(trT(d.bring))}</div>` : ''}</div>` : ''}
    ${D().arrangements.filter(a => a.day === day).map(ar => { const g = myGroup(ar); const [ic] = KINDS[ar.kind] || KINDS.other;
      return `<div class="comment tap" data-a="planseg" data-k="groups" style="margin-top:8px">${ic} <b>${esc(trT(ar.title))}</b>${g ? ` · ${t('You are in')} <b>${esc(trT(g.name))}</b>` : ''}</div>`; }).join('')}
    <div class="timeline">${items.map(i => {
      const pl = i.place_id && D().places.find(p => p.id === i.place_id);
      return `<div class="tl"><div class="row between"><div class="grow"><span class="time">${esc(i.time)}</span> <b>${esc(trT(i.title))}</b></div>
        ${can('edit_plan') ? `<button class="btn ghost sm" data-a="edititem" data-k="${i.id}">${t('Edit')}</button>` : ''}</div>
        ${i.details ? `<div class="small pre">${linkify(trT(i.details))}</div>` : ''}
        ${pl ? `<button class="chip" style="margin-top:6px" data-a="place" data-k="${pl.id}">📍 ${esc(trT(pl.name))}</button>` : i.place ? `<div class="small muted">📍 ${esc(trT(i.place))}</div>` : ''}</div>`;
    }).join('') || `<div class="muted small">${t('Nothing planned yet.')}</div>`}</div>
    ${photos.length ? `<div class="gallery" style="margin-top:10px">${photos.slice(0, 6).map((p, ix) => `<div class="g" data-a="lightbox" data-list="day:${day}" data-i="${ix}">${pimg(p.id)}</div>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:8px;gap:6px">
      ${can('edit_plan') ? `<button class="btn sec sm" data-a="edititem" data-day="${day}">${ico('plus', 16)} ${t('Add activity')}</button>` : ''}
      ${can('edit_plan') ? `<button class="btn sec sm" data-a="addphotos" data-day="${day}">${ico('cam', 16)} ${t('Add photos')}</button>` : ''}
    </div>
  </div>`;
}
function planSeg() {
  let seg = S.planSeg || 'days';
  if (seg === 'places' && !can('view_places')) seg = 'days';
  if (seg !== 'places' && !can('view_plan')) seg = 'places';
  return seg;
}
function planView() {
  const seg = planSeg();
  const segs = [can('view_plan') && ['days', '🗓️', 'Days'], can('view_places') && ['places', '📍', 'Places'], can('view_plan') && ['groups', '👥', 'Groups'], can('view_plan') && ['todo', '✅', 'To-dos']].filter(Boolean);
  const head = `<div class="seg seg4">${segs.map(([k, e, l]) => `<button class="${seg === k ? 'on' : ''}" data-a="planseg" data-k="${k}"><span>${e}</span>${t(l)}</button>`).join('')}</div>`;
  if (seg === 'places') return head + placesPart();
  if (seg === 'groups') {
    const list = D().arrangements;
    return head + (can('edit_plan') && list.length ? `<button class="btn block" data-a="editarr">${ico('plus', 18)} ${t('New grouping (cars, rooms, activity)')}</button>` : '') +
      (list.length ? list.map(ar => arrangementCard(ar)).join('') : emptyState('🚐', t('No groups yet.'), t('Make groups for each car ride, hotel rooms or an activity. Everyone will see which group they are in.'), can('edit_plan') ? `<button class="btn" data-a="editarr">${ico('plus', 18)} ${t('Make the first groups')}</button>` : ''));
  }
  if (seg === 'todo') {
    const list = can('edit_plan') ? D().tasks : myTasks();
    return head + (can('edit_plan') && list.length ? `<button class="btn block" data-a="edittask">${ico('plus', 18)} ${t('New to-do for the family')}</button>` : '') +
      (list.length ? `<div class="card list">${list.map(taskRow).join('')}</div>` : emptyState('✅', t('Nothing to do yet.'), t('For example: renew passports, bring sunscreen, pay the hotel deposit.'), can('edit_plan') ? `<button class="btn" data-a="edittask">${ico('plus', 18)} ${t('Add the first to-do')}</button>` : ''));
  }
  const days = tripDays(); const sel = S.planDay;
  return head + `<div class="chips">
    <span class="chip ${sel === 'all' ? 'on' : ''}" data-a="planday" data-k="all">${t('All days')}</span>
    ${days.map((d, i) => `<span class="chip ${sel === d ? 'on' : ''}" data-a="planday" data-k="${d}">${i + 1} · ${fmtDay(d, { weekday: 'short', day: 'numeric' })}</span>`).join('')}
  </div>${(sel === 'all' ? days : [sel]).map(dayBlock).join('')}`;
}

/* ----- Photos & places ----- */
function photosView() {
  return `<div style="height:12px"></div>` + (can('add_photos') ? `<button class="btn block" data-a="addphotos">${ico('cam', 18)} ${t('Add photos')}</button>` : '') +
    (D().photos.length ? `<div class="gallery" style="margin-top:12px">${D().photos.map((p, i) => `<div class="g" data-a="lightbox" data-list="all" data-i="${i}">${pimg(p.id)}</div>`).join('')}</div>`
      : emptyState('📷', t('No photos yet.'), t('Snap the fun moments and share them with the whole family.')));
}
function placesPart() {
  if (!D().places.length) return emptyState('🏝️', t('No places yet.'), t('Add the hotels, beaches and sights you will visit, with address, hours, prices and tips.'), can('edit_places') ? `<button class="btn" data-a="editplace">${ico('plus', 18)} ${t('Add the first place')}</button>` : '');
  const cities = [...new Set(D().places.map(p => p.city).filter(Boolean))];
  const list = D().places.filter(p => S.city === 'all' || p.city === S.city);
  return `<div class="row between"><div class="chips grow">
      <span class="chip ${S.city === 'all' ? 'on' : ''}" data-a="city" data-k="all">${t('All')}</span>
      ${cities.map(c => `<span class="chip ${S.city === c ? 'on' : ''}" data-a="city" data-k="${esc(c)}">${esc(trT(c))}</span>`).join('')}</div>
      ${can('edit_places') ? `<button class="btn sm" data-a="editplace">${ico('plus', 16)} ${t('New place')}</button>` : ''}</div>
    <div class="grid2" style="margin-top:6px">${list.map(p => {
      const cover = p.cover || D().photos.find(x => x.place_id === p.id)?.id;
      return `<div class="place" data-a="place" data-k="${p.id}"><div class="ph">${cover ? pimg(cover, p.name) : cpPhotoFor(p.name) ? `<img src="${cpPhotoFor(p.name)}" alt="${esc(p.name)}" loading="lazy">` : '🏝️'}</div>
        <div class="b"><h3>${esc(trT(p.name))}</h3><div class="small muted">${esc(trT(p.city))}</div></div></div>`;
    }).join('')}</div>`;
}

/* ----- Ideas ----- */
const score = s => Object.values(s.votes || {}).reduce((a, b) => a + b, 0);
function ideasView() {
  const org = can('edit_plan');
  let list = [...D().suggestions];
  if (S.ideasFilter === 'private') list = list.filter(x => x.visibility === 'private');
  if (S.ideasFilter === 'public') list = list.filter(x => x.visibility !== 'private');
  if (S.ideasFilter === 'mine') list = list.filter(x => x.author === me());
  if (S.ideasSort === 'top') list.sort((a, b) => score(b) - score(a) || (b.created_at > a.created_at ? 1 : -1));
  const st = { open: ['', 'Open'], planned: ['good', 'Planned'], declined: ['bad', 'Declined'] };
  const filters = [['all', 'All'], ['public', 'Shared with everyone'], [org ? 'private' : 'mine', org ? 'Private to me' : 'Mine']];
  return `${ideaCTA()}<div class="seg"><button class="${S.ideasSort === 'top' ? 'on' : ''}" data-a="isort" data-k="top">❤️ ${t('Most liked')}</button><button class="${S.ideasSort === 'new' ? 'on' : ''}" data-a="isort" data-k="new">${t('Newest')}</button></div>
  <div class="chips">${filters.map(([k, l]) => `<span class="chip ${(S.ideasFilter || 'all') === k ? 'on' : ''}" data-a="ifilter" data-k="${k}">${t(l)}</span>`).join('')}</div>
  ${list.length ? list.map(s => {
    const liked = (s.votes || {})[me()] === 1; const open = S.openIdeas.has(s.id); const priv = s.visibility === 'private';
    const likers = Object.entries(s.votes || {}).filter(([, v]) => v === 1).map(([k]) => k);
    return `<div class="card">
      <div class="row between" style="align-items:flex-start"><div class="grow"><div class="small muted">📍 ${t('Place')}</div><h3 style="font-size:18px">${esc(trT(s.title))}</h3></div>
        ${s.status !== 'open' ? `<span class="badge ${st[s.status][0]}">${t(st[s.status][1])}</span>` : ''}</div>
      <div class="row wrap-r" style="gap:6px;margin:6px 0">
        <span class="badge">${s.mode === 'alone' ? '🧍 ' + t('Alone') : '👨‍👩‍👧 ' + t('With a group')}</span>
        ${priv ? `<span class="badge bad">🔒 ${t('Only the organizer sees this')}</span>` : `<span class="badge brand">👥 ${t('Shared with everyone')}</span>`}
        ${s.day ? `<span class="badge">🗓️ ${fmtDay(s.day)}</span>` : ''}</div>
      ${s.body ? `<div class="small muted" style="font-weight:700">${t('Why')}</div><div class="pre">${linkify(trT(s.body))}</div>` : ''}
      ${s.reply ? `<div class="comment" style="border-inline-start:4px solid var(--brand)"><b>💬 ${t('Organizer reply')}</b><div class="pre">${linkify(trT(s.reply))}</div></div>` : ''}${trBtn(s.body, s.reply)}
      <div class="row" style="margin-top:8px">${avatar(s.author)}<span class="small muted grow">${esc(nameOf(s.author))} · ${ago(s.created_at)}</span></div>
      <div class="row wrap-r" style="gap:4px;margin-top:8px">
        ${!priv ? `<button class="btn ${liked ? '' : 'sec'} sm" data-a="like" data-k="${s.id}">${liked ? '❤️' : '🤍'} ${t('Support')} · ${likers.length}</button>` : ''}
        <button class="btn ghost sm" data-a="toggleidea" data-k="${s.id}">💬 ${s.comments.length}</button>
        ${org ? `<button class="btn ghost sm" data-a="ideareply" data-k="${s.id}">${t('Reply / status')}</button><button class="btn ghost sm" data-a="idea2plan" data-k="${s.id}">${t('Add to plan')}</button>` : ''}
        ${s.author === me() || isAdmin() ? `<button class="btn danger sm" data-a="delidea" data-k="${s.id}">${t('Delete')}</button>` : ''}
      </div>
      ${likers.length && !priv ? `<div class="row" style="gap:2px;margin-top:6px">${likers.slice(0, 12).map(id => avatar(id, 'sm')).join('')}</div>` : ''}
      ${open ? `<div>${s.comments.map(c => `<div class="comment"><b>${esc(nameOf(c.author))}</b> <span class="muted small">${ago(c.created_at)}</span>
          ${c.author === me() || isAdmin() ? `<button class="btn danger sm" style="float:inline-end;min-height:0;padding:0 4px" data-a="delcomment" data-k="${c.id}">×</button>` : ''}<div class="pre">${linkify(trT(c.body))}</div></div>`).join('')}
        ${can('comment') ? `<form class="row" style="margin-top:8px" data-form="comment" data-k="${s.id}"><input class="i grow" name="body" placeholder="${t('Write a comment…')}" required><button class="btn sm">${t('Send')}</button></form>` : ''}</div>` : ''}
    </div>`;
  }).join('') : emptyState('💡', t('No ideas yet. Be the first!'), t('Tell us a place you would love to visit and why.'))}`;
}

/* ----- Money ----- */
function memberMoney() {
  const b = balances(); const mine = b[me()] || { paid: 0, share: 0, net: 0 };
  const tr = payBack(false);
  const pay = tr.filter(x => x.from === me()), get = tr.filter(x => x.to === me());
  const ex = D().expenses.filter(e => e.shares[me()] != null || e.paid_by === me());
  let lastDay = '';
  return `<div class="row between" style="margin-top:12px"><span class="small muted">${t('Display currency')}</span><div class="chips" style="padding:0;flex-wrap:wrap;justify-content:flex-end;overflow:visible;gap:6px">${CURS.map(c => `<span class="chip ${S.cur === c ? 'on' : ''}" data-a="cur" data-k="${c}">${t(c)}</span>`).join('')}</div></div><div class="small muted" style="margin:2px 0 6px;text-align:end">${rateLine()}</div>
  <div class="card mybal ${mine.net > 0.005 ? 'good' : mine.net < -0.005 ? 'bad' : 'ok'}"><div class="muted small">${t('Your balance')}</div>
    <div class="money-big">${mine.net < -0.005 || mine.net > 0.005 ? money(Math.abs(fromBase(mine.net))) : '✅'}</div>
    <b>${mine.net > 0.005 ? t('You will get money back') : mine.net < -0.005 ? t('You need to pay') : t('You are all settled 🎉')}</b>
    <div class="row small muted" style="margin-top:8px;gap:16px"><span>${t('Your share')}: <b>${money(fromBase(mine.share))}</b></span><span>${t('You paid')}: <b>${money(fromBase(mine.paid))}</b></span></div>
    <button class="btn sec sm" style="margin-top:10px" data-a="statement" data-k="${me()}">📄 ${t('My full statement')}</button></div>
  ${pay.length || get.length ? `<h2>🤝 ${t('What to do')}</h2><div class="card list">${pay.map(x => `<div class="li">${avatar(x.to)}<div class="grow">${t('Pay')} <b>${esc(nameOf(x.to))}</b></div><span class="amount bad">${money(fromBase(x.amount))}</span></div>`).join('')}${get.map(x => `<div class="li">${avatar(x.from)}<div class="grow"><b>${esc(nameOf(x.from))}</b> ${t('pays you')}</div><span class="amount good">${money(fromBase(x.amount))}</span></div>`).join('')}</div>` : ''}
  <h2>🧾 ${t('Your bills')} <span class="muted small">${ex.length}</span></h2>
  ${ex.length ? ex.map(e => { const head = e.spent_on !== lastDay ? `<h3 class="muted small" style="margin:12px 0 0">${fmtDay(e.spent_on, { weekday: 'long', day: 'numeric', month: 'short' })}</h3>` : ''; lastDay = e.spent_on; const my = e.shares[me()];
    return head + `<div class="card tap" data-a="expense" data-k="${e.id}" style="margin:6px 0"><div class="row"><span style="font-size:24px">${CATS[e.category] || '💸'}</span><div class="grow"><b>${esc(trT(e.title))}</b><div class="small muted">${t('paid')}: ${esc(nameOf(e.paid_by))}</div></div>
      <div style="text-align:end"><div class="small muted">${t('your share')}</div><div class="amount">${my ? money(my, e.currency) : '—'}</div>${my && e.currency !== S.cur ? `<div class="small muted">≈ ${money(fromBase(toBase(my, e.currency)))}</div>` : ''}</div></div>${settleRows(Object.assign({}, e, { shares: Object.fromEntries(Object.entries(e.shares).filter(([p]) => p === me() || e.paid_by === me())) }))}</div>`; }).join('')
    : emptyState('🧾', t('No bills yet.'), t('When the organizer adds a bill you are part of, it shows up here with your share.'))}`;
}
function moneyView() {
  if (!isAdmin() && !can('add_expense') && !can('edit_plan')) return memberMoney();
  const all = can('money_all');
  const b = balances(); const mine = b[me()] || { paid: 0, share: 0, net: 0 };
  const curChips = `<div class="row between" style="margin-top:12px"><span class="small muted">${t('Display currency')}</span><div class="chips" style="padding:0;flex-wrap:wrap;justify-content:flex-end;overflow:visible;gap:6px">${CURS.map(c => `<span class="chip ${S.cur === c ? 'on' : ''}" data-a="cur" data-k="${c}">${t(c)}</span>`).join('')}</div></div><div class="small muted" style="margin:2px 0 6px;text-align:end">${rateLine()}</div>`;
  const summary = `<div class="card"><div class="row between"><div><div class="muted small">${t('Your balance')}</div>
    <div class="money-big ${mine.net > 0.005 ? 'good' : mine.net < -0.005 ? 'bad' : ''}">${money(Math.abs(fromBase(mine.net)))}</div>
    <div class="small muted">${mine.net > 0.005 ? t('You are owed') : mine.net < -0.005 ? t('You owe') : t('All settled')}</div></div>
    <button class="btn sec sm" data-a="statement" data-k="${me()}">${t('Financial statement')}</button></div>
    <div class="row small muted" style="margin-top:8px;gap:16px"><span>${t('Total paid')}: <b>${money(fromBase(mine.paid))}</b></span><span>${t('Total share')}: <b>${money(fromBase(mine.share))}</b></span></div></div>`;
  const segs = all ? [['overview', '📊 Overview'], ['expenses', '🧾 Bills'], ['balances', '⚖️ Balances']] : [['expenses', '🧾 Bills']];
  if (!segs.find(s => s[0] === S.moneyTab)) S.moneyTab = segs[0][0];
  let body = '';
  if (S.moneyTab === 'overview') body = moneyOverview();
  else if (S.moneyTab === 'expenses') {
    const q = (S.q || '').trim().toLowerCase();
    const ex = D().expenses.filter(e => (!S.fPayer || e.paid_by === S.fPayer) && (!S.fMethod || e.method === S.fMethod) && (!S.fCat || e.category === S.fCat) && (!q || (e.title + ' ' + (e.note || '')).toLowerCase().includes(q)));
    body += `<input class="i" style="margin-top:8px" data-a2="q" type="search" value="${esc(S.q || '')}" placeholder="🔎 ${t('Search bills…')}">
      <div class="chips" style="margin-top:6px"><span class="chip ${!S.fCat ? 'on' : ''}" data-a="fcat" data-k="">${t('All')}</span>${Object.entries(CATS).map(([k, e]) => `<span class="chip ${S.fCat === k ? 'on' : ''}" data-a="fcat" data-k="${k}">${e} ${t(k[0].toUpperCase() + k.slice(1))}</span>`).join('')}</div>`;
    const tot = ex.reduce((a, e) => a + toBase(e.amount, e.currency), 0);
    body += `<div class="row wrap-r" style="gap:6px;margin-top:4px"><select class="i" style="width:auto;flex:1" data-a2="fpayer"><option value="">${t('Paid by')}: ${t('Everyone')}</option>${D().members.map(m => `<option value="${m.id}" ${S.fPayer === m.id ? 'selected' : ''}>${esc(nameOf(m.id))}</option>`).join('')}</select>
      <select class="i" style="width:auto;flex:1" data-a2="fmethod"><option value="">${t('Payment method')}: ${t('All')}</option>${Object.entries(METHODS).map(([k, [ic, l]]) => `<option value="${k}" ${S.fMethod === k ? 'selected' : ''}>${ic} ${t(l)}</option>`).join('')}</select></div>
      <div class="small muted" style="margin:6px 0">${ex.length} ${t('bills')} · ${t('Total')}: <b>${money(fromBase(tot))}</b></div>`;
    let lastDay = '';
    body += ex.length ? ex.map(e => {
      const head = e.spent_on !== lastDay ? `<h3 class="muted small" style="margin:14px 0 0">${fmtDay(e.spent_on, { weekday: 'long', day: 'numeric', month: 'short' })}</h3>` : ''; lastDay = e.spent_on;
      const my = e.shares[me()];
      return head + `<div class="card tap" data-a="expense" data-k="${e.id}" style="margin:6px 0"><div class="row">
        <span style="font-size:24px">${CATS[e.category] || '💸'}</span>
        <div class="grow"><b>${esc(trT(e.title))}</b><div class="small muted">${t('paid')}: ${esc(nameOf(e.paid_by))}${e.method && METHODS[e.method] ? ' ' + METHODS[e.method][0] : ''}${e.receipt ? ' 🧾' : ''} · ${Object.keys(e.shares).length} ${t('people')}</div></div>
        <div style="text-align:end"><div class="amount">${money(e.amount, e.currency)}</div>${e.currency !== S.cur ? `<div class="small muted">≈ ${money(fromBase(toBase(e.amount, e.currency)))}</div>` : ''}${my ? `<div class="small muted">${t('your share')}: ${money(my, e.currency)}${inCur(my, e.currency)}</div>` : ''}</div>
      </div>${settleRows(e)}</div>`;
    }).join('') : emptyState('🧾', t('No expenses yet.'), t('Add every bill: who paid, how they paid, and who it was for. The app works out who owes whom.'), can('add_expense') ? `<button class="btn" data-a="expenseform">${ico('plus', 16)} ${t('Add expense')}</button>` : '');
    if (!all) body += `<p class="small muted">${t('Ask the organizer who to pay at the end of the trip.')}</p>`;
    const manual = D().settlements.filter(x => !x.bill);
    if (manual.length) body += `<h2>${t('Other payments')}</h2><div class="card list">${manual.map(x => `<div class="li"><div class="grow"><b>${esc(nameOf(x.from_member))}</b> → <b>${esc(nameOf(x.to_member))}</b><div class="small muted">${ago(x.created_at)}${x.note ? ' · ' + esc(trT(x.note)) : ''}</div></div>
      <span class="amount">${money(x.amount, x.currency)}</span>${isAdmin() || [x.from_member, x.to_member, x.created_by].includes(me()) ? `<button class="btn danger sm" data-a="delsettle" data-k="${x.id}">×</button>` : ''}</div>`).join('')}</div>`;
  } else if (S.moneyTab === 'balances') {
    const g = grouped(b); const max = Math.max(0.01, ...Object.values(g).map(Math.abs));
    body = `<label class="row" style="margin:8px 0"><input type="checkbox" class="switch" data-a2="byhouse" ${S.byHouse ? 'checked' : ''}> ${t('Group by family')}</label>
    <div class="card list">${Object.entries(g).sort((a, c) => c[1] - a[1]).map(([k, v]) => `<div class="li ${S.byHouse ? '' : 'tap'}" ${S.byHouse ? '' : `data-a="statement" data-k="${k}"`} style="cursor:pointer">
      ${S.byHouse ? `<span class="avatar" style="background:hsl(${hue(k)} 32% 42%)">${esc(labelOf(k).charAt(0))}</span>` : avatar(k)}
      <div class="grow"><b>${esc(labelOf(k))}</b><div class="bar" style="margin-top:4px"><i style="width:${Math.abs(v) / max * 100}%;background:${v >= 0 ? 'var(--good)' : 'var(--bad)'}"></i></div></div>
      <span class="amount ${v > 0.005 ? 'good' : v < -0.005 ? 'bad' : 'muted'}">${Math.abs(v) <= 0.005 ? '✅ ' : v > 0.005 ? '+' : '−'}${money(Math.abs(fromBase(v)))}</span></div>`).join('')}</div>
    <p class="small muted">${t('Green = gets money back. Red = still has to pay. Tap a person to see their full statement.')}</p>`;
  } else {
    const tr = payBack();
    body = `<label class="row" style="margin:8px 0"><input type="checkbox" class="switch" data-a2="byhouse" ${S.byHouse ? 'checked' : ''}> ${t('Group by family')}</label>
    <div class="row between"><h2>${t('Who pays whom')}</h2>${tr.length && isAdmin() ? `<button class="btn ghost sm" data-a="remindall">📋 ${t('Copy all')}</button>` : ''}</div>
    <p class="small muted" style="margin-top:-4px">${t('Each person pays back exactly who paid for them. Tap ✓ when a payment is made, or 🔔 to send a reminder.')}</p>
    ${tr.length ? `<div class="card list">${tr.map(x => `<div class="li">
      <div class="grow"><b>${esc(labelOf(x.from))}</b> <span class="muted">${t('pays')}</span> <b>${esc(labelOf(x.to))}</b>
        <div class="small muted">≈ ${otherCurs(x.amount)}</div></div>
      <span class="amount">${money(fromBase(x.amount))}</span>
      <button class="btn sec sm" data-a="remind" data-from="${x.from}" data-to="${x.to}" data-amt="${round2(fromBase(x.amount)).toFixed(2)}" title="${t('Send a reminder')}">🔔</button>
      ${isAdmin() || [personOf(x.from), personOf(x.to)].includes(me()) || (S.byHouse && [x.from, x.to].includes(houseKey(me()))) ? `<button class="btn sm" data-a="settle" data-from="${personOf(x.from)}" data-to="${personOf(x.to)}" data-amt="${round2(fromBase(x.amount)).toFixed(2)}">✓</button>` : ''}
    </div>`).join('')}</div>` : `<div class="empty card"><div class="e">🎉</div>${t('Everyone is settled up.')}</div>`}
    <div class="row between"><h2>${t('Payment history')}</h2><button class="btn ghost sm" data-a="settle">${ico('plus', 16)} ${t('Record payment')}</button></div>
    <div class="card list">${D().settlements.map(s => `<div class="li"><div class="grow"><b>${esc(nameOf(s.from_member))}</b> → <b>${esc(nameOf(s.to_member))}</b><div class="small muted">${ago(s.created_at)}${s.note ? ' · ' + esc(trT(s.note)) : ''}</div></div>
      <span class="amount">${money(s.amount, s.currency)}</span>${isAdmin() || [s.from_member, s.to_member, s.created_by].includes(me()) ? `<button class="btn danger sm" data-a="delsettle" data-k="${s.id}">×</button>` : ''}</div>`).join('') || `<div class="muted small">—</div>`}</div>`;
  }
  return curChips + summary + (segs.length > 1 ? `<div class="seg seg4">${segs.map(([k, l]) => { const [e, ...w] = t(l).split(' '); return `<button class="${S.moneyTab === k ? 'on' : ''}" data-a="mtab" data-k="${k}"><span>${e}</span>${w.join(' ')}</button>`; }).join('')}</div>` : '') + body +
    (can('add_expense') ? `<button class="btn fab" data-a="expenseform">${ico('plus', 18)} ${t('Add expense')}</button>` : '');
}

const budget = () => Object.assign({ total: 0, currency: 'USD', cats: {} }, D()?.settings?.budget);
function moneyOverview() {
  const ex = D().expenses; const b = budget();
  const total = ex.reduce((a, e) => a + toBase(e.amount, e.currency), 0);
  const people = D().members.length || 1;
  const byCat = {}; ex.forEach(e => byCat[e.category] = (byCat[e.category] || 0) + toBase(e.amount, e.currency));
  const days = tripDays(); const byDay = {}; ex.forEach(e => { const k = e.spent_on < days[0] ? 'before' : e.spent_on > days.at(-1) ? 'after' : e.spent_on; byDay[k] = (byDay[k] || 0) + toBase(e.amount, e.currency); });
  const payers = {}; ex.forEach(e => payers[e.paid_by] = (payers[e.paid_by] || 0) + toBase(e.amount, e.currency));
  const todayAmt = ex.filter(e => e.spent_on === today()).reduce((a, e) => a + toBase(e.amount, e.currency), 0);
  const bTotal = b.total ? toBase(b.total, b.currency) : 0; const pct = bTotal ? total / bTotal * 100 : 0;
  const bar = (v, max, col) => `<div class="bar" style="height:10px;margin-top:4px"><i style="width:${Math.min(100, v / Math.max(max, 0.0001) * 100)}%;background:${col}"></i></div>`;
  const pcol = p => p > 100 ? 'var(--bad)' : p > 85 ? 'var(--warn)' : 'var(--good)';
  const maxCat = Math.max(0, ...Object.values(byCat)); const dayKeys = [byDay.before ? 'before' : null, ...days, byDay.after ? 'after' : null].filter(Boolean); const maxDay = Math.max(0.01, ...Object.values(byDay));
  return `<div class="stats">
      <div class="stat"><span>💰</span><b>${money(fromBase(total))}</b><small>${t('Trip total')}</small></div>
      <div class="stat"><span>👤</span><b>${money(fromBase(total / people))}</b><small>${t('Per person')}</small></div>
      <div class="stat"><span>🧾</span><b>${ex.length}</b><small>${t('Bills')}</small></div>
      <div class="stat"><span>📅</span><b>${money(fromBase(todayAmt))}</b><small>${t('Spent today')}</small></div></div>
    <div class="card"><div class="row between"><b>🎯 ${t('Budget')}</b>${isAdmin() ? `<button class="btn ghost sm" data-a="budget">${b.total ? t('Edit') : t('Set a budget')}</button>` : ''}</div>
      ${b.total ? `<div class="row between small" style="margin-top:6px"><span>${money(fromBase(total))} ${t('of')} ${money(fromBase(bTotal))}</span><b style="color:${pcol(pct)}">${Math.round(pct)}%</b></div>${bar(total, bTotal, pcol(pct))}
        <div class="small muted" style="margin-top:6px">${pct > 100 ? '⚠️ ' + t('Over budget by {a}', { a: money(fromBase(total - bTotal)) }) : t('{a} left', { a: money(fromBase(bTotal - total)) })}</div>
        ${Object.entries(b.cats || {}).filter(([, v]) => +v > 0).map(([k, v]) => { const lim = toBase(v, b.currency), sp = byCat[k] || 0, pp = sp / lim * 100; return `<div style="margin-top:10px"><div class="row between small"><span>${CATS[k] || '💸'} ${t(k[0].toUpperCase() + k.slice(1))}</span><span>${money(fromBase(sp))} / ${money(fromBase(lim))}</span></div>${bar(sp, lim, pcol(pp))}</div>`; }).join('')}`
      : `<p class="small muted" style="margin:6px 0 0">${isAdmin() ? t('Set a total budget (and per category if you like) to see how much is left at a glance.') : t('No budget set yet.')}</p>`}</div>
    <div class="card"><b>🗂️ ${t('Where the money goes')}</b>
      ${Object.keys(byCat).length ? Object.entries(byCat).sort((a, c) => c[1] - a[1]).map(([k, v]) => `<div style="margin-top:10px"><div class="row between small"><span>${CATS[k] || '💸'} ${t(k[0].toUpperCase() + k.slice(1))}</span><span><b>${money(fromBase(v))}</b> · ${Math.round(v / total * 100)}%</span></div>${bar(v, maxCat, 'var(--brand)')}</div>`).join('') : `<p class="small muted">${t('No expenses yet.')}</p>`}</div>
    <div class="card"><b>📅 ${t('Spending by day')}</b>
      <div class="daychart">${dayKeys.map(k => `<div class="dc ${k === today() ? 'today' : ''}" title="${money(fromBase(byDay[k] || 0))}"><i style="height:${(byDay[k] || 0) / maxDay * 100}%"></i><small>${k === 'before' ? t('Before') : k === 'after' ? t('After') : fmtDay(k, { day: 'numeric' })}</small></div>`).join('')}</div></div>
    <div class="card"><b>🙌 ${t('Who paid so far')}</b><div class="list" style="margin-top:6px">${Object.entries(payers).sort((a, c) => c[1] - a[1]).map(([id, v]) => `<div class="li tap" data-a="statement" data-k="${id}" style="cursor:pointer">${avatar(id)}<b class="grow">${esc(nameOf(id))}</b><span class="amount">${money(fromBase(v))}</span></div>`).join('') || `<p class="small muted">—</p>`}</div></div>`;
}
function budgetSheet() {
  const b = budget(); F = { total: b.total || '', currency: b.currency || 'USD', cats: Object.assign({}, b.cats) };
  openSheet(() => `${sheetHead('🎯 ' + t('Trip budget'))}
    <div class="two">${field(t('Total budget'), inp('total', F.total, 'type="number" inputmode="decimal" placeholder="0"'))}
    ${field(t('Currency'), `<select class="i" data-bind="currency">${CURS.map(c => `<option ${F.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>`)}</div>
    <h3 style="margin-top:16px">${t('Per category (optional)')}</h3>
    ${Object.entries(CATS).map(([k, e]) => field(`${e} ${t(k[0].toUpperCase() + k.slice(1))}`, inp('cats.' + k, F.cats[k] || '', 'type="number" inputmode="decimal" placeholder="—"'))).join('')}
    <div class="actions"><button class="btn" data-a="savebudget">${t('Save')}</button></div>`);
}
function remindText(from, to, amt) {
  const f = S.byHouse && from.startsWith('h:') ? houseName(from) : nameOf(from), tt = S.byHouse && to.startsWith('h:') ? houseName(to) : nameOf(to);
  return t('Hi {a}, a friendly reminder from the {trip} app: please pay {b} {c}. Thank you!', { a: f, trip: trT(trip().name), b: tt, c: money(+amt) });
}
async function shareText(text) {
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
  try { await navigator.clipboard.writeText(text); toast(t('Copied. Paste it in WhatsApp.')); } catch { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank'); }
}

/* ----- More ----- */
const tile = (e, label, sub, a, k, c) => `<button class="tile" data-a="${a}" ${k ? `data-k="${k}"` : ''} style="--c:${c}"><span class="te">${e}</span><b>${t(label)}</b>${sub ? `<span class="small muted">${sub}</span>` : ''}</button>`;
function organizeHub() {
  const d = D(); const openIdeas = d.suggestions.filter(x => x.status === 'open').length;
  const orgs = d.members.filter(x => x.role === 'admin').length;
  return `<h2 style="margin-top:14px">🧭 ${t('Organize the trip')}</h2>
  ${startHere(true)}
  <h3 class="sec-h" style="--c:var(--c-people)">👨‍👩‍👧 ${t('People')}</h3>
  <div class="tiles">
    ${tile('➕', 'Add a family member', d.members.length + ' ' + t('people'), 'member', '', 'var(--c-people)')}
    ${isMain() ? tile('⭐', 'Co-organizers', orgs + ' ' + t('organizers'), 'organizers', '', 'var(--c-people)') : ''}
    ${tile('🚐', 'Cars, rooms & groups', d.arrangements.length + ' ' + t('groupings'), 'planseg', 'groups', 'var(--c-people)')}
    ${tile('✅', 'To-dos', d.tasks.length + ' ' + t('to-dos'), 'planseg', 'todo', 'var(--c-people)')}
  </div>
  <h3 class="sec-h" style="--c:var(--c-plan)">🗓️ ${t('Plan')}</h3>
  <div class="tiles">
    ${tile('🗓️', 'Days & activities', d.itinerary.length + ' ' + t('activities'), 'planseg', 'days', 'var(--c-plan)')}
    ${tile('📍', 'Places', d.places.length + ' ' + t('places'), 'planseg', 'places', 'var(--c-plan)')}
    ${tile('🧳', 'Before you travel', d.info.length + ' ' + t('cards'), 'editinfo', '', 'var(--c-plan)')}
  </div>
  <h3 class="sec-h" style="--c:var(--c-talk)">💬 ${t('Talk to the family')}</h3>
  <div class="tiles">
    ${tile('📣', 'New announcement', d.announcements.length + ' ' + t('sent'), 'announce', '', 'var(--c-talk)')}
    ${tile('💡', 'Ideas inbox', openIdeas + ' ' + t('waiting for you'), 'tab', 'ideas', 'var(--c-talk)')}
  </div>
  <h3 class="sec-h" style="--c:var(--c-money)">💰 ${t('Money')}</h3>
  <div class="tiles">
    ${tile('🧾', 'Add a bill', d.expenses.length + ' ' + t('bills'), 'expenseform', '', 'var(--c-money)')}
    ${tile('📧', 'Final statements', '', 'finalbills', '', 'var(--c-money)')}
    ${tile('💱', 'Exchange rates', '', 'rates', '', 'var(--c-money)')}
    ${tile('📄', 'Export CSV', '', 'csv', '', 'var(--c-money)')}
  </div>
  <h3 class="sec-h" style="--c:var(--c-trip)">⚙️ ${t('Trip')}</h3>
  <div class="tiles">${tile('🎨', 'Trip settings', t('Name, dates, colours, cover'), 'tripsettings', '', 'var(--c-trip)')}${tile('👁️', 'Open a member account', t('See the app as any family member'), 'preview', '', 'var(--c-trip)')}</div>
  <h2>👤 ${t('My account')}</h2>`;
}
function organizersSheet() {
  openSheet(() => `${sheetHead('⭐ ' + t('Co-organizers'))}
    <p class="small muted">${t('Co-organizers have the same powers as you: they can add members, edit the plan, places, groups, bills and announcements. Switch someone on to make them a co-organizer.')}</p>
    <div class="card list">${D().members.map(x => `<label class="li">${avatar(x.id)}<div class="grow"><b>${esc(nameOf(x.id))}</b><div class="small muted">${x.role === 'admin' ? '⭐ ' + t('Organizer') : t('Member')}</div></div>
      ${x.id === me() ? `<span class="badge brand">${t('You')}</span>` : `<input type="checkbox" class="switch" data-a2="orgtoggle" data-k="${x.id}" ${x.role === 'admin' ? 'checked' : ''}>`}</label>`).join('')}</div>`);
}
function moreView() {
  const m = D().me; const ap = LS.get('appearance', 'auto');
  return `${isAdmin() ? organizeHub() : ''}<div class="card" style="margin-top:14px"><div class="row"><button class="avatar-btn" data-a="myavatar" title="${t('Change photo')}">${avatar(m.id, 'lg')}<span class="cam">${ico('cam', 14)}</span></button><div class="grow"><h3>${esc(nameOf(m.id))}</h3><div class="small muted">@${esc(m.username)}${m.household ? ' · ' + esc(trT(m.household)) : ''} · ${m.role === 'admin' ? t('Organizer (full access)') : t('Member')}</div></div></div>
    <div class="row wrap-r" style="margin-top:12px;gap:6px">
      <button class="btn sec sm" data-a="myavatar">📸 ${m.avatar ? t('Change photo') : t('Add your photo')}</button>
      <button class="btn sec sm" data-a="profile">${t('Profile')}</button>
      <button class="btn sec sm" data-a="password">${t('Change password')}</button>
      <button class="btn danger sm" data-a="logout">${t('Log out')}</button></div></div>
  <div class="card"><div class="row between"><b>${t('Language')}</b><div class="chips" style="padding:0"><span class="chip ${S.lang === 'en' ? 'on' : ''}" data-a="setlang" data-k="en">English</span><span class="chip ${S.lang === 'ar' ? 'on' : ''}" data-a="setlang" data-k="ar">العربية</span></div></div>
    <div class="row between" style="margin-top:10px"><div><b>🌐 ${t('Auto translate')}</b><div class="small muted">${t('Show what others write in your language')}</div></div><div class="chips" style="padding:0">${['on', 'off'].map(k => `<span class="chip ${(S.autoTr ? 'on' : 'off') === k ? 'on' : ''}" data-a="autotr" data-k="${k}">${t(k === 'on' ? 'On' : 'Off')}</span>`).join('')}</div></div>
    <div class="row between" style="margin-top:10px"><b>${t('Appearance')}</b><div class="chips" style="padding:0">${['auto', 'light', 'dark'].map(k => `<span class="chip ${ap === k ? 'on' : ''}" data-a="appearance" data-k="${k}">${t(k[0].toUpperCase() + k.slice(1))}</span>`).join('')}</div></div></div>
  ${realAdmin() ? `<div class="card tap" data-a="preview"><div class="row"><span style="font-size:26px">👁️</span><div class="grow"><b>${S.preview ? t('Back to organizer') : t('Open a member account')}</b><div class="small muted">${t('See the app exactly as any family member sees it, then come back.')}</div></div><span class="muted">›</span></div></div>` : ''}
  ${isAdmin() ? '' : '<!--'}<div class="card"><div class="row between"><b>💡 ${t('Tips on each screen')}</b><button class="btn sec sm" data-a="resethints">${t('Show tips again')}</button></div></div>${isAdmin() ? '' : '-->'}
  <div class="card"><b>📲 ${t('Install on your phone')}</b><p class="small muted" style="margin:4px 0 0">${t('Tap Share then "Add to Home Screen" on iPhone, or the menu then "Install app" on Android.')}</p></div>
  ${isAdmin() ? `<h2>${t('Family')}</h2>
  <div class="card list">${D().members.map(x => `<div class="li">${avatar(x.id)}<div class="grow"><b>${esc(nameOf(x.id))}</b>${x.role === 'admin' ? ' <span class="badge brand">★</span>' : ''}<div class="small muted">${esc(trT(x.household || ''))}</div></div>
    <button class="btn ghost sm" data-a="member" data-k="${x.id}">${t('Edit')}</button></div>`).join('')}</div>` : ''}
  <p class="small muted" style="text-align:center;margin-top:24px">${esc(trT(trip().name))} · v1</p>`;
}


/* ================= navigation: sections › sub-sections › pages ================= */
Object.assign(AR, {"Trip": "الرحلة", "News": "الأخبار", "Mine": "لي", "Dashboard": "لوحة التحكم", "Plan builder": "بناء البرنامج", "Messages": "الرسائل", "Ideas inbox": "صندوق الاقتراحات", "People": "الأشخاص", "Settings": "الإعدادات", "Days": "الأيام", "Trip info": "معلومات الرحلة", "My groups": "مجموعاتي", "My to-dos": "مهامي", "My profile": "ملفي", "Announcements": "الإعلانات", "Votes": "التصويتات", "Trip info cards": "بطاقات معلومات الرحلة", "Overview": "نظرة عامة", "All bills": "كل الفواتير", "Balances": "الأرصدة", "Settle up": "التسوية", "Tools": "أدوات", "Back": "رجوع", "Next up": "التالي", "Today": "اليوم", "Family trip": "رحلة العائلة", "From the organizer": "من المنظم", "Groups, to-dos, profile": "المجموعات، المهام، الملف", "Days, places, trip info": "الأيام، الأماكن، معلومات الرحلة", "Suggest and vote": "اقترح وصوّت", "Needs your attention": "يحتاج انتباهك", "Nothing waiting for you right now.": "لا شيء بانتظارك الآن.", "{a} new ideas": "{a} اقتراحات جديدة", "{a} of {b} voted": "صوّت {a} من {b}", "{a} payments to settle": "{a} دفعات للتسوية", "Send reminders from Settle up": "أرسل تذكيرات من التسوية", "{a} days need a brief": "{a} أيام تحتاج ملخصاً", "days left": "يوم متبقٍ", "trip day": "يوم الرحلة", "spent": "مصروف", "Ready": "جاهز", "No brief": "بلا ملخص", "Previous day": "اليوم السابق", "Next day": "اليوم التالي", "Add a card": "أضف بطاقة", "Totals and budget": "المجاميع والميزانية", "Who owes what": "من عليه ماذا", "payments": "دفعات", "new": "جديد", "left": "متبقية", "groups": "مجموعات", "Photo, password, language": "الصورة، كلمة المرور، اللغة", "Days, places, groups, to-dos": "الأيام، الأماكن، المجموعات، المهام", "News, votes, trip info": "الأخبار، التصويت، معلومات الرحلة", "New, planned, declined": "جديد، مخطط، مرفوض", "Bills, balances, settle up": "الفواتير، الأرصدة، التسوية", "Trip, account, preview": "الرحلة، الحساب، المعاينة", "Trip total": "إجمالي الرحلة", "A red tag means the day has no brief yet. Tap a day to edit it.": "العلامة الحمراء تعني أن اليوم بلا ملخص بعد. اضغط على اليوم لتعديله.", "Name, dates, welcome message": "الاسم، التواريخ، رسالة الترحيب", "You can find the steps in Settings": "ستجد الخطوات في الإعدادات", "votes": "تصويتات", "No votes yet.": "لا توجد تصويتات بعد.", "Make a new announcement and add choices to start a vote.": "أنشئ إعلاناً جديداً وأضف خيارات لبدء التصويت.", "The organizer will add travel tips here.": "سيضيف المنظم نصائح السفر هنا.", "The organizer will put you in cars, rooms and activity groups here.": "سيضعك المنظم هنا في السيارات والغرف ومجموعات الأنشطة.", "This page is not available.": "هذه الصفحة غير متاحة.", "Organizer": "المنظم", "Done": "انتهت", "done": "انتهت", "Trip settings": "إعدادات الرحلة", "Final statements": "الكشوفات النهائية", "Exchange rates": "أسعار الصرف", "Export CSV": "تصدير CSV", "activities": "أنشطة", "cards": "بطاقات", "Meet at": "نلتقي في"});
Object.assign(AR, AR_FIX);
Object.assign(AR, {'ILS':'شيكل','Israeli shekel':'شيكل إسرائيلي','Jordan, Israel, Egypt, Saudi Arabia and Switzerland central banks. Checked every day.':'البنوك المركزية في الأردن ومصر والسعودية وسويسرا، وبنك إسرائيل. تُفحص كل يوم.'});
Object.assign(AR, {'US dollar':'دولار أمريكي','Jordanian dinar':'دينار أردني','Egyptian pound':'جنيه مصري','Saudi riyal':'ريال سعودي','Swiss franc':'فرنك سويسري'});
Object.assign(AR, {'updated':'آخر تحديث','Jordan, Israel, Egypt, Saudi Arabia and Switzerland central banks. Checked every day.':'البنك المركزي الأردني والمصري والسعودي والسويسري. تُفحص كل يوم.','The app is using the rates you typed.':'التطبيق يستخدم الأسعار التي أدخلتها أنت.','The app is using these official rates automatically.':'التطبيق يستخدم هذه الأسعار الرسمية تلقائياً.','Use official rates automatically':'استخدم الأسعار الرسمية تلقائياً','Save my own rates':'احفظ أسعاري الخاصة'});
Object.assign(AR, {'Currencies in the file':'العملات في الملف','Choose one or more. The main currency is used for totals; the others are shown next to it.':'اختر عملة أو أكثر. العملة الرئيسية تُستخدم للمجاميع، والباقي يظهر بجانبها.','Main':'رئيسية','Make main':'اجعلها رئيسية','Bill amounts always also show the currency they were paid in.':'مبالغ الفواتير تظهر دائماً أيضاً بالعملة التي دُفعت بها.','Choose at least one currency':'اختر عملة واحدة على الأقل'});
Object.assign(AR, {'SAR':'ريال','CHF':'فرنك','1 US dollar equals':'1 دولار أمريكي يساوي','Official central bank rates':'أسعار البنوك المركزية الرسمية','Jordan, Egypt, Saudi Arabia and Switzerland central banks':'البنك المركزي الأردني والمصري والسعودي والسويسري','Use these rates':'استخدم هذه الأسعار'});
Object.assign(AR, {'Making the PDF…':'جارٍ تجهيز ملف PDF…','Could not make the PDF. Try again.':'تعذّر تجهيز ملف PDF. حاول مرة أخرى.','Download PDF':'تنزيل PDF','Download receipt':'تنزيل الإيصال (PDF)'});
Object.assign(AR, {"Money statement": "كشف حساب", "Family statement": "كشف حساب العائلة", "Trip expense statement": "كشف مصاريف الرحلة", "Payment receipt": "إيصال دفع", "Receipt no.": "رقم الإيصال", "Statement no.": "رقم الكشف", "Dates covered": "الفترة", "Exchange rate": "سعر الصرف", "Shared trip expenses": "المصاريف المشتركة للرحلة", "Amount you owe": "الرصيد المستحق عليك", "Amount owed to you": "الرصيد المستحق لك", "to pay": "مدين", "to receive": "دائن", "all even": "مسدَّد", "Account summary": "ملخص الحساب", "Opening balance": "الرصيد الافتتاحي", "Closing balance": "الرصيد الختامي", "Your share of the bills": "حصتك من الفواتير", "Family share of the bills": "حصة العائلة من الفواتير", "Bills you paid": "فواتير مدفوعة منك", "Bills the family paid": "فواتير مدفوعة من العائلة", "Money you sent": "دفعات مُرسلة", "Money you got": "دفعات مُستلمة", "Amounts to pay": "مبالغ مستحقة الدفع", "Amounts to receive": "مبالغ مستحقة القبض", "Pay to": "المستفيد", "Payer": "الدافع", "Paid by": "الدافع", "Account holder": "صاحب الحساب", "Transaction details": "تفاصيل الحركات", "Your part": "مدين", "Paid or sent": "دائن", "Description": "البيان", "Notes": "ملاحظات", "Made on": "تاريخ الإصدار", "Total amount": "المبلغ الإجمالي", "Paid for": "البيان", "Amount on each person": "توزيع المبلغ على الأشخاص", "Status": "الحالة", "Paid the bill": "دافع الفاتورة", "Owes {a}": "مستحق لـ{a}", "Recorded by": "أدخلها", "Items": "الأصناف", "Shared by": "مشترك بين", "Not split yet": "مبلغ غير موزّع", "For": "إلى", "All trip members": "جميع أفراد الرحلة", "Total trip spending": "إجمالي مصاريف الرحلة", "Spending by type": "المصاريف حسب النوع", "Every bill": "تفاصيل الفواتير", "Totals for each person": "الإجماليات لكل شخص", "No bills yet": "لا توجد فواتير بعد", "Download receipt": "تنزيل الإيصال", "Whole trip": "الرحلة كاملة", "Every bill, with what each person owes": "كل فاتورة مع حصة كل شخص", "All receipts": "جميع الإيصالات", "One receipt for each bill": "إيصال لكل فاتورة", "Paid by {a}": "الدافع: {a}", "Your part of a {a} bill": "حصتك من فاتورة بقيمة {a}", "Bill paid by you": "فاتورة مدفوعة منك", "Bill paid by {a}": "فاتورة مدفوعة من {a}", "Payment to {a}": "دفعة إلى {a}", "Payment from {a}": "دفعة من {a}", "paid by {a}": "الدافع: {a}", "Total": "المجموع", "You are all even. Nobody needs to pay anything.": "لا توجد مبالغ مستحقة على هذا الحساب.", "“Your part” is your share of each bill. “Paid or sent” is bills you paid and money you sent to others.": "المبالغ في عمود «مدين» هي حصتك من كل فاتورة، والمبالغ في عمود «دائن» هي الفواتير التي دفعتها والدفعات التي أرسلتها.", "Other currencies are changed using the rate at the top.": "المبالغ بالعملات الأخرى محوّلة بسعر الصرف المبيّن أعلاه.", "You pay back the exact people who paid for you.": "يُسدَّد كل مبلغ مباشرةً للشخص الذي دفعه عنك.", "If something looks wrong, tell the trip organizer.": "في حال وجود أي ملاحظة على هذا الكشف، يرجى مراجعة منظم الرحلة.", "Print or save as PDF": "طباعة / حفظ PDF"});
Object.assign(AR, {"Financial Statement": "كشف حساب مالي", "Family Financial Statement": "كشف حساب مالي للعائلة", "Trip Financial Statement": "الكشف المالي للرحلة", "Payment Receipt": "إيصال دفع", "Balance due": "الرصيد المستحق عليك", "Balance in your favour": "الرصيد المستحق لك", "Payments due": "مبالغ مستحقة الدفع", "Amounts receivable": "مبالغ مستحقة القبض", "Payee": "المستفيد", "Your share of expenses": "حصتك من المصاريف", "Family share of expenses": "حصة العائلة من المصاريف", "Expenses paid by you": "مصاريف مسدَّدة من قِبلك", "Expenses paid by the family": "مصاريف مسدَّدة من قِبل العائلة", "Settlements paid": "تسويات مدفوعة", "Settlements received": "تسويات مقبوضة", "Statement period": "فترة الكشف", "Date of issue": "تاريخ الإصدار", "Share of an expense totalling {a}": "حصتك من مصروف إجماليه {a}", "Expense settled by you": "مصروف مسدَّد من قِبلك", "Expense settled by {a}": "مصروف مسدَّد من قِبل {a}", "Settlement to {a}": "دفعة تسوية إلى {a}", "Settlement from {a}": "دفعة تسوية من {a}", "Debit": "مدين", "Credit": "دائن", "Dr": "مدين", "Cr": "دائن", "settled": "مسدَّد", "Debit entries are your share of each expense. Credit entries are expenses you paid and settlements you made.": "القيود المدينة تمثل حصتك من كل مصروف، والقيود الدائنة تمثل المصاريف التي سددتها والتسويات التي دفعتها.", "Amounts in other currencies are converted at the exchange rates shown above.": "المبالغ بالعملات الأخرى محوّلة بأسعار الصرف المبيّنة أعلاه.", "Each amount is settled directly with the person who paid it on your behalf.": "يُسدَّد كل مبلغ مباشرةً إلى الشخص الذي دفعه نيابةً عنك.", "Please report any discrepancy to the trip organiser.": "يرجى إبلاغ منظم الرحلة عن أي اختلاف في هذا الكشف.", "Amounts in red are owed (debit). Amounts in green are paid or owed to you (credit).": "المبالغ باللون الأحمر مستحقة عليك (مدين)، والمبالغ باللون الأخضر مدفوعة أو مستحقة لك (دائن).", "There are no outstanding amounts on this account.": "لا توجد مبالغ مستحقة على هذا الحساب.", "Description": "البيان", "Allocation by person": "توزيع المبلغ على الأشخاص", "Payable to {a}": "مستحق لـ {a}", "Payer": "الدافع", "Entered by": "أُدخل بواسطة", "Unallocated amount": "مبلغ غير موزّع", "Expense details": "تفاصيل المصاريف", "Expenses by category": "المصاريف حسب الفئة", "Summary by member": "ملخص حسب الفرد", "Total trip expenses": "إجمالي مصاريف الرحلة", "Prepared for": "مُعدّ لـ", "Share of expenses": "الحصة من المصاريف", "Expenses paid": "المصاريف المسدَّدة", "No expenses recorded": "لا توجد مصاريف مسجّلة", "expenses": "مصاريف", "Shared trip expenses": "المصاريف المشتركة للرحلة", "Print or save as PDF": "طباعة أو حفظ PDF", "Final statements": "الكشوف المالية الختامية", "Download all statements": "تنزيل جميع الكشوف", "Download all family statements": "تنزيل كشوف جميع العائلات", "All receipts": "جميع الإيصالات", "One receipt for each bill": "إيصال لكل مصروف", "Family financial statements": "كشوف الحسابات المالية للعائلات", "Personal financial statements": "كشوف الحسابات المالية الشخصية", "Every expense, with each person's share": "كل مصروف مع حصة كل فرد"});
Object.assign(AR, {'Financial statement':'كشف حساب مالي'});
// S.nav is a stack of route ids. The first entry is the tab root.
// Family roots: home, trip, news, mine (+ ideas, money from Home).
// Organizer roots: dash, build, inbox, omoney (+ msgs, people, settings from the Dashboard).
const FAM_TABS = () => [['home', 'home', 'Home'], (can('view_plan') || can('view_places')) && ['trip', 'plan', 'Trip'], ['news', 'megaphone', 'News'], ['mine', 'more', 'Mine']].filter(Boolean);
const ORG_TABS = () => [['dash', 'dash', 'Dashboard'], ['build', 'plan', 'Plan'], ['inbox', 'ideas', 'Ideas'], ['omoney', 'money', 'Money']];
const navTabs = () => isAdmin() ? ORG_TABS() : FAM_TABS();
S.nav = LS.get('nav', null) || [];
function navFix() {
  const roots = navTabs().map(x => x[0]).concat(isAdmin() ? ['msgs', 'people', 'settings'] : ['ideas', 'money']);
  if (!S.nav.length || !roots.includes(S.nav[0])) S.nav = [isAdmin() ? 'dash' : 'home'];
  // drop pages this person can no longer open
  while (S.nav.length > 1 && !routeInfo(S.nav[S.nav.length - 1]).ok) S.nav.pop();
}
const curRoute = () => S.nav[S.nav.length - 1];
function navGo(route, reset) {
  closeSheet();
  if (navTabs().some(x => x[0] === route)) reset = true;
  if (reset) S.nav = [route]; else if (curRoute() !== route) S.nav.push(route);
  LS.set('nav', S.nav); S.anim = true;
  try { navigator.vibrate && navigator.vibrate(6); } catch {}
  const go = () => { render(); scrollTo(0, 0); };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { S.anim = false; document.startViewTransition(go); } else go();
}
function navBack() { if (S.nav.length > 1) { S.nav.pop(); LS.set('nav', S.nav); S.anim = true; closeSheet(); render(); scrollTo(0, 0); } }
// old tab names and plan segments -> new routes (keeps every existing button working)
function mapOld(kind, k) {
  const org = isAdmin();
  if (kind === 'tab') return ({ home: org ? 'dash' : 'home', plan: org ? 'build' : 'trip', ideas: org ? 'inbox' : 'ideas', money: org ? 'omoney' : 'money', more: org ? 'settings' : 'mine.profile', photos: org ? 'build' : 'trip' })[k] || k;
  if (kind === 'seg') return org ? ({ days: 'build.days', places: 'build.places', groups: 'build.groups', todo: 'build.todos' })[k] : ({ days: 'trip.days', places: 'trip.places', groups: 'mine.groups', todo: 'mine.todos' })[k];
}
const ROOTS = new Set(['home', 'trip', 'news', 'mine', 'ideas', 'money', 'dash', 'build', 'inbox', 'omoney', 'msgs', 'people', 'settings']);
const navTile = (route, icon, label, sub, badge) => `<button class="navrow ir" data-a="go" data-k="${route}"><span class="lead it it-${icon}">${ico(icon, 20)}</span><span class="tx"><b>${t(label)}</b>${sub ? `<small>${sub}</small>` : ''}</span>${badge ? `<span class="pill">${badge}</span>` : ''}<span class="chev flip">${ico('chev', 18)}</span></button>`;
const navRow = (route, lead, title, sub, end) => `<button class="navrow" data-a="go" data-k="${route}"><span class="lead">${lead}</span><span class="tx"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${end ? `<span class="end">${end}</span>` : ''}<span class="chev flip">${ico('chev', 18)}</span></button>`;
const tiles = (arr, head) => { const a = arr.filter(Boolean); return a.length ? `${head ? `<h2 class="gh">${head}</h2>` : ''}<div class="card list grp">${a.join('')}</div>` : ''; };
const nDay = d => tripDays().indexOf(d) + 1;

function routeInfo(r) {
  const d = D(), org = isAdmin();
  const R = (title, render, ok = true) => ({ title, render, ok });
  if (r.startsWith('day:')) { const day = r.slice(4); return R(t('Day') + ' ' + (nDay(day) || '') + (d.days.find(x => x.day === day)?.title ? ' · ' + trT(d.days.find(x => x.day === day).title) : ''), () => dayBlock(day) + dayNav(day), can('view_plan')); }
  switch (r) {
    /* ---------- family ---------- */
    case 'home': return R(trip().name, famHome);
    case 'trip': return R(t('Trip'), () => tiles([
      can('view_plan') && navTile('trip.cairo', 'places', 'Cairo plan', t('Map, days and places')),
      can('view_plan') && navTile('trip.days', 'plan', 'Days', tripDays().length + ' ' + t('days')),
      can('view_places') && navTile('trip.places', 'places', 'Places', d.places.length + ' ' + t('places')),
      navTile('trip.info', 'info', 'Trip info', d.info.length + ' ' + t('cards'))]) + (can('view_plan') ? `<h2>${t('Days')}</h2>${daysList()}` : ''), can('view_plan') || can('view_places'));
    case 'trip.days': return R(t('Days'), daysList, can('view_plan'));
    case 'trip.cairo': return R(t('Cairo plan'), cairoPlan, can('view_plan'));
    case 'build.cairo': return R(t('Cairo plan'), cairoPlan, org);
    case 'trip.places': return R(t('Places'), placesPart, can('view_places'));
    case 'trip.info': return R(t('Trip info'), infoPart);
    case 'news': return R(t('News'), annSection);
    case 'mine': return R(t('Mine'), () => {
      const myG = d.arrangements.filter(a => myGroup(a)).length, open = myTasks().filter(tk => !tk.done[me()]).length;
      return `<div class="card me-card"><div class="row">${avatar(me(), 'lg')}<div class="grow"><h3>${esc(nameOf(d.me.id))}</h3><div class="small muted">@${esc(d.me.username)}${d.me.household ? ' · ' + esc(trT(d.me.household)) : ''}</div></div></div></div>` +
        tiles([can('view_plan') && navTile('mine.groups', 'people', 'My groups', myG + ' ' + t('groups')), can('view_plan') && navTile('mine.todos', 'todo', 'My to-dos', open + ' ' + t('left'), open || ''), navTile('mine.profile', 'more', 'My profile', t('Photo, password, language'))]);
    });
    case 'mine.groups': return R(t('My groups'), () => { const l = d.arrangements; return l.length ? l.map(ar => arrangementCard(ar)).join('') : emptyState('🚐', t('No groups yet.'), t('The organizer will put you in cars, rooms and activity groups here.')); }, can('view_plan'));
    case 'mine.todos': return R(t('My to-dos'), () => { const l = myTasks(); return l.length ? `<div class="card list">${l.map(taskRow).join('')}</div>` : emptyState('✅', t('Nothing to do yet.')); }, can('view_plan'));
    case 'mine.profile': return R(t('My profile'), moreView);
    case 'ideas': return R(t('Ideas'), ideasView, can('view_ideas'));
    case 'money': return R(t('Money'), moneyView, can('view_money'));
    /* ---------- organizer ---------- */
    case 'dash': return R(t('Dashboard'), orgDash, org);
    case 'build': return R(t('Plan builder'), () => tiles([
      navTile('build.cairo', 'places', 'Cairo plan', t('Map, days and places')),
      navTile('build.days', 'plan', 'Days', d.itinerary.length + ' ' + t('activities'), tripDays().filter(x => !d.days.find(y => y.day === x)?.brief).length || ''),
      navTile('build.places', 'places', 'Places', d.places.length + ' ' + t('places')),
      navTile('build.groups', 'people', 'Groups', d.arrangements.length + ' ' + t('groupings')),
      navTile('build.todos', 'todo', 'To-dos', d.tasks.length + ' ' + t('to-dos'))]), org);
    case 'build.days': return R(t('Days'), () => `<p class="small muted">${t('A red tag means the day has no brief yet. Tap a day to edit it.')}</p>` + daysList(true), org);
    case 'build.places': return R(t('Places'), placesPart, org);
    case 'build.groups': return R(t('Groups'), () => { S.planSeg = 'groups'; return planView().replace(/^<div class="seg seg4">[\s\S]*?<\/div>/, ''); }, org);
    case 'build.todos': return R(t('To-dos'), () => { S.planSeg = 'todo'; return planView().replace(/^<div class="seg seg4">[\s\S]*?<\/div>/, ''); }, org);
    case 'msgs': return R(t('Messages'), () => tiles([navTile('msgs.ann', 'megaphone', 'Announcements', d.announcements.length + ' ' + t('sent')), navTile('msgs.votes', 'vote', 'Votes', d.announcements.filter(a => a.poll).length + ' ' + t('votes')), navTile('msgs.info', 'info', 'Trip info cards', d.info.length + ' ' + t('cards'))]) + `<button class="btn block" data-a="announce" style="margin-top:12px">${ico('plus', 18)} ${t('New announcement')}</button>`, org);
    case 'msgs.ann': return R(t('Announcements'), annSection, org);
    case 'msgs.votes': return R(t('Votes'), votesPart, org);
    case 'msgs.info': return R(t('Trip info cards'), infoPart, org);
    case 'inbox': return R(t('Ideas inbox'), ideasView, org);
    case 'omoney': return R(t('Money'), () => { const b = balances();
      return moneyHead() + tiles([navTile('omoney.overview', 'vote', 'Overview', t('Totals and budget')), navTile('omoney.bills', 'money', 'All bills', d.expenses.length + ' ' + t('bills') + (openDebts() ? ' · ' + t('{a} to settle', { a: openDebts() }) : ''), openDebts() || ''),
        navTile('omoney.payers', 'people', 'Payer accounts', t('What each payer wants back, and from whom')), navTile('omoney.balances', 'people', 'Balances', t('Who owes what'))]) +
        `<h2>${t('Tools')}</h2><div class="card list">${[['finalbills', '📧', 'Final statements'], ['rates', '💱', 'Exchange rates'], ['csv', '📄', 'Export CSV']].map(([a, e, l]) => `<button class="navrow" data-a="${a}"><span class="lead">${e}</span><span class="tx"><b>${t(l)}</b></span><span class="chev flip">${ico('chev', 18)}</span></button>`).join('')}</div>` +
        `<button class="btn fab" data-a="expenseform">${ico('plus', 18)} ${t('Add expense')}</button>`; }, org);
    case 'omoney.overview': case 'omoney.bills': case 'omoney.balances': case 'omoney.settle':
      return R(t(({ overview: 'Overview', bills: 'All bills', balances: 'Balances', settle: 'All bills' })[r.split('.')[1]]), () => { S.moneyTab = ({ overview: 'overview', bills: 'expenses', balances: 'balances', settle: 'expenses' })[r.split('.')[1]]; return moneyView().replace(/<div class="seg seg4">[\s\S]*?<\/div>/, ''); }, org);
    case 'omoney.payers': return R(t('Payer accounts'), payersView, org);
    case 'people': return R(t('People'), peoplePart, org);
    case 'settings': return R(t('Settings'), () => `<div class="card list">${[['tripsettings', '🎨', 'Trip settings', t('Name, dates, welcome message')], ['preview', '👁️', 'Open a member account', t('See the app as any family member')], ['resethints', '💡', 'Show tips again', '']].map(([a, e, l, sub]) => `<button class="navrow" data-a="${a}"><span class="lead">${e}</span><span class="tx"><b>${t(l)}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="chev flip">${ico('chev', 18)}</span></button>`).join('')}</div>${startHere(true)}<h2>${t('My account')}</h2>` + moreView(), org);
  }
  return R(trip().name, () => emptyState('🧭', t('This page is not available.')), false);
}

function famHome() {
  const p = tripPhase(), d = D();
  const next = can('view_plan') ? (p.phase === 'during' ? today() : p.phase === 'before' ? trip().start : null) : null;
  const nd = next && d.days.find(x => x.day === next);
  const newsN = unseenAnnouncements().length, open = myTasks().filter(tk => !tk.done[me()]).length;
  const b = can('view_money') ? (balances()[me()] || { net: 0 }) : null; const n = b ? fromBase(b.net) : 0;
  return `<div class="greet2"><div class="grow"><div class="gn">${greet()}${S.lang === 'ar' ? '،' : ','} ${esc(nameOf(d.me.id).split(' ')[0])}</div></div><button class="gav" data-a="go" data-k="mine.profile" aria-label="${t('My profile')}">${avatar(me(), 'lg')}</button></div>
  ${!d.me.avatar ? `<div class="card tap" data-a="myavatar"><div class="row">${avatar(me(), 'lg')}<div class="grow"><b>📸 ${t('Add your photo')}</b><div class="small muted">${t('So the family can see who is who.')}</div></div><span class="btn sm">${t('Add')}</span></div></div>` : ''}
  <div class="ticket tap" ${next ? `data-a="go" data-k="day:${next}"` : 'data-a="party"'}><svg class="tk-pyr" aria-hidden="true" viewBox="0 0 250 110" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M10 108 75 30l65 78M75 30l16 78M120 108l55-66 55 66M175 42l11 66M0 108h250"/></svg>
    <div class="tk-trip">${t('Family trip to Cairo and Hurghada')}</div>
    <div class="tk-top"><div><div class="tk-label">${next ? (p.phase === 'during' ? t('Today') : t('Next up')) + ' · ' + t('Day') + ' ' + nDay(next) : t('Family trip')}</div><div class="tk-name">${esc(nd?.title ? trT(nd.title) : trT(trip().name))}</div></div>
      <div class="tk-status">${next ? fmtDay(next, { weekday: 'short', day: 'numeric', month: 'short' }) : p.phase === 'after' ? t('Done') : ''}</div></div>
    <div class="tk-mid">${p.phase === 'before' && p.days <= 60 ? `<div class="cdwrap" data-cd="${esc(trip().start)}">${countdownHtml(trip().start)}</div>` : ''}
      ${nd && (nd.meet_time || nd.meet_place) ? `<div class="tk-sub" style="margin-top:10px">${t('Meet at')}: ${esc(nd.meet_time)} ${esc(trT(nd.meet_place))}</div>` : ''}</div>
  </div>
  ${theme().welcome ? `<div class="card note"><div class="row" style="align-items:flex-start"><span class="nicon">${ico('megaphone', 20)}</span><div class="grow"><div class="pre">${linkify(trT(theme().welcome))}</div>${trBtn(theme().welcome)}</div></div></div>` : ''}
  ${tiles([
    (can('view_plan') || can('view_places')) && navTile('trip', 'plan', 'Trip', t('Days, places, trip info')),
    navTile('news', 'megaphone', 'News', t('From the organizer'), newsN ? newsN + ' ' + t('new') : ''),
    navTile('mine', 'more', 'Mine', t('Groups, to-dos, profile'), open || ''),
    can('view_ideas') && navTile('ideas', 'ideas', 'Ideas', t('Suggest and vote')),
    can('view_money') && navTile('money', 'money', 'Money', b ? (n > 0.01 ? t('You are owed') + ' ' + money(n) : n < -0.01 ? t('You owe') + ' ' + money(-n) : t('All settled')) : '')], t('Sections'))}`;
}

function orgDash() {
  const d = D(), p = tripPhase();
  const newIdeas = d.suggestions.filter(x => x.status === 'open');
  const polls = d.announcements.filter(a => Array.isArray(a.poll));
  const owe = payBack();
  const noBrief = tripDays().filter(x => !d.days.find(y => y.day === x)?.brief);
  const spent = d.expenses.reduce((a, e) => a + toBase(e.amount, e.currency), 0);
  const alerts = [
    newIdeas.length && ['inbox', 't', t('{a} new ideas', { a: newIdeas.length }), newIdeas.slice(0, 2).map(x => trT(x.title)).join(', ')],
    ...polls.slice(0, 2).map(a => ['msgs.votes', 'n', trT(a.title), t('{a} of {b} voted', { a: Object.keys(a.votes || {}).length, b: d.members.length })]),
    openDebts() && ['omoney.bills', 'g', t('{a} payments to settle', { a: openDebts() }), t('Tick them under each bill')],
    noBrief.length && ['build.days', 't', t('{a} days need a brief', { a: noBrief.length }), noBrief.slice(0, 3).map(x => fmtDay(x, { weekday: 'short', day: 'numeric' })).join(', ')]
  ].filter(Boolean);
  return `<div class="stats3"><div><b>${p.phase === 'before' ? p.days : p.phase === 'during' ? p.n + '/' + p.of : '✓'}</b><small>${p.phase === 'before' ? t('days left') : p.phase === 'during' ? t('trip day') : t('done')}</small></div>
    <div><b>${d.members.length}</b><small>${t('people')}</small></div><div><b>${money(fromBase(spent))}</b><small>${t('spent')}</small></div></div>
  ${startHere(false)}
  <h2 class="gh">${t('Needs your attention')}</h2>
  ${alerts.length ? `<div class="card list grp">${alerts.map(([r, c, ttl, sub]) => `<button class="navrow ir" data-a="go" data-k="${r}"><span class="lead it it-al-${c}">${ico(c === 'g' ? 'money' : c === 'n' ? 'vote' : 'plan', 20)}</span><span class="tx"><b>${esc(ttl)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="chev flip">${ico('chev', 18)}</span></button>`).join('')}</div>` : `<div class="card small muted">✅ ${t('Nothing waiting for you right now.')}</div>`}
  ${tiles([navTile('build', 'plan', 'Plan builder', t('Days, places, groups, to-dos')), navTile('msgs', 'megaphone', 'Messages', t('News, votes, trip info')),
    navTile('inbox', 'ideas', 'Ideas inbox', t('New, planned, declined'), newIdeas.length || ''), navTile('omoney', 'money', 'Money', t('Bills, balances, settle up')),
    navTile('people', 'people', 'People', d.members.length + ' ' + t('people')), navTile('settings', 'organize', 'Settings', t('Trip, account, preview'))], t('Manage'))}`;
}

function daysList(editor) {
  const d = D();
  return `<div class="card list grp days">${tripDays().map(x => { const dd = d.days.find(y => y.day === x); const items = d.itinerary.filter(i => i.day === x).length;
    return navRow('day:' + x, `<span class="cal${x === (tripPhase().phase === 'during' ? today() : trip().start) ? ' on' : ''}"><i>${fmtDay(x, { weekday: 'short' })}</i><b>${pd(x).getDate()}</b></span>`, esc(dd?.title ? trT(dd.title) : t('Day') + ' ' + nDay(x)), fmtDay(x, { weekday: 'long', day: 'numeric', month: 'short' }) + (items ? ' · ' + items + ' ' + t('activities') : ''),
      editor ? (dd?.brief ? `<span class="badge good">${t('Ready')}</span>` : `<span class="badge bad">${t('No brief')}</span>`) : (x === today() ? `<span class="badge good">${t('Today')}</span>` : '')); }).join('')}</div>`;
}
function dayNav(day) {
  const all = tripDays(), i = all.indexOf(day), prev = all[i - 1], next = all[i + 1];
  const go = (x, l) => x ? `<button class="btn sec sm" data-a="swapday" data-k="${x}">${l}</button>` : '<span></span>';
  return `<div class="row between" style="margin-top:12px">${go(prev, '‹ ' + t('Previous day'))}${go(next, t('Next day') + ' ›')}</div>`;
}
function infoPart() {
  const d = D();
  return (can('announce') ? `<button class="btn block" data-a="editinfo" style="margin-top:8px">${ico('plus', 16)} ${t('Add a card')}</button>` : '') +
    (d.info.map(ic => `<details class="card" ${S.trOn.has(hashS([ic.title, ic.body].filter(x => x && String(x).trim()).join('\u0001'))) ? 'open' : ''}><summary class="row" style="cursor:pointer;list-style:none"><span style="font-size:22px">${esc(ic.icon)}</span><b class="grow">${esc(trT(ic.title))}</b>${can('announce') ? `<button class="btn ghost sm" data-a="editinfo" data-k="${ic.id}">${t('Edit')}</button>` : '›'}</summary><div class="pre" style="margin-top:8px">${linkify(trT(ic.body))}</div>${trBtn(ic.title, ic.body)}</details>`).join('')
    || emptyState('🧳', t('Nothing here yet'), can('announce') ? t('Add what the family needs to know before coming: internet and SIM cards, money and cash, visa and passports, weather and clothes, power plugs, emergency numbers.') : t('The organizer will add travel tips here.')));
}
function votesPart() {
  const l = D().announcements.filter(a => Array.isArray(a.poll));
  return l.length ? l.map(a => `<div class="card"><h3>${esc(trT(a.title))}</h3><div class="small muted">${t('{a} of {b} voted', { a: Object.keys(a.votes || {}).length, b: D().members.length })}</div>${pollBlock(a)}
    <div class="row" style="margin-top:8px"><button class="btn sec sm" data-a="announce" data-k="${a.id}">${t('Edit')}</button></div></div>`).join('')
    : emptyState('🗳️', t('No votes yet.'), t('Make a new announcement and add choices to start a vote.'), `<button class="btn" data-a="announce">${ico('plus', 16)} ${t('New announcement')}</button>`);
}
function peoplePart() {
  const d = D();
  return tiles([navTile('', 'plus', 'Add a family member', d.members.length + ' ' + t('people')).replace('data-a="go" data-k=""', 'data-a="member"'),
    isMain() && navTile('', 'people', 'Co-organizers', d.members.filter(x => x.role === 'admin').length + ' ' + t('organizers')).replace('data-a="go" data-k=""', 'data-a="organizers"')]) +
    `<h2>${t('Family')}</h2><div class="card list">${d.members.map(x => `<button class="navrow" data-a="member" data-k="${x.id}"><span class="lead">${avatar(x.id)}</span><span class="tx"><b>${esc(nameOf(x.id))}${x.role === 'admin' ? ' <span class="badge brand">★</span>' : ''}</b><small>${S.ids && S.ids[x.id] ? `<span dir="ltr">ID ${esc(S.ids[x.id])}</span>` : '@' + esc(x.username)}${x.household ? ' · ' + esc(trT(x.household)) : ''}</small></span><span class="end">${t('Edit')}</span></button>`).join('')}</div>`;
}
function moneyHead() {
  const mine = balances()[me()] || { paid: 0, share: 0, net: 0 };
  const spent = D().expenses.reduce((a, e) => a + toBase(e.amount, e.currency), 0);
  return `<div class="row between" style="margin-top:4px"><span class="small muted">${t('Display currency')}</span><div class="chips" style="padding:0;flex-wrap:wrap;justify-content:flex-end;overflow:visible;gap:6px">${CURS.map(c => `<span class="chip ${S.cur === c ? 'on' : ''}" data-a="cur" data-k="${c}">${t(c)}</span>`).join('')}</div></div><div class="small muted" style="margin:2px 0 6px;text-align:end">${rateLine()}</div>
  <div class="card"><div class="eyebrow">${t('Trip total')}</div><div class="money-big">${money(fromBase(spent))}</div><div class="small muted">${t('Your balance')}: <b class="${mine.net > 0.005 ? 'good' : mine.net < -0.005 ? 'bad' : ''}">${mine.net > 0.005 ? t('You are owed') + ' ' + money(fromBase(mine.net)) : mine.net < -0.005 ? t('You owe') + ' ' + money(Math.abs(fromBase(mine.net))) : t('All settled')}</b></div></div>`;
}

/* ---------------- sheets ---------------- */
function openSheet(fn) { sheetRender = fn; rerenderSheet(); document.body.style.overflow = 'hidden'; }
function rerenderSheet() {
  if (!sheetRender) return;
  const root = $('#sheet-root'); const old = $('.sheet', root); const scroll = old ? old.scrollTop : 0;
  const a = document.activeElement; const focusKey = a && root.contains(a) ? (a.dataset.bind || a.name) : null; const sel = focusKey && a.selectionStart;
  root.innerHTML = `<div class="sheet-bg" data-a="bgclose"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${sheetRender()}</div></div>`;
  const sh = $('.sheet', root); sh.scrollTop = scroll;
  if (focusKey) { const el = $(`[data-bind="${focusKey}"],[name="${focusKey}"]`, root); if (el) { el.focus(); try { el.setSelectionRange(sel, sel); } catch {} } }
  hydratePhotos(root);
}
function closeSheet() { sheetRender = null; F = null; $('#sheet-root').innerHTML = ''; document.body.style.overflow = ''; }
const sheetHead = title => `<div class="sh"><h2>${title}</h2><button class="icon-btn" data-a="close" aria-label="${t('Close')}">${ico('x', 18)}</button></div>`;
const field = (label, html) => `<label class="f"><span>${label}</span>${html}</label>`;
const inp = (k, v, attrs = '') => `<input class="i" data-bind="${k}" value="${esc(v ?? '')}" ${attrs}>`;
const txt = (k, v, attrs = '') => `<textarea class="i" data-bind="${k}" ${attrs}>${esc(v ?? '')}</textarea>`;
function confirmSheet(text, onYes, yes = 'Yes, delete') {
  const prev = sheetRender, prevF = F;
  F = { __confirm: onYes, __prev: prev, __prevF: prevF };
  openSheet(() => `${sheetHead(t('Are you sure?'))}<p>${esc(text)}</p><div class="actions"><button class="btn sec" data-a="confirmno">${t('Cancel')}</button><button class="btn" style="background:var(--bad)" data-a="confirmyes">${t(yes)}</button></div>`);
}
function setPath(obj, path, val) { const ks = path.split('.'); let o = obj; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]] ??= {}; o[ks.at(-1)] = val; }

/* announcement */
function announceSheet(id) {
  const a = D().announcements.find(x => x.id === id) || { title: '', body: '', pinned: false };
  F = { id: a.id || '', title: a.title, body: a.body, pinned: a.pinned, audience: [...(a.audience || [])], poll: a.poll ? a.poll.map(o => { const q = po(o); return { ...q, photos: [...q.photos] }; }) : null };
  openSheet(() => `${sheetHead(id ? t('Edit') : t('New announcement'))}
    ${field(t('Title'), inp('title', F.title))}${field(t('Details'), txt('body', F.body))}
    <label class="row" style="margin-top:12px"><input type="checkbox" class="switch" data-bind="pinned" ${F.pinned ? 'checked' : ''}> ${t('Pinned')}</label>
    <div class="card" style="margin-top:14px"><label class="row"><input type="checkbox" class="switch" data-a2="polltoggle" ${F.poll ? 'checked' : ''}> <b>🗳️ ${t('Add a vote')}</b></label>
      ${F.poll ? `<p class="small muted" style="margin:6px 0">${t('Everyone picks one option. They can change it any time. You see who chose what.')}</p>
        ${F.poll.map((o, i) => `<div class="popted"><div class="row"><span class="stepn">${i + 1}</span><input class="i grow" data-bind="poll.${i}.text" value="${esc(o.text)}" placeholder="${t('Option')} ${i + 1}">${F.poll.length > 2 ? `<button class="btn danger sm" data-a="pollrm" data-k="${i}">×</button>` : ''}</div>
          <input class="i" style="margin-top:6px" data-bind="poll.${i}.price" value="${esc(o.price)}" placeholder="${t('Price (optional), e.g. about $3,000')}">
          <div class="row wrap-r" style="gap:6px;margin-top:6px">${o.photos.map((x, j) => `<div class="pthumb">${pthumb(x)}<button data-a="pollphrm" data-k="${i}" data-v="${j}">×</button></div>`).join('')}
            <button class="btn ghost sm" data-a="pollph" data-k="${i}">${ico('cam', 16)} ${t('Add photos')}</button></div></div>`).join('')}
        <button class="btn ghost sm" style="margin-top:6px" data-a="polladd">${ico('plus', 16)} ${t('Add option')}</button>${id ? `<p class="small muted">${t('Changing the options keeps the votes by number.')}</p>` : ''}` : ''}</div>
    <label class="f"><span>👁️ ${t('Who can see this announcement')}</span></label>${audiencePicker('audience')}
    <div class="actions">${id ? `<button class="btn danger" data-a="delann">${t('Delete')}</button>` : ''}<button class="btn" data-a="saveann">${t('Save')}</button></div>`);
}
/* day */
function daySheet(day) {
  const d = D().days.find(x => x.day === day) || {};
  F = { day, title: d.title || '', brief: d.brief || '', meet_time: d.meet_time || '', meet_place: d.meet_place || '', wear: d.wear || '', bring: d.bring || '', cover: d.cover || '' };
  openSheet(() => `${sheetHead(t('Edit day') + ' · ' + fmtDay(day))}
    ${field(t('Title'), inp('title', F.title))}
    ${field(t('Brief'), txt('brief', F.brief, 'rows="5"'))}
    <div class="two">${field(t('Meeting time'), inp('meet_time', F.meet_time, 'placeholder="08:00"'))}${field(t('Meeting point'), inp('meet_place', F.meet_place))}</div>
    ${field(t('What to wear'), inp('wear', F.wear))}${field(t('What to bring'), inp('bring', F.bring))}
    ${coverPicker(D().photos.filter(p => p.day === day), { day })}
    <div class="actions"><button class="btn" data-a="saveday">${t('Save')}</button></div>`);
}
function coverPicker(photos, ctx) {
  return `<label class="f"><span>${t('Cover photo')}</span></label>
    ${F.cover ? `<div class="day-cover" style="margin:0 0 8px">${pimg(F.cover)}</div>` : ''}
    <div class="row wrap-r" style="gap:6px"><button class="btn sec sm" data-a="uploadcover" data-ctx='${esc(JSON.stringify(ctx))}'>${ico('cam', 16)} ${t('Upload photo')}</button>
    ${F.cover ? `<button class="btn danger sm" data-a="pickcover" data-k="">${t('Remove cover')}</button>` : ''}</div>
    ${photos.length ? `<div class="small muted" style="margin-top:8px">${t('Choose from photos')}</div><div class="gallery" style="margin-top:4px">${photos.slice(0, 12).map(p => `<div class="g" data-a="pickcover" data-k="${p.id}" style="${p.id === F.cover ? 'outline:3px solid var(--brand)' : ''}">${pimg(p.id)}</div>`).join('')}</div>` : ''}`;
}
/* itinerary item */
function itemSheet(id, preset = {}) {
  const i = D().itinerary.find(x => x.id === id) || Object.assign({ day: trip().start, time: '', title: '', details: '', place: '', place_id: '' }, preset);
  F = { id: i.id || '', day: i.day, time: i.time, title: i.title, details: i.details, place: i.place, place_id: i.place_id || '' };
  openSheet(() => `${sheetHead(id ? t('Edit') : t('Add activity'))}
    <div class="two">${field(t('Day'), `<select class="i" data-bind="day">${tripDays().map((d, n) => `<option value="${d}" ${F.day === d ? 'selected' : ''}>${n + 1} · ${fmtDay(d)}</option>`).join('')}</select>`)}
    ${field(t('Time'), inp('time', F.time, 'type="time"'))}</div>
    ${field(t('Title'), inp('title', F.title))}${field(t('Details'), txt('details', F.details))}
    ${field(t('Place'), `<select class="i" data-bind="place_id"><option value="">—</option>${D().places.map(p => `<option value="${p.id}" ${F.place_id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`)}
    ${field(t('Location note'), inp('place', F.place))}
    <div class="actions">${id ? `<button class="btn danger" data-a="delitem">${t('Delete')}</button>` : ''}<button class="btn" data-a="saveitem">${t('Save')}</button></div>`);
}
/* place */
const PLACE_FIELDS = [['address', '📍', 'Address'], ['hours', '🕘', 'Opening hours'], ['price', '🎟️', 'Tickets & prices'], ['phone', '📞', 'Phone'],
  ['website', '🌐', 'Website'], ['booking', '🧾', 'Booking / reservation'], ['duration', '⏱️', 'How long we stay'], ['best_time', '🌤️', 'Best time to go'],
  ['getting_there', '🚐', 'How we get there'], ['dress', '👗', 'Dress code'], ['bring', '🎒', 'What to bring'], ['kids', '🧒', 'For the kids'],
  ['food', '🍽️', 'Food & drinks'], ['accessibility', '♿', 'Walking / accessibility'], ['rules', '⚠️', 'Rules & warnings'], ['contact', '🙋', 'Our contact person']];
function detailValue(k, v) {
  if (k === 'phone') return v.split(/[,\n]/).map(x => x.trim()).filter(Boolean).map(x => `<a href="tel:${esc(x.replace(/[^+\d]/g, ''))}">${esc(x)}</a>`).join(', ');
  if (k === 'website' && /^https?:/.test(v)) return `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v.replace(/^https?:\/\//, ''))}</a>`;
  if (k === 'address') return `${nl2br(v)} · <a href="https://maps.google.com/?q=${encodeURIComponent(v)}" target="_blank" rel="noopener">${t('Map')}</a>`;
  return linkify(v);
}
function placeSheet(id) {
  sheetRender = null; F = null;
  openSheet(() => {
    const p = D().places.find(x => x.id === id); if (!p) return sheetHead('—');
    const photos = D().photos.filter(x => x.place_id === id); const cover = p.cover || photos[0]?.id;
    const when = D().itinerary.filter(i => i.place_id === id);
    return `${sheetHead(esc(trT(p.name)))}
      ${cover ? `<div class="day-cover" style="height:220px;margin:0" data-a="lightbox" data-list="place:${id}" data-i="${Math.max(0, photos.findIndex(x => x.id === cover))}">${pimg(cover)}</div>` :cpPhotoFor(p.name) ? `<div class="day-cover" style="height:220px;margin:0"><img src="${cpPhotoFor(p.name)}" alt="${esc(p.name)}"></div>` : ''}
      <p class="muted small" style="margin:10px 0 0">📍 ${esc(trT(p.city))}</p>
      ${p.summary ? `<p style="font-size:17px">${linkify(trT(p.summary))}</p>` : ''}${trBtn(p.summary, p.info)}
      ${(() => { const dt = p.details || {}; const rows = PLACE_FIELDS.filter(([k]) => (dt[k] || '').trim()).map(([k, ic, l]) => `<div class="li" style="align-items:flex-start"><span style="font-size:20px">${ic}</span><div class="grow"><div class="small muted" style="font-weight:700">${t(l)}</div><div class="pre">${detailValue(k, dt[k])}</div></div></div>`);
        (dt.fields || []).filter(f => (f.label || f.value)).forEach(f => rows.push(`<div class="li" style="align-items:flex-start"><span style="font-size:20px">▪️</span><div class="grow"><div class="small muted" style="font-weight:700">${esc(trT(f.label))}</div><div class="pre">${linkify(f.value)}</div></div></div>`));
        return rows.length ? `<div class="card list">${rows.join('')}</div>` : ''; })()}
      ${p.info ? `<div class="card"><b>💡 ${t('Good to know')}</b><div class="pre" style="margin-top:4px">${linkify(trT(p.info))}</div></div>` : ''}
      ${(p.details?.links || []).filter(l => l.url).length ? `<div class="card"><b>🔗 ${t('Links')}</b>${p.details.links.filter(l => l.url).map(l => `<div style="margin-top:6px"><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label ? trT(l.label) : l.url)}</a></div>`).join('')}</div>` : ''}
      ${when.length ? `<div class="card"><b>🗓️ ${t('When we go')}</b>${when.map(i => `<div class="small" style="margin-top:4px">${fmtDay(i.day)} ${esc(i.time)} · ${esc(trT(i.title))}</div>`).join('')}</div>` : ''}
      <div class="row wrap-r" style="gap:6px;margin:10px 0">
        ${p.map_url ? `<a class="btn sec sm" href="${esc(p.map_url)}" target="_blank" rel="noopener">${ico('map', 16)} ${t('Open in Maps')}</a>` : ''}
        ${can('add_photos') ? `<button class="btn sec sm" data-a="addphotos" data-place="${id}">${ico('cam', 16)} ${t('Add photos')}</button>` : ''}
        ${can('edit_places') ? `<button class="btn sec sm" data-a="editplace" data-k="${id}">${ico('edit', 16)} ${t('Edit')}</button>` : ''}
      </div>
      <h3>${t('Photos')} (${photos.length})</h3>
      ${photos.length ? `<div class="gallery">${photos.map((x, i) => `<div class="g" data-a="lightbox" data-list="place:${id}" data-i="${i}">${pimg(x.id)}</div>`).join('')}</div>` : `<p class="muted small">${t('No photos yet.')}</p>`}`;
  });
}
function placeEditSheet(id) {
  const p = D().places.find(x => x.id === id) || { name: '', city: '', summary: '', info: '', map_url: '', cover: '', sort: D().places.length + 1 };
  const dt = Object.assign({}, p.details || {}); dt.fields = [...(dt.fields || [])]; dt.links = [...(dt.links || [])];
  F = { id: p.id || '', name: p.name, city: p.city, summary: p.summary, info: p.info, map_url: p.map_url, cover: p.cover || '', sort: p.sort, details: dt };
  openSheet(() => `${sheetHead(id ? t('Edit') : t('New place'))}
    ${field(t('Name'), inp('name', F.name))}${field(t('City'), inp('city', F.city, 'list="cities"'))}
    <datalist id="cities">${[...new Set(D().places.map(p => p.city))].map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    ${field(t('Short description'), txt('summary', F.summary, 'rows="3"'))}${field(t('Good to know'), txt('info', F.info, 'rows="5"'))}
    ${field(t('Map link'), inp('map_url', F.map_url, 'type="url" placeholder="https://maps.google.com/…"'))}
    <h3 style="margin-top:18px">📋 ${t('Details')} <span class="small muted">${t('(leave empty what you do not need)')}</span></h3>
    ${PLACE_FIELDS.map(([k, ic, l]) => field(ic + ' ' + t(l), ['address', 'hours', 'price', 'getting_there', 'bring', 'kids', 'food', 'rules', 'booking'].includes(k) ? txt('details.' + k, F.details[k], 'rows="2"') : inp('details.' + k, F.details[k]))).join('')}
    <h3 style="margin-top:18px">➕ ${t('Your own fields')}</h3>
    ${F.details.fields.map((f, n) => `<div class="item-row"><div class="row"><input class="i grow" placeholder="${t('Label')}" data-bind="details.fields.${n}.label" value="${esc(f.label)}"><button class="icon-btn" data-a="delfield" data-n="${n}">${ico('x', 16)}</button></div>
      <textarea class="i" style="margin-top:6px;min-height:60px" placeholder="${t('Value')}" data-bind="details.fields.${n}.value">${esc(f.value)}</textarea></div>`).join('')}
    <button class="btn sec sm" style="margin-top:8px" data-a="addfield">${ico('plus', 16)} ${t('Add field')}</button>
    <h3 style="margin-top:18px">🔗 ${t('Links')}</h3>
    ${F.details.links.map((l, n) => `<div class="item-row"><div class="row"><input class="i grow" placeholder="${t('Label')}" data-bind="details.links.${n}.label" value="${esc(l.label)}"><button class="icon-btn" data-a="dellink" data-n="${n}">${ico('x', 16)}</button></div>
      <input class="i" style="margin-top:6px" type="url" placeholder="https://…" data-bind="details.links.${n}.url" value="${esc(l.url)}"></div>`).join('')}
    <button class="btn sec sm" style="margin-top:8px" data-a="addlink">${ico('plus', 16)} ${t('Add link')}</button>
    ${id ? coverPicker(D().photos.filter(x => x.place_id === id), { place_id: id }) : ''}
    <div class="actions">${id ? `<button class="btn danger" data-a="delplace">${t('Delete')}</button>` : ''}<button class="btn" data-a="saveplace">${t('Save')}</button></div>`);
}
/* lightbox */
function photoList(key) {
  if (key === 'all') return D().photos;
  const [k, v] = key.split(':'); return D().photos.filter(p => (k === 'day' ? p.day === v : p.place_id === v));
}
function lightbox(key, i) {
  const list = photoList(key); const p = list[i]; if (!p) return;
  const root = document.createElement('div'); root.className = 'lightbox';
  const pl = p.place_id && D().places.find(x => x.id === p.place_id);
  root.innerHTML = `<div class="row between" style="padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px;color:#fff">
      <span class="small">${i + 1} / ${list.length}</span><button class="icon-btn" data-lb="x" style="background:#333;color:#fff">${ico('x', 18)}</button></div>
    <img data-photo="${p.id}" alt="">
    <div class="cap"><div class="grow small">${p.caption ? esc(trT(p.caption)) + '<br>' : ''}${esc(nameOf(p.author))} · ${ago(p.created_at)}${pl ? ' · 📍 ' + esc(pl.name) : ''}${p.day ? ' · ' + fmtDay(p.day) : ''}</div>
      ${i > 0 ? `<button class="icon-btn" data-lb="prev" style="background:#333;color:#fff"><span class="flip">‹</span></button>` : ''}
      ${i < list.length - 1 ? `<button class="icon-btn" data-lb="next" style="background:#333;color:#fff"><span class="flip">›</span></button>` : ''}
      ${p.author === me() || isAdmin() ? `<button class="btn danger sm" data-lb="del">${t('Delete')}</button>` : ''}</div>`;
  document.body.appendChild(root); hydratePhotos(root);
  let x0 = null; root.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; const rtl = S.lang === 'ar';
    if (Math.abs(dx) > 60) { const next = (dx < 0) !== rtl ? i + 1 : i - 1; if (list[next]) { root.remove(); lightbox(key, next); } } x0 = null; });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-lb]'); if (!b) return; const k = b.dataset.lb; root.remove();
    if (k === 'prev') lightbox(key, i - 1); if (k === 'next') lightbox(key, i + 1);
    if (k === 'del') confirmSheet(t('Delete') + '?', async () => { await act('delete_photo', { id: p.id }, 'Deleted'); });
  });
}
/* ideas */
function ideaSheet() {
  F = { title: '', body: '', day: '', mode: 'group', visibility: 'public' };
  const opt = (k, v, icon, label, sub) => `<div class="card tap" data-a="ideaopt" data-k="${k}" data-v="${v}" style="margin:6px 0;${F[k] === v ? 'border-color:var(--brand);box-shadow:0 0 0 2px var(--brand)' : ''}">
    <div class="row"><span style="font-size:24px">${icon}</span><div class="grow"><b>${t(label)}</b>${sub ? `<div class="small muted">${t(sub)}</div>` : ''}</div>${F[k] === v ? '✅' : ''}</div></div>`;
  const n = x => `<span class="stepn">${x}</span>`;
  openSheet(() => `${sheetHead('💡 ' + t('Suggest a place'))}
    <p class="small muted" style="margin:0 0 4px">${t('Four quick questions. It takes less than a minute.')}</p>
    ${field(n(1) + t('Where do you want to go?'), inp('title', F.title, 'placeholder="' + t('e.g. Dolphin House, Hurghada Marina, Al-Azhar Park') + '"'))}
    ${field(n(2) + t('Why do you want to go?'), txt('body', F.body, `rows="3" placeholder="${t('e.g. The kids would love to see the dolphins')}"`))}
    <label class="f"><span>${n(3)}${t('Alone or with a group?')}</span></label>
    <div class="two">${opt('mode', 'alone', '🧍', 'Alone')}${opt('mode', 'group', '👨‍👩‍👧', 'With a group')}</div>
    <label class="f"><span>${n(4)}${t('Who should see it?')}</span></label>
    ${opt('visibility', 'public', '👥', 'Everyone', 'The family can see it, support it and comment')}
    ${opt('visibility', 'private', '🔒', 'Only the organizer', 'A private request just for the organizer')}
    ${field('🗓️ ' + t('For which day? (optional)'), `<select class="i" data-bind="day"><option value="">${t('Any day')}</option>${tripDays().map(d => `<option value="${d}" ${F.day === d ? 'selected' : ''}>${fmtDay(d)}</option>`).join('')}</select>`)}
    <div class="actions"><button class="btn" data-a="saveidea">🚀 ${t('Send my idea')}</button></div>`);
}
function ideaReplySheet(id) {
  const s0 = D().suggestions.find(x => x.id === id); F = { id, status: s0.status, reply: s0.reply || '' };
  const st = { open: 'Open', planned: 'Planned', declined: 'Declined' };
  openSheet(() => `${sheetHead(esc(s0.title))}
    <div class="chips wrapc">${Object.keys(st).map(k => `<span class="chip ${F.status === k ? 'on' : ''}" data-a="ideastatus" data-k="${k}">${t(st[k])}</span>`).join('')}</div>
    ${field(t('Your reply (everyone who can see the idea will read it)'), txt('reply', F.reply))}
    <div class="actions"><button class="btn" data-a="saveideareply">${t('Save')}</button></div>`);
}
/* expenses */
function expenseForm(id) {
  const e = D().expenses.find(x => x.id === id);
  const everyone = D().members.map(m => m.id);
  if (e) {
    const sp = e.split || {};
    F = { id: e.id, title: e.title, amount: String(e.amount), currency: e.currency, category: e.category, paid_by: e.paid_by, spent_on: e.spent_on, note: e.note, method: e.method || '', receipt: e.receipt || '',
      mode: sp.mode || 'exact', people: sp.people || Object.keys(e.shares), weights: sp.weights || {}, items: sp.items || [{ name: '', price: '', people: [] }],
      exact: sp.exact || Object.fromEntries(Object.entries(e.shares).map(([k, v]) => [k, String(v)])) };
    if (F.mode === 'items' && !sp.total) F.amount = '';
  } else {
    const td = today();
    F = { id: '', title: '', amount: '', currency: LS.get('lastCur2', 'USD'), category: 'food', paid_by: me(), spent_on: td, note: '', method: LS.get('lastMethod', 'cash'), receipt: '',
      mode: 'equal', people: everyone, weights: Object.fromEntries(everyone.map(i => [i, 1])), items: [{ name: '', price: '', people: [] }], exact: {} };
  }
  openSheet(expenseFormView);
}
function personChips(selected, act, extra = '') {
  return `<div class="chips wrapc">${D().members.map(m => `<span class="chip ${selected.includes(m.id) ? 'on' : ''}" data-a="${act}" data-k="${m.id}" ${extra}>${esc(nameOf(m.id).split(' ')[0])}</span>`).join('')}</div>`;
}
function expenseFormView() {
  const houses = [...new Set(D().members.map(m => m.household).filter(Boolean))];
  let modeBody = '';
  if (F.mode === 'equal' || F.mode === 'weights') {
    modeBody = `<div class="chips wrapc" style="margin-top:8px"><span class="chip" data-a="ppl" data-k="__all">✓ ${t('Everyone')}</span><span class="chip" data-a="ppl" data-k="__none">${t('Nobody')}</span>
      ${houses.map(h => `<span class="chip" data-a="ppl" data-k="h:${esc(h)}">👪 ${esc(trT(h))}</span>`).join('')}</div>
      ${F.mode === 'equal' ? personChips(F.people, 'ppl') :
      D().members.map(m => `<div class="split-person"><input type="checkbox" class="switch" data-a2="pplbox" data-k="${m.id}" ${F.people.includes(m.id) ? 'checked' : ''}>
        <span class="grow">${esc(nameOf(m.id))}</span><span class="small muted">${t('Weight')}</span><input class="i" style="width:80px" inputmode="decimal" data-bind="weights.${m.id}" value="${esc(F.weights[m.id] ?? 1)}"></div>`).join('')}`;
  } else if (F.mode === 'items') {
    modeBody = F.items.map((it, n) => `<div class="item-row">
      <div class="row"><input class="i grow" placeholder="${t('Item')}" data-bind="items.${n}.name" value="${esc(it.name)}">
      <input class="i" style="width:110px" placeholder="${t('Price')}" inputmode="decimal" data-bind="items.${n}.price" value="${esc(it.price)}">
      <button class="icon-btn" data-a="delitemrow" data-k="${n}">${ico('x', 16)}</button></div>
      <div class="chips wrapc" style="margin-top:6px"><span class="chip" data-a="itemppl" data-n="${n}" data-k="__all">${t('Everyone')}</span>
      ${D().members.map(m => `<span class="chip ${it.people.includes(m.id) ? 'on' : ''}" data-a="itemppl" data-n="${n}" data-k="${m.id}">${esc(nameOf(m.id).split(' ')[0])}</span>`).join('')}</div></div>`).join('') +
      `<button class="btn sec sm" style="margin-top:8px" data-a="additemrow">${ico('plus', 16)} ${t('Add item')}</button>`;
  } else {
    modeBody = D().members.map(m => `<div class="split-person"><span class="grow">${esc(nameOf(m.id))}</span><input class="i" style="width:120px" inputmode="decimal" placeholder="0" data-bind="exact.${m.id}" value="${esc(F.exact[m.id] ?? '')}"></div>`).join('');
  }
  return `${sheetHead(F.id ? t('Edit') : t('Add expense'))}
    ${field(t('Title'), inp('title', F.title, 'placeholder="' + t('Dinner at the marina') + '"'))}
    <div class="two">${field(F.mode === 'items' ? t('Bill total incl. tax, service and tip (optional)') : t('Amount'), inp('amount', F.amount, 'inputmode="decimal" placeholder="0"'))}
    ${field(t('Currency'), `<select class="i" data-bind="currency">${CURS.map(c => `<option ${F.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>`)}</div>
    <div class="two">${field(t('Paid by'), `<select class="i" data-bind="paid_by">${D().members.map(m => `<option value="${m.id}" ${F.paid_by === m.id ? 'selected' : ''}>${esc(nameOf(m.id))}</option>`).join('')}</select>`)}
    ${field(t('Date'), inp('spent_on', F.spent_on, 'type="date"'))}</div>
    ${field('💳 ' + t('Payment method'), `<div class="chips wrapc">${Object.entries(METHODS).map(([k, [ic, l]]) => `<span class="chip ${F.method === k ? 'on' : ''}" data-a="method" data-k="${k}">${ic} ${t(l)}</span>`).join('')}</div>`)}
    <label class="f"><span>🧾 ${t('Receipt photo')}</span></label>
    <div class="row">${F.receipt ? `<div class="g" style="width:72px;height:72px;border-radius:10px;overflow:hidden" data-a="receiptview" data-k="${F.receipt}">${pimg(F.receipt)}</div>` : ''}
      <button class="btn sec sm" data-a="receipt">${ico('cam', 16)} ${F.receipt ? t('Change photo') : t('Add receipt')}</button>${F.receipt ? `<button class="btn danger sm" data-a="rmreceipt">${t('Remove')}</button>` : ''}</div>
    ${field(t('Category'), `<div class="chips wrapc">${Object.keys(CATS).map(k => `<span class="chip ${F.category === k ? 'on' : ''}" data-a="cat" data-k="${k}">${CATS[k]} ${t(CAT_NAME[k])}</span>`).join('')}</div>`)}
    <label class="f"><span>${t('Split')}</span></label>
    <div class="seg" style="margin-top:0">${[['equal', 'Equally'], ['items', 'Who ate what'], ['weights', 'By shares'], ['exact', 'Exact amounts']].map(([k, l]) => `<button class="${F.mode === k ? 'on' : ''}" data-a="mode" data-k="${k}" style="font-size:13px;padding:8px 2px">${t(l)}</button>`).join('')}</div>
    ${modeBody}
    ${field(t('Note'), inp('note', F.note))}
    <div id="preview">${previewHtml()}</div>
    <div class="actions">${F.id ? `<button class="btn danger" data-a="delexpense">${t('Delete')}</button>` : ''}<button class="btn" data-a="saveexpense">${t('Save')}</button></div>`;
}
function previewHtml() {
  const r = computeSplit(F);
  const rows = r.shares ? Object.entries(r.shares).sort((a, b) => b[1] - a[1]) : [];
  return `<div class="card" style="margin-top:14px"><div class="row between"><b>${t('Each person pays')}</b><b>${money((r.total || 0) / 100, F.currency)}</b></div>
    ${r.info ? `<div class="small muted" style="margin-top:4px">${esc(r.info)}</div>` : ''}
    ${r.error ? `<div class="small bad" style="margin-top:4px">${esc(r.error)}</div>` : ''}
    <div class="list">${rows.map(([id, c]) => `<div class="li" style="padding:6px 0">${avatar(id)}<span class="grow">${esc(nameOf(id))}</span><span class="amount">${money(c / 100, F.currency)}</span></div>`).join('')}</div></div>`;
}
function expenseSheet(id) {
  sheetRender = null; F = null;
  openSheet(() => {
    const e = D().expenses.find(x => x.id === id); if (!e) return sheetHead('—');
    const canEdit = isAdmin() || [e.created_by, e.paid_by].includes(me());
    const sp = e.split || {};
    return `${sheetHead(`${CATS[e.category] || ''} ${esc(trT(e.title))}`)}
      <div class="card"><div class="money-big">${money(e.amount, e.currency)}</div>
      <div class="small muted">${e.currency !== S.cur ? '≈ ' + money(fromBase(toBase(e.amount, e.currency))) + ' · ' : ''}${fmtDay(e.spent_on, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <div class="row" style="margin-top:8px">${avatar(e.paid_by)}<div class="grow">${t('Paid by')}: <b>${esc(nameOf(e.paid_by))}</b>${e.method && METHODS[e.method] ? `<div class="small muted">${METHODS[e.method][0]} ${t(METHODS[e.method][1])}</div>` : ''}</div></div>
      ${e.receipt ? `<div class="day-cover" style="margin-top:10px;height:180px;cursor:pointer" data-a="receiptview" data-k="${e.receipt}">${pimg(e.receipt)}</div>` : ''}${e.note ? `<div class="small pre" style="margin-top:4px">${linkify(e.note)}</div>` : ''}</div>
      ${sp.mode === 'items' && sp.items ? `<div class="card"><b>🧾 ${t('Who ate what')}</b>${sp.items.filter(i => num(i.price)).map(i => `<div class="row small" style="margin-top:6px"><span class="grow">${esc(i.name ? trT(i.name) : t('Item'))} <span class="muted">· ${i.people.map(p => esc(nameOf(p).split(' ')[0])).join(', ')}</span></span><b>${money(num(i.price), e.currency)}</b></div>`).join('')}</div>` : ''}
      <div class="card list">${Object.entries(e.shares).sort((a, b) => b[1] - a[1]).map(([pid, v]) => `<div class="li">${avatar(pid)}<span class="grow">${esc(nameOf(pid))}</span><span class="amount">${money(v, e.currency)}</span>
        ${isAdmin() || e.paid_by === me() ? billLinks(pid, billText(e, pid)) : ''}</div>`).join('')}</div>
      ${settleRows(e, true)}
      <div class="actions"><button class="btn sec" data-a="rcptfile" data-k="${e.id}">📥 ${t('Download receipt')}</button>${canEdit ? `<button class="btn sec" data-a="expenseform" data-k="${e.id}">${t('Edit')}</button>` : ''}</div>`;
  });
}
function billText(e, pid) {
  const v = e.shares[pid];
  return { subject: `${t('Bill for')} ${trT(e.title)} · ${trT(trip().name)}`,
    body: `${t('Hi {a},', { a: nameOf(pid).split(' ')[0] })}\n\n${trT(e.title)} (${fmtDay(e.spent_on)})\n${t('Total')}: ${money(e.amount, e.currency)} · ${t('Paid by')}: ${nameOf(e.paid_by)}\n${t('your share')}: ${money(v, e.currency)}${e.currency !== S.cur ? ` (≈ ${money(fromBase(toBase(v, e.currency)))})` : ''}\n\n— ${trip().name}` };
}
function billLinks(pid, b) {
  const m = member(pid); const mail = `mailto:${encodeURIComponent(m?.email || '')}?subject=${encodeURIComponent(b.subject)}&body=${encodeURIComponent(b.body)}`;
  return `<a class="icon-btn" href="${mail}" title="${t('Email')}${m?.email ? '' : ' (' + t('No email saved') + ')'}" style="text-decoration:none">✉️</a>
    <a class="icon-btn" href="https://wa.me/?text=${encodeURIComponent(b.body)}" target="_blank" rel="noopener" title="${t('WhatsApp')}" style="text-decoration:none">💬</a>`;
}
/* statements */
function statementData(pid) {
  const lines = D().expenses.filter(e => e.shares[pid] || e.paid_by === pid).slice().sort((a, b) => a.spent_on < b.spent_on ? -1 : 1);
  const b = balances()[pid] || { paid: 0, share: 0, sent: 0, recv: 0, net: 0 };
  const tr = can('money_all') || pid === me() ? payBack(false).filter(x => x.from === pid || x.to === pid) : [];
  const settl = D().settlements.filter(s => s.from_member === pid || s.to_member === pid);
  return { lines, b, tr, settl };
}
function statementText(pid) {
  const { lines, b, tr, settl } = statementData(pid); const C = S.cur;
  let s = `${t('Hi {a},', { a: nameOf(pid).split(' ')[0] })}\n\n${t('Financial statement')} · ${trT(trip().name)}\n\n`;
  for (const e of lines) s += `${fmtDay(e.spent_on)} · ${trT(e.title)}: ${e.shares[pid] ? money(e.shares[pid], e.currency) : '—'}${e.paid_by === pid ? ` (${t('paid')} ${money(e.amount, e.currency)})` : ''}\n`;
  for (const x of settl) s += `${x.bill ? t('Bill settled: {a}', { a: trT(x.note) }) : t('Payment history')}: ${nameOf(x.from_member)} → ${nameOf(x.to_member)} ${money(x.amount, x.currency)}\n`;
  s += `\n${t('Total share')}: ${money(fromBase(b.share, C), C)}\n${t('Total paid')}: ${money(fromBase(b.paid, C), C)}\n${t('Net')}: ${b.net >= 0 ? '+' : '−'}${money(Math.abs(fromBase(b.net, C)), C)}\n`;
  for (const x of tr) s += x.from === pid ? `\n👉 ${t('Pay {a} to {b}', { a: money(fromBase(x.amount, C), C), b: nameOf(x.to) })} (≈ ${otherCurs(x.amount, C)})` : `\n👉 ${t('{a} pays you {b}', { a: nameOf(x.from), b: money(fromBase(x.amount, C), C) })}`;
  return s + `\n\n— ${trT(trip().name)}`;
}
function statementSheet(pid) {
  sheetRender = null; F = null;
  openSheet(() => {
    const { lines, b, tr } = statementData(pid); const m = member(pid);
    const subj = `${t('Financial statement')} · ${trT(trip().name)} · ${nameOf(pid)}`; const body = statementText(pid);
    return `${sheetHead(t('Financial statement') + ' · ' + esc(nameOf(pid)))}
      <div class="row" style="gap:10px;margin-bottom:10px">${avatar(pid, 'lg')}<b>${esc(nameOf(pid))}</b></div>
      <div class="card statement"><table>
      ${lines.map(e => `<tr><td>${fmtDay(e.spent_on)}<br><span class="muted">${esc(trT(e.title))}${e.paid_by === pid ? ` · ${t('paid')} ${money(e.amount, e.currency)}` : ''}</span></td><td>${e.shares[pid] ? money(e.shares[pid], e.currency) + (e.currency !== S.cur ? `<br><span class="muted small">≈ ${money(fromBase(toBase(e.shares[pid], e.currency)))}</span>` : '') : '—'}</td></tr>`).join('')}
      <tr><td><b>${t('Total share')}</b></td><td><b>${money(fromBase(b.share))}</b></td></tr>
      <tr><td><b>${t('Total paid')}</b></td><td><b>${money(fromBase(b.paid))}</b></td></tr>
      ${b.sent ? `<tr><td>${t('Payments sent')}</td><td>${money(fromBase(b.sent))}</td></tr>` : ''}${b.recv ? `<tr><td>${t('Payments received')}</td><td>${money(fromBase(b.recv))}</td></tr>` : ''}
      <tr><td><b>${t('Net')}</b></td><td class="${b.net >= 0 ? 'good' : 'bad'}"><b>${b.net >= 0 ? '+' : '−'}${money(Math.abs(fromBase(b.net)))}</b></td></tr></table>
      ${tr.map(x => `<p style="margin:10px 0 0"><b>👉 ${x.from === pid ? t('Pay {a} to {b}', { a: money(fromBase(x.amount)), b: esc(nameOf(x.to)) }) : t('{a} pays you {b}', { a: esc(nameOf(x.from)), b: money(fromBase(x.amount)) })}</b></p>`).join('')}</div>
      <div class="row wrap-r no-print" style="gap:6px">
        <a class="btn sm" href="mailto:${encodeURIComponent(m?.email || '')}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}">✉️ ${t('Email')}</a>
        <a class="btn sec sm" href="https://wa.me/?text=${encodeURIComponent(body)}" target="_blank" rel="noopener">💬 ${t('WhatsApp')}</a>
        <button class="btn sec sm" data-a="copy" data-text="${esc(body)}">📋 ${t('Copy')}</button>
        <button class="btn sec sm" data-a="stfile" data-k="${pid}">📥 ${t('Download PDF')}</button>
        <button class="btn sec sm" data-a="print">🖨️ ${t('Print')}</button></div>
      ${!m?.email && isAdmin() ? `<p class="small muted">${t('No email saved')}</p>` : ''}`;
  });
}
/* a clear, stand-alone statement file (opens on any phone or computer, prints to PDF) */
/* profile photos for statement files: loaded once, cropped square, put inline so the PDF can draw them */
const DOC_PH = new Map();
function squarePhoto(src) {
  return new Promise(res => { const im = new Image(); im.onload = () => { try { const z = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 200;
    c.getContext('2d').drawImage(im, (im.naturalWidth - z) / 2, (im.naturalHeight - z) / 2, z, z, 0, 0, 200, 200); res(c.toDataURL('image/jpeg', 0.88)); } catch { res(null); } }; im.onerror = () => res(null); im.src = src; });
}
function preloadDocPhotos() {
  const todo = D().members.map(m => m.id).filter(id => member(id)?.avatar && !DOC_PH.has(member(id).avatar));
  const all = Promise.all(todo.map(id => { const k = member(id).avatar; return getPhoto(k).then(squarePhoto).then(u => { if (u) DOC_PH.set(k, u); }).catch(() => {}); }));
  return Promise.race([all, new Promise(r => setTimeout(r, 15000))]);
}
function docAv(id, size = 28) {
  const n = nameOf(id), u = DOC_PH.get(member(id)?.avatar);
  return `<span class="pav" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px;background:hsl(${hue(id)} 32% 42%)${u ? ` url(${u}) center/cover no-repeat` : ''}">${u ? '' : esc(n.trim().charAt(0).toUpperCase())}</span>`;
}
/* a person's account, or a family's ('h:<family>') with its members added together */
function acctData(pid) {
  const fam = String(pid).startsWith('h:'); const ids = fam ? D().members.filter(m => 'h:' + m.household === pid).map(m => m.id) : [pid]; const inF = id => ids.includes(id);
  if (!fam) return { ...statementData(pid), fam, ids, inF, label: nameOf(pid) };
  const bal = balances(); const b = { paid: 0, share: 0, sent: 0, recv: 0, net: 0 };
  for (const id of ids) for (const k of ['paid', 'share', 'net']) b[k] += bal[id]?.[k] || 0;
  const settl = D().settlements.filter(x => inF(x.from_member) !== inF(x.to_member));
  for (const x of settl) b[inF(x.from_member) ? 'sent' : 'recv'] += toBase(x.amount, x.currency);
  const lines = D().expenses.filter(e => inF(e.paid_by) || ids.some(i => e.shares[i] != null)).slice().sort((a, c) => a.spent_on < c.spent_on ? -1 : 1);
  const tr = payBack(true).filter(x => x.from === pid || x.to === pid);
  return { lines, b, tr, settl, fam, ids, inF, label: houseName(pid) };
}
function statementBody(pid) {
  const { lines, b, tr, settl, fam, ids, inF, label } = acctData(pid); const C = S.cur; const E = s => esc(s);
  const myShare = e => ids.reduce((a, i) => a + (+e.shares[i] || 0), 0);
  const N = x => new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(round2(Math.abs(fromBase(x, C))) || 0);
  const NC = (x, c) => new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(round2(Math.abs(fromBase(x, c))) || 0);
  const m = fam ? {} : member(pid) || {}; const days = tripDays(); const lab = x => fam && String(x).startsWith('h:') ? houseName(x) : nameOf(x);
  const ev = [];
  for (const e of lines) {
    const ref = String(e.id).replace(/-/g, '').slice(0, 6).toUpperCase(); const sh = myShare(e);
    if (sh) ev.push({ d: e.spent_on, ref, raw: 1, t: e.title, sub: `${t('Share of an expense totalling {a}', { a: money(e.amount, e.currency) })}${e.currency !== C ? ' · ' + money(sh, e.currency) : ''}${fam ? ' · ' + ids.filter(i => e.shares[i]).map(i => `${nameOf(i).split(' ')[0]} ${money(e.shares[i], e.currency)}`).join(', ') : ''}${!inF(e.paid_by) ? ' · ' + t('paid by {a}', { a: nameOf(e.paid_by) }) : ''}`, dr: toBase(sh, e.currency), cr: 0 });
    if (inF(e.paid_by)) ev.push({ d: e.spent_on, ref, raw: 1, t: e.title, sub: `${fam ? t('Expense settled by {a}', { a: nameOf(e.paid_by) }) : t('Expense settled by you')}${e.currency !== C ? ' · ' + money(e.amount, e.currency) : ''}`, dr: 0, cr: toBase(e.amount, e.currency) });
  }
  for (const x of settl) { const sent = inF(x.from_member);
    ev.push({ d: String(x.created_at).slice(0, 10), ref: String(x.id).replace(/-/g, '').slice(0, 6).toUpperCase(), t: sent ? t('Settlement to {a}', { a: nameOf(x.to_member) }) : t('Settlement from {a}', { a: nameOf(x.from_member) }), sub: (x.bill ? t('Bill settled: {a}', { a: trT(x.note) }) : '') + (x.currency !== C ? (x.bill ? ' · ' : '') + money(x.amount, x.currency) : ''), cr: sent ? toBase(x.amount, x.currency) : 0, dr: sent ? 0 : toBase(x.amount, x.currency) }); }
  ev.sort((a, c) => a.d < c.d ? -1 : a.d > c.d ? 1 : 0);
  const BAL = v => v < -0.005 ? `<span class="dr">${N(v)} <span class="dc">${t('Dr')}</span></span>` : v > 0.005 ? `<span class="cr">${N(v)} <span class="dc">${t('Cr')}</span></span>` : N(0);
  let run = 0; const rows = ev.map(x => { run += x.cr - x.dr; return `<tr><td class="nw">${fmtDay(x.d, { day: '2-digit', month: 'short', year: 'numeric' })}<div class="ref">${t('No.')} ${x.ref}</div></td><td>${x.raw ? docTitle(x.t) : E(x.t)}${x.sub ? `<div class="sub">${E(x.sub)}</div>` : ''}</td><td class="n dr">${x.dr ? N(x.dr) : ''}</td><td class="n cr">${x.cr ? N(x.cr) : ''}</td><td class="n">${BAL(run)}</td></tr>`; }).join('');
  const totDr = ev.reduce((a, x) => a + x.dr, 0), totCr = ev.reduce((a, x) => a + x.cr, 0); const net = b.net;
  const pay = tr.filter(x => x.from === pid), get = tr.filter(x => x.to === pid); const bal = balances();
  const first = ev[0]?.d || days[0], last = ev.at(-1)?.d || days.at(-1);
  const no = (fam ? 'F' + String(hashS(pid)).replace(/\W/g, '').slice(1, 7).toUpperCase() : 'P' + String(pid).replace(/-/g, '').slice(0, 6).toUpperCase()) + '-' + today().replace(/-/g, '');
  const D2 = d => fmtDay(d, { day: 'numeric', month: 'long', year: 'numeric' });
  const owe = net < -0.005, due = owe ? t('Balance due') : net > 0.005 ? t('Balance in your favour') : t('Balance');
  const ptab = (list, head, nameKey, cls) => `<table class="grid"><thead><tr><th>${head}</th><th class="n">${t('Amount')} (${C})</th>${docCurs().filter(c => c !== C).map(c => `<th class="n">${t(c)}</th>`).join('')}</tr></thead><tbody>
    ${list.map(x => `<tr><td>${String(x[nameKey]).startsWith('h:') ? '' : docAv(x[nameKey], 24) + ' '}${E(lab(x[nameKey]))}</td><td class="n b ${cls}">${N(x.amount)}</td>${docCurs().filter(c => c !== C).map(c => `<td class="n">${NC(x.amount, c)}</td>`).join('')}</tr>`).join('')}</tbody>
    ${list.length > 1 ? `<tfoot><tr><td>${t('Total')}</td><td class="n b">${N(list.reduce((a, x) => a + x.amount, 0))}</td>${docCurs().filter(c => c !== C).map(c => `<td class="n">${NC(list.reduce((a, x) => a + x.amount, 0), c)}</td>`).join('')}</tr></tfoot>` : ''}</table>`;
  return `<section class="page">
  <div class="lh"><div><div class="org">${E(trT(trip().name))}</div><div class="orgsub">${t('Shared trip expenses')} · ${fmtDay(trip().start, { day: 'numeric', month: 'short' })} – ${fmtDay(trip().end, { day: 'numeric', month: 'short', year: 'numeric' })}</div></div>
    <div class="title">${fam ? t('Family Financial Statement') : t('Financial Statement')}</div></div>
  <div class="hdr">
    ${fam ? `<div class="to"><div class="lbl">${t('Family')}</div><div class="nm">${E(label)}</div><div class="fam">${ids.map(i => `<div class="fm">${docAv(i, 58)}<div>${E(nameOf(i).split(' ')[0])}</div></div>`).join('')}</div></div>`
      : `<div class="to who">${docAv(pid, 76)}<div><div class="lbl">${t('Account holder')}</div><div class="nm">${E(label)}</div>${m.household ? `<div>${E(trT(m.household))}</div>` : ''}</div></div>`}
    <table class="info"><tr><td>${t('Statement no.')}</td><td>${no}</td></tr><tr><td>${t('Date')}</td><td>${D2(today())}</td></tr>
      <tr><td>${t('Statement period')}</td><td>${fmtDay(first, { day: 'numeric', month: 'short' })} – ${D2(last)}</td></tr><tr><td>${t('Currency')}</td><td>${C}</td></tr>
      <tr><td>${t('Exchange rate')}</td><td>${rateLine()}</td></tr></table></div>
  <table class="due ${owe ? 'owe' : net > 0.005 ? 'fav' : ''}"><tr><td>${due}</td><td class="n">${N(net)} ${C}${docCurs().filter(c => c !== C).length ? `<div class="sub">${docCurs().filter(c => c !== C).map(c => `<bdi>${NC(net, c)} ${t(c)}</bdi>`).join(' · ')}</div>` : ''}</td></tr></table>
  <h3>${t('Account summary')}</h3>
  <table class="sum"><tr><td>${t('Opening balance')}</td><td class="n">${N(0)}</td></tr>
    <tr><td>${fam ? t('Family share of expenses') : t('Your share of expenses')}</td><td class="n dr">− ${N(b.share)}</td></tr>
    <tr><td>${fam ? t('Expenses paid by the family') : t('Expenses paid by you')}</td><td class="n cr">+ ${N(b.paid)}</td></tr>
    ${b.sent ? `<tr><td>${t('Settlements paid')}</td><td class="n cr">+ ${N(b.sent)}</td></tr>` : ''}${b.recv ? `<tr><td>${t('Settlements received')}</td><td class="n dr">− ${N(b.recv)}</td></tr>` : ''}
    <tr class="tot"><td>${t('Closing balance')} (${owe ? t('Dr') : net > 0.005 ? t('Cr') : t('settled')})</td><td class="n ${owe ? 'dr' : net > 0.005 ? 'cr' : ''}">${N(net)}</td></tr></table>
  ${pay.length ? `<h3>${t('Payments due')}</h3>${ptab(pay, t('Payee'), 'to', 'dr')}` : ''}
  ${get.length ? `<h3>${t('Amounts receivable')}</h3>${ptab(get, t('Payer'), 'from', 'cr')}` : ''}
  ${!pay.length && !get.length ? `<p class="note">${t('There are no outstanding amounts on this account.')}</p>` : ''}
  ${fam ? `<h3>${t('Family members')}</h3><table class="grid"><thead><tr><th>${t('Name')}</th><th class="n">${t('Share of expenses')}</th><th class="n">${t('Expenses paid')}</th><th class="n">${t('Balance')}</th></tr></thead><tbody>${ids.map(i => { const x = bal[i] || { share: 0, paid: 0, net: 0 }; return `<tr><td class="pn">${docAv(i, 26)} ${E(nameOf(i))}</td><td class="n dr">${N(x.share)}</td><td class="n cr">${N(x.paid)}</td><td class="n">${BAL(x.net)}</td></tr>`; }).join('')}</tbody>
    <tfoot><tr><td>${t('Total')}</td><td class="n dr">${N(b.share)}</td><td class="n cr">${N(b.paid)}</td><td class="n">${BAL(net)}</td></tr></tfoot></table>` : ''}
  <h3>${t('Transaction details')}</h3>
  <table class="grid tx"><thead><tr><th>${t('Date')}</th><th>${t('Description')}</th><th class="n">${t('Debit')}</th><th class="n">${t('Credit')}</th><th class="n">${t('Balance')}</th></tr></thead>
  <tbody><tr><td class="nw">${fmtDay(first, { day: '2-digit', month: 'short', year: 'numeric' })}</td><td>${t('Opening balance')}</td><td></td><td></td><td class="n">${N(0)}</td></tr>${rows}</tbody>
  <tfoot><tr><td colspan="2">${t('Total')}</td><td class="n dr">${N(totDr)}</td><td class="n cr">${N(totCr)}</td><td class="n">${BAL(net)}</td></tr></tfoot></table>
  <div class="notes"><b>${t('Notes')}</b><ol>
    <li>${t('Debit entries are your share of each expense. Credit entries are expenses you paid and settlements you made.')}</li>
    <li>${t('Amounts in red are owed (debit). Amounts in green are paid or owed to you (credit).')}</li>
    <li>${t('Amounts in other currencies are converted at the exchange rates shown above.')}</li>
    <li>${t('Each amount is settled directly with the person who paid it on your behalf.')}</li>
    <li>${t('Please report any discrepancy to the trip organiser.')}</li></ol></div>
  <div class="foot"><span>${E(trT(trip().name))} · ${no}</span><span>${t('Date of issue')} ${D2(today())}</span></div></section>`;
}
function statementDoc(pids, bodies, title) {
  const ar = S.lang === 'ar';
  return `<!doctype html><html lang="${S.lang}" dir="${ar ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title || t('Financial Statement'))} · ${esc(trT(trip().name))}</title>
<style>@page{size:A4;margin:16mm 14mm}*{box-sizing:border-box}
body{margin:0;background:#e9e9e9;color:#1a1a1a;font:12.5px/1.45 ${ar ? 'Tahoma,"Noto Naskh Arabic","Segoe UI",Arial' : '"Helvetica Neue",Helvetica,Arial'},sans-serif}
.page{background:#fff;max-width:794px;margin:16px auto;padding:44px 48px 28px;box-shadow:0 0 0 1px #d6d6d6}.page+.page{page-break-before:always}
.lh{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-bottom:3px solid #1f4e8c;padding-bottom:10px}
.org{font-size:17px;font-weight:700;letter-spacing:.01em;color:#1f4e8c}.orgsub{color:#555;font-size:11.5px;margin-top:2px}.title{font-size:15px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;text-align:end;color:#1f4e8c}
.hdr{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;margin:18px 0 14px}.lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:#555}.nm{font-size:15px;font-weight:700;margin:2px 0}.to div{color:#333}
table{border-collapse:collapse;width:100%}.info{width:auto;min-width:280px}.info td{padding:2px 0;font-size:12px}.info td:first-child{color:#555;padding-inline-end:18px}.info td:last-child{text-align:end}
.due{border:1.5px solid #1f4e8c;background:#eef3fa;color:#1f4e8c;margin:6px 0 4px}.due td{padding:10px 12px;font-size:15px;font-weight:700}
.due.owe{border-color:#c62828;background:#fdecea;color:#b71c1c}.due.fav{border-color:#2e7d32;background:#e8f5e9;color:#1b5e20}.due .sub{color:inherit;opacity:.8}
h3{font-size:11px;text-transform:uppercase;letter-spacing:.09em;margin:22px 0 6px;padding-bottom:4px;border-bottom:1.5px solid #1f4e8c;color:#1f4e8c}
.sum td{padding:5px 0;border-bottom:1px solid #e3e3e3}.sum .tot td{font-weight:700;border-top:1.5px solid #1f4e8c;border-bottom:0;padding-top:7px}
.grid th{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;text-align:start;color:#1f3d66;background:#e8eef7;padding:6px 6px;border-bottom:1px solid #9fb3d1}
.grid td{padding:6px 6px;border-bottom:1px solid #e3e3e3;vertical-align:top}.grid tfoot td{font-weight:700;border-top:1.5px solid #1f4e8c;border-bottom:0}
.dr,.dr .dc{color:#c62828}.cr,.cr .dc{color:#2e7d32}
.pav{display:inline-block;border-radius:50%;overflow:hidden;color:#fff;font-weight:700;text-align:center;vertical-align:middle;box-shadow:0 0 0 2px #fff,0 0 0 3px #c9d6ea;flex:none}
.grid td .pav{line-height:24px;margin-inline-end:6px}.pn .pav{line-height:26px}
.who{display:flex;align-items:center;gap:14px}.who>.pav{line-height:76px}.fam{display:flex;flex-wrap:wrap;gap:12px;margin-top:8px}.fm{text-align:center;width:66px;font-size:11.5px}.fm .pav{line-height:58px;margin-bottom:3px}
.n{text-align:end!important;white-space:nowrap;font-variant-numeric:tabular-nums}.b{font-weight:700}.nw{white-space:nowrap}.ref{font-family:"Courier New",monospace;font-size:11px;color:#555;white-space:nowrap}
.sub{color:#666;font-size:11px;margin-top:1px}.dc{font-size:10px;color:#555;text-transform:uppercase;letter-spacing:.04em}
.notes{margin-top:22px;font-size:11px;color:#444;border-top:1px solid #bdbdbd;padding-top:8px}.notes ol{margin:4px 0 0;padding-inline-start:18px}.note{color:#444}
.foot{display:flex;justify-content:space-between;margin-top:18px;padding-top:6px;border-top:1px solid #e3e3e3;font-size:10.5px;color:#777}
.tno{font-size:11px;font-weight:400;letter-spacing:.04em;color:#555;margin-top:3px;text-transform:none}.memo{margin-top:6px;padding:6px 8px;border-inline-start:2px solid #1a1a1a;background:#f7f7f7;font-size:11.5px;max-width:380px;white-space:pre-wrap}
.st{font-size:11px;color:#555}.muted{color:#777}.sign{display:flex;gap:40px;margin-top:34px}.sign div{flex:1;font-size:11px;color:#555;border-top:1px solid #1a1a1a;padding-top:4px}.sign span{display:block;color:#1a1a1a;font-size:12px;margin-top:2px}
.bill{margin:0 0 14px;page-break-inside:avoid}.bh{display:flex;justify-content:space-between;gap:12px;font-size:13px;border-bottom:1px solid #bdbdbd;padding-bottom:3px}.bn{color:#777}.bill .sub{margin:3px 0 4px}.bill .memo{max-width:none;margin:0 0 4px}.grid.sm td{padding:3px 6px;font-size:12px}
.bar{text-align:center;padding:12px 0 0}.bar button{font:inherit;padding:8px 16px;border:1px solid #1a1a1a;background:#fff;cursor:pointer}
@media (max-width:640px){body{background:#fff}.page{margin:0;padding:20px 14px;box-shadow:none}.lh{flex-direction:column;align-items:flex-start}.title{text-align:start}
  .grid th,.grid td{padding:5px 3px}.dc{display:block}.tx td:first-child{white-space:normal;width:74px}.grid{font-size:11.5px}.grid th{font-size:9.5px}.info{min-width:0;width:100%}}
@media print{body{background:#fff}.bar{display:none}.page{margin:0;padding:0;box-shadow:none;max-width:none}}</style></head>
<body><div class="bar"><button onclick="print()">${esc(t('Print or save as PDF'))}</button></div>
${bodies || pids.map(statementBody).join('')}</body></html>`;
}
function docTitle(x) { const o = String(x || ''); const tr = trT(o); return `${esc(o)}${tr && tr !== o ? `<div class="sub">${esc(tr)}</div>` : ''}`; }
function docNum(x, c) { return new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(round2(x)) || 0); }
function docHead(title, no, extra) {
  return `<div class="lh"><div><div class="org">${esc(trT(trip().name))}</div><div class="orgsub">${t('Shared trip expenses')} · ${fmtDay(trip().start, { day: 'numeric', month: 'short' })} – ${fmtDay(trip().end, { day: 'numeric', month: 'short', year: 'numeric' })}</div></div><div class="title">${title}${no ? `<div class="tno">${no}</div>` : ''}</div></div>${extra || ''}`;
}
function docFoot(no) { const D2 = d => fmtDay(d, { day: 'numeric', month: 'long', year: 'numeric' }); return `<div class="foot"><span>${esc(trT(trip().name))}${no ? ' · ' + no : ''}</span><span>${t('Date of issue')} ${D2(today())}</span></div>`; }
function billRef(e) { return 'R-' + String(e.id).replace(/-/g, '').slice(0, 6).toUpperCase(); }
function billNotes(e) {
  const m = e.method && METHODS[e.method] ? t(METHODS[e.method][1]) : '';
  return [fmtDay(e.spent_on, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), t(CAT_NAME[e.category] || 'Other'), t('Paid by {a}', { a: nameOf(e.paid_by) }) + (m ? ` (${m})` : ''), Object.keys(e.shares).length + ' ' + t('people')].join(' · ');
}
function receiptBody(id) {
  const e = D().expenses.find(x => x.id === id); if (!e) return '';
  const C = S.cur, c = e.currency, no = billRef(e); const sp = e.split || {};
  const rows = Object.entries(e.shares).filter(([, v]) => +v).sort((a, b) => b[1] - a[1]);
  const tot = rows.reduce((a, [, v]) => a + +v, 0);
  const oth = docCurs().filter(x => x !== c); const conv = oth.length > 0; const cv = (v, x) => docNum(fromBase(toBase(v, c), x));
  return `<section class="page">${docHead(t('Payment Receipt'), no)}
  <div class="hdr"><div class="to"><div class="lbl">${t('Description')}</div><div class="nm">${docTitle(e.title)}</div><div class="sub">${esc(billNotes(e))}</div>${e.note ? `<div class="memo">${esc(e.note)}</div>` : ''}</div>
    <table class="info"><tr><td>${t('Receipt no.')}</td><td>${no}</td></tr><tr><td>${t('Date')}</td><td>${fmtDay(e.spent_on, { day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
      <tr><td>${t('Paid by')}</td><td>${esc(nameOf(e.paid_by))}</td></tr>${e.method && METHODS[e.method] ? `<tr><td>${t('Payment method')}</td><td>${t(METHODS[e.method][1])}</td></tr>` : ''}
      <tr><td>${t('Currency')}</td><td>${c}</td></tr>${conv ? `<tr><td>${t('Exchange rate')}</td><td>${rateLine()}</td></tr>` : ''}</table></div>
  <table class="due"><tr><td>${t('Total amount')}</td><td class="n">${docNum(+e.amount)} ${c}${conv ? `<div class="sub">${oth.map(x => `<bdi>${cv(e.amount, x)} ${t(x)}</bdi>`).join(' · ')}</div>` : ''}</td></tr></table>
  ${sp.mode === 'items' && sp.items && sp.items.some(i => num(i.price)) ? `<h3>${t('Items')}</h3><table class="grid"><thead><tr><th>${t('Item')}</th><th>${t('Shared by')}</th><th class="n">${t('Amount')} (${c})</th></tr></thead><tbody>${sp.items.filter(i => num(i.price)).map(i => `<tr><td>${i.name ? docTitle(i.name) : t('Item')}</td><td>${i.people.map(p => esc(nameOf(p))).join(', ')}</td><td class="n">${docNum(num(i.price))}</td></tr>`).join('')}</tbody></table>` : ''}
  <h3>${t('Allocation by person')}</h3>
  <table class="grid"><thead><tr><th>#</th><th>${t('Name')}</th><th class="n">${t('Amount')} (${c})</th>${oth.map(x => `<th class="n">${x}</th>`).join('')}<th>${t('Status')}</th></tr></thead><tbody>
  ${rows.map(([pid, v], i) => `<tr><td>${i + 1}</td><td>${esc(nameOf(pid))}</td><td class="n b">${docNum(+v)}</td>${oth.map(x => `<td class="n">${cv(+v, x)}</td>`).join('')}<td class="st">${pid === e.paid_by ? t('Payer') : t('Payable to {a}', { a: nameOf(e.paid_by) })}</td></tr>`).join('')}</tbody>
  <tfoot><tr><td></td><td>${t('Total')}</td><td class="n">${docNum(tot)}</td>${oth.map(x => `<td class="n">${cv(tot, x)}</td>`).join('')}<td></td></tr></tfoot></table>
  ${Math.abs(tot - e.amount) > 0.01 ? `<p class="note">${t('Unallocated amount')}: ${docNum(e.amount - tot)} ${c}</p>` : ''}
  <div class="sign"><div>${t('Paid by')}<span>${esc(nameOf(e.paid_by))}</span></div><div>${t('Entered by')}<span>${esc(nameOf(e.created_by || e.paid_by))}</span></div></div>
  ${docFoot(no)}</section>`;
}
function tripReportBody() {
  const C = S.cur; const ex = D().expenses.slice().sort((a, c) => a.spent_on < c.spent_on ? -1 : a.spent_on > c.spent_on ? 1 : 0);
  const no = 'T-' + today().replace(/-/g, ''); const bal = balances();
  const total = ex.reduce((a, e) => a + toBase(e.amount, e.currency), 0);
  const byCat = {}; ex.forEach(e => byCat[e.category || 'other'] = (byCat[e.category || 'other'] || 0) + toBase(e.amount, e.currency));
  const first = ex[0]?.spent_on || trip().start, last = ex.at(-1)?.spent_on || trip().end;
  const N = x => docNum(fromBase(x, C));
  const bills = ex.map((e, k) => { const c = e.currency, oth = docCurs().filter(x => x !== c); const rows = Object.entries(e.shares).filter(([, v]) => +v).sort((a, b) => b[1] - a[1]);
    return `<div class="bill"><div class="bh"><div><span class="bn">${k + 1}.</span> <b>${docTitle(e.title)}</b></div><div class="n b">${docNum(+e.amount)} ${c}</div></div>
    <div class="sub">${esc(billNotes(e))} · ${t('Receipt no.')} ${billRef(e)}</div>${e.note ? `<div class="memo">${esc(e.note)}</div>` : ''}
    <table class="grid sm"><tbody>${rows.map(([pid, v]) => `<tr><td>${esc(nameOf(pid))}${pid === e.paid_by ? ` <span class="st">(${t('Payer')})</span>` : ''}</td><td class="n">${docNum(+v)} ${c}</td>${oth.map(x => `<td class="n muted">${docNum(fromBase(toBase(+v, c), x))} ${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }).join('');
  return `<section class="page">${docHead(t('Trip Financial Statement'), no)}
  <div class="hdr"><div class="to"><div class="lbl">${t('Prepared for')}</div><div class="nm">${t('All trip members')}</div><div>${D().members.length} ${t('people')} · ${ex.length} ${t('expenses')}</div></div>
    <table class="info"><tr><td>${t('Statement no.')}</td><td>${no}</td></tr><tr><td>${t('Date')}</td><td>${fmtDay(today(), { day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
      <tr><td>${t('Statement period')}</td><td>${fmtDay(first, { day: 'numeric', month: 'short' })} – ${fmtDay(last, { day: 'numeric', month: 'long', year: 'numeric' })}</td></tr><tr><td>${t('Currency')}</td><td>${C}</td></tr><tr><td>${t('Exchange rate')}</td><td>${rateLine()}</td></tr></table></div>
  <table class="due"><tr><td>${t('Total trip expenses')}</td><td class="n">${N(total)} ${C}${docCurs().filter(c => c !== C).length ? `<div class="sub">${docCurs().filter(c => c !== C).map(c => `<bdi>${docNum(fromBase(total, c))} ${t(c)}</bdi>`).join(' · ')}</div>` : ''}</td></tr></table>
  <h3>${t('Expenses by category')}</h3><table class="sum">${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${t(CAT_NAME[k] || 'Other')}</td><td class="n">${N(v)}</td></tr>`).join('')}<tr class="tot"><td>${t('Total')}</td><td class="n">${N(total)}</td></tr></table>
  <h3>${t('Expense details')}</h3>${bills || `<p class="note">${t('No expenses recorded')}</p>`}
  <h3>${t('Summary by member')}</h3>
  <table class="grid"><thead><tr><th>${t('Name')}</th><th class="n">${t('Share of expenses')}</th><th class="n">${t('Expenses paid')}</th><th class="n">${t('Balance')}</th></tr></thead><tbody>
  ${D().members.map(m => { const x = bal[m.id] || { share: 0, paid: 0, net: 0 }; return `<tr><td>${esc(nameOf(m.id))}</td><td class="n">${N(x.share)}</td><td class="n">${N(x.paid)}</td><td class="n">${N(x.net)} <span class="dc">${x.net < -0.005 ? t('Dr') : x.net > 0.005 ? t('Cr') : ''}</span></td></tr>`; }).join('')}</tbody>
  <tfoot><tr><td>${t('Total')}</td><td class="n">${N(D().members.reduce((a, m) => a + (bal[m.id]?.share || 0), 0))}</td><td class="n">${N(D().members.reduce((a, m) => a + (bal[m.id]?.paid || 0), 0))}</td><td></td></tr></tfoot></table>
  ${docFoot(no)}</section>`;
}
let PDF_BUSY = false;
function makePdf(html, name) {
  if (PDF_BUSY) return; PDF_BUSY = true; toast(t('Making the PDF…'));
  const file = `${name.normalize('NFC').replace(/[\\/:*?"<>|]/g, '').trim() || 'Statement'}.pdf`;
  const lib = new URL('vendor/html2pdf.bundle.min.js', location.href).href;
  const run = `<style>body{background:#fff!important}.bar{display:none!important}.page{margin:0!important;box-shadow:none!important;max-width:none!important;width:794px;padding:44px 48px 28px!important}</style>
<script src="${lib}"><\/script><script>
(function(){ var done = function(ok){ parent.postMessage({ pdfDone: 1, ok: ok }, '*'); };
  if (document.documentElement.dir === 'rtl') { document.documentElement.dir = 'ltr'; Array.prototype.forEach.call(document.querySelectorAll('.page'), function(p){ p.dir = 'rtl'; }); var st = document.createElement('style'); st.textContent = '*{letter-spacing:0!important;text-transform:none!important}'; document.head.appendChild(st); }
  if (!window.html2pdf) return done(false);
  var w = html2pdf().set({ margin: [0, 0, 0, 0], filename: ${JSON.stringify(file)}, image: { type: 'jpeg', quality: 0.95 },
    html2canvas: { scale: 2, backgroundColor: '#ffffff', windowWidth: 794, foreignObjectRendering: document.documentElement.lang === 'ar' }, jsPDF: { unit: 'px', format: [794, 1123], hotfixes: ['px_scaling'], orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'], before: '.page + .page', avoid: ['tr', '.bill', '.due', '.sign', '.hdr', '.lh', 'h3'] } });
  w.from(document.body).save().then(function(){ done(true); }, function(){ done(false); });
})();<\/script>`;
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none';
  const end = ok => { window.removeEventListener('message', onMsg); clearTimeout(tm); PDF_BUSY = false; setTimeout(() => fr.remove(), 1500); if (!ok) { toast(t('Could not make the PDF. Try again.')); } };
  const onMsg = ev => { if (ev.source === fr.contentWindow && ev.data && ev.data.pdfDone) end(ev.data.ok); };
  const tm = setTimeout(() => end(false), 90000);
  window.addEventListener('message', onMsg);
  fr.srcdoc = html.replace('@media (max-width:640px)', '@media (max-width:1px)').replace(/class="memo"/g, 'class="memo" dir="auto"').replace('</body>', run + '</body>'); document.body.appendChild(fr);
}
function withDoc(fn) { const old = S.cur; S.cur = DOC.main; S.docIds = true; try { return fn(); } finally { S.cur = old; S.docIds = false; DOC = null; } }
function pickCurs(build) {
  const saved = LS.get('docCurs', null); F = { curs: Array.isArray(saved) && saved.length ? saved.filter(c => CURS.includes(c)) : [S.cur], main: LS.get('docMain', S.cur) };
  if (!F.curs.length) F.curs = [S.cur]; if (!F.curs.includes(F.main)) F.main = F.curs[0];
  PICK = build; sheetRender = null;
  openSheet(() => `${sheetHead(t('Currencies in the file'))}<p class="muted small">${t('Choose one or more. The main currency is used for totals; the others are shown next to it.')}</p>
    <div class="card list">${CURS.map(c => `<label class="li" style="cursor:pointer"><input type="checkbox" data-a="pickcur" data-k="${c}" ${F.curs.includes(c) ? 'checked' : ''}><span class="grow"><b>${c}</b> · ${t(CUR_NAME[c])}<div class="small muted">1 ${t('USD')} = ${rateNum(perUsd(c))} ${t(c)}</div></span>${F.curs.includes(c) ? `<button class="btn ${F.main === c ? '' : 'ghost'} sm" data-a="pickmain" data-k="${c}">${F.main === c ? t('Main') : t('Make main')}</button>` : ''}</label>`).join('')}</div>
    <p class="small muted">${t('Bill amounts always also show the currency they were paid in.')}</p>
    <div class="actions"><button class="btn" data-a="pickgo">📥 ${t('Download PDF')}</button></div>`);
}
let PICK = null;
function downloadDoc(bodies, name, title) { pickCurs(() => makePdf(withDoc(() => statementDoc([], typeof bodies === 'function' ? bodies() : bodies, title)), name)); }
function downloadStatement(pids, name) { pickCurs(() => { toast(t('Making the PDF…')); const d = DOC; preloadDocPhotos().then(() => { DOC = d; makePdf(withDoc(() => statementDoc(pids)), name); }); }); }
function finalBillsSheet() {
  sheetRender = null; F = null;
  openSheet(() => {
    const b = balances();
    const houses = [...new Set(D().members.map(m => m.household).filter(Boolean))];
    const famPart = houses.length ? `<h3 style="margin-top:4px">👪 ${t('Family financial statements')}</h3><div class="row" style="gap:6px;margin-bottom:8px"><button class="btn sec sm" data-a="stfileallfam">📥 ${t('Download all family statements')}</button></div><div class="card list">${houses.map(h => { const k = 'h:' + h; const n = D().members.filter(m => m.household === h).reduce((a, m) => a + (b[m.id]?.net || 0), 0);
      return `<div class="li"><span class="lead">👪</span><div class="grow"><b>${esc(houseName(k))}</b><div class="small ${n > 0.005 ? 'good' : n < -0.005 ? 'bad' : 'muted'}">${n >= 0 ? '+' : '−'}${money(Math.abs(fromBase(n)))}</div><div class="small muted">${D().members.filter(m => m.household === h).map(m => esc(nameOf(m.id))).join(' · ')}</div></div><button class="btn sm" data-a="stfile" data-k="${esc(k)}">📥 ${t('Download PDF')}</button></div>`; }).join('')}</div><h3>👤 ${t('Personal financial statements')}</h3>` : '';
    return `${sheetHead(t('Final statements'))}<h3 style="margin-top:4px">🧾 ${t('Whole trip')}</h3><div class="card list"><div class="li"><span class="lead">📄</span><div class="grow"><b>${t('Trip Financial Statement')}</b><div class="small muted">${t('Every expense, with each person\'s share')}</div></div><button class="btn sm" data-a="tripfile">📥 ${t('Download PDF')}</button></div><div class="li"><span class="lead">🧾</span><div class="grow"><b>${t('All receipts')}</b><div class="small muted">${t('One receipt for each bill')}</div></div><button class="btn sm" data-a="rcptall">📥 ${t('Download PDF')}</button></div></div>${famPart}<div class="row" style="gap:6px;margin-bottom:8px"><button class="btn sm" data-a="stfileall">📥 ${t('Download all statements')}</button></div><div class="card list">${D().members.map(m => {
      const n = b[m.id]?.net || 0; const subj = `${t('Financial statement')} · ${trT(trip().name)}`;
      return `<div class="li">${avatar(m.id)}<div class="grow"><b>${esc(nameOf(m.id))}</b><div class="small ${n > 0.005 ? 'good' : n < -0.005 ? 'bad' : 'muted'}">${n >= 0 ? '+' : '−'}${money(Math.abs(fromBase(n)))}</div><div class="small muted">${esc(m.email || t('No email saved'))}</div></div>
        <button class="btn ghost sm" data-a="statement" data-k="${m.id}">${t('Financial statement')}</button><button class="icon-btn" data-a="stfile" data-k="${m.id}" title="${t('Download PDF')}">📥</button>
        <a class="icon-btn" style="text-decoration:none" href="mailto:${encodeURIComponent(m.email || '')}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(statementText(m.id))}">✉️</a></div>`;
    }).join('')}</div>`;
  });
}
function settleSheet(from, to, amt) {
  F = { from: from || me(), to: to || D().members.find(m => m.id !== (from || me()))?.id, amount: amt || '', currency: S.cur, note: '' };
  openSheet(() => `${sheetHead(t('Record payment'))}
    <div class="two">${field(t('From'), `<select class="i" data-bind="from">${D().members.map(m => `<option value="${m.id}" ${F.from === m.id ? 'selected' : ''}>${esc(nameOf(m.id))}</option>`).join('')}</select>`)}
    ${field(t('To'), `<select class="i" data-bind="to">${D().members.map(m => `<option value="${m.id}" ${F.to === m.id ? 'selected' : ''}>${esc(nameOf(m.id))}</option>`).join('')}</select>`)}</div>
    <div class="two">${field(t('Amount'), inp('amount', F.amount, 'inputmode="decimal"'))}${field(t('Currency'), `<select class="i" data-bind="currency">${CURS.map(c => `<option ${F.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>`)}</div>
    ${field(t('Note'), inp('note', F.note, 'placeholder="Cash / CliQ / bank"'))}
    <div class="actions"><button class="btn" data-a="savesettle">${t('Mark as paid')}</button></div>`);
}
/* members & permissions */
const PERMS = [['view_plan', 'See the plan'], ['view_places', 'See places'], ['view_photos', 'See photos'], ['view_ideas', 'See ideas'], ['view_money', 'See money'],
  ['money_all', "See everyone's money (off = only their own)"], ['add_expense', 'Add expenses'], ['suggest', 'Suggest ideas'], ['comment', 'Comment'], ['add_photos', 'Upload photos'],
  ['edit_plan', 'Edit plan and briefs'], ['edit_places', 'Edit places'], ['announce', 'Post announcements']];
/* one account per person who paid: what they paid for others, what they want back and from whom */
function payerAccounts() {
  const pb = payBack(false); const acc = {};
  const get = id => acc[id] || (acc[id] = { id, forOthers: 0, recv: 0, want: [] });
  for (const e of D().expenses) for (const id in e.shares) if (id !== e.paid_by) get(e.paid_by).forOthers += toBase(e.shares[id], e.currency);
  for (const x of D().settlements) get(x.to_member).recv += toBase(x.amount, x.currency);
  for (const x of pb) get(x.to).want.push(x);
  return Object.values(acc).filter(a => a.forOthers > 0.005 || a.want.length).map(a => ({ ...a, total: a.want.reduce((s, x) => s + x.amount, 0) })).sort((a, b) => b.total - a.total);
}
function payerText(a) {
  return `💳 ${t('Payer account')}: ${nameOf(a.id)} · ${trT(trip().name)}\n${t('Paid for others')}: ${money(fromBase(a.forOthers))}\n${t('Already paid back')}: ${money(fromBase(a.recv))}\n${t('Still wants back')}: ${money(fromBase(a.total))}\n` +
    a.want.map(x => `• ${t('From {a}', { a: nameOf(x.from) })}: ${money(fromBase(x.amount))}`).join('\n');
}
function payersView() {
  const list = payerAccounts();
  return `<p class="small muted">${t('Each person who paid for others gets an account here: how much they want back and exactly who owes them.')}</p>` +
    (list.length ? list.map(a => `<div class="card"><div class="row">${avatar(a.id, 'lg')}<div class="grow"><b>${esc(nameOf(a.id))}</b><div class="small muted">${t('Paid for others')}: ${money(fromBase(a.forOthers))}${a.recv > 0.005 ? ' · ' + t('Already paid back') + ': ' + money(fromBase(a.recv)) : ''}</div></div>
      <div style="text-align:end"><div class="small muted">${t('Still wants back')}</div><div class="amount ${a.total > 0.005 ? 'good' : ''}">${a.total > 0.005 ? money(fromBase(a.total)) : '✅'}</div></div></div>
      ${a.want.length ? `<div class="small muted" style="margin-top:10px">${t('Wants back from')}:</div><div class="list" style="margin-top:2px">${a.want.map(x => `<div class="li">${avatar(x.from)}<div class="grow" style="min-width:0"><b>${esc(nameOf(x.from))}</b><div class="amount" style="font-size:15px">${money(fromBase(x.amount))}</div></div>
        <button class="btn sec sm" data-a="remind" data-from="${x.from}" data-to="${x.to}" data-amt="${round2(fromBase(x.amount)).toFixed(2)}" title="${t('Send a reminder')}">🔔</button>
        <button class="btn sm" data-a="settle" data-from="${x.from}" data-to="${x.to}" data-amt="${round2(fromBase(x.amount)).toFixed(2)}" title="${t('Mark as paid')}">✓</button></div>`).join('')}</div>` : `<p class="small muted" style="margin:8px 0 0">${t('Everyone has paid them back.')}</p>`}
      <div class="row" style="gap:6px;margin-top:10px"><button class="btn sec sm" data-a="payershare" data-k="${a.id}">📋 ${t('Share account')}</button><button class="btn ghost sm" data-a="statement" data-k="${a.id}">📄 ${t('Financial statement')}</button></div></div>`).join('')
    : emptyState('💳', t('No one has paid for others yet.'), t('When someone pays a bill for others, their account shows up here.')));
}
function viewAsSheet() {
  sheetRender = null; F = null; const ms = S.data.members.filter(m => m.id !== S.data.me.id);
  openSheet(() => `${sheetHead('👁️ ' + t('Open a member account'))}<p class="small muted">${t('See the app exactly as this person sees it: their plan, groups, bills and what they owe. Nothing can be changed while you look.')}</p>
    <div class="card list">${ms.map(m => `<button class="navrow" data-a="viewasgo" data-k="${m.id}"><span class="lead">${avatar(m.id)}</span><span class="tx"><b>${esc(nameOf(m.id))}</b><small>@${esc(m.username)}${m.household ? ' · ' + esc(trT(m.household)) : ''}</small></span><span class="chev flip">${ico('chev', 18)}</span></button>`).join('')}</div>`);
}
function memberSheet(id) {
  const m = D().members.find(x => x.id === id) || { name: '', username: '', household: '', email: '', role: 'member', perms: {} };
  F = { id: m.id || '', name: m.name, username: m.username, household: m.household, email: m.email || '', role: m.role, password: '', login_id: (S.ids && m.id && S.ids[m.id]) || '',
    perms: Object.fromEntries(PERMS.map(([k]) => [k, canM({ role: 'member', perms: m.perms || {} }, k)])) };
  const houses = [...new Set(D().members.map(x => x.household).filter(Boolean))];
  openSheet(() => `${sheetHead(id ? esc(nameOf(m.id)) : t('Add member'))}
    ${id ? `<div class="row" style="margin-top:6px">${avatar(id, 'lg')}<button class="btn sec sm" data-a="memberavatar" data-k="${id}">📸 ${member(id)?.avatar ? t('Change photo') : t('Add photo')}</button>
      ${member(id)?.avatar ? `<button class="btn danger sm" data-a="rmavatar" data-k="${id}">${t('Remove')}</button>` : ''}</div>` : ''}
    ${field(t('Name'), inp('name', F.name))}
    ${field(t('Username'), inp('username', F.username, `autocapitalize="none" spellcheck="false" ${id ? 'disabled' : ''}`))}
    ${S.ids ? (id ? `<label class="f"><span>${t('Sign-in ID')}</span></label><div class="row" style="gap:6px">${inp('login_id', F.login_id, 'inputmode="numeric" dir="ltr" maxlength="9" style="flex:1;font-variant-numeric:tabular-nums;letter-spacing:1px"')}<button class="btn sec sm" data-a="copyid" data-k="${esc(F.login_id)}">${t('Copy')}</button><button class="btn sec sm" data-a="newid">${t('New ID')}</button></div><div class="small muted">${t('They pick their name on the sign-in screen and type this ID.')}</div>`
      : `<p class="small muted">${t('A sign-in ID (90026 and 4 numbers) is made for them when you save.')}</p>`)
      : field(id ? t('Set a new password (leave empty to keep)') : t('Password'), inp('password', F.password, 'type="text" autocomplete="off" placeholder="min 6"'))}
    ${field(t('Email'), inp('email', F.email, 'type="email" autocapitalize="none"'))}
    ${field(t('Family / household'), inp('household', F.household, 'list="houses" placeholder="e.g. Abu Ahmad family"'))}
    <datalist id="houses">${houses.map(h => `<option value="${esc(h)}">`).join('')}</datalist>
    ${isMain() || F.role === 'admin' ? `<label class="f"><span>${t('Role')}</span></label>` : ''}
    <div class="two" style="${isMain() ? '' : 'display:none'}">${[['member', '🙂', 'Family member', 'Sees what you allow below'], ['admin', '⭐', 'Co-organizer', 'Same powers as you']].map(([k, e, l, sub]) => `<div class="card tap opt ${F.role === k ? 'on' : ''}" data-a="setrole" data-k="${k}" style="margin:0"><div style="font-size:26px">${e}</div><b>${t(l)}</b><div class="small muted">${t(sub)}</div></div>`).join('')}</div>
    ${F.role === 'admin' ? `<p class="small muted">⭐ ${t('Co-organizers can do everything you can, except remove you.')}</p>` : `<h3 style="margin-top:16px">🔐 ${t('Permissions')}</h3>
      <div class="card" style="padding:4px 14px">${PERMS.map(([k, l]) => `<label class="perm"><span class="grow">${t(l)}</span><input type="checkbox" class="switch" data-bind="perms.${k}" ${F.perms[k] ? 'checked' : ''}></label>`).join('')}</div>`}
    <div class="actions">${id && id !== me() ? `<button class="btn danger" data-a="delmember">${t('Delete')}</button><button class="btn sec" data-a="viewasgo" data-k="${id}">👁️ ${t('Open account')}</button>` : ''}<button class="btn" data-a="savemember">${t('Save')}</button></div>`);
}
function tripSettingsSheet() {
  const th = theme(), tr = trip();
  F = { name: tr.name, start: tr.start, end: tr.end, welcome: th.welcome, color: th.color, cover: th.cover || '' };
  const sw = SWATCHES.map(x => x[0]);
  openSheet(() => `${sheetHead(t('Trip settings'))}
    ${field(t('Trip name'), inp('name', F.name))}
    <div class="two">${field(t('Start date'), inp('start', F.start, 'type="date"'))}${field(t('End date'), inp('end', F.end, 'type="date"'))}</div>
    ${field(t('Welcome message'), txt('welcome', F.welcome))}
    <div hidden>${sw.map(c => `<span class="swatch ${F.color === c ? 'on' : ''}" style="background:${c}" data-a="swatch" data-k="${c}"></span>`).join('')}
      <input type="color" data-bind="color" value="${esc(F.color)}"></div>
    ${coverPicker(D().photos, {})}
    <div class="actions"><button class="btn" data-a="savetrip">${t('Save')}</button></div>`);
}
function ratesSheet() {
  F = {}; CURS.filter(c => c !== 'USD').forEach(c => F[c] = String(+perUsd(c).toFixed(4)));
  openSheet(() => `${sheetHead(t('Exchange rates'))}<p class="muted">${t('1 US dollar equals')}:</p>
    <div class="two">${CURS.filter(c => c !== 'USD').map(c => field(`${c} · ${t(CUR_NAME[c])}`, inp(c, F[c], 'inputmode="decimal"'))).join('')}</div>
    <div class="card small" style="margin-top:8px"><b>${t('Official central bank rates')}</b> · ${t('updated')} ${fmtDay(OFFICIAL.date, { day: 'numeric', month: 'short', year: 'numeric' })}<div class="muted" style="margin-top:4px">${Object.entries(OFFICIAL.perUsd).map(([c, v]) => `${c} ${rateNum(v)}`).join(' · ')}</div><div class="muted">${t('Jordan, Israel, Egypt, Saudi Arabia and Switzerland central banks. Checked every day.')}</div>
    <div class="muted" style="margin-top:4px">${manualRates() ? '⚠️ ' + t('The app is using the rates you typed.') : '✓ ' + t('The app is using these official rates automatically.')}</div>
    ${manualRates() ? `<button class="btn sm" style="margin-top:6px" data-a="autorates">${t('Use official rates automatically')}</button>` : ''}</div>
    <div class="actions"><button class="btn sec" data-a="saverates">${t('Save my own rates')}</button></div>`);
}
function profileSheet() {
  F = { email: D().me.email || '' };
  openSheet(() => `${sheetHead(t('Profile'))}${field(t('Email'), inp('email', F.email, 'type="email" autocapitalize="none"'))}
    <div class="actions"><button class="btn" data-a="saveprofile">${t('Save')}</button></div>`);
}
function passwordSheet() {
  F = { old: '', new: '' };
  openSheet(() => `${sheetHead(t('Change password'))}${field(t('Current password'), inp('old', F.old, 'type="password" autocomplete="current-password"'))}
    ${field(t('New password'), inp('new', F.new, 'type="password" autocomplete="new-password"'))}
    <div class="actions"><button class="btn" data-a="savepassword">${t('Save')}</button></div>`);
}
function exportCsv() {
  const rows = [['date', 'title', 'category', 'amount', 'currency', 'paid_by', 'payment_method', 'note', ...D().members.map(m => m.name)]];
  for (const e of D().expenses) rows.push([e.spent_on, e.title, e.category, e.amount, e.currency, nameOf(e.paid_by), e.method || '', e.note || '', ...D().members.map(m => e.shares[m.id] ?? '')]);
  const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'trip-expenses.csv'; a.click();
}

/* ---------------- events ---------------- */
async function busy(btn, fn) { if (btn) { btn.disabled = true; } try { await fn(); } catch (e) { /* toast already shown */ } finally { if (btn) btn.disabled = false; } }
const H = {
  tab: el => { const r = mapOld('tab', el.dataset.k); if (S.nav.length === 1 && S.nav[0] === r) { scrollTo({ top: 0, behavior: 'smooth' }); return; } navGo(r, ROOTS.has(r) && !r.includes('.')); },
  go: el => { if (el.dataset.k) navGo(el.dataset.k); },
  back: () => navBack(),
  swapday: el => { S.nav[S.nav.length - 1] = 'day:' + el.dataset.k; LS.set('nav', S.nav); S.anim = true; render(); scrollTo(0, 0); },
  troff: el => { const ks = (TRQ[el.dataset.k] || []).filter(needsTr).map(hashS); const off = ks.every(k => S.trOff.has(k)); ks.forEach(k => off ? S.trOff.delete(k) : S.trOff.add(k)); render(); rerenderSheet(); },
  autotr: el => { S.autoTr = el.dataset.k === 'on'; LS.set('autoTr', S.autoTr); render(); },
  translate: async el => {
    const g = el.dataset.k, list = TRQ[g] || [];
    if (S.trOn.has(g)) { S.trOn.delete(g); list.forEach(x => S.trOn.delete(hashS(x))); render(); rerenderSheet(); return; }
    el.disabled = true; el.textContent = '🌐 ' + t('Translating…');
    try {
      for (const x of list) { const k = hashS(x); if (!TR[k]) TR[k] = await translateText(x, isArabic(x) ? 'en' : 'ar'); S.trOn.add(k); }
      S.trOn.add(g); LS.set('tr', TR);
    } catch { toast(t('Translation is not available right now')); }
    render(); rerenderSheet();
  },
  preview: () => { if (!S.preview) return viewAsSheet(); S.preview = false; S.nav = []; LS.set('nav', S.nav); S.anim = true; closeSheet(); render(); scrollTo(0, 0); },
  viewas: () => viewAsSheet(),
  payershare: el => { const a = payerAccounts().find(x => x.id === el.dataset.k); if (a) shareText(payerText(a)); },
  viewasgo: el => { S.preview = el.dataset.k || true; S.nav = []; LS.set('nav', S.nav); S.anim = true; closeSheet(); render(); scrollTo(0, 0); toast('👁️ ' + t('You are seeing the app as {a}', { a: nameOf(S.preview === true ? '' : S.preview) })); },
  annreact: el => { const a = D().announcements.find(x => x.id === el.dataset.k); const cur = (a.reactions || {})[me()]; const v = cur === el.dataset.v ? '' : el.dataset.v;
    a.reactions = Object.assign({}, a.reactions); if (v) a.reactions[me()] = v; else delete a.reactions[me()]; render();
    act('react_announcement', { id: a.id, emoji: v }).catch(() => {}); },
  anncomments: el => { const k = el.dataset.k; S.openAnn.has(k) ? S.openAnn.delete(k) : S.openAnn.add(k); render(); },
  delanncomment: el => { act('delete_ann_comment', { id: el.dataset.k }).catch(() => {}); },
  hint: el => { const h = LS.get('hints', {}); h[el.dataset.k] = 1; LS.set('hints', h); render(); },
  resethints: () => { LS.set('hints', {}); LS.del('hideStart'); toast('💡 ' + t('Tips are back on every screen')); render(); },
  hidestart: () => { LS.set('hideStart', true); toast(t('You can find the steps in Settings')); render(); },
  party: () => confetti(),
  organizers: () => organizersSheet(),
  setrole: el => { F.role = el.dataset.k; rerenderSheet(); },
  lang: () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; LS.set('lang', S.lang); render(); rerenderSheet(); },
  setlang: el => { S.lang = el.dataset.k; LS.set('lang', S.lang); render(); },
  appearance: el => { LS.set('appearance', el.dataset.k); render(); },
  refresh: async el => { el && el.classList.add('spin'); try { await refresh(); toast('✓'); } catch (e) { toast(errText(e)); } finally { el && el.classList.remove('spin'); } },
  logout: async () => { try { await api('logout'); } catch {} logoutLocal(); },
  goday: el => navGo('day:' + el.dataset.k),
  planday: el => { S.planDay = el.dataset.k; render(); },
  planseg: el => { S.planSeg = el.dataset.k; navGo(mapOld('seg', el.dataset.k)); },
  pseg: el => { S.placesSeg = el.dataset.k; render(); },
  city: el => { S.city = el.dataset.k; render(); },
  isort: el => { S.ideasSort = el.dataset.k; render(); },
  mtab: el => { S.moneyTab = el.dataset.k; S.anim = true; render(); },
  fcat: el => { S.fCat = el.dataset.k; render(); },
  budget: () => budgetSheet(),
  savebudget: el => busy(el, async () => { const cats = {}; for (const k in F.cats) if (num(F.cats[k]) > 0) cats[k] = num(F.cats[k]); await act('save_setting', { key: 'budget', value: { total: num(F.total) || 0, currency: F.currency, cats } }, 'Saved'); closeSheet(); }),
  remind: el => shareText(remindText(el.dataset.from, el.dataset.to, el.dataset.amt)),
  remindall: () => { const tr = payBack(); shareText('💰 ' + trT(trip().name) + '\n' + tr.map(x => `• ${labelOf(x.from)} → ${labelOf(x.to)}: ${money(fromBase(x.amount))}`).join('\n')); },
  cur: el => { S.cur = el.dataset.k; LS.set('cur2', S.cur); render(); },
  toggleidea: el => { const k = el.dataset.k; S.openIdeas.has(k) ? S.openIdeas.delete(k) : S.openIdeas.add(k); render(); },
  vote: el => { const s = D().suggestions.find(x => x.id === el.dataset.k); const v = +el.dataset.v; act('vote', { id: s.id, value: (s.votes || {})[me()] === v ? 0 : v }).catch(() => {}); },
  like: el => { const s = D().suggestions.find(x => x.id === el.dataset.k); const v = (s.votes || {})[me()] === 1 ? 0 : 1; if (v) confetti(30); act('vote', { id: s.id, value: v }).catch(() => {}); },
  ifilter: el => { S.ideasFilter = el.dataset.k; render(); },
  ideaopt: el => { F[el.dataset.k] = el.dataset.v; rerenderSheet(); },
  ideareply: el => ideaReplySheet(el.dataset.k),
  ideastatus: el => { F.status = el.dataset.k; rerenderSheet(); },
  saveideareply: el => busy(el, async () => { await act('set_suggestion_status', F, 'Saved'); closeSheet(); }),
  delidea: el => confirmSheet(t('Delete') + '?', () => act('delete_suggestion', { id: el.dataset.k }, 'Deleted')),
  delcomment: el => confirmSheet(t('Delete') + '?', () => act('delete_comment', { id: el.dataset.k }, 'Deleted')),
  idea2plan: el => { const s = D().suggestions.find(x => x.id === el.dataset.k); itemSheet(null, { title: s.title, details: s.body, day: s.day || trip().start }); F.__idea = s.id; },
  newidea: () => ideaSheet(),
  saveidea: el => busy(el, async () => { if (!F.title.trim()) { toast(t('Write the name of the place')); return; } const vis = F.visibility; await act('add_suggestion', F); closeSheet(); confetti(50); toast(vis === 'private' ? '🔒 ' + t('Sent to the organizer') : '🎉 ' + t('Idea shared! The family can now like it')); }),
  announce: el => announceSheet(el.dataset.k),
  saveann: el => busy(el, async () => { const data = { ...F, poll: F.poll ? F.poll.map(o => ({ text: String(o.text || '').trim(), price: String(o.price || '').trim(), photos: o.photos }))
      .filter(o => o.text).map(o => (o.price || o.photos.length) ? o : o.text) : null };
    if (data.poll && data.poll.length < 2) { toast(t('A vote needs at least 2 options')); return; } await act('save_announcement', data, 'Saved'); closeSheet(); }),
  polladd: () => { F.poll.push({ text: '', price: '', photos: [] }); rerenderSheet(); },
  pollph: async el => { const i = +el.dataset.k, saved = F, fn = sheetRender; const files = await pickFiles(true); if (!files.length) return; toast(t('Uploading…'));
    for (const f of files) { try { const data = await resizeImage(f, 1400, 0.8); const r = await api('add_ann_photo', { data }); saved.poll[i].photos.push(r.id); } catch (e) { toast(errText(e)); } }
    F = saved; sheetRender = fn; rerenderSheet(); },
  pollphrm: el => { F.poll[+el.dataset.k].photos.splice(+el.dataset.v, 1); rerenderSheet(); },
  optphoto: el => { const a = D().announcements.find(x => x.id === el.dataset.k); if (!a) return; const q = po(a.poll[+el.dataset.v]); optGallery(q.photos, +el.dataset.i, (+el.dataset.v + 1) + '. ' + q.text); },
  pollrm: el => { F.poll.splice(+el.dataset.k, 1); rerenderSheet(); },
  pollvote: el => { const a = D().announcements.find(x => x.id === el.dataset.k); const c = +el.dataset.v; const cur = (a.votes || {})[me()];
    const v = cur === c ? null : c; a.votes = Object.assign({}, a.votes); if (v == null) delete a.votes[me()]; else a.votes[me()] = v; render(); if (v != null) confetti(25);
    act('vote_announcement', { id: a.id, choice: v }).catch(() => {}); },
  delann: () => { const id = F.id; confirmSheet(t('Delete') + '?', () => act('delete_announcement', { id }, 'Deleted')); },
  editday: el => daySheet(el.dataset.k),
  saveday: el => busy(el, async () => { await act('save_day', F, 'Saved'); closeSheet(); }),
  edititem: el => itemSheet(el.dataset.k, el.dataset.day ? { day: el.dataset.day } : {}),
  saveitem: el => busy(el, async () => { const idea = F.__idea; await act('save_item', F, 'Saved'); if (idea) await act('set_suggestion_status', { id: idea, status: 'planned' }); closeSheet(); }),
  delitem: () => { const id = F.id; confirmSheet(t('Delete') + '?', () => act('delete_item', { id }, 'Deleted')); },
  place: el => placeSheet(el.dataset.k),
  editplace: el => placeEditSheet(el.dataset.k),
  saveplace: el => busy(el, async () => { const r = await act('save_place', F, 'Saved'); placeSheet(r.id || F.id); }),
  delplace: () => { const id = F.id; confirmSheet(t('Delete') + '?', () => act('delete_place', { id }, 'Deleted')); },
  addphotos: el => uploadPhotos({ place_id: el.dataset.place || '', day: el.dataset.day || '' }),
  uploadcover: async el => { const ctx = JSON.parse(el.dataset.ctx || '{}'); const saved = F; const fn = sheetRender; const ids = await uploadPhotos({ ...ctx, multiple: false }); F = saved; sheetRender = fn; if (ids[0]) { F.cover = ids[0]; } rerenderSheet(); },
  pickcover: el => { F.cover = el.dataset.k; rerenderSheet(); },
  lightbox: el => lightbox(el.dataset.list, +el.dataset.i),
  expenseform: el => expenseForm(el.dataset.k),
  expense: el => expenseSheet(el.dataset.k),
  cat: el => { F.category = el.dataset.k; rerenderSheet(); },
  mode: el => { F.mode = el.dataset.k; if (F.mode === 'exact' && !Object.keys(F.exact).length && num(F.amount)) { const r = computeSplit({ ...F, mode: 'equal' }); if (r.shares) F.exact = Object.fromEntries(Object.entries(r.shares).map(([k, v]) => [k, (v / 100).toFixed(2)])); } rerenderSheet(); },
  ppl: el => {
    const k = el.dataset.k; const all = D().members.map(m => m.id);
    if (k === '__all') F.people = all; else if (k === '__none') F.people = [];
    else if (k.startsWith('h:')) { const hs = D().members.filter(m => m.household === k.slice(2)).map(m => m.id); const on = hs.every(i => F.people.includes(i)); F.people = on ? F.people.filter(i => !hs.includes(i)) : [...new Set([...F.people, ...hs])]; }
    else F.people = F.people.includes(k) ? F.people.filter(i => i !== k) : [...F.people, k];
    rerenderSheet();
  },
  itemppl: el => { const it = F.items[+el.dataset.n]; const k = el.dataset.k; if (k === '__all') it.people = it.people.length === D().members.length ? [] : D().members.map(m => m.id); else it.people = it.people.includes(k) ? it.people.filter(i => i !== k) : [...it.people, k]; rerenderSheet(); },
  additemrow: () => { F.items.push({ name: '', price: '', people: [] }); rerenderSheet(); },
  delitemrow: el => { F.items.splice(+el.dataset.k, 1); if (!F.items.length) F.items.push({ name: '', price: '', people: [] }); rerenderSheet(); },
  saveexpense: el => busy(el, async () => {
    const r = computeSplit(F); if (r.error) { toast(r.error); return; }
    const shares = Object.fromEntries(Object.entries(r.shares).map(([k, v]) => [k, v / 100]));
    const split = { mode: F.mode, people: F.people, weights: F.weights, items: F.items.filter(i => num(i.price)), exact: F.exact, total: F.mode === 'items' ? num(F.amount) : undefined };
    const old = F.id && D().expenses.find(x => x.id === F.id), oldSt = (old && old.split || {}).settled || {};
    const keep = Object.fromEntries(Object.entries(oldSt).filter(([k]) => shares[k] > 0 && k !== F.paid_by && old.paid_by === F.paid_by && +old.shares[k] === shares[k] && old.currency === F.currency));
    if (Object.keys(keep).length) split.settled = keep;
    LS.set('lastCur2', F.currency);
    await act('save_expense', { id: F.id, title: F.title, amount: r.total / 100, currency: F.currency, category: F.category, paid_by: F.paid_by, spent_on: F.spent_on, note: F.note, method: F.method, receipt: F.receipt, split, shares }, 'Saved');
    LS.set('lastMethod', F.method);
    closeSheet();
  }),
  delexpense: () => { const id = F.id; confirmSheet(t('Delete') + '?', () => act('delete_expense', { id }, 'Deleted')); },
  statement: el => statementSheet(el.dataset.k),
  finalbills: () => finalBillsSheet(),
  billsettle: el => toggleBillSettle(el.dataset.k, el.dataset.p),
  settle: el => settleSheet(el.dataset.from, el.dataset.to, el.dataset.amt),
  savesettle: el => busy(el, async () => { await act('add_settlement', F, 'Saved'); closeSheet(); confetti(); }),
  delsettle: el => confirmSheet(t('Delete') + '?', () => act('delete_settlement', { id: el.dataset.k }, 'Deleted')),
  member: el => memberSheet(el.dataset.k),
  pick: el => { S.pick = el.dataset.k; render(); },
  unpick: () => { S.pick = null; render(); },
  pwlogin: () => { S.pwLogin = !S.pwLogin; S.pick = null; render(); },
  newid: el => busy(el, async () => { const r = await rpcFn('set_login_id', { p_token: S.token, p_member: F.id, p_code: '' }); S.ids = Object.assign({}, S.ids, { [F.id]: r.login_id }); F.login_id = r.login_id; toast(t('New ID made')); rerenderSheet(); }),
  copyid: el => { navigator.clipboard?.writeText(el.dataset.k).then(() => toast(t('Copied')), () => {}); },
  savemember: el => busy(el, async () => {
    const isNew = !F.id, data = Object.assign({}, F);
    if (isNew && S.ids && !data.password) data.password = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    if (!isNew && S.ids && F.login_id !== (S.ids[F.id] || '')) {
      try { await rpcFn('set_login_id', { p_token: S.token, p_member: F.id, p_code: F.login_id || '' }); }
      catch (e) { toast(t(e.message === 'id_taken' ? 'Someone else already has this ID' : e.message === 'bad_id_format' ? 'The ID must be 90026 and then 4 numbers' : errText(e))); return; }
    }
    await act('save_member', data, 'Saved'); S.ids = null; await loadIds();
    if (isNew && S.ids) { const m = D().members.find(x => x.username === String(F.username).trim().toLowerCase()); if (m && S.ids[m.id]) { memberSheet(m.id); toast(t('{a} can sign in with ID {b}', { a: m.name, b: S.ids[m.id] })); return; } }
    closeSheet(); render();
  }),
  delmember: () => { const id = F.id; confirmSheet(t('Delete') + ' ' + nameOf(id) + '?', () => act('delete_member', { id }, 'Deleted')); },
  tripsettings: () => tripSettingsSheet(),
  swatch: el => { F.color = el.dataset.k; document.documentElement.style.setProperty('--brand', F.color); rerenderSheet(); },
  savetrip: el => busy(el, async () => {
    await api('save_setting', { key: 'trip', value: { name: F.name, start: F.start, end: F.end } });
    await act('save_setting', { key: 'theme', value: { color: F.color, welcome: F.welcome, cover: F.cover } }, 'Saved'); closeSheet();
  }),
  rates: () => ratesSheet(),
  saverates: el => busy(el, async () => { const p = {}; for (const c of Object.keys(OFFICIAL.perUsd)) p[c] = num(F[c]) > 0 ? num(F[c]) : OFFICIAL.perUsd[c]; await act('save_setting', { key: 'rates', value: Object.assign(perUsdToJod(p), { mode: 'manual' }) }, 'Saved'); closeSheet(); }),
  autorates: el => busy(el, async () => { await act('save_setting', { key: 'rates', value: { mode: 'auto' } }, 'Saved'); closeSheet(); }),
  officialrates: () => { for (const [c, v] of Object.entries(OFFICIAL.perUsd)) F[c] = String(v); rerenderSheet(); },
  profile: () => profileSheet(),
  saveprofile: el => busy(el, async () => { await act('update_profile', F, 'Saved'); closeSheet(); }),
  password: () => passwordSheet(),
  savepassword: el => busy(el, async () => { await act('change_password', F, 'Saved'); closeSheet(); }),
  csv: () => exportCsv(),
  method: el => { F.method = el.dataset.k; rerenderSheet(); },
  receipt: async () => { const saved = F, fn = sheetRender; const [f] = await pickFiles(false); if (!f) return; toast(t('Uploading…'));
    try { const data = await resizeImage(f, 1600, 0.8); const r = await api('add_receipt', { data }); F = saved; sheetRender = fn; F.receipt = r.id; rerenderSheet(); } catch (e) { toast(errText(e)); } },
  rmreceipt: () => { F.receipt = ''; rerenderSheet(); },
  receiptview: async el => { try { const src = await getPhoto(el.dataset.k); const w = document.createElement('div'); w.className = 'lightbox'; w.innerHTML = `<div class="row" style="justify-content:flex-end;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px"><button class="icon-btn" style="background:#333;color:#fff">${ico('x', 18)}</button></div><img src="${src}" alt="">`; w.onclick = () => w.remove(); document.body.appendChild(w); } catch {} },
  edittask: el => taskSheet(el.dataset.k),
  savetask: el => busy(el, async () => { await act('save_task', F, 'Saved'); closeSheet(); }),
  deltask: () => { const id = F.id; confirmSheet(t('Delete') + '?', () => act('delete_task', { id }, 'Deleted')); },
  aud: el => { const key = el.dataset.f, k = el.dataset.k; let sel = F[key];
    if (k === '__all') sel = [];
    else if (k.startsWith('h:')) { const hs = D().members.filter(m => m.household === k.slice(2)).map(m => m.id); sel = hs.every(i => sel.includes(i)) ? sel.filter(i => !hs.includes(i)) : [...new Set([...sel, ...hs])]; }
    else sel = sel.includes(k) ? sel.filter(i => i !== k) : [...sel, k];
    F[key] = sel; rerenderSheet(); },
  editarr: el => arrSheet(el.dataset.k),
  arrkind: el => { F.kind = el.dataset.k; rerenderSheet(); },
  arrgroup: el => { F.cur = +el.dataset.n; rerenderSheet(); },
  arrmember: el => { const id = el.dataset.k; const g = F.groups[F.cur]; if (!g) return;
    const inThis = g.members.includes(id); F.groups.forEach(x => { x.members = x.members.filter(m => m !== id); }); if (!inThis) g.members.push(id); rerenderSheet(); },
  addgroup: () => { const [, kn] = KINDS[F.kind] || KINDS.other; F.groups.push({ name: (F.kind === 'car' ? t('Car') : F.kind === 'room' ? t('Room') : t('Group')) + ' ' + (F.groups.length + 1), note: '', members: [] }); F.cur = F.groups.length - 1; rerenderSheet(); },
  delgroup: el => { F.groups.splice(+el.dataset.n, 1); F.cur = 0; rerenderSheet(); },
  byfamily: () => { const houses = {}; D().members.forEach(m => { const k = m.household || m.name; (houses[k] ||= []).push(m.id); });
    F.groups = Object.entries(houses).map(([k, ids]) => ({ name: k, note: '', members: ids })); F.cur = 0; rerenderSheet(); },
  copyarr: () => { F.id = ''; F.title = F.title + ' (' + t('copy') + ')'; F.groups = F.groups.map(g => ({ ...g, members: [...g.members] })); rerenderSheet(); toast(t('Copied. Change the day and save.')); },
  savearr: el => busy(el, async () => { const { cur, ...data } = F; await act('save_arrangement', data, 'Saved'); closeSheet(); }),
  delarr: () => { const id = F.id; confirmSheet(t('Delete') + '?', () => act('delete_arrangement', { id }, 'Deleted')); },
  editinfo: el => infoSheet(el.dataset.k),
  saveinfo: el => busy(el, async () => { await act('save_info', F, 'Saved'); closeSheet(); }),
  delinfo: () => { const id = F.id; confirmSheet(t('Delete') + '?', () => act('delete_info', { id }, 'Deleted')); },
  infoicon: el => { F.icon = el.dataset.k; rerenderSheet(); },
  addfield: () => { F.details.fields.push({ label: '', value: '' }); rerenderSheet(); },
  delfield: el => { F.details.fields.splice(+el.dataset.n, 1); rerenderSheet(); },
  addlink: () => { F.details.links.push({ label: '', url: '' }); rerenderSheet(); },
  dellink: el => { F.details.links.splice(+el.dataset.n, 1); rerenderSheet(); },
  myavatar: () => changeAvatar(''),
  memberavatar: el => changeAvatar(el.dataset.k),
  rmavatar: el => act('set_avatar', { member_id: el.dataset.k, data: '' }, 'Saved').then(rerenderSheet).catch(() => {}),
  copy: async el => { try { await navigator.clipboard.writeText(el.dataset.text); toast(t('Copied')); } catch { toast('—'); } },
  print: () => window.print(),
  stfile: el => { const k = el.dataset.k; downloadStatement([k], k.startsWith('h:') ? `Family financial statement - ${k.slice(2)} - ${trip().name}` : `Financial statement - ${member(k)?.name || ''} - ${trip().name}`); },
  stfileallfam: () => downloadStatement([...new Set(D().members.map(m => m.household).filter(Boolean))].map(h => 'h:' + h), `Family financial statements - ${trip().name}`),
  rcptfile: el => { const e = D().expenses.find(x => x.id === el.dataset.k); if (e) downloadDoc(() => receiptBody(e.id), `Receipt - ${e.title} - ${trip().name}`.replace(/[^\x20-\x7E]/g, '').trim() || 'Receipt', t('Payment receipt')); },
  rcptall: () => downloadDoc(() => D().expenses.slice().sort((a, c) => a.spent_on < c.spent_on ? -1 : 1).map(e => receiptBody(e.id)).join(''), `Receipts - ${trip().name}`, t('Payment receipt')),
  tripfile: () => downloadDoc(() => tripReportBody(), `Trip financial statement - ${trip().name}`, t('Trip Financial Statement')),
  pickcur: el => { const c = el.dataset.k; F.curs = F.curs.includes(c) ? F.curs.filter(x => x !== c) : CURS.filter(x => F.curs.includes(x) || x === c); if (!F.curs.includes(F.main)) F.main = F.curs[0] || ''; rerenderSheet(); },
  pickmain: (el, ev) => { ev?.preventDefault?.(); F.main = el.dataset.k; rerenderSheet(); },
  pickgo: () => { if (!F.curs.length) return toast(t('Choose at least one currency')); LS.set('docCurs', F.curs); LS.set('docMain', F.main); const curs = [F.main, ...F.curs.filter(c => c !== F.main)]; DOC = { curs, main: F.main }; const go = PICK; closeSheet(); go(); },
  stfileall: () => downloadStatement(D().members.map(m => m.id), `Financial statements - ${trip().name}`),
  close: () => closeSheet(),
  bgclose: (el, ev) => { if (ev.target === el) closeSheet(); },
  confirmno: () => { const p = F; closeSheet(); if (p.__prev) { F = p.__prevF; openSheet(p.__prev); } },
  confirmyes: el => busy(el, async () => { const fn = F.__confirm; await fn(); closeSheet(); })
};
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-a]'); if (!el) return;
  const h = H[el.dataset.a]; if (!h) return;
  if (el.dataset.a === 'bgclose') { h(el, ev); return; }
  ev.preventDefault(); h(el, ev);
});
document.addEventListener('input', ev => {
  const el = ev.target; if (!F || !el.dataset.bind) return;
  setPath(F, el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value);
  if (el.dataset.bind === 'color') document.documentElement.style.setProperty('--brand', el.value);
  if ($('#preview')) $('#preview').innerHTML = previewHtml();
  hydratePhotos($('#preview') || document.createElement('div'));
});
document.addEventListener('change', ev => {
  const el = ev.target;
  if (F && el.dataset.bind && (el.tagName === 'SELECT' || el.type === 'checkbox')) {
    setPath(F, el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value);
    if (el.dataset.bind === 'role' || el.dataset.bind === 'currency') rerenderSheet(); else if ($('#preview')) $('#preview').innerHTML = previewHtml();
  }
  if (el.dataset.a2 === 'byhouse') { S.byHouse = el.checked; LS.set('byHouse', S.byHouse); render(); }
  if (el.dataset.a2 === 'istatus') act('set_suggestion_status', { id: el.dataset.k, status: el.value }, 'Saved').catch(() => {});
  if (el.dataset.a2 === 'q') { S.q = el.value; render(); const i = document.querySelector('[data-a2=q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  if (el.dataset.a2 === 'fpayer') { S.fPayer = el.value; render(); }
  if (el.dataset.a2 === 'fmethod') { S.fMethod = el.value; render(); }
  if (el.dataset.a2 === 'polltoggle') { if (!el.checked && F.poll && F.poll.some(o => o.text || o.photos.length) && !confirm(t('Remove this vote? The options and photos will be removed when you save.'))) { el.checked = true; return; } F.poll = el.checked ? (F.poll && F.poll.length ? F.poll : [0, 1, 2].map(() => ({ text: '', price: '', photos: [] }))) : null; rerenderSheet(); }
  if (el.dataset.a2 === 'orgtoggle') { const id = el.dataset.k; act('save_member', { id, role: el.checked ? 'admin' : 'member' }, el.checked ? '⭐ ' + t('Co-organizer added') : 'Saved').then(() => rerenderSheet()).catch(() => rerenderSheet()); }
  if (el.dataset.a2 === 'tasktoggle') { if (el.checked) confetti(30); act('toggle_task', { id: el.dataset.k, member_id: el.dataset.m || '', done: el.checked }).then(() => rerenderSheet()).catch(() => {}); }
  if (el.dataset.a2 === 'pplbox') { const k = el.dataset.k; F.people = el.checked ? [...new Set([...F.people, k])] : F.people.filter(i => i !== k); $('#preview').innerHTML = previewHtml(); }
});
document.addEventListener('submit', async ev => {
  const f = ev.target; const kind = f.dataset.form; if (!kind) return; ev.preventDefault();
  const fd = Object.fromEntries(new FormData(f)); const btn = $('button', f);
  if (kind === 'login' || kind === 'setup') {
    busy(btn, async () => {
      try { const r = await api(kind, fd); S.token = r.token; LS.set('token', r.token); await refresh(); }
      catch (e) { toast(errText(e)); if (e.message === 'already_set_up') { S.mode = 'login'; render(); } }
    });
  }
  if (kind === 'idlogin') {
    busy(btn, async () => {
      try {
        const r = await rpcFn('id_login', { p_member: S.pick, p_code: String(fd.code || '').replace(/\D/g, '') });
        if (!r || !r.token) { toast(t(r && r.error === 'too_many_tries' ? 'Too many wrong tries. Wait 15 minutes and try again.' : 'That ID is not right. Check it and try again.')); return; }
        LS.set('lastPick', S.pick); S.pick = null; S.ids = null; S.token = r.token; LS.set('token', r.token); await refresh();
      } catch (e) { toast(errText(e)); }
    });
  }
  if (kind === 'anncomment') busy(btn, async () => { await act('comment_announcement', { id: f.dataset.k, body: fd.body }); });
  if (kind === 'comment') busy(btn, async () => { await act('comment', { id: f.dataset.k, body: fd.body }); });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetRender) closeSheet(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.token) refresh().catch(() => {}); });
setInterval(() => { if (document.visibilityState === 'visible' && S.token && !F) refresh().catch(() => {}); }, 30000);

/* header compacts once the page scrolls */
let scrolledOn = false;
addEventListener('scroll', () => { const on = scrollY > 8; if (on !== scrolledOn) { scrolledOn = on; document.documentElement.classList.toggle('scrolled', on); } }, { passive: true });

/* Cairo plan: day picker, live street map (drag, pinch, zoom), numbered stops, place details.
   Map: Leaflet (vendor/leaflet) with CARTO Voyager street tiles, OpenStreetMap as backup, and Esri satellite. */

const CP_IMG = 'img/places/';
const CP_PLACES = {
  airport: { lat: 30.1219, lng: 31.4056, photo: '', en: { name: 'Cairo International Airport', kind: 'Airport', facts: ['We land here on Friday 18 Dec', 'SIM card and money exchange desks are in the arrivals hall', 'About 30 to 45 minutes by car to the hotel'] }, ar: { name: 'مطار القاهرة الدولي', kind: 'المطار', facts: ['نصل هنا يوم الجمعة 18 ديسمبر', 'مكاتب شرائح الاتصال وتبديل العملة في صالة الوصول', 'حوالي 30 إلى 45 دقيقة بالسيارة إلى الفندق'] } },
  fairmont: { lat: 30.0719, lng: 31.2281, photo: 'fairmont.jpg', en: { name: 'Fairmont Nile City', kind: 'Hotel', facts: ['Our hotel in Cairo, 18 to 21 Dec', '4 Deluxe rooms with a full Nile view', 'On the Corniche, in the Nile City Towers'] }, ar: { name: 'فيرمونت نايل سيتي', kind: 'الفندق', facts: ['فندقنا في القاهرة من 18 إلى 21 ديسمبر', '4 غرف ديلوكس بإطلالة كاملة على النيل', 'على الكورنيش في أبراج نايل سيتي'] } },
  bascota: { lat: 30.0478, lng: 31.2336, approx: true, photo: '', en: { name: 'Bascota', kind: 'Bakery and café', facts: ['Breakfast: Egyptian bakery and coffee shop (pastries, cakes, Spanish latte)', 'Near the Egyptian Museum in Tahrir', 'I could not confirm the exact address of this branch online. The pin shows the Egyptian Museum'] }, ar: { name: 'باسكوتا', kind: 'مخبز ومقهى', facts: ['الفطور: مخبز ومقهى مصري (معجنات وكيك وسبانيش لاتيه)', 'بجانب المتحف المصري في التحرير', 'لم أجد العنوان الدقيق لهذا الفرع على الإنترنت. الدبوس يشير إلى المتحف المصري'] } },
  azhar: { lat: 30.0406, lng: 31.2638, photo: 'azhar.jpg', en: { name: 'Al-Azhar Park', kind: 'Park', facts: ['Open daily from 9 AM (until 10 PM Sun to Wed, 11 PM Thu to Sat)', 'Tickets are sold at the gate. Main entrance on Salah Salem Street', 'Views of the Citadel and old Islamic Cairo, gardens, fountains and the old Ayyubid wall'] }, ar: { name: 'حديقة الأزهر', kind: 'حديقة', facts: ['تفتح يومياً من 9 صباحاً (حتى 10 مساءً من الأحد للأربعاء، و11 مساءً من الخميس للسبت)', 'التذاكر من البوابة. المدخل الرئيسي على شارع صلاح سالم', 'إطلالة على القلعة والقاهرة الإسلامية، وحدائق ونوافير والسور الأيوبي القديم'] } },
  granita: { lat: 30.0412, lng: 31.2630, approx: true, photo: 'granita.jpg', en: { name: 'Granita', kind: 'Restaurant and café', facts: ['Inside Al-Azhar Park, a branch of the Zamalek original', 'Oriental menu and Turkish coffee, in the gardens with fountains', 'Pin is approximate: it is inside the park'] }, ar: { name: 'جرانيتا', kind: 'مطعم ومقهى', facts: ['داخل حديقة الأزهر، فرع من جرانيتا الزمالك', 'أكل شرقي وقهوة تركي وسط الحدائق والنوافير', 'الموقع تقريبي: داخل الحديقة'] } },
  hanging: { lat: 30.00526, lng: 31.23003, photo: '1-hanging-church.jpg', en: { name: 'Hanging Church', kind: 'Church · Religious Complex', facts: ['Free entry, open 9 AM to 4 PM', 'Start here: the driver drops you at the front'] }, ar: { name: 'الكنيسة المعلقة', kind: 'كنيسة · مجمع الأديان', facts: ['الدخول مجاني، من 9 صباحاً إلى 4 عصراً', 'نبدأ من هنا: السائق ينزلنا عند المدخل'] } },
  coptic: { lat: 30.00575, lng: 31.23020, photo: '2-coptic-museum.jpg', en: { name: 'Coptic Museum', kind: 'Museum · Religious Complex', facts: ['280 EGP per foreign adult, 140 for students, free under 6', 'Open 9 AM to 5 PM, last ticket at 4 PM', 'Next door to the Hanging Church'] }, ar: { name: 'المتحف القبطي', kind: 'متحف · مجمع الأديان', facts: ['280 جنيهاً للبالغ الأجنبي، 140 للطلاب، ومجاناً تحت 6 سنوات', 'من 9 صباحاً إلى 5 مساءً، وآخر تذكرة 4 عصراً', 'بجانب الكنيسة المعلقة'] } },
  babylon: { lat: 30.00592, lng: 31.22989, photo: '3-babylon-fortress.jpg', en: { name: 'Babylon Fortress', kind: 'Roman fortress · Religious Complex', facts: ['Roman towers from around 300 AD', 'Right at the Coptic Museum entrance'] }, ar: { name: 'حصن بابليون', kind: 'حصن روماني · مجمع الأديان', facts: ['أبراج رومانية من حوالي سنة 300 ميلادية', 'عند مدخل المتحف القبطي مباشرة'] } },
  george: { lat: 30.0064, lng: 31.2297, photo: '4-st-george-church.jpg', en: { name: 'St George Church', kind: 'Church · Religious Complex', facts: ['Free entry', 'A round Greek Orthodox church, just above the Roman towers'] }, ar: { name: 'كنيسة مار جرجس', kind: 'كنيسة · مجمع الأديان', facts: ['الدخول مجاني', 'كنيسة روم أرثوذكس دائرية، فوق الأبراج الرومانية'] } },
  serga: { lat: 30.00626, lng: 31.23066, photo: '5-abu-serga-church.jpg', en: { name: 'Abu Serga Church', kind: 'Church · Religious Complex', facts: ['Free entry, open 9 AM to 4 PM', 'Tradition says the Holy Family stayed in the cave under it', 'Down the narrow lane behind St George'] }, ar: { name: 'كنيسة أبو سرجة', kind: 'كنيسة · مجمع الأديان', facts: ['الدخول مجاني، من 9 صباحاً إلى 4 عصراً', 'يُقال إن العائلة المقدسة أقامت في المغارة تحتها', 'في الممر الضيق خلف مار جرجس'] } },
  ezra: { lat: 30.00578, lng: 31.23105, photo: '6-ben-ezra-synagogue.jpg', en: { name: 'Ben Ezra Synagogue', kind: 'Synagogue · Religious Complex', facts: ['Open 9 AM to 4 PM', 'The oldest synagogue in Egypt', 'At the end of the same lane'] }, ar: { name: 'معبد بن عزرا', kind: 'معبد يهودي · مجمع الأديان', facts: ['من 9 صباحاً إلى 4 عصراً', 'أقدم معبد يهودي في مصر', 'في نهاية نفس الممر'] } },
  fustat: { lat: 30.0089, lng: 31.2338, approx: true, photo: '7-souq-al-fustat.jpg', en: { name: 'Souq al-Fustat', kind: 'Craft market', facts: ['About 50 craft shops: pottery, copper, glass, wooden toys', 'Cross the main road from the churches, about 5 minutes on foot'] }, ar: { name: 'سوق الفسطاط', kind: 'سوق حرف يدوية', facts: ['حوالي 50 محلاً للحرف: فخار ونحاس وزجاج وألعاب خشبية', 'نعبر الشارع الرئيسي من الكنائس، حوالي 5 دقائق مشياً'] } },
  amr: { lat: 30.00981, lng: 31.23295, photo: '8-amr-ibn-al-as-mosque.jpg', en: { name: 'Amr ibn al-As Mosque', kind: 'Mosque · Religious Complex', facts: ['The first mosque in Egypt, built in 642 AD', 'Open to visitors outside prayer times. Women cover their hair', 'About 3 minutes past the souq'] }, ar: { name: 'جامع عمرو بن العاص', kind: 'مسجد · مجمع الأديان', facts: ['أول مسجد بُني في مصر سنة 642 ميلادية', 'مفتوح للزوار خارج أوقات الصلاة. السيدات يغطين الشعر', 'حوالي 3 دقائق بعد السوق'] } },
  cavo: { lat: 30.0485, lng: 31.2285, approx: true, photo: 'cavo.jpg', en: { name: 'Cavo Island', kind: 'Restaurant on the Nile', facts: ['Café and restaurant on the Nile City Boat, Zamalek', 'Italian, Mediterranean and Egyptian food', 'Open daily 8 AM to 4 AM. Phone +20 121 201 1201', 'Pin is approximate'] }, ar: { name: 'كافو آيلاند', kind: 'مطعم على النيل', facts: ['مقهى ومطعم على مركب نايل سيتي في الزمالك', 'أكل إيطالي ومتوسطي ومصري', 'يفتح يومياً من 8 صباحاً حتى 4 فجراً. هاتف 1201 201 121 20+', 'الموقع تقريبي'] } },
  ninepyr: { lat: 29.9725, lng: 31.1300, approx: true, photo: 'ninepyr.jpg', en: { name: '9 Pyramids Lounge', kind: 'Breakfast by the pyramids', facts: ['The only restaurant on the pyramids plateau, facing the pyramids', 'Open daily 9 AM to 6 PM. You need the pyramids ticket to reach it', 'Book ahead for a group of 10', 'Pin is approximate'] }, ar: { name: 'ناين بيراميدز لاونج', kind: 'فطور بجانب الأهرامات', facts: ['المطعم الوحيد على هضبة الأهرامات، والأهرامات أمامك', 'يفتح يومياً من 9 صباحاً إلى 6 مساءً. تحتاج تذكرة الأهرامات للوصول', 'احجز مسبقاً لمجموعة من 10 أشخاص', 'الموقع تقريبي'] } },
  pyramids: { lat: 29.9792, lng: 31.1342, photo: 'giza-pyramids.jpg', en: { name: 'Giza Pyramids', kind: 'Pyramids tour', facts: ['Open from 7 AM, last entry around 4 PM', 'Tickets: 700 EGP per adult, 350 for students, free under 6', 'Going inside the Great Pyramid: 1,500 EGP extra', 'Entrance on the Fayoum road. Cars cannot drive inside; electric buses take you around', 'Camels only in set areas, with no official price: agree the price before getting on', 'Bring water and hats for the kids'] }, ar: { name: 'أهرامات الجيزة', kind: 'جولة الأهرامات', facts: ['تفتح من 7 صباحاً، وآخر دخول حوالي 4 عصراً', 'التذاكر: 700 جنيه للبالغ، 350 للطلاب، ومجاناً تحت 6 سنوات', 'دخول الهرم الأكبر من الداخل: 1,500 جنيه إضافية', 'المدخل من طريق الفيوم. السيارات لا تدخل، وتتنقل بالباصات الكهربائية', 'الجمال في أماكن محددة فقط وبدون سعر رسمي: اتفق على السعر قبل الركوب', 'خذوا ماء وقبعات للأطفال'] } },
  gem: { lat: 29.9946, lng: 31.1186, photo: 'gem.jpg', en: { name: 'Grand Egyptian Museum', kind: 'Museum and lunch', facts: ['$35 per foreign adult, half price for students, free under 6', 'Tickets online only, for a set time slot', 'Must-sees: the Tutankhamun galleries (about 2 hours), the giant Ramses II statue, the Grand Staircase and Khufu\u2019s boats', 'Only phones for photos in the Tutankhamun galleries', 'Lunch at the museum: it has restaurants and a food hall'] }, ar: { name: 'المتحف المصري الكبير', kind: 'المتحف والغداء', facts: ['35 دولاراً للبالغ الأجنبي، نصف السعر للطلاب، ومجاناً تحت 6 سنوات', 'التذاكر أونلاين فقط وبموعد محدد', 'لا تفوتوا: قاعات توت عنخ آمون (حوالي ساعتين)، تمثال رمسيس الثاني، الدرج العظيم، ومراكب خوفو', 'التصوير بالهاتف فقط في قاعات توت عنخ آمون', 'الغداء في المتحف: فيه مطاعم وقاعة طعام'] } },
  kebabgy: { lat: 30.0405, lng: 31.2236, photo: 'kebabgy.jpg', en: { name: 'Kebabgy', kind: 'Dinner', facts: ['At the Sofitel Cairo Nile El Gezirah, on the Nile', 'Oriental charcoal grill: lamb, chicken, pigeon and fresh bread from the clay oven', 'Open 12 PM to 12 AM. Live oriental music 7:30 to 11 PM'] }, ar: { name: 'الكبابجي', kind: 'العشاء', facts: ['في فندق سوفيتيل الجزيرة على النيل', 'مشويات شرقية على الفحم: ضأن ودجاج وحمام وعيش بلدي من الفرن الطيني', 'يفتح من 12 ظهراً حتى 12 ليلاً. موسيقى شرقية حية من 7:30 حتى 11 مساءً'] } },
  tahrir: { lat: 30.0444, lng: 31.2357, photo: 'tahrir.jpg', en: { name: 'Tahrir Square', kind: 'Square · Downtown', facts: ['Cairo\u2019s main square, with the Ramses II obelisk in the middle', 'The old Egyptian Museum is on its north side', 'Start the walk here'] }, ar: { name: 'ميدان التحرير', kind: 'ميدان · وسط البلد', facts: ['أشهر ميادين القاهرة، وفي وسطه مسلة رمسيس الثاني', 'المتحف المصري القديم على جهته الشمالية', 'نبدأ المشي من هنا'] } },
  talaat: { lat: 30.0476, lng: 31.2385, photo: 'talaat.jpg', en: { name: 'Talaat Harb Square', kind: 'Square · Downtown', facts: ['About 5 minutes\u2019 walk from Tahrir along Talaat Harb Street', 'Statue of Talaat Harb, founder of Banque Misr', 'Old European-style buildings. Groppi, Madbouly and Shorouk are all on this square'] }, ar: { name: 'ميدان طلعت حرب', kind: 'ميدان · وسط البلد', facts: ['حوالي 5 دقائق مشياً من التحرير عبر شارع طلعت حرب', 'تمثال طلعت حرب مؤسس بنك مصر', 'عمارات قديمة على الطراز الأوروبي، وفيه جروبي ومدبولي والشروق'] } },
  madbouly: { lat: 30.0478, lng: 31.2384, photo: '', en: { name: 'Madbouly Bookshop', kind: 'Bookstore and publisher', facts: ['The most famous bookstore in downtown Cairo, run by the Madbouly family for decades', 'Arabic books: novels, history, politics and poetry', 'On Talaat Harb Square'] }, ar: { name: 'مكتبة مدبولي', kind: 'مكتبة ودار نشر', facts: ['أشهر مكتبة في وسط البلد، تديرها عائلة مدبولي منذ عقود', 'كتب عربية: روايات وتاريخ وسياسة وشعر', 'في ميدان طلعت حرب'] } },
  shorouk: { lat: 30.0472, lng: 31.2387, photo: '', en: { name: 'Shorouk Bookstore', kind: 'Bookstore · Dar El Shorouk', facts: ['Bookstore of Dar El Shorouk, one of the biggest Arab publishers', 'Publisher of Naguib Mahfouz\u2019s novels', 'On the corner of Talaat Harb Square'] }, ar: { name: 'مكتبة الشروق', kind: 'مكتبة · دار الشروق', facts: ['مكتبة دار الشروق، من أكبر دور النشر العربية', 'ناشرة روايات نجيب محفوظ', 'على ناصية ميدان طلعت حرب'] } },
  diwan: { lat: 30.0593, lng: 31.2239, photo: '', en: { name: 'Diwan Bookstore', kind: 'Modern bookstore · Zamalek', facts: ['Cairo\u2019s best-known modern bookstore, with the newest Arabic and international books', 'Café inside', '159 26th of July Street, Zamalek. About 10 minutes\u2019 drive from the hotel'] }, ar: { name: 'مكتبة ديوان', kind: 'مكتبة حديثة · الزمالك', facts: ['أشهر مكتبة حديثة في القاهرة، فيها أحدث الكتب العربية والأجنبية', 'فيها مقهى', '159 شارع 26 يوليو، الزمالك. حوالي 10 دقائق بالسيارة من الفندق'] } },
  aboutarek: { lat: 30.0503, lng: 31.2377, photo: 'aboutarek.jpg', en: { name: 'Abou Tarek', kind: 'Koshary · Lunch', facts: ['Cairo\u2019s most famous koshary restaurant, on Champollion Street', 'Koshary: rice, lentils, pasta, tomato sauce and crispy onions', 'Several floors, so a group of 10 can usually sit together'] }, ar: { name: 'كشري أبو طارق', kind: 'كشري · الغداء', facts: ['أشهر محل كشري في القاهرة، في شارع شامبليون', 'الكشري: أرز وعدس ومكرونة وصلصة وبصل مقرمش', 'عدة طوابق، فغالباً يمكن لمجموعة من 10 الجلوس معاً'] } },
  groppi: { lat: 30.0476, lng: 31.2381, photo: 'groppi.jpg', en: { name: 'Groppi', kind: 'Historic café', facts: ['Famous old Swiss-Egyptian patisserie on Talaat Harb Square, opened in 1925', 'Good for coffee and something sweet', 'The round building on the square'] }, ar: { name: 'جروبي', kind: 'مقهى تاريخي', facts: ['حلواني سويسري مصري قديم وشهير في ميدان طلعت حرب، افتتح عام 1925', 'مناسب لقهوة وشيء حلو', 'المبنى الدائري على الميدان'] } }
};
const CP_DAYS = [
  { date: '2026-12-18', en: { tab: 'Arrival', title: 'Arrive in Cairo' }, ar: { tab: 'الوصول', title: 'الوصول إلى القاهرة' }, brief: { en: ['Land at Cairo International Airport. No airport transfer is booked, so arrange a van (or two cars) for 10 people and the luggage. Uber and Careem work at the airport', 'Before leaving arrivals: buy local SIM cards (Vodafone, Orange or Etisalat desks) and change some money to Egyptian pounds', 'The drive to Fairmont Nile City takes about 30 to 45 minutes, longer in traffic', 'Check in at the Fairmont: 4 Deluxe Nile-view rooms, booked under Mahmoud\u2019s name. If you land early, ask for early check-in', 'Rest and sleep early: tomorrow we leave the hotel at 9:30 AM'], ar: ['الوصول إلى مطار القاهرة الدولي. لا يوجد توصيل من المطار محجوز، فرتّبوا فان (أو سيارتين) لـ10 أشخاص مع الحقائب. أوبر وكريم يعملان في المطار', 'قبل الخروج من صالة الوصول: اشتروا شرائح اتصال محلية (فودافون أو أورنج أو اتصالات) وبدّلوا بعض المال بالجنيه المصري', 'الطريق إلى فيرمونت نايل سيتي حوالي 30 إلى 45 دقيقة، وأكثر مع الزحمة', 'تسجيل الدخول في فيرمونت: 4 غرف ديلوكس مطلة على النيل محجوزة باسم محمود. إذا وصلتم مبكراً اطلبوا تسجيل دخول مبكر', 'ارتاحوا وناموا مبكراً: غداً ننطلق من الفندق الساعة 9:30 صباحاً'] },
    stops: [['airport', '', 'Land, SIM cards and cash', 'الوصول، الشرائح والنقود'], ['fairmont', '', 'Check in and rest', 'تسجيل الدخول والراحة']] },
  { date: '2026-12-19', en: { tab: 'Day 1', title: 'Old Cairo and Al-Azhar Park' }, ar: { tab: 'اليوم 1', title: 'القاهرة القديمة وحديقة الأزهر' }, brief: { en: ['Leave the hotel at 9:30 AM. Back by 6 PM to rest. Dinner at Cavo Island is booked for 8 PM', 'Wear comfortable shoes: lots of walking on old stone lanes in Old Cairo and in the park', 'Dress modestly, covering shoulders and knees, for the churches and the mosque. Women need a scarf for Amr ibn al-As Mosque', 'Bring Egyptian pounds in cash for the Coptic Museum, the park gate and shopping at Souq al-Fustat', 'Evenings are cool in December (about 12°C): take a light jacket for dinner on the Nile'], ar: ['الانطلاق من الفندق 9:30 صباحاً، والعودة 6 مساءً للراحة. العشاء في كافو آيلاند محجوز الساعة 8 مساءً', 'البسوا أحذية مريحة: مشي كثير في أزقة القاهرة القديمة وفي الحديقة', 'لباس محتشم يغطي الأكتاف والركب للكنائس والمسجد، وغطاء رأس للسيدات في جامع عمرو بن العاص', 'خذوا جنيهات مصرية نقداً للمتحف القبطي وبوابة الحديقة والتسوق في سوق الفسطاط', 'المساء بارد في ديسمبر (حوالي 12 درجة): خذوا جاكيت خفيف لعشاء النيل'] },
    stops: [['fairmont', '9:30 AM', 'Leave the hotel', 'الانطلاق من الفندق'], ['bascota', '10:00 AM', 'Breakfast, until 12:30 PM at the latest', 'الفطور، حتى 12:30 ظهراً كحد أقصى'], ['hanging', '1:00 PM', 'Religious Complex, about 30 min drive', 'مجمع الأديان، حوالي 30 دقيقة بالسيارة'], ['coptic', '', 'Next door', 'بجانبها'], ['serga', '', 'Down the lane', 'في الممر'], ['ezra', '', 'End of the lane', 'نهاية الممر'], ['fustat', '', 'Craft market', 'سوق الحرف'], ['amr', '', 'Finish by about 3 PM', 'ننتهي حوالي 3 عصراً'], ['azhar', '3:15 PM', 'Walk, 30 to 60 min', 'مشي من 30 إلى 60 دقيقة'], ['granita', '4:15 PM', 'Light lunch, about 1.5 hours. Back at the hotel by 6 PM to rest', 'غداء خفيف حوالي ساعة ونصف، والعودة للفندق 6 مساءً للراحة'], ['cavo', '8:00 PM', 'Dinner (booked). Leave the hotel about 7:30 PM', 'العشاء (محجوز). الانطلاق من الفندق حوالي 7:30 مساءً']] },
  { date: '2026-12-20', en: { tab: 'Day 2', title: 'Pyramids and the Grand Egyptian Museum' }, ar: { tab: 'اليوم 2', title: 'الأهرامات والمتحف المصري الكبير' }, brief: { en: ['Early start: leave at 8 AM. Breakfast is at the pyramids, not the hotel', 'Book the Grand Egyptian Museum tickets online now for the 3 PM slot. It sells online only', 'Hats, sunscreen and water for everyone, especially the kids. Mornings are cool, so wear layers', 'Camels: agree the price before getting on. Say no firmly to anyone pushing a ride or a guide', 'Bring a bank card for tickets. Dinner at Kebabgy is at 8 PM, with live music from 7:30'], ar: ['انطلاق مبكر الساعة 8 صباحاً. الفطور عند الأهرامات وليس في الفندق', 'احجزوا تذاكر المتحف المصري الكبير أونلاين من الآن لموعد 3 عصراً، فالبيع أونلاين فقط', 'قبعات وواقي شمس وماء للجميع، خاصة الأطفال. الصباح بارد فالبسوا طبقات', 'الجِمال: اتفقوا على السعر قبل الركوب، وارفضوا بحزم من يلحّ عليكم بجولة أو مرشد', 'خذوا بطاقة بنكية للتذاكر. العشاء في الكبابجي الساعة 8 مساءً، والموسيقى الحية من 7:30'] },
    stops: [['fairmont', '8:00 AM', 'Leave the hotel, about 1 hour drive', 'الانطلاق من الفندق، حوالي ساعة بالسيارة'], ['ninepyr', '9:00 AM', 'Breakfast, until 10:30 AM', 'الفطور حتى 10:30 صباحاً'], ['pyramids', '10:30 AM', 'Pyramids tour, 2 to 2.5 hours', 'جولة الأهرامات، ساعتان إلى ساعتين ونصف'], ['gem', '1:00 PM', 'Snack and a break, then the museum 3 to 5 PM. Back at the hotel about 6 PM', 'وجبة خفيفة واستراحة، ثم المتحف من 3 إلى 5 عصراً. العودة للفندق حوالي 6 مساءً'], ['kebabgy', '8:00 PM', 'Dinner, Sofitel El Gezirah', 'العشاء، سوفيتيل الجزيرة']] },
  { date: '2026-12-21', en: { tab: 'Day 3', title: 'Downtown Cairo' }, ar: { tab: 'اليوم 3', title: 'وسط البلد' }, brief: { en: ['Free morning. Breakfast at the hotel, then meet at 11:30 AM', 'Pack the night before. Check-out is by 12 noon; late check-out costs $25 an hour', 'Ask the hotel to hold your bags if you are not taking them with you', 'Downtown is easy on foot: Tahrir to Talaat Harb Square is about 5 minutes. Hold the kids\' hands when crossing, traffic does not stop', 'Bring small cash for Abou Tarek and Groppi, and a bag for the books from Diwan'], ar: ['صباح حر. الفطور في الفندق، ثم نلتقي الساعة 11:30 صباحاً', 'جهزوا الحقائب من الليلة السابقة. تسجيل الخروج قبل 12 ظهراً، والتأخير بـ25 دولاراً للساعة', 'اطلبوا من الفندق حفظ الحقائب إن لم تأخذوها معكم', 'وسط البلد سهل مشياً: من التحرير إلى ميدان طلعت حرب حوالي 5 دقائق. أمسكوا أيدي الأطفال عند العبور، فالسيارات لا تتوقف', 'خذوا نقوداً صغيرة لأبو طارق وجروبي، وحقيبة لكتب ديوان'] },
    stops: [['fairmont', '11:30 AM', 'Breakfast at the hotel, check out by 12 PM', 'الفطور في الفندق، وتسجيل الخروج قبل 12 ظهراً'], ['diwan', '12:15 PM', 'Bookstore: newest Arabic and international books', 'مكتبة: أحدث الكتب العربية والأجنبية'], ['tahrir', '1:30 PM', 'Start the downtown walk', 'بداية المشي في وسط البلد'], ['talaat', '', 'Walk up Talaat Harb Street', 'المشي في شارع طلعت حرب'], ['madbouly', '', 'Famous old bookstore', 'مكتبة قديمة شهيرة'], ['shorouk', '', 'Bookstore, mostly Arabic', 'مكتبة، أغلبها كتب عربية'], ['aboutarek', '', 'Koshary lunch', 'غداء كشري'], ['groppi', '', 'Coffee and dessert (maybe)', 'قهوة وحلو (اختياري)']] }
];
Object.assign(AR, { 'Add this plan to Days and Places': 'أضف هذا البرنامج إلى الأيام والأماكن', 'Adds every day brief, time, place and photo to the Days and Places sections. Anything already there is kept, so you can tap it again.': 'يضيف ملخص كل يوم والأوقات والأماكن والصور إلى قسمي الأيام والأماكن. ما هو موجود مسبقاً يبقى كما هو، فيمكنك الضغط مرة أخرى.', 'Added {a} places, {b} activities and {c} photos': 'تمت إضافة {a} أماكن و{b} أنشطة و{c} صور', 'Day brief': 'ملخص اليوم', 'Cairo plan': 'برنامج القاهرة', 'Map, days and places': 'الخريطة والأيام والأماكن', 'Whole day': 'اليوم كاملاً', 'My location': 'موقعي', 'Map': 'خريطة', 'Satellite': 'قمر صناعي', 'Full screen': 'ملء الشاشة', 'Close full screen': 'إغلاق ملء الشاشة', 'Directions': 'الاتجاهات', 'Previous': 'السابق', 'Stops': 'المحطات', 'Stop {a} of {b}': 'المحطة {a} من {b}', 'Approximate location': 'موقع تقريبي', 'No location yet': 'لا يوجد موقع بعد', 'Tap a stop or a pin to see the place.': 'اضغط على محطة أو دبوس لرؤية المكان.', 'Could not get your location': 'تعذر تحديد موقعك', 'Map could not load. Check your internet.': 'تعذر تحميل الخريطة. تأكد من الإنترنت.', 'places': 'أماكن', 'Day': 'اليوم' });

const CP = { map: null, el: null, markers: {}, line: null, me: null, base: 'map', layers: {}, full: false, loading: null };
S.cp = S.cp || { day: Math.max(0, CP_DAYS.findIndex(d => d.date === (typeof today === 'function' ? today() : ''))), sel: null };
const cpL = o => o[S.lang === 'ar' ? 'ar' : 'en'];
const cpDay = () => CP_DAYS[S.cp.day] || CP_DAYS[0];
const cpOrder = day => { const r = []; day.stops.forEach(s => { if (!r.includes(s[0])) r.push(s[0]); }); return r; };
const cpHasLoc = id => CP_PLACES[id].lat != null;

function cpIcon(name) {
  const P = { fit: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>', loc: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7.5"/>', layers: '<path d="M12 3 2 8.5 12 14l10-5.5L12 3z"/><path d="m2 15.5 10 5.5 10-5.5"/>', full: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>', unfull: '<path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/>', dir: '<path d="M12 2 2 12l10 10 10-10L12 2z"/><path d="M9 13v-2h5V9l3 3-3 3v-2"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>' };
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
}

function cairoPlan() {
  return `<div class="cp">
  <div class="seg cp-days" role="tablist" id="cpDays"></div>
  <div class="cp-mapwrap" id="cpWrap">
    <div class="cp-slot" id="cpSlot"><div class="cp-loading">${t('Map')}…</div></div>
    <div class="cp-ctl">
      <button class="cp-b" data-a="cpfull" aria-label="${t('Full screen')}" id="cpFullBtn">${cpIcon('full')}</button>
      <button class="cp-b" data-a="cplayer" aria-label="${t('Satellite')}" id="cpLayerBtn">${cpIcon('layers')}</button>
      <button class="cp-b" data-a="cploc" aria-label="${t('My location')}">${cpIcon('loc')}</button>
      <button class="cp-b" data-a="cpfit" aria-label="${t('Whole day')}">${cpIcon('fit')}</button>
    </div>
  </div>
  <div id="cpPanel"></div>
  <div class="cp-head"><h2 id="cpTitle"></h2><div class="small muted" id="cpSub"></div></div>
  <div class="card cp-brief" id="cpBrief"></div>
  <div class="card list cp-list" id="cpList"></div>
  ${can('edit_plan') && can('edit_places') ? `<div class="cp-import"><button class="btn sec" data-a="cpimport">${t('Add this plan to Days and Places')}</button><p class="small muted">${t('Adds every day brief, time, place and photo to the Days and Places sections. Anything already there is kept, so you can tap it again.')}</p></div>` : ''}
</div>`;
}

function cpPaint() {
  const day = cpDay(), ord = cpOrder(day), sel = S.cp.sel && ord.includes(S.cp.sel) ? S.cp.sel : null; S.cp.sel = sel;
  const d = $('#cpDays'); if (!d) return;
  d.style.setProperty('--n', CP_DAYS.length);
  d.innerHTML = CP_DAYS.map((x, i) => `<button role="tab" aria-selected="${i === S.cp.day}" class="${i === S.cp.day ? 'on' : ''}" data-a="cpday" data-k="${i}"><b>${esc(cpL(x).tab)}</b><small>${esc(fmtDay(x.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</small></button>`).join('');
  $('#cpTitle').textContent = cpL(day).title;
  const br = $('#cpBrief'); if (br) br.innerHTML = day.brief ? `<h3>${t('Day brief')}</h3><ul>${(S.lang === 'ar' ? day.brief.ar : day.brief.en).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  $('#cpSub').textContent = fmtDay(day.date, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + ord.length + ' ' + t('places');
  $('#cpList').innerHTML = day.stops.map((s, i) => { const p = CP_PLACES[s[0]], L = cpL(p), n = ord.indexOf(s[0]) + 1, on = s[0] === sel;
    return `<button class="navrow cp-row${on ? ' on' : ''}" data-a="cpsel" data-k="${s[0]}"><span class="cp-num${cpHasLoc(s[0]) ? '' : ' nol'}">${n}</span><span class="tx"><b>${esc(L.name)}</b><small>${esc(S.lang === 'ar' ? s[3] : s[2])}</small></span>${s[1] ? `<span class="cp-time">${esc(s[1])}</span>` : ''}<span class="chev flip">${ico('chev', 18)}</span></button>`; }).join('');
  const pan = $('#cpPanel');
  if (!sel) { pan.innerHTML = `<p class="small muted cp-hint">${t('Tap a stop or a pin to see the place.')}</p>`; }
  else {
    const p = CP_PLACES[sel], L = cpL(p), n = ord.indexOf(sel) + 1;
    pan.innerHTML = `<article class="card cp-place">
      <button class="cp-x" data-a="cpclose" aria-label="${t('Close')}">${cpIcon('x')}</button>
      <div class="cp-body">
        <div class="cp-kind">${esc(L.kind)} · ${t('Stop {a} of {b}', { a: n, b: ord.length })}</div>
        <h3>${esc(L.name)}</h3>
        ${p.approx ? `<span class="cp-tag">${t('Approximate location')}</span>` : !cpHasLoc(sel) ? `<span class="cp-tag">${t('No location yet')}</span>` : ''}
        <ul class="cp-facts">${L.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        <div class="cp-acts">
          ${cpHasLoc(sel) ? `<a class="btn sec" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener">${cpIcon('dir')} ${t('Directions')}</a>` : ''}
          <button class="btn sec" data-a="cpstep" data-k="-1">${t('Previous')}</button>
          <button class="btn" data-a="cpstep" data-k="1">${t('Next')}</button>
        </div>
      </div></article>`;
  }
  cpMarkers();
}

function cpMarkers() {
  if (!CP.map) return;
  const L_ = window.L, day = cpDay(), ord = cpOrder(day), sel = S.cp.sel;
  Object.values(CP.markers).forEach(m => m.remove()); CP.markers = {};
  if (CP.line) { CP.line.remove(); CP.line = null; }
  const pts = day.stops.filter(s => cpHasLoc(s[0])).map(s => [CP_PLACES[s[0]].lat, CP_PLACES[s[0]].lng]);
  if (pts.length > 1) CP.line = L_.layerGroup([
    L_.polyline(pts, { color: '#fff', weight: 7, opacity: .9, lineCap: 'round', lineJoin: 'round', interactive: false }),
    L_.polyline(pts, { color: '#0E4F55', weight: 3.5, opacity: .8, lineCap: 'round', lineJoin: 'round', interactive: false })]).addTo(CP.map);
  ord.forEach((id, i) => { if (!cpHasLoc(id)) return; const p = CP_PLACES[id], on = id === sel;
    const m = L_.marker([p.lat, p.lng], { title: cpL(p).name, riseOnHover: true, zIndexOffset: on ? 1000 : 0,
      icon: L_.divIcon({ className: 'cp-mk' + (on ? ' on' : '') + (id === 'fairmont' ? ' hotel' : ''), html: `<div class="cp-pin"><span>${i + 1}</span></div>${on && p.photo ? `<div class="cp-pincard"><img src="${CP_IMG + p.photo}" alt=""><b>${esc(cpL(p).name)}</b></div>` : `<div class="cp-pinlbl">${esc(cpL(p).name)}</div>`}`, iconSize: [34, 44], iconAnchor: [17, 42] }) }).addTo(CP.map);
    m.on('click', () => cpSelect(id)); CP.markers[id] = m; });
}

function cpFit(anim) {
  if (!CP.map) return; CP.map.invalidateSize({ pan: false }); const day = cpDay();
  const pts = cpOrder(day).filter(cpHasLoc).map(id => [CP_PLACES[id].lat, CP_PLACES[id].lng]);
  if (!pts.length) return;
  if (pts.length === 1) CP.map.setView(pts[0], 16, { animate: anim });
  else CP.map.fitBounds(pts, { padding: [72, 48], maxZoom: 17, animate: anim });
}
function cpReduce() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } }
function cpSelect(id, noScroll) {
  S.cp.sel = id; cpPaint();
  const p = CP_PLACES[id];
  if (CP.map && cpHasLoc(id)) { const z = Math.max(CP.map.getZoom(), id === 'pyramids' || id === 'gem' ? 16 : 18); cpReduce() ? CP.map.setView([p.lat, p.lng], z) : CP.map.flyTo([p.lat, p.lng], z, { duration: .8 }); }
  if (!noScroll && !CP.full) { const w = $('#cpWrap'); if (w) { const top = w.getBoundingClientRect().top + scrollY - 70; scrollTo({ top, behavior: cpReduce() ? 'auto' : 'smooth' }); } }
}

function cpLoadLeaflet() {
  if (window.L) return Promise.resolve();
  if (CP.loading) return CP.loading;
  CP.loading = new Promise((ok, bad) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = ok; s.onerror = bad; document.head.appendChild(s);
  });
  return CP.loading;
}

function cpBaseLayers() {
  const L_ = window.L, osmAtt = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
  const street = L_.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'cp-osm', attribution: osmAtt });
  const sat = L_.layerGroup([
    L_.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imagery © Esri' }),
    L_.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 })]);
  return { map: street, sat };
}

function cpPhotoFor(name) {
  const k = String(name || '').trim().toLowerCase(); if (!k || typeof CP_PLACES === 'undefined') return '';
  const P = Object.values(CP_PLACES).find(x => x.photo && (x.en.name.toLowerCase() === k || x.ar.name === String(name).trim()));
  return P ? CP_IMG + P.photo : '';
}
async function cpImport() {
  const st = D(), norm = x => String(x || '').trim().toLowerCase(), ids = {};
  for (const p of st.places) ids[norm(p.name)] = p.id;
  let np = 0, ni = 0;
  const used = new Set(CP_DAYS.flatMap(d => d.stops.map(s => s[0])));
  for (const id of used) {
    const P = CP_PLACES[id], E = P.en, k = norm(E.name); if (ids[k]) continue;
    const r = await api('save_place', { name: E.name, city: 'Cairo', summary: E.kind, info: E.facts.join('\n'),
      map_url: P.lat != null ? `https://www.google.com/maps/search/?api=1&query=${P.lat},${P.lng}` : '', sort: 0, details: {} });
    ids[k] = r && r.id; np++;
  }
  let nf = 0;
  for (const id of used) {
    const P = CP_PLACES[id], pid = ids[norm(P.en.name)];
    if (!P.photo || !pid || (st.photos || []).some(x => x.place_id === pid)) continue;
    try {
      const blob = await (await fetch('img/places/' + P.photo)).blob();
      const data = await resizeImage(new File([blob], P.photo, { type: blob.type || 'image/jpeg' }));
      await api('add_photo', { data, place_id: pid, caption: 'Photo: Wikimedia Commons' }); nf++;
    } catch (e) { /* skip a photo that fails, keep going */ }
  }
  for (const d of CP_DAYS) {
    const old = st.days.find(x => x.day === d.date) || {}, first = d.stops[0];
    await api('save_day', { day: d.date, title: old.title || d.en.title, brief: old.brief || d.brief.en.map(x => '• ' + x).join('\n'),
      meet_time: old.meet_time || first[1], meet_place: old.meet_place || 'Fairmont Nile City lobby',
      wear: old.wear || 'Comfortable walking shoes. Layers: cool morning and evening, warm at midday',
      bring: old.bring || 'Water, hats, sunscreen, small cash in Egyptian pounds, phone charger', cover: old.cover || '' });
    const have = new Set(st.itinerary.filter(i => i.day === d.date).map(i => norm(i.title)));
    for (const s of d.stops) {
      const E = CP_PLACES[s[0]].en; if (have.has(norm(E.name))) continue;
      await api('save_item', { day: d.date, time: s[1], title: E.name, details: s[2], place: E.name, place_id: ids[norm(E.name)] || '' }); ni++;
    }
  }
  await refresh(); toast(t('Added {a} places, {b} activities and {c} photos').replace('{a}', np).replace('{b}', ni).replace('{c}', nf));
}

async function planMount(route) {
  if (route !== 'trip.cairo' && route !== 'build.cairo') { if (CP.full) cpSetFull(false); return; }
  cpPaint();
  try { await cpLoadLeaflet(); } catch { const s = $('#cpSlot'); if (s) s.innerHTML = `<div class="cp-loading">${t('Map could not load. Check your internet.')}</div>`; return; }
  const slot = $('#cpSlot'); if (!slot) return;
  if (!CP.el) {
    CP.el = document.createElement('div'); CP.el.className = 'cp-map';
    slot.replaceChildren(CP.el);
    CP.map = window.L.map(CP.el, { zoomControl: false, attributionControl: true, tap: true, worldCopyJump: false, zoomSnap: .5 });
    CP.zoom = window.L.control.zoom({ position: 'topleft' }).addTo(CP.map);
    CP.layers = cpBaseLayers(); CP.layers[CP.base].addTo(CP.map);
    window.L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(CP.map);
    const lbl = () => CP.el.classList.toggle('lbl', CP.map.getZoom() >= 15.5); CP.map.on('zoomend', lbl);
    cpFit(false); lbl();
  } else { slot.replaceChildren(CP.el); CP.map.invalidateSize(); }
  CP.zoom.setPosition(S.lang === 'ar' ? 'topright' : 'topleft');
  cpMarkers();
  const lb = $('#cpLayerBtn'); if (lb) lb.classList.toggle('on', CP.base === 'sat');
  if (S.cp.sel && cpHasLoc(S.cp.sel)) { const p = CP_PLACES[S.cp.sel]; CP.map.setView([p.lat, p.lng], Math.max(CP.map.getZoom(), 17), { animate: false }); }
  setTimeout(() => CP.map && CP.map.invalidateSize(), 60);
}

function cpSetFull(on) {
  CP.full = on; const w = $('#cpWrap'); if (!w) return;
  w.classList.toggle('full', on); document.body.classList.toggle('cp-noscroll', on);
  const b = $('#cpFullBtn'); if (b) { b.innerHTML = cpIcon(on ? 'unfull' : 'full'); b.setAttribute('aria-label', t(on ? 'Close full screen' : 'Full screen')); }
  setTimeout(() => { if (!CP.map) return; CP.map.invalidateSize({ pan: false }); const id = S.cp.sel; if (id && cpHasLoc(id)) CP.map.setView([CP_PLACES[id].lat, CP_PLACES[id].lng], CP.map.getZoom(), { animate: false }); else cpFit(false); }, 60);
}

Object.assign(H, {
  cpimport: el => busy(el, cpImport),
  cpday: el => { S.cp.day = +el.dataset.k; S.cp.sel = null; cpPaint(); cpFit(!cpReduce()); },
  cpsel: el => cpSelect(el.dataset.k),
  cpclose: () => { S.cp.sel = null; cpPaint(); cpFit(!cpReduce()); },
  cpstep: el => { const ord = cpOrder(cpDay()); const i = ord.indexOf(S.cp.sel); cpSelect(ord[(i + +el.dataset.k + ord.length) % ord.length], true); },
  cpfit: () => { S.cp.sel = null; cpPaint(); cpFit(!cpReduce()); },
  cpfull: () => cpSetFull(!CP.full),
  cplayer: el => { if (!CP.map) return; CP.map.removeLayer(CP.layers[CP.base]); CP.base = CP.base === 'map' ? 'sat' : 'map'; CP.layers[CP.base].addTo(CP.map); el.classList.toggle('on', CP.base === 'sat'); el.setAttribute('aria-label', t(CP.base === 'sat' ? 'Map' : 'Satellite')); },
  cploc: () => {
    if (!navigator.geolocation || !CP.map) return toast(t('Could not get your location'));
    navigator.geolocation.getCurrentPosition(pos => {
      const ll = [pos.coords.latitude, pos.coords.longitude];
      if (CP.me) CP.me.remove();
      CP.me = window.L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563EB', fillOpacity: 1 }).addTo(CP.map);
      CP.map.flyTo(ll, 16, { duration: cpReduce() ? 0 : .8 });
    }, () => toast(t('Could not get your location')), { enableHighAccuracy: true, timeout: 10000 });
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && CP.full) cpSetFull(false); });

Object.assign(AR, {"Your ID": "رقمك الخاص", "ID": "الرقم", "Sign in": "دخول", "Choose your account": "اختر حسابك", "Not you? Choose another account": "لست أنت؟ اختر حساباً آخر", "Sign in with username and password": "الدخول باسم المستخدم وكلمة المرور", "Your ID has 9 numbers and starts with 90026. Ask the trip organizer if you do not know it.": "رقمك مكوّن من 9 أرقام ويبدأ بـ 90026. اسأل منظم الرحلة إن لم تكن تعرفه.", "That ID is not right. Check it and try again.": "الرقم غير صحيح. تأكد منه وحاول مرة أخرى.", "Too many wrong tries. Wait 15 minutes and try again.": "محاولات خاطئة كثيرة. انتظر 15 دقيقة ثم حاول مرة أخرى.", "Sign-in ID": "رقم الدخول", "New ID": "رقم جديد", "New ID made": "تم إنشاء رقم جديد", "Copied": "تم النسخ", "They pick their name on the sign-in screen and type this ID.": "يختار اسمه في شاشة الدخول ثم يكتب هذا الرقم.", "A sign-in ID (90026 and 4 numbers) is made for them when you save.": "يُنشأ له رقم دخول (90026 ثم 4 أرقام) عند الحفظ.", "Someone else already has this ID": "هذا الرقم لشخص آخر", "The ID must be 90026 and then 4 numbers": "الرقم يجب أن يكون 90026 ثم 4 أرقام", "{a} can sign in with ID {b}": "يستطيع {a} الدخول بالرقم {b}"});

/* ---------------- start ---------------- */
applyTheme(); render();
if (S.token && CFG.supabaseUrl) refresh().catch(e => { if (e.message !== 'not_logged_in') { $('#app').innerHTML = `<div class="login"><div class="box card"><p>${esc(errText(e))}</p><button class="btn" data-a="refresh">${t('Refresh')}</button></div></div>`; } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
})();

