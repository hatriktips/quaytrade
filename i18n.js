/* QuayTrade language layer.
   Arabic is the source wording on every screen; English lives here as a dictionary.
   Adding a language = add an entry to LANGS, a map to COUNTRIES, and a dictionary
   under DICT[code]. No screen file changes. */
(function () {
  'use strict';

  var DICT = { en: {
"أهلاً بيك في QuayTrade": "Welcome to QuayTrade",
"البريد الإلكتروني": "Email",
"كلمة السر": "Password",
"بالمتابعة أنت موافق على الشروط وسياسة الخصوصية وسياسة المخاطر": "By continuing you agree to the terms, the privacy policy and the risk policy",
"دخول": "Sign in",
"حساب جديد": "Create account",
"افتح حساب": "Open account",
"الاسم بالكامل": "Full name",
"رقم الموبايل": "Mobile number",
"كود الدعوة": "Invite code",
"كود الدعوة غلط": "Wrong invite code",
"اكتب كود الدعوة": "Enter the invite code",
"اكتب الاسم ورقم الموبايل": "Enter your name and mobile number",
"نسيت كلمة السر؟": "Forgot your password?",
"اكتب بريدك الأول وبعدين اضغط نسيت كلمة السر": "Type your email first, then tap forgot password.",
"بعتنالك لينك على": "We sent a link to",
"تغيّر منه كلمة السر": "to change your password from",
"دخول جهاز الإدارة": "Admin device sign-in",
"رجوع للدخول العادي": "Back to normal sign-in",
"دخول فريق العمل": "Staff sign-in",
"كود التفعيل": "Activation code",
"اسم الجهاز": "Device name",
"موبايل شا": "Sha phone",
"موبايل": "Phone",
"جهاز": "device",
"فعّل الجهاز": "Activate device",
"جاري التفعيل…": "Activating…",
"اكتب كود التفعيل كامل": "Enter the full activation code",
"الكود بيتستخدم مرة واحدة وبيخلص بسرعة. لو معاكش كود، اطلبه من جهاز متفعّل أو من مسؤول النظام": "The code works once and expires quickly. If you do not have one, ask for it from a device already activated or from the system admin",
"اتعمل الحساب. افتح اللينك اللي وصلك على البريد لتفعيل الحساب، وبعدها ادخل": "Account created. Open the link we emailed you to activate it, then sign in",
"الرئيسية": "Home",
"إيداع": "Deposit",
"سحب": "Withdraw",
"الذهب": "Gold",
"التحقق": "Verify",
"الدعم": "Support",
"الإدارة": "Admin",
"خروج": "Sign out",
"التنقل": "Navigation",
"الخدمة متوقفة مؤقتاً. بنرجع قريب": "Service is paused. Back soon",
"جاري التحميل…": "Loading…",
"جاري التحقق…": "Checking…",
"لحظة…": "One moment…",
"حصل خطأ غير متوقع": "Something went wrong",
"حسابك موقوف": "Your account is suspended",
"حسابك موقوف، كلّم الدعم": "Your account is suspended, talk to support",
"الرصيد والحركات والمستندات محفوظة زي ما هي، ومش هيضيع حاجة. فريق الدعم يقدر يوضح السبب ويفتح الحساب تاني": "Your balance, history and documents are kept as they are, nothing is lost. Support can explain the reason and reopen the account",
"الرصيد المتاح": "Available balance",
"الرصيد المتاح:": "Available balance:",
"رصيد": "Balance",
"ذهب": "Gold",
"تداول": "Traded",
"قيمة": "Value",
"محفظة": "Wallet",
"المحفظة": "Wallet",
"رقم العميل": "Client no.",
"ده حسابك": "This is your account",
"آخر الحركات": "Recent activity",
"مفيش حركات لسه. أول إيداع هيظهر هنا": "No activity yet. Your first deposit will show here",
"حيازتك": "Your holdings",
"مفيش حيازة": "No holdings",
"مفيش حيازات لسه": "No holdings yet",
"الجرامات": "Grams",
"سعر السوق": "Market price",
"سعر السوق:": "Market price:",
"سعر الشراء": "Buy price",
"سعر البيع:": "Sell price:",
"آخر تحديث للسعر:": "Price last updated:",
"المتاح للبيع": "Available to sell",
"متاح للبيع": "Available to sell",
"محجوز": "Locked",
"محجوز في طلب سحب:": "Held for a withdrawal:",
"قيمة الحيازات": "Holdings value",
"شراء": "Buy",
"بيع": "Sell",
"تأكيد الشراء": "Confirm purchase",
"تأكيد البيع": "Confirm sale",
"هتشتري": "You are buying",
"هتبيع": "You are selling",
"جرام": "g",
"جنيه": "EGP",
"جنيه لل": "EGP per",
"للشراء": "to buy",
"بسعر": "at",
"الشراء بسعر": "Buying at",
"البيع بسعر": "Selling at",
"عملياتك": "Your trades",
"مفيش عمليات لسه": "No trades yet",
"مفيش عمليات": "No trades",
"التاريخ": "Date",
"العملية": "Type",
"الكمية": "Quantity",
"السعر": "Price",
"الإجمالي": "Total",
"النوع": "Type",
"المبلغ": "Amount",
"الحالة": "Status",
"طلب السحب": "Request withdrawal",
"اطلب السحب": "Request withdrawal",
"المبلغ بالجنيه": "Amount in EGP",
"محفظتك اللي هنحوّل عليها": "Your wallet we will send to",
"المتاح للسحب": "Available to withdraw",
"المبلغ بيتحجز من رصيدك أول ما تطلب، وفريقنا بيراجع الطلب ويحوّل على محفظتك": "The amount is held from your balance as soon as you ask, then our team reviews the request and sends it to your wallet",
"مفيش سحوبات": "No withdrawals",
"مفيش طلبات سحب": "No withdrawal requests",
"طلبات السحب": "Withdrawal requests",
"طلبات سابقة": "Previous requests",
"تم التحويل": "Sent",
"تم التحويل على محفظتك. المبلغ بقى مسحوب من رصيدك": "Sent to your wallet. The amount is now deducted from your balance",
"اتوافق — جاري التحويل": "Approved, sending",
"اتوافق على الطلب وجاري التحويل على محفظتك. المبلغ لسه محجوز لحد ما التحويل يتم": "Approved, sending to your wallet. The amount stays held until the transfer completes",
"الطلب اترفض": "Request rejected",
"الطلب اتلغى.": "Request cancelled.",
"المبلغ رجع لرصيدك المتاح": "The amount is back in your available balance",
"سبب الرفض:": "Reason: ",
"متأكد إنك عايز تلغي الطلب؟": "Cancel this request?",
"إلغاء الطلب": "Cancel request",
"إلغاء": "Cancel",
"حجم التداول": "Trade volume",
"حجم تداولك": "Your trade volume",
"جنيه في حجم التداول عشان تقدر تطلب سحب": "EGP of trade volume before you can request a withdrawal",
"وصلت للحد المطلوب، تقدر تطلب سحب": "You reached the threshold, you can request a withdrawal now",
"متبقي": "Remaining",
"المتبقي ليك": "Left for you",
"كمّل الإيداع": "Continue the deposit",
"هتحوّل من رقم المحفظة": "You will send from wallet",
"حوّل على": "Send to",
"اتأكد إن الرقم صح ومسجل باسمك": "Make sure the number is correct and registered in your name",
"نفس الرقم المسجل باسمك، عشان نطابق التحويل بيه": "The same number registered in your name, so we can match the transfer",
"حوّل من نفس الرقم ده بالظبط، لأنه اللي بنطابق بيه التحويل": "Send from exactly this number, it is what we match the transfer with",
"افتح تطبيق المحفظة وحوّل": "Open the wallet app and send",
"جنيه للرقم اللي فوق": "EGP to the number above.",
"خد سكرين شوت لإيصال التحويل من التطبيق": "Take a screenshot of the transfer receipt from the app",
"سكرين شوت التحويل": "Transfer screenshot",
"ارفع السكرين شوت هنا، وفريقنا بيراجع ويأكد مع الوكيل، وبعدها الرصيد بيترصد": "Upload the screenshot here, our team checks it with the agent, then your balance is credited",
"ارفع وأرسل للمراجعة": "Upload and send for review",
"اختار صورة السكرين شوت الأول": "Choose the screenshot first",
"وصل السكرين شوت. طلبك بانتظار المراجعة، وهنبلغك أول ما يترصد": "Screenshot received. Your request is under review and we will tell you once it is credited",
"طلبك بانتظار المراجعة. بنطابق التحويل مع تأكيد الوكيل، ومش محتاج تعمل حاجة": "Your request is under review. We match the transfer with the agent confirmation; you do not need to do anything",
"بانتظار التحويل": "Awaiting transfer",
"بانتظار المراجعة": "Under review",
"بانتظار الموافقة": "Awaiting approval",
"تم الرصد": "Credited",
"رصد يدوي من لوحة الإدارة": "Manual credit from the admin panel",
"ينتهي الطلب": "Request expires",
"وقت الطلب": "Requested at",
"المرسل": "Sender",
"بتحوّل من": "Sending from",
"عملية:": "Transaction:",
"ملاحظة": "Note",
"رسالة": "Message",
"مفيش طلبات": "No requests",
"مفيش إيداعات": "No deposits",
"التحقق من الهوية": "Identity verification",
"هويتك متحقق منها بالفعل": "Your identity is already verified.",
"تم التحقق من هويتك. تقدر تودع وتسحب": "Your identity is verified. You can deposit and withdraw",
"مستنداتك تحت المراجعة. بنرجعلك بالنتيجة، ومش محتاج ترفعها تاني": "Your documents are under review. We will come back with the result; you do not need to upload them again",
"اترفض التحقق. راجع الملاحظة وارفع المستندات تاني": "Verification was rejected. Check the note and upload the documents again.",
"ارفع من جديد": "Upload again",
"قبل ما تودع، لازم نتحقق من هويتك": "Before you deposit we need to verify your identity.",
"ابدأ التحقق": "Start verification",
"محتاجين صورة بطاقة الرقم القومي (وش وضهر) وسيلفي. المستندات بتتخزن مشفرة، وبتتفتح للمراجعة بس": "We need your national ID card (front and back) and a selfie. Documents are stored encrypted and opened only for review",
"الاسم رباعي كما في البطاقة": "Full name as on the card",
"الرقم القومي": "National ID number",
"المحافظة / المدينة": "Governorate / city",
"بطاقة الرقم القومي — الوش": "National ID card — front",
"بطاقة الرقم القومي — الضهر": "National ID card — back",
"سيلفي واضح": "Clear selfie",
"ملف المخاطر المناسب ليك": "Risk profile that suits you",
"متحفظ — مخاطرة قليلة": "Conservative — low risk",
"متوازن": "Balanced",
"نمو — مخاطرة أعلى": "Growth — higher risk",
"اختر": "Choose",
"متحفظ": "Conservative",
"نمو": "Growth",
"ارفع المستندات": "Upload documents",
"ارفع الصور التلاتة": "Upload all three files",
"جاري الرفع…": "Uploading…",
"بياناتك بتتستخدم للتحقق من الهوية ومتطلبات مكافحة غسل الأموال": "Your data is used for identity verification and anti-money-laundering requirements",
"قيد المراجعة": "Under review",
"مقبول": "Approved",
"مرفوض": "Rejected",
"لم يبدأ": "Not started",
"اكتب رسالتك وفريقنا بيرد عليك هنا": "Write your message, our team replies here",
"رسالتك": "Your message",
"اكتب رسالتك": "Write your message",
"إرسال": "Send",
"جاري الإرسال…": "Sending…",
"مفيش رسائل لسه": "No messages yet",
"أنت": "You",
"أنت:": "You: ",
"العميل": "Client",
"رسائل الدعم": "Support messages",
"مفيش رسائل دعم": "No support messages",
"ردك": "Your reply",
"إرسال الرد": "Send reply",
"اكتب الرد": "Write the reply",
"اكتب رسالة": "Write a message",
"إغلاق المحادثة": "Close the conversation",
"تحويل محتاج تحديد": "A transfer needs sorting out",
"المبلغ أكبر من رصيدك المتاح (": "The amount is more than your available balance (",
"اكتب مبلغ صحيح": "Enter a valid amount",
"اكتب كمية صحيحة": "Enter a valid quantity",
"اكتب رقم المحفظة صح": "Enter a valid wallet number",
"اكتب رقم المحفظة اللي هتحوّل منها": "Enter the wallet you are sending from",
"اكتب رقم العملية": "Enter the transaction number",
"رقم عملية التحويل (إجباري):": "Transfer transaction number (required):",
"سبب الرفض (إجباري، بيظهر للعميل):": "Rejection reason (required, shown to the client):",
"سبب إيقاف الحساب (إجباري):": "Reason for suspending the account (required):",
"سبب فتح الحساب (اختياري):": "Reason for reopening the account (optional):",
"لازم سبب واضح": "A clear reason is required",
"رقم غير صحيح": "Invalid number",
"السعر قديم، التداول مقفول دلوقتي": "The price is stale, trading is paused right now.",
"مفيش سعر متاح دلوقتي": "No price available right now",
"التداول مقفول لحد ما يجي سعر جديد": "Trading is paused until a new price arrives",
"السعر مش محدّث من": "The price has not updated for",
"مفيش أصول متاحة للتداول": "No assets available to trade",
"التداول مقفول": "Trading paused",
"قديم": "stale",
"جديد": "new",
"دولار · الدولار": "USD · the dollar",
"الأونصة": "ounce",
"أقل كمية": "Minimum quantity",
"أقل مبلغ 100 جنيه": "Minimum 100 EGP",
"جنيه. أقل مبلغ 100 جنيه": "EGP. The minimum is 100 EGP",
"يوم من الشراء": "days from purchase",
"والكمية بتتقفل": ", and the quantity is locked",
"وبيتخصم من أقدم كمية متاحة": ", deducted from the oldest available lot",
"المتبقي من سقف الشراء": "Left of the buying cap",
"سقف الشراء لكل عميل (": "Buying cap per client (",
"خصم الشراء": "Buy discount",
"علاوة البيع": "Sell premium",
"الكمية بال": "Quantity in",
"باقي": "left",
"من": "from",
"بس": "only",
"؟": "?",
"رسوم": "Fees",
"قبض": "Received",
"دفع": "Paid",
"محصل": "Collected",
"مرصد": "Credited",
"فرق": "Difference",
"سحب مدفوع": "Withdrawal paid",
"حفظ": "Save",
"حفظ الرسالة": "Save the message",
"إضافة": "Add",
"اعمل كود": "Create a code",
"استخدم": "Used",
"مفتوح": "Open",
"مقفول": "Closed",
"منتهي": "Expired",
"ملغي": "Cancelled",
"موقوف": "Suspended",
"فعّال": "Active",
"مفعّل": "Enabled",
"نشط": "Active",
"متاح": "Available",
"مفتوحة": "Open",
"مقفولة": "Closed",
"مقفول لحد": "Closed until",
"مقفول (": "Closed (",
"مفتوح للجميع": "Open to everyone",
"مدير": "Admin",
"مالية": "Finance",
"التزام": "Compliance",
"بدون اسم": "No name",
"صالح لحد": "Valid until",
"مرة واحدة بس": "one time only",
"اتربط": "Bound",
"آخر استخدام": "last used",
"يوم)": "days)",
"المستخدمين": "Users",
"المستخدمين (": "Users (",
"الفريق": "Team",
"فريق العمل (": "Team (",
"الأجهزة": "Devices",
"الإيداعات": "Deposits",
"السحوبات": "Withdrawals",
"المطابقة": "Matching",
"الوكلاء": "Agents",
"التسوية": "Reconciliation",
"الدعوات": "Invites",
"الأسواق": "Markets",
"الإعدادات": "Settings",
"حالة الموقع": "Site status",
"شغال": "Live",
"اقفل الموقع": "Close the site",
"افتح الموقع": "Open the site",
"الموقع شغال والعملاء بيدخلوا عادي": "The site is live and clients can sign in normally",
"الموقع مقفول دلوقتي. العملاء مش قادرين يدخلوا ولا يتداولوا": "The site is closed right now. Clients cannot sign in or trade",
"الموقع مقفول دلوقتي — العملاء شايفين صفحة إيقاف": "The site is closed right now, clients see the pause page",
"إيقاف الموقع": "Pause the site",
"رسالة صفحة الإيقاف": "Pause page message",
"مفيش حسابات": "No accounts",
"مفيش حد غيرك": "Nobody but you",
"مفيش أكواد": "No codes",
"مفيش تأكيدات": "No confirmations",
"مفيش تسويات": "No reconciliations",
"مفيش مراكز": "No positions",
"مفيش مستندات": "No documents",
"مفيش وكلاء": "No agents",
"مفيش مطابقات معلقة": "No pending matches",
"مفيش أجهزة مربوطة": "No devices bound",
"‹ المستخدمين": "‹ Users",
"‹ الدعم": "‹ Support",
"تسجيل الدخول": "Sign in",
"التسوية اليومية": "Daily reconciliation",
"إجمالي المنصة": "Platform total",
"إضافة حد للفريق": "Add a team member",
"إعدادات التسجيل": "Registration settings",
"الأكواد": "Codes",
"التنبيهات": "Alerts",
"الكميات المقفولة والمتاحة": "Locked and available quantities",
"حد السحب": "Withdrawal threshold",
"حيازة الذهب": "Gold holdings",
"شروط السحب": "Withdrawal rules",
"طلبات KYC": "KYC requests",
"طلبات الإيداع": "Deposit requests",
"مستندات KYC": "KYC documents",
"عمليات التداول": "Trades",
"كود دعوة جديد": "New invite code",
"مراكز العملاء": "Client positions",
"وكلاء QuayMint": "QuayMint agents",
"آخر تأكيدات QuayMint": "Latest QuayMint confirmations",
"الطلب": "Request",
"طلب إيداع": "Deposit request",
"طلب سحب": "Withdrawal request",
"الوقت": "Time",
"الاسم": "Name",
"الموبايل": "Mobile",
"الدور": "Role",
"الإيميل أو الموبايل": "Email or mobile",
"اكتب إيميل أو رقم موبايل": "Enter an email or mobile number",
"لازم يكون عامل حساب على QuayTrade الأول، وبعدها اكتب إيميله أو رقم موبايله": "They need a QuayTrade account first, then enter their email or mobile number",
"سحب الصلاحية": "Remove access",
"تسحب صلاحية": "Remove access for",
"الكود الجديد:": "New code:",
"عدد الاستخدامات": "Uses",
"الصلاحية بالأيام": "Valid for days",
"تلغي الكود": "Cancel the code",
"افتح التسجيل للجميع": "Open registration to everyone",
"اقفل التسجيل بالدعوات": "Close registration to invites only",
"التسجيل بالدعوة فقط": "Invite only registration",
"العميل ميقدرش يطلب سحب قبل ما حجم تداوله يوصل للرقم ده": "A client cannot request a withdrawal until their trade volume reaches this number",
"اقفل التداول": "Pause trading",
"افتح التداول": "Resume trading",
"القائمة بتتحدث من QuayMint كل 5 دقايق. التفعيل والإيقاف من لوحة QuayMint": "The list refreshes from QuayMint every 5 minutes. Enabling and disabling happen in the QuayMint panel",
"آخر تحديث": "Last updated",
"دخل من العملاء": "In from clients",
"خرج للعملاء": "Out to clients",
"تحميل المستندات…": "Loading documents…",
"اعرض المستند": "View document",
"ارصد للطلب ده": "Credit this request",
"رصد يدوي": "Manual credit",
"قبول": "Approve",
"موافقة": "Approve",
"رفض": "Reject",
"راجع الطلب": "Review the request",
"ترصد المبلغ للطلب ده؟": "Credit this amount to this request?",
"ترصد المبلغ ده يدوي؟ الإجراء بيتسجل في سجل التدقيق": "Credit this amount manually? The action is written to the audit log",
"توافق على طلب السحب؟": "Approve the withdrawal request?",
"إيقاف الحساب": "Suspend account",
"فتح الحساب": "Reopen account",
"تلغي الجهاز ده؟ هيخرج من اللوحة على طول": "Remove this device? It loses the panel immediately",
"اربط جهاز جديد": "Bind a new device",
"الغي الجهاز": "Remove device",
"الجهاز المربوط بيدخل لوحة الإدارة على طول من غير بريد ولا كلمة سر. لو جهاز ضاع، الغيه من هنا وادخل من جهاز تاني": "A bound device opens the admin panel straight away, with no email or password. If a device is lost, remove it here and sign in from another device",
"ملف المخاطر": "Risk profile",
"مفيش مطابقات": "No matches",
"مستندات": "Documents",
"جاري الإنشاء…": "Creating…",
"جاري التحضير…": "Preparing…",
"جاري التسجيل…": "Signing up…",
"تم التحقق": "Verified",
"الكود غلط": "Wrong code",
"غير معروف": "Unknown",
"اختياري": "optional",
"إجباري": "required",
"الحساب بيتقفل بعد 5 محاولات دخول غلط": "The account locks after 5 wrong sign-in attempts",
"الطلب اتلغى": "Request cancelled",
"QuayTrade — إدارة محافظ الأوراق المالية": "QuayTrade — Securities and fund management",
"منصة QuayTrade لإدارة محافظ الأوراق المالية وصناديق الاستثمار.": "QuayTrade — managing securities portfolios and investment funds.",
"تم رصد إيداعك": "Deposit credited",
"اترصد": "Credited",
"في رصيدك.": "to your balance.",
"في رصيدك": "to your balance",
"السكرين شوت": "Screenshot",
"تم": "Done",
"للجرام،": "per gram,",
"للجرام": "per gram",
"بالجرام": "in grams",
"للرقم اللي فوق.": "to the number above.",
"للرقم اللي فوق": "to the number above",
"فودافون كاش": "Vodafone Cash",
"دعم غير مقروء:": "Unread support:",
"— السبب:": "— reason:",
"— اتلغى": "— cancelled",
"— محجوز": "— held",
"تسوية": "Reconciliation",
"طلبك مستني موافقة فريق العمل. المبلغ محجوز ومش متاح للسحب تاني": "Your request is waiting for the team's approval. The amount is held and cannot be withdrawn again.",
"محفظتك الشخصية لمحفظة الاستلام، وترفع سكرين شوت التحويل، وفريقنا بيراجع ويأكد مع الوكيل، وبعدها رصيدك بيترصد هنا.": "your personal wallet to the receiving wallet, upload the transfer screenshot, our team checks it with the agent, then your balance is credited here.",
"بتحوّل من محفظتك الشخصية لمحفظة الاستلام، وترفع سكرين شوت التحويل، وفريقنا بيراجع ويأكد مع الوكيل، وبعدها رصيدك بيترصد هنا": "You send from your personal wallet to the receiving wallet, upload the transfer screenshot, our team checks it with the agent, then your balance is credited here.",
"جنيه،": "EGP,",
"جنيه.": "EGP.",
"لكل جرام": "per gram",
"مؤشرات السوق — للعرض بس، مش قابلة للتداول": "Market indices — display only, not tradable",
"التغير ": "Change ",
"أعلى ": "High ",
"أدنى ": "Low ",
"حيازتك ": "Your holding ",
"سعر قديم": "Stale price",
"الأسعار بتتحدّث كل دقيقتين · الدولار ": "Prices refresh every 2 minutes · USD ",
"خام برنت": "Brent crude",
"خام غرب تكساس": "WTI crude",
"غاز هنري هَب": "Henry Hub gas",
"بيتكوين": "Bitcoin",
"برميل": "barrel",
"وحدة حرارية": "mmBtu",
"خصم الشراء (جنيه)": "Buy discount (EGP)",
"علاوة البيع (جنيه)": "Sell premium (EGP)",
"الهوامش": "Spreads",
"من الذهب": "from gold",
"مدة القفل (أيام)": "Lock period (days)",
"الرقم ده بيحدد نسبة الهوامش لكل الأدوات (": "This number sets the spread percentage for every instrument (",
"ناسداك": "Nasdaq",
"داو جونز": "Dow Jones",
"داكس": "DAX",
"فوتسي 100": "FTSE 100",
"مؤشر EGX30": "EGX30",
"دولار / جنيه": "USD / EGP",
"دولار / EGP": "USD / EGP",
"جنيه / جرام": "EGP / g",
"التغير ‎": "Change ",
"حيازتك 0": "Your holding 0",
"جنيه / برميل": "EGP / barrel",
"مؤشرات السوق": "Market indices",
"سقف الشراء لكل عميل": "Buying cap per client",
"من الذهب)": "from gold)",
"الأسعار بتتحدث كل دقيقتين": "Prices refresh every 2 minutes",
"الأسعار بتتحدّث كل دقيقتين": "Prices refresh every 2 minutes",
"· الدولار": "· USD"
} };

  var LANGS = {
    ar: { name: 'العربية', dir: 'rtl' },
    en: { name: 'English', dir: 'ltr' }
  };

  /* countries whose visitors get Arabic; any other detected country gets English */
  var COUNTRIES = {
    EG: 'ar', SA: 'ar', AE: 'ar', KW: 'ar', QA: 'ar', BH: 'ar', OM: 'ar', JO: 'ar',
    LB: 'ar', IQ: 'ar', SY: 'ar', YE: 'ar', PS: 'ar', SD: 'ar', LY: 'ar', TN: 'ar',
    DZ: 'ar', MA: 'ar', MR: 'ar', DJ: 'ar', SO: 'ar', KM: 'ar'
  };

  var LKEY = 'qt_lang', CKEY = 'qt_country';
  var lang = 'ar';
  var AR = /[\u0600-\u06FF]/;

  var MAP = {}, RX = null;
  (function build() {
    var keys = Object.keys(DICT.en || {}).sort(function (a, b) { return b.length - a.length; });
    if (!keys.length) return;
    var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    keys.forEach(function (k) { MAP[k] = DICT.en[k]; });
    RX = new RegExp(keys.map(function (k) { return '(?<![\\u0600-\\u06FF])' + esc(k) + '(?![\\u0600-\\u06FF])'; }).join('|'), 'g');
  })();

  function translate(text) {
    if (lang === 'ar' || !RX || !text) return text;
    return text.replace(RX, function (m) { return MAP[m] || m; });
  }

  var quiet = false;

  function applyNode(n) {
    if (!n) return;
    if (n.nodeType === 3) {
      if (n._qtAr === undefined) n._qtAr = n.nodeValue;
      var src = n._qtAr;
      if (!src || !AR.test(src)) return;
      var out = translate(src);
      if (n.nodeValue !== out) n.nodeValue = out;
      return;
    }
    if (n.nodeType !== 1) return;
    if (n.id === 'langBtn') return;
    var attrs = ['placeholder', 'title', 'aria-label', 'alt'];
    for (var a = 0; a < attrs.length; a++) {
      var at = attrs[a];
      if (n.hasAttribute && n.hasAttribute(at)) {
        if (!n._qtAttr) n._qtAttr = {};
        if (n._qtAttr[at] === undefined) n._qtAttr[at] = n.getAttribute(at);
        var v = translate(n._qtAttr[at]);
        if (n.getAttribute(at) !== v) n.setAttribute(at, v);
      }
    }
    for (var i = 0; i < n.childNodes.length; i++) applyNode(n.childNodes[i]);
  }

  function applyAll() {
    quiet = true;
    applyNode(document.body);
    if (document._qtTitle === undefined) document._qtTitle = document.title;
    document.title = translate(document._qtTitle);
    quiet = false;
  }

  function paintSwitch() {
    var b = document.getElementById('langBtn');
    if (b) b.textContent = (lang === 'ar' ? LANGS.en.name : LANGS.ar.name);
    var b2 = document.getElementById('langBtn2');
    if (b2) b2.textContent = (lang === 'ar' ? LANGS.en.name : LANGS.ar.name);
  }

  function mountSwitch() {
    if (document.getElementById('langBtn')) return;
    var host = document.querySelector('.top-right') || document.querySelector('header');
    if (!host) return;
    var b = document.createElement('button');
    b.id = 'langBtn';
    b.type = 'button';
    b.className = 'ghost';
    b.setAttribute('aria-label', 'language');
    b.addEventListener('click', function () {
      setLang(lang === 'ar' ? 'en' : 'ar', true);
    });
    host.insertBefore(b, host.firstChild);
    paintSwitch();
  }

  function setLang(code, persist) {
    if (!LANGS[code]) return;
    lang = code;
    document.documentElement.lang = code;
    document.documentElement.dir = LANGS[code].dir;
    if (persist) { try { localStorage.setItem(LKEY, code); } catch (e) {} }
    applyAll();
    paintSwitch();
  }

  function navLang() {
    var n = (navigator.language || navigator.userLanguage || '').toLowerCase();
    return n.indexOf('ar') === 0 ? 'ar' : (n ? 'en' : 'ar');
  }

  function countryLang(cc) {
    if (!cc) return navLang();
    return COUNTRIES[cc] || 'en';
  }

  function detect() {
    var saved = null;
    try { saved = localStorage.getItem(LKEY); } catch (e) {}
    if (saved && LANGS[saved]) return Promise.resolve(saved);
    var cached = null;
    try { cached = sessionStorage.getItem(CKEY); } catch (e) {}
    if (cached) return Promise.resolve(countryLang(cached));
    return fetch('/cdn-cgi/trace', { cache: 'no-store' }).then(function (r) {
      return r.text();
    }).then(function (t) {
      var m = /^loc=([A-Z]{2})$/m.exec(t || '');
      var cc = m ? m[1] : '';
      try { sessionStorage.setItem(CKEY, cc); } catch (e) {}
      return countryLang(cc);
    }).catch(function () { return navLang(); });
  }

  window.QT_I18N = {
    t: translate,
    setLang: setLang,
    get lang() { return lang; },
    get dir() { return LANGS[lang].dir; }
  };

  detect().then(function (code) {
    setLang(code, false);
    mountSwitch();
    var obs = new MutationObserver(function (muts) {
      if (quiet) return;
      quiet = true;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) applyNode(m.addedNodes[j]);
        } else if (m.type === 'characterData') {
          applyNode(m.target);
        }
      }
      quiet = false;
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener('hashchange', function () { setTimeout(applyAll, 0); });
  });
})();
