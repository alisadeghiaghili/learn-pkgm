import type { LevelCopy } from './types';

/**
 * Persian level copies (WP-G). English in levels.ts is the single source of
 * truth; these override name/instructions/hint per level id. Commands stay
 * untranslated (they are code); prose is translated.
 */
export const faLevels: Record<string, LevelCopy> = {
  'pip-01': {
    name: 'سلام، venv',
    instructions:
      'پایتون به‌تنهایی کافی نیست — در یک محیط ایزوله نصب کنید.\n\n' +
      '1. یک virtualenv به نام `.venv` بسازید\n' +
      '2. آن را با دستور واقعی سیستم‌عامل خود فعال کنید — Linux/macOS: `source .venv/bin/activate` · Windows cmd: `.venv\\Scripts\\activate` · PowerShell: `.\\.venv\\Scripts\\Activate.ps1`\n\n' +
      'دستورها: `python -m venv .venv` سپس `source .venv/bin/activate` (شبیه‌ساز `activate .venv` کوتاه را هم می‌پذیرد)',
    hint: 'python -m venv .venv  ·  source .venv/bin/activate',
  },
  'pip-02': {
    name: 'نصب اول',
    instructions:
      'کتابخانه HTTP ‏`requests` را در `.venv` نصب کنید.\n\n' +
      'به گراف نگاه کنید: requests پکیج‌های certifi، charset-normalizer، idna و urllib3 را با خود می‌آورد.\n\n' +
      'دستور: `pip install requests`',
    hint: 'pip install requests',
  },
  'pip-03': {
    name: 'پین کردن نسخه',
    instructions:
      'بازتولیدپذیری با پین شروع می‌شود. Flask را **دقیقاً** نسخه 2.3.3 نصب کنید.\n\n' +
      'دستور: `pip install flask==2.3.3`',
    hint: 'pip install flask==2.3.3',
  },
  'pip-04': {
    name: 'حذف — و حقیقت یتیم‌ها',
    instructions:
      '`pip uninstall rich` فقط rich را حذف می‌کند — و هیچ چیز دیگری را نه. وابستگی‌هایش به‌عنوان یتیم (orphan) باقی می‌مانند.\n\n' +
      'این رفتار واقعی pip است و دلیل پوسیدگی محیط‌های قدیمی: بعد از یک سال نصب، نیمی از site-packages متعلق به هیچ‌کس نیستند.\n\n' +
      '1. ‏`rich` را حذف کنید\n' +
      '2. یتیم‌ها را پاک نکنید — پر شدن چک‌لیست هدف را تماشا کنید\n\n' +
      'دستور: `pip uninstall rich`',
    hint: 'pip uninstall rich',
  },
  'pip-05': {
    name: 'خواندن متادیتا',
    instructions:
      'سرگروه تیم می‌پرسد: flask واقعاً چه چیزهایی با خود می‌آورد و آیا محیط خودسازگار است؟\n\n' +
      '1. ‏`pip show flask` — فیلدهای Requires / Required-by داستان را می‌گویند\n' +
      '2. با DAG وابستگی در بخش viz بررسی کنید\n' +
      '3. ‏`pip check` — تأیید کنید چیز شکسته‌ای وجود ندارد\n\n' +
      'هدف بررسی می‌کند که واقعاً هر دو دستور را اجرا کرده‌اید (موتور تاریخچه دستورات شما را به خاطر می‌سپارد).',
    hint: 'pip show flask  ·  pip check',
  },
  'pip-06': {
    name: 'جابجایی بین محیط‌ها',
    instructions:
      '`prod` نسخه requests 2.31.0 را اجرا می‌کند — دست نزنید. قابلیت جدید به `dev` می‌رود.\n\n' +
      '1. ‏`dev` را فعال کنید (`source dev/bin/activate` — Windows: `dev\\Scripts\\activate`)\n' +
      '2. ‏`rich==13.9.4` را آنجا نصب کنید\n\n' +
      'نصب در محیط اشتباه، خطای کلاسیک روز اول است — هدف هر دو محیط را بررسی می‌کند.',
    hint: 'source dev/bin/activate  ·  pip install rich==13.9.4',
  },
  'deps-01': {
    name: 'درخت وابستگی‌ها',
    instructions:
      '`pandas==2.2.3` را نصب کنید. گراف، کل DAG وابستگی را نشان می‌دهد:\n' +
      'pandas → numpy، python-dateutil، pytz، tzdata (و six از طریق dateutil).\n\n' +
      'هدف فقط pandas@2.2.3 را می‌خواهد — بقیه باید به‌صورت transitive ظاهر شوند.',
    hint: 'pip install pandas==2.2.3',
  },
  'deps-02': {
    name: 'requirements.txt ورودی و خروجی',
    instructions:
      'هم‌تیمی‌تان requirements.txt با پین‌های هدف را به شما داده است:\n' +
      '  requests==2.32.3\n' +
      '  rich==13.9.4\n\n' +
      '1. از فایل او نصب کنید: `pip install -r requirements.txt`\n' +
      '2. requirements.txt خودتان را بنویسید: `pip freeze`\n\n' +
      'freeze باید آن دو پین را فهرست کند (به‌علاوه هر چیز دیگری که با خود آورده‌اند).',
    hint: 'pip install -r requirements.txt  ·  pip freeze  (requirements.txt را می‌نویسد)',
  },
  'deps-03': {
    name: 'استک قدیمی',
    instructions:
      'پروژه‌های قدیمی استک‌های قدیمی را پین می‌کنند. ‏`requests==2.25.1` را نصب کنید و تماشا کنید رزولور، دوره قدیمی وابستگی‌هایش را می‌آورد:\n' +
      'urllib3 <1.27، idna <3 و chardet به‌جای charset-normalizer.\n\n' +
      'نام پکیج یکی است، درخت کاملاً متفاوت — DAG پایین نشان می‌دهد چرا «روی سیستم من کار می‌کند» اتفاق می‌افتد.\n\n' +
      '(تمرین تضاد واقعی در ادامه سری می‌آید — این لول درباره خواندن درخت است.)',
    hint: 'pip install requests==2.25.1',
  },
  'deps-04': {
    name: 'وفاداری freeze',
    instructions:
      'numpy و pytest را نصب کنید، سپس محیط را با freeze در requirements.txt منجمد کنید.\n' +
      'freeze باید هر پکیج نصب‌شده را پین کند، نه فقط دو تای درخواستی.',
    hint: 'pip install numpy pytest  ·  pip freeze',
  },
  'deps-05': {
    name: 'بازه‌های نسخه',
    instructions:
      'پین می‌گوید «دقیقاً این». بازه می‌گوید «این دوره».\n\n' +
      'جدیدترین flask در بازه [2.0, 3.0) را نصب کنید:\n' +
      '  pip install "flask>=2.0,<3.0"\n\n' +
      'در شل واقعی باید بازه را نقل‌قول کنید (`>`/`<` هدایت شل هستند). رزولور نسخه 2.3.3 را برمی‌گزیند — جدیدترین نسخه داخل هر دو کران.',
    hint: 'pip install "flask>=2.0,<3.0"',
  },
  'deps-06': {
    name: 'تمرین تضاد',
    instructions:
      'flask 3.0.3 نصب است. requirements.txt قدیمی هم‌تیمی‌تان `jinja2==2.11.3` را پین کرده.\n\n' +
      '1. امتحانش کنید: `pip install jinja2==2.11.3` — خطا را بخوانید. نام flask و دقیقاً همان constrainی که جلوی شما را گرفته را ذکر می‌کند.\n' +
      '2. jinja2 سازگار با flask نصب‌شده را نصب کنید — پین لازم نیست؛ بگذارید رزولور داخل constrainها انتخاب کند.\n\n' +
      'تضادها درس اصلی‌اند: پیام خطا، مستندات است.',
    hint: 'pip install jinja2==2.11.3  (تماشا کنید که شکست می‌خورد)  ·  pip install jinja2',
  },
  'deps-07': {
    name: 'تشخیص و تعمیر',
    instructions:
      'کسی زیر flask 3.0.3 نسخه jinja2 را دستی downgrade کرده. محیط شکسته است ولی هنوز چیزی crash نمی‌کند — پوسیدگی خاموش.\n\n' +
      '1. ‏`pip check` — نیازمندی شکسته را به زبان خود pip گزارش می‌کند\n' +
      '2. تعمیرش کنید: jinja2 ای را نصب کنید که flask واقعاً می‌خواهد\n' +
      '3. ‏`pip check` دوباره — باید تمیز برگردد\n\n' +
      'هدف هم حالت تعمیرشده را بررسی می‌کند هم اینکه pip check را دو بار اجرا کرده‌اید.',
    hint: 'pip check  ·  pip install jinja2==3.1.4  ·  pip check',
  },
  'conda-01': {
    name: 'ساخت محیط conda',
    instructions:
      'Conda هم محیط‌ها را مدیریت می‌کند و هم پکیج‌ها را — از جمله کتابخانه‌های غیرپایتونی.\n\n' +
      'محیط `geo` با پایتون 3.11 بسازید:\n' +
      '  conda create -n geo python=3.11',
    hint: 'conda create -n geo python=3.11',
  },
  'conda-02': {
    name: 'استک غیرپایتونی',
    instructions:
      'GDAL را نصب کنید — یک پکیج کلاسیک فقط-conda. pip نمی‌تواند آن را نصب کند.\n\n' +
      'محیط فعال: `geo`\n' +
      '  conda install gdal',
    hint: 'conda install gdal  (اول pip install gdal را امتحان کنید — باید رد کند)',
  },
  'conda-03': {
    name: 'خروجی environment.yml',
    instructions:
      'محیطتان را با تیم به اشتراک بگذارید. آن را به environment.yml خروجی بگیرید.\n\n' +
      '  conda env export\n\n' +
      'این دستور environment.yml را می‌نویسد و محیط را قفل‌شده علامت می‌زند.',
    hint: 'conda env export',
  },
  'conda-04': {
    name: 'بازسازی از yml',
    instructions:
      'هم‌تیمی‌تان environment.yml را فرستاده. محیط او را بازسازی کنید.\n\n' +
      '  conda env create -f environment.yml\n\n' +
      'سپس محیط جدید را فعال کنید.',
    hint: 'conda env create -f environment.yml',
  },
  'conda-05': {
    name: 'حذف از conda',
    instructions:
      'پروژه geo تمام شده — gdal را از محیط حذف کنید.\n\n' +
      '  conda remove gdal\n\n' +
      'توجه: مثل pip، این شبیه‌ساز فقط چیزی را که نامش را می‌برید حذف می‌کند — libgdal به‌عنوان یتیم می‌ماند. (رزولور conda واقعی اغلب وابستگی‌های بی‌استفاده را هم پاک می‌کند؛ عادتِ بررسی `conda list` بعد از حذف مهم است.)',
    hint: 'conda remove gdal',
  },
  'conda-06': {
    name: 'ترکیب pip با conda',
    instructions:
      'GDAL از conda-forge می‌آید، ولی اپ به pandas هم نیاز دارد. pip می‌تواند داخل محیط conda نصب کند:\n' +
      '  pip install pandas==2.2.3\n\n' +
      'کار می‌کند — ولی پکیج‌های نصب‌شده با pip برای رزولور conda نامرئی‌اند. قاعده سرانگشتی: اول conda-forge؛ pip فقط برای چیزی که conda-forge ندارد.',
    hint: 'pip install pandas==2.2.3',
  },
  'uv-01': {
    name: 'uv venv',
    instructions:
      'uv جعبه‌ابزار مدرن و سریع است. با یک virtualenv شروع کنید:\n\n' +
      '  uv venv\n\n' +
      'این دستور `.venv` (نوع uv) می‌سازد و در شبیه‌ساز فعالش می‌کند.',
    hint: 'uv venv',
  },
  'uv-02': {
    name: 'uv pip install',
    instructions:
      'بدون پروژه، uv را مثل یک pip فوق‌سریع به کار ببرید:\n\n' +
      '  uv pip install requests',
    hint: 'uv pip install requests',
  },
  'uv-03': {
    name: 'پروژه + uv add',
    instructions:
      'حالت پروژه، نقطه درخشش uv است. بوت‌استرپ کنید و یک وابستگی اضافه کنید:\n\n' +
      '  uv init\n' +
      '  uv add flask\n\n' +
      'تماشا کنید pyproject.toml و uv.lock ظاهر می‌شوند.',
    hint: 'uv init  ·  uv add flask',
  },
  'uv-04': {
    name: 'قفل و همگام‌سازی',
    instructions:
      'رزولوشن را از نصب جدا کنید:\n\n' +
      '1. ‏`uv lock` — رزولوشن کند و uv.lock را بنویسد\n' +
      '2. ‏`uv sync` — دقیقاً چیز قفل‌شده را نصب کند\n\n' +
      'هر دو باید اجرا شوند. هدف، فایل lock و حالت قفل‌شده را بررسی می‌کند.',
    hint: 'uv lock  ·  uv sync',
  },
  'uv-05': {
    name: 'uv remove',
    instructions:
      'محصول، rich را حذف کرده. در حالت پروژه uv:\n' +
      '  uv remove rich\n\n' +
      'uv فایل pyproject.toml را به‌روز می‌کند، پکیج را حذف می‌کند و uv.lock را بی‌اعتبار می‌کند (نابود می‌شود — دستور بعدی `uv lock` یا `uv sync` دوباره می‌سازدش). به ledger نگاه کنید.',
    hint: 'uv remove rich',
  },
  'x-01': {
    name: 'انتخاب ابزار',
    instructions:
      'به GDAL (فقط-conda) *و* یک استک اپلیکیشن پایتونی قفل‌شده نیاز دارید.\n\n' +
      'نقشه:\n' +
      '1. محیط conda ‏`geo` با gdal\n' +
      '2. پروژه uv جداگانه با requests قفل‌شده\n\n' +
      'تمام کنید وقتی که هر دو محیط حاضرند و پروژه uv قفل است.',
    hint: 'conda create -n geo python=3.11  ·  conda install gdal\nuv add requests',
  },
  'x-02': {
    name: 'freeze در برابر lock',
    instructions:
      'استک یکی (requests + rich)، دو فلسفه.\n\n' +
      'A) دنیای pip: نصب + `pip freeze` → requirements.txt — یک خروجی (EXPORT) از چیزهایی که دارید.\n' +
      'B) دنیای uv: `uv init` + `uv add requests rich` → pyproject.toml + uv.lock — خروجی رزولوری که هرجا با `uv sync` قابل بازپخش است.\n\n' +
      'هر دو را انجام دهید، بعد دو فایل را در ledger مقایسه کنید: freeze پین‌های تخت فهرست می‌کند؛ uv.lock کل گراف رزولوشن‌شده را حمل می‌کند.',
    hint: 'pip install requests==2.32.3 rich==13.9.4  ·  pip freeze\nuv init  ·  uv add requests rich',
  },
  'adv-01': {
    name: 'Extras',
    instructions:
      'گروه‌های وابستگی اختیاری را نویسنده پکیج اعلام می‌کند (PEP 508).\n' +
      '`requests[socks]` علاوه بر requests، پشتیبانی پروکسی SOCKS (PySocks) را نصب می‌کند:\n\n' +
      '  pip install "requests[socks]"\n\n' +
      'هدف بررسی می‌کند PySocks به‌عنوان وابستگی requests رسیده باشد — در شل واقعی کروشه را نقل‌قول کنید.',
    hint: 'pip install "requests[socks]"',
  },
  'adv-02': {
    name: 'نصب editable',
    instructions:
      'شما در حال توسعه یک کتابخانه‌اید (pyproject.toml در ledger). ‏`pip install -e .` پروژه شما را در حالت editable نصب می‌کند:\n\n' +
      '  pip install -e .\n\n' +
      'تغییرات سورس بدون نصب مجدد اثر می‌کنند — و وابستگی‌های پروژه هم نصب می‌شوند. این همان روش توسعه محلی است.',
    hint: 'pip install -e .',
  },
  'adv-03': {
    name: 'فایل‌های constraints',
    instructions:
      'فایل constraints سقفِ یک وابستگی را تعیین می‌کند بدون اینکه چیزی نصب کند.\n\n' +
      '  pip install -c constraints.txt rich\n\n' +
      'constraints.txt می‌گوید `rich<13.0` → جدیدترین rich زیر 13 (یعنی 12.6.0) نصب می‌شود، با وابستگی قدیمی commonmark. constraints ≠ requirements: فقط چیزی که rich با خود می‌آورد نصب می‌شود.',
    hint: 'pip install -c constraints.txt rich',
  },
  'adv-04': {
    name: 'pipx: ابزارهای ایزوله',
    instructions:
      'ابزارهای CLI نباید محیط‌های پروژه‌تان را آلوده کنند. pipx به هر ابزار venv اختصاصی خودش را می‌دهد:\n\n' +
      '  pipx install rich\n\n' +
      'ابزار در یک محیط ایزوله (`tool-rich`) می‌نشیند — محیط‌های پروژه‌تان تمیز می‌مانند. هدف اجازه محیط اضافه نمی‌دهد (strictCleanup).',
    hint: 'pipx install rich',
  },
  'adv-05': {
    name: 'نسخه‌های پایتون',
    instructions:
      'ابزارهای مدرن نسخه‌های پایتون را هم مدیریت می‌کنند:\n\n' +
      '  uv venv --python 3.11\n\n' +
      'یک محیط uv با CPython 3.11 پین‌شده می‌سازد (uv حتی می‌تواند با `uv python install 3.11` مفسرهای غایب را دانلود کند؛ pyenv همین کار را برای venv معمولی می‌کند). هدف، نسخه پایتون محیط را بررسی می‌کند.',
    hint: 'uv venv --python 3.11',
  },
  'adv-06': {
    name: 'کپستون بازتولیدپذیری',
    instructions:
      'محیط dev شما drift کرده: requests 2.31.0 + rich 13.7.1 — هیچ‌کس دلیلش را به خاطر نمی‌آورد. سرور باید دقیقاً پین‌های هم‌تیمی (requirements.txt ارسالی او) را اجرا کند.\n\n' +
      'یک محیط `prod` تمیز فقط از روی artifact بازسازی کنید — به dev دست نزنید:\n' +
      '1. python -m venv prod\n' +
      '2. activate prod (`source prod/bin/activate` — Windows: `prod\\Scripts\\activate`)\n' +
      '3. pip install -r requirements.txt\n' +
      '4. pip freeze (requirements.txt خودش را برای prod بنویسید)\n\n' +
      'هدف بررسی می‌کند prod با پین‌ها مطابقت دارد و dev دست‌نخورده مانده. drift با بازسازی از artifact تعمیر می‌شود، نه با دستکاری محیط قدیمی.',
    hint: 'python -m venv prod  ·  source prod/bin/activate  ·  pip install -r requirements.txt  ·  pip freeze',
  },
  'adv-07': {
    name: 'سه اکوسیستم، یک ماشین',
    instructions:
      'کپستون تصمیم — یک ماشین، سه کار، سه ابزار:\n\n' +
      '1. GDAL (ژئوسپیشیال فقط-conda) → محیط conda ‏`geo`\n' +
      '2. استک وب پایتونی قفل‌شده (requests + rich) → پروژه uv\n' +
      '3. یک ابزار CLI ایزوله (rich به‌عنوان دمو) → pipx\n\n' +
      'هر ابزار برای کار خودش. هدف هر سه محیط را با نوع درست به‌علاوه فایل‌های پروژه uv بررسی می‌کند — و محیط اضافه را نمی‌پذیرد.',
    hint: 'conda create -n geo python=3.11  ·  conda install gdal\nuv add requests rich\npipx install rich',
  },
  'sec-01': {
    name: 'نصب با hash تأییدشده',
    instructions:
      'هم‌تیمی امنیت‌دوستِ شما requirements.txt با digestهای `--hash` پین‌شده فرستاده.\n' +
      'hash فایل را به artifact دقیق گره می‌زند: اگر حتی یک بایت از پکیج عوض شود، نصب باید شکست بخورد.\n\n' +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'هدف: requests و rich نصب و تأیید شده باشند. (یادداشت شبیه‌ساز: digestها جایگزین دترمینیستیک هستند، نه hash واقعی PyPI.)',
    hint: 'pip install --require-hashes -r requirements.txt',
  },
  'sec-02': {
    name: 'hash دستکاری‌شده شکست می‌خورد',
    instructions:
      'همان فایل — ولی digest مربوط به rich در مسیر جابه‌جا شده. pip باید کل تراکنش را رد کند: یک hash بد، همه چیز را آلوده می‌کند.\n\n' +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'خطا را بخوانید: نام پکیجی که hashاش نمی‌خواند در آن هست. هیچ چیز نصب نمی‌شود — این atomicity همان ویژگی است.',
    hint: 'pip install --require-hashes -r requirements.txt',
  },
  'sec-03': {
    name: 'تایپواسکوات',
    instructions:
      'requirements.txt از یک منبع ناشناس رسیده: `requezts==1.0.0`. چیزی به اسم اشتباه می‌آید — اول به نام خیلی دقیق نگاه کنید، بعد به WARNING پیام pip.\n\n' +
      '1. نصبش کنید و WARNING ای که pip چاپ می‌کند را بخوانید\n' +
      '2. محیط را تعمیر کنید: هم‌تیمی منظورش `requests` بوده\n\n' +
      'هدف: پکیج واقعی داخل و جعلی خارج باشد.',
    hint: 'pip install requezts==1.0.0  ·  pip uninstall requezts  ·  pip install requests',
  },
  'deps-08': {
    name: 'رقص ارتقا',
    instructions:
      'محیط requests 2.31.0 را اجرا می‌کند — کار می‌کند، اما استاندارد تیم جدیدترین نسخه است.\n\n' +
      '1. ‏`pip install --upgrade requests` (یا `-U`) — زیر همان محدودیت‌ها دوباره resolve می‌کند و در جا جایگزین می‌کند\n' +
      '2. تغییر نسخه روی chip را تماشا کنید؛ وابستگی‌های ترانزیتی هم دنبال resolver می‌آیند\n\n' +
      'ارتقا حذف+نصب نیست: resolver تراکنش را اتمیک نگه می‌دارد و به محدودیت‌هایی که stack نصب‌شده تحمیل می‌کند احترام می‌گذارد.',
    hint: 'pip install --upgrade requests',
  },
  'deps-09': {
    name: 'نسخه‌های سازگار',
    instructions:
      'پین می‌گوید «دقیقاً همین». رنج می‌گوید «یکی از این‌ها». PEP 440 شکل سومی دارد:\n\n' +
      '  pip install "flask~=2.3"\n\n' +
      '`~=2.3` یعنی «>=2.3 و <3.0» — هر نسخه از عصر 2.3، هرگز minor جدید. resolver نسخه 2.3.3 را برمی‌گزیند، جدیدترینی که جا می‌شود.\n\n' +
      'Compatible release میانه‌ی راه بین over-pinning و رنج‌های باز است.',
    hint: 'pip install "flask~=2.3"',
  },
  'uv-06': {
    name: 'قفل بیات',
    instructions:
      'uv.lock یک SNAPshot است، نه یک پیوند زنده. این محیط از قفل ماه گذشته نصب شده — requests 2.31.0 و rich 13.7.1.\n\n' +
      '1. ‏`uv lock` — دوباره resolve کن و uv.lock را تازه کن\n' +
      '2. ‏`uv sync` — دقیقاً همان قفل تازه‌شده را نصب کن\n\n' +
      'بعد از `uv lock` به‌تنهایی، محیط هنوز بیات است: قفل عوض شده ولی چیزی نصب نشده. Sync نیمه‌ی نصبِ این جفت است.',
    hint: 'uv lock  ·  uv sync',
  },
  'sec-04': {
    name: 'هش گم‌شده',
    instructions:
      'requirements.txt هم‌تیمی‌تان روی requests هش دارد... ولی روی rich نه.\n\n' +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'pip کل تراکنش را رد می‌کند: در حالت --require-hashes هر requirement باید digest داشته باشد — یک خط ساکت، تضمین را از بین می‌برد. چیزی نصب نمی‌شود. فایل (یا مدل اعتماد) را درست کنید و دوباره تلاش کنید.',
    hint: 'pip install --require-hashes -r requirements.txt  (خطا را بخوانید)',
  },
  'pip-08': {
    name: 'آینه‌ی pip',
    instructions:
      'از بعضی شبکه‌ها PyPI کند یا غیرقابل دسترس است — تیم‌ها pip را به یک آینه (mirror) هدایت می‌کنند:\n\n' +
      '  pip install -i https://mirror.example.com/simple requests\n\n' +
      'پرچم `-i` (یا `pip config set global.index-url`) هر دانلود را به index داده‌شده هدایت می‌کند. ' +
      'شبیه‌ساز index «استفاده‌شده» را طنین‌اندازی می‌کند — در دنیای واقعی آینه باید همان پکیج‌ها را داشته باشد.\n\n' +
      'requests را از طریق آینه نصب کنید.',
    hint: 'pip install -i https://mirror.example.com/simple requests',
  },
  'pip-09': {
    name: 'نگهداری',
    instructions:
      'محیط‌ها پیر می‌شوند. دو دستور نگهداری آنها را صادق نگه می‌دارد:\n\n' +
      '1. ‏`pip list --outdated` — چه چیزهایی نسخه‌ی جدیدتر در index دارند\n' +
      '2. ‏`python -m pip install -U pip` — ارتقای خود pip (نصب‌کننده هم یک پکیج است)\n\n' +
      'هدف بررسی می‌کند هر دو اجرا شده‌اند. نگهداری یک عادت است، نه بحران: ماهانه اجرا کنید، نه ساعت ۳ بامداد وسط حادثه.',
    hint: 'pip list --outdated  ·  python -m pip install -U pip',
  },
  'deps-10': {
    name: 'تمرین داونگرید',
    instructions:
      'یک hotfix به requests قدیمی 2.31.0 نیاز دارد — نسخه‌ی 2.32.3 چیزی را در downstream شکسته است.\n\n' +
      '  pip install requests==2.31.0\n\n' +
      'داونگرید همان مکانیزم ارتقا است: یک spec صریح، پکیج را در جا دوباره resolve می‌کند. ' +
      'نیازی به uninstall نیست — resolver جایگزین می‌کند. (این همان دلیلی است که `pip install requests` بدون spec هرگز نسخه را عوض نمی‌کند: گیت وفاداری.)',
    hint: 'pip install requests==2.31.0',
  },
  'conda-07': {
    name: 'سرشماری و نظافت',
    instructions:
      'قبل از دست زدن، نگاه کنید: چه محیط‌هایی وجود دارد و داخل محیط فعال چه خبر است؟\n\n' +
      '1. ‏`conda env list` — فهرست محیط‌ها\n' +
      '2. ‏`conda list` — پکیج‌های محیط فعال\n' +
      '3. محیط رهاشده‌ی `scratch` را حذف کنید: `conda env remove -n scratch`\n\n' +
      'هدف بررسی می‌کند که هم بازبینی کردید و هم محیط درست را حذف کردید (و `geo` را زنده نگه داشتید).',
    hint: 'conda env list  ·  conda list  ·  conda env remove -n scratch',
  },
  'uv-07': {
    name: 'uv run',
    instructions:
      'uv run یک دستور را داخل محیط اجرا می‌کند — بدون رقص فعال‌سازی:\n\n' +
      '1. ‏pytest را در محیط uv نصب کنید\n' +
      '2. ‏`uv run pytest` — در محیط اجرا می‌شود، نه در python سیستم\n\n' +
      'هدف بررسی می‌کند pytest نصب شده و از طریق uv اجرا شده است (موتور دستورات شما را به خاطر می‌سپارد).',
    hint: 'uv pip install pytest  ·  uv run pytest',
  },
  'uv-08': {
    name: 'uv pip freeze',
    instructions:
      'uv زبان pip را حرف می‌زند: `uv pip freeze` محیط را به‌صورت پین لیست می‌کند و — مثل pip freeze — requirements.txt می‌نویسد.\n\n' +
      '1. ‏requests و rich را در محیط uv نصب کنید\n' +
      '2. ‏`uv pip freeze` → requirements.txt در دفترچه‌ی فایل‌ها (ledger)\n\n' +
      'همان artifact ‏`pip freeze`، ابزار دیگر — فایل در هر دو حالت قابل حمل است.',
    hint: 'uv pip install requests rich  ·  uv pip freeze',
  },
  'adv-08': {
    name: 'نظافت pipx',
    instructions:
      'ابزارها می‌آیند و می‌روند. pipx یک فهرست نگه می‌دارد:\n\n' +
      '1. ‏`pipx install rich` — محیط ایزوله‌ی ابزار\n' +
      '2. ‏`pipx list` — چه چیزی کجاست\n\n' +
      'هدف بررسی می‌کند محیط ایزوله وجود دارد و دستور سرشماری را اجرا کرده‌اید.',
    hint: 'pipx install rich  ·  pipx list',
  },
  'pip-10': {
    name: 'در کدام محیط هستم؟',
    instructions:
      'باگ کلاسیک روز اول: نصب در interpreter اشتباه. قبل از هر نصب بدان کجایی:\n\n' +
      '  python -c "import sys; print(sys.executable)"\n\n' +
      'شبیه‌ساز با executable محیط فعال پاسخ می‌دهد. (معادل‌های واقعی: `which python` در Linux/macOS، ' +
      '`where python` در Windows.)\n\n' +
      'یک بار این بررسی را اجرا کن تا هدف ببیندش.',
    hint: 'python -c "import sys; print(sys.executable)"',
  },
  'deps-11': {
    name: 'وقتی resolver تسلیم شد',
    instructions:
      'هم‌تیمی werkzeug 2.3.8 را پین کرده. با flask امتحانش کن:\n\n' +
      '  pip install flask werkzeug==2.3.8\n\n' +
      'خطا هر دو محدودیت را نام می‌برد: flask (جدیدترین) به werkzeug>=3.0.0 نیاز دارد؛ پین می‌گوید ==2.3.8.\n\n' +
      'pip واقعی backtracking می‌کند و flask 2.3.3 را پیدا می‌کند (به werkzeug>=2.3.7 نیاز دارد — 2.3.8 جا می‌شود). ' +
      'resolver این شبیه‌ساز حریصانه است و تسلیم می‌شود — پس خودت backtracking کن: تضاد را بخوان، ' +
      'نسخه‌ی سازگار flask را پیدا کن و صریح نصب کن.',
    hint: 'pip install flask werkzeug==2.3.8  (شکست را تماشا کنید)  ·  pip install flask==2.3.3 werkzeug==2.3.8',
  },
  'uv-11': {
    name: 'پاکسازی یتیم‌ها',
    instructions:
      'این محیط uv drift کرده: requests 2.31.0 بیات است، و rich به‌همراه وابستگی‌هایش بازمانده‌ی آزمایشی هستند ' +
      'که هرگز shipping نشد. قفل می‌گوید: فقط requests.\n\n' +
      '  uv sync\n\n' +
      'uv sync محیط را دقیقاً مطابق uv.lock می‌کند: بیات‌ها را ارتقا می‌دهد و چیزهایی را که در قفل نیستند حذف می‌کند — ' +
      'همان پاکسازی یتیمی که pip هرگز نداد. (adv-06 پاسخ دیگر را یاد داد: بازسازی از artifact. Prune سریع‌تر است؛ rebuild تمیزتر.)',
    hint: 'uv sync',
  },
  'adv-10': {
    name: 'پکیج خودت را بساز',
    instructions:
      'pyproject.toml در دفترچه‌ی فایل‌ها (ledger) کتابخانه‌ی خودت (mylib، به rich نیاز دارد) را توصیف می‌کند.\n\n' +
      '  pip install .\n\n' +
      'pip پروژه را می‌سازد (wheel) و نصب می‌کند — نصب عادی، نه editable. تغییرات سورس نیاز به نصب مجدد دارد. ' +
      '(adv-11 بعد آن را با -e مقایسه می‌کند.)',
    hint: 'pip install .',
  },
  'adv-11': {
    name: 'editable در برابر عادی',
    instructions:
      'همان پروژه، دو حالت نصب:\n\n' +
      '1. ‏`pip install .` — عادی: یک کپی ساخته‌شده در site-packages می‌نشیند؛ ویرایش سورس تا نصب مجدد هیچ کاری نمی‌کند\n' +
      '2. ‏`pip uninstall mylib`\n' +
      '3. ‏`pip install -e .` — editable: اشاره‌گری به سورس؛ ویرایش‌ها فوراً اثر می‌کنند\n\n' +
      'هدف بررسی می‌کند وضعیت نهایی editable باشد (پرچمش حالا بخشی از محیط است).',
    hint: 'pip install .  ·  pip uninstall mylib  ·  pip install -e .',
  },
  'p-01': {
    name: 'poetry new',
    instructions:
      'Poetry پروژه‌ها را متفاوت شروع می‌کند — ابزار خودش فایل پروژه را در اختیار دارد:\n\n' +
      '  poetry new myapp\n\n' +
      'در ledger می‌بینید pyproject.toml ظاهر می‌شود (شبیه‌ساز آن را در ریشه‌ی پروژه می‌نویسد، ' +
      'نه در زیرپوشه — افشا شده). بعد: poetry add.',
    hint: 'poetry new myapp',
  },
  'p-02': {
    name: 'poetry add',
    instructions:
      'وابستگی اول را اضافه کنید — poetry آن را در pyproject.toml ثبت می‌کند، در .venv نصب می‌کند ' +
      'و poetry.lock می‌نویسد:\n\n' +
      '  poetry add flask\n\n' +
      'هر سه artifact در ledger ظاهر می‌شوند.',
    hint: 'poetry add flask',
  },
  'p-03': {
    name: 'نوسازی lock',
    instructions:
      'poetry.lock یک SNAPshot است. این محیط از قفل ماه گذشته نصب شده (requests 2.31.0، rich 13.7.1).\n\n' +
      '  poetry lock\n\n' +
      'دوباره resolve می‌کند و artifact را بازنویسی می‌کند — همان درس uv lock: قفل عوض شده، ' +
      'ولی هنوز چیز نصب نشده.',
    hint: 'poetry lock',
  },
  'p-04': {
    name: 'poetry install',
    instructions:
      'یک ماشین خالی، یک lock کامل. poetry install ‏.venv می‌سازد و دقیقاً مجموعه‌ی قفل را نصب ' +
      'می‌کند — نه جدیدترین نسخه‌های PyPI را، نسخه‌های قفل‌شده را:\n\n' +
      '  poetry install',
    hint: 'poetry install',
  },
  'p-05': {
    name: 'poetry remove',
    instructions:
      'محصول rich را حذف کرد:\n\n' +
      '  poetry remove rich\n\n' +
      'poetry آن را از pyproject.toml حذف می‌کند، از محیط uninstall می‌کند و poetry.lock را ' +
      'بی‌اعتبار می‌کند (در lock/install بعدی بازتولید می‌شود) — همان درس uv remove.',
    hint: 'poetry remove rich',
  },
  'p-06': {
    name: 'poetry show',
    instructions:
      'بازرسی با چشم‌های خود poetry:\n\n' +
      '1. ‏`poetry show` — جدول بسته‌های محیط\n' +
      '2. ‏`poetry show --tree` — درخت وابستگی\n\n' +
      'هدف بررسی می‌کند هر دو اجرا شده‌اند (موتور دستورات شما را به خاطر می‌سپارد).',
    hint: 'poetry show  ·  poetry show --tree',
  },
  'x-03': {
    name: 'poetry.lock در برابر freeze',
    instructions:
      'یک stack، دو فلسفه‌ی artifact:\n\n' +
      '1. دنیای poetry: ‏`poetry add requests` → poetry.lock — خروجی resolver با گراف کامل حل‌شده\n' +
      '2. دنیای pip: ‏`pip freeze` در همان محیط → requirements.txt — پین‌های تخت\n\n' +
      'هر دو را انجام دهید، بعد دو فایل را در ledger مقایسه کنید: قفل، گراف حل‌شده را با خود دارد؛ ' +
      'freeze فقط آنچه نصب است را لیست می‌کند.',
    hint: 'poetry add requests  ·  pip freeze',
  },
  'uv-12': {
    name: 'سرور ۳.۹',
    instructions:
      'pyproject.toml اعلام می‌کند `requires-python = ">=3.10"`، ولی .venv سرور ۳.۹ اجرا می‌کند.\n\n' +
      '1. ‏`uv sync` را امتحان کنید — خطا را بخوانید: uv از interpreter پایین‌تر از requires-python جلوگیری می‌کند.\n' +
      '2. تعمیر: `uv sync --python 3.11` — uv یک CPython 3.11 مدیریتی دریافت می‌کند و ادامه می‌دهد.\n\n' +
      'requires-python قرارداد شما با کاربران است: خطا همان قرارداد است که خود را اعمال می‌کند.',
    hint: 'uv sync  (شکست را تماشا کنید)  ·  uv sync --python 3.11',
  },
  'uv-13': {
    name: 'اصطلاح CI',
    instructions:
      'یک job ‏CI باید دوباره resolve نکند: دقیقاً آنچه قفل می‌گوید نصب شود.\n\n' +
      'این قفل از عصر قدیمی است (requests 2.31.0). سه حالت sync:\n' +
      '- `uv sync` — وقتی بیات باشد خودکار دوباره lock می‌کند (راحت، ولی CI را drift می‌دهد)\n' +
      '- `uv sync --frozen` — هرگز به قفل دست نمی‌زند؛ دقیقاً آنچه نوشته شده نصب می‌کند\n' +
      '- `uv sync --locked` — وقتی قفل بیات است رد می‌کند (بلند خطا می‌دهد)\n\n' +
      'CI ‏--frozen می‌خواهد (یا --locked با قفل تازه). این قفل را frozen نصب کنید.',
    hint: 'uv sync --frozen',
  },
  'uv-14': {
    name: 'وابستگی‌های dev به prod نروند',
    instructions:
      'این محیط با وابستگی‌های dev ‏sync شده — pytest و وابستگی‌هایش داخلند. ' +
      'Production نباید آنها را با خود داشته باشد:\n\n' +
      '  uv sync --no-dev\n\n' +
      'uv sync --no-dev گراف runtime را نصب می‌کند و پکیج‌های dev را که بخشی از آن نیستند ' +
      'PRUNE می‌کند. همان تضمین exact-sync، مجموعه‌ی کوچک‌تر.',
    hint: 'uv sync --no-dev',
  },
  'x-04': {
    name: 'مهاجرت پروژه‌ی قدیمی',
    instructions:
      'تیم یک requirements.txt قدیمی به شما داده. آن را به یک پروژه‌ی uv مهاجرت دهید — artifact-first:\n\n' +
      '1. ‏`uv init` — پروژه را شروع کنید (pyproject.toml)\n' +
      '2. ‏`uv add requests==2.32.3 rich==13.9.4` — پین‌ها را منتقل کنید؛ uv ‏pyproject + uv.lock می‌نویسد و نصب می‌کند\n\n' +
      'هدف artifact های جدید و محیط sync شده را بررسی می‌کند. از این به بعد CI ‏`uv sync` را اجرا می‌کند، ' +
      'نه pip install -r.',
    hint: 'uv init  ·  uv add requests==2.32.3 rich==13.9.4',
  },
  'adv-09': {
    name: 'pipx در برابر uv tool',
    instructions:
      'adv-04 ‏pipx را یاد داد: ابزارهای CLI ‏venv های ایزوله می‌گیرند. اکوسیستم یکپارچه شد — uv همان ایده را گسترش داد:\n\n' +
      '  uv tool install rich\n\n' +
      'همان ایزوله‌سازی (محیط tool-rich)، یک ابزار کمتر برای مدیریت: uv tool/uvx با خود uv می‌آید. ' +
      'قانون سرانگشتی: از قبل روی uv هستید → uv tool؛ وگرنه pipx هم کاملاً کار می‌کند. هدف محیط ایزوله را بررسی می‌کند.',
    hint: 'uv tool install rich',
  },
  'sec-05': {
    name: 'ایندکس چه دارد؟',
    instructions:
      'قبل از پین کردن، ایندکس را با چشم خودت ببین:\n\n' +
      '1. ‏`pip index versions requests` — همه‌ی نسخه‌هایی که ایندکس دارد\n' +
      '2. جدیدترین نسخه‌ی لیست‌شده را نصب کن\n\n' +
      'دو هشدار: `pip index` در pip واقعی آزمایشی است (عادت، درس است)، و مراقب `--extra-index-url` باش — ' +
      'پکیج مخرب روی ایندکس اضافی می‌تواند نام‌هایی را سایه بیندازد که هرگز نباید از آن نصب می‌کردی ' +
      '(dependency confusion). شبیه‌ساز هنگام استفاده از آن هشدار چاپ می‌کند.',
    hint: 'pip index versions requests  ·  pip install requests==2.32.3',
  },
  'sec-06': {
    name: 'چرخه‌ی audit',
    instructions:
      'یک گیت CI ‏pip-audit را اجرا می‌کند (پایگاه داده‌ی advisory — شبیه‌سازی‌شده؛ advisoryهای واقعی با شناسه‌های تأییدشده):\n\n' +
      '1. ‏`pip-audit` — ‏requests 2.31.0 سه advisory را برمی‌انگیزد (گیت قرمز می‌شود)\n' +
      '2. به جدیدترین نسخه‌ی این ایندکس ارتقا بده: `pip install requests==2.32.3`\n' +
      '3. دوباره `pip-audit` — ببین چه چیزی باقی مانده\n\n' +
      'جدیدترین نسخه‌ی ایندکس این شبیه‌ساز (2.32.3) ‏CVE-2024-35195 را پاک می‌کند، ولی ' +
      'CVE-2024-47081 به 2.32.4 نیاز دارد و CVE-2026-25645 به 2.33.0 — هنوز در این ایندکس نیستند. ' +
      'درس: «جدیدترین» یعنی «پچ‌شده» نیست. بعد از هر ارتقا دوباره audit کن و fix availability را دنبال کن.',
    hint: 'pip-audit  ·  pip install requests==2.32.3  ·  pip-audit',
  },
  'sec-07': {
    name: 'attestation دستکاری‌شده',
    instructions:
      'سیاست زنجیره‌ی تأمین شما attestation می‌خواهد: هر requirement پین‌شده باید attestation ' +
      'تأییدشده‌ی به سبک sigstore داشته باشد (--require-attestations).\n\n' +
      'requirements.txt ‏hash های معتبر دارد — ولی رکورد attestation ‏rich در مسیر جابه‌جا شده.\n\n' +
      '  pip install --require-attestations -r requirements.txt\n\n' +
      'pip کل تراکنش را رد می‌کند: یک attestation بد، همه چیز را آلوده می‌کند (همان atomicity هش‌ها). ' +
      'چیزی نصب نمی‌شود.',
    hint: 'pip install --require-attestations -r requirements.txt  (خطا را بخوانید)',
  },
  'cap-01': {
    name: 'ماشین تازه',
    instructions:
      'تمرین فارغ‌التحصیلی ۱ — یک ماشین CI کاملاً تازه. تیم requirements.txt قدیمی‌اش را به شما داده. ' +
      'محیط را فقط از artifact بسازید، بعد اثبات کنید که round-trip می‌شود:\n\n' +
      '1. ‏`python -m venv .venv`\n' +
      '2. فعالش کنید (`source .venv/bin/activate`)\n' +
      '3. ‏`pip install -r requirements.txt`\n' +
      '4. ‏`pip freeze` — requirements.txt خودش را برای محیط بنویسید و با ورودی مقایسه کنید\n\n' +
      'هدف محیط ساخته‌شده و artifact ‏freeze را بررسی می‌کند. هیچ state از قبل وجود ندارد — ' +
      'این داستان ماشین تازه است، سرتاسر.',
    hint: 'python -m venv .venv  ·  source .venv/bin/activate  ·  pip install -r requirements.txt  ·  pip freeze',
  },
  'cap-02': {
    name: 'یک قفل، دو دنیا',
    instructions:
      'تمرین فارغ‌التحصیلی ۲ — یک پروژه uv، دو محیط برای تولید از آن:\n\n' +
      '1. ‏`uv sync` — ماشین توسعه: هر چه قفل دارد (runtime + dev)\n' +
      '2. ‏`uv sync --no-dev` — ماشین production: فقط runtime، پکیج‌های dev حذف می‌شوند\n\n' +
      'همان قفل، همان تضمین exact-sync هر دو بار. هدف وضعیت نهایی را بررسی می‌کند: ' +
      'requests داخل، pytest خارج، محیط قفل‌شده.',
    hint: 'uv sync  ·  uv sync --no-dev',
  },
  'cap-03': {
    name: 'مهاجرت سخت‌شده',
    instructions:
      'تمرین فارغ‌التحصیلی ۳ — کل داستان روی یک ماشین. تیم قدیمی requirements.txt می‌دهد؛ ' +
      'شما هم نوسازی می‌کنید هم سخت‌سازی:\n\n' +
      '1. ‏`uv init` — پروژه uv را شروع کنید\n' +
      '2. ‏`uv add requests==2.32.3 rich==13.9.4` — پین‌ها را منتقل کنید؛ lock + نصب\n' +
      '3. ‏`uv tool install rich` — ابزار CLI ‏محیط ایزوله می‌گیرد (uv tool، نه pipx)\n' +
      '4. ‏`uv sync --locked` — گیت CI: اثبات تازگی lock\n\n' +
      'هدف پروژه‌ی مهاجرت‌شده، ابزار ایزوله و گیت CI را بررسی می‌کند.',
    hint: 'uv init  ·  uv add requests==2.32.3 rich==13.9.4  ·  uv tool install rich  ·  uv sync --locked',
  },
  'pip-11': {
    name: 'دیدن سیستم',
    instructions:
      'بعضی ابزارها به پکیج‌هایی نیاز دارند که در پایتون سیستم زندگی می‌کنند ' +
      '(ابزارهای distro، kernelهای Jupyter):\n\n' +
      '  python -m venv .venv --system-site-packages\n\n' +
      'این venv می‌تواند پکیج‌های نصب‌شده‌ی سیستم را از طریق PATH ببیند — دریچه ' +
      'خروجی وقتی ایزوله‌سازی زیاد است. venv ساده را ترجیح بده؛ وقتی می‌دانی چرا، ' +
      'به این برس.\n\n' +
      '1. venv را با پرچم بساز\n' +
      '2. فعالش کن\n\n' +
      'هدف بررسی می‌کند پرچم روی محیط ثبت شده است.',
    hint: 'python -m venv .venv --system-site-packages  ·  source .venv/bin/activate',
  },
  'conda-08': {
    name: 'کانال‌ها',
    instructions:
      'پکیج‌های conda از کانال‌ها می‌آیند. ‏`defaults` ‏(Anaconda) پیش‌فرض است؛ ' +
      'conda-forge کانال جامعه است — پکیج‌های جدیدتر، به‌روزرسانی سریع‌تر.\n\n' +
      '1. ‏`conda create -n geo python=3.11`\n' +
      '2. ‏`conda install -c conda-forge gdal` — کانال را صریح پین کن (یا `conda-forge::gdal`)\n\n' +
      'هدف gdal و کانال ثبت‌شده‌اش را بررسی می‌کند. conda واقعی کانال را per-package ' +
      'با repodata کامل ردیابی می‌کند؛ شبیه‌ساز یک کانال per-command ثبت می‌کند (افشا شده).',
    hint: 'conda create -n geo python=3.11  ·  conda install -c conda-forge gdal',
  },
  'uv-15': {
    name: 'قفسه‌ی interpreterها',
    instructions:
      'uv خودش نسخه‌های پایتون را مدیریت می‌کند. قفسه:\n\n' +
      '1. ‏`uv python list` — چه buildهای مدیریتی CPython موجودند\n' +
      '2. ‏`uv python install 3.11` — یک interpreter مشخص را پیش‌دریافت کن\n' +
      '3. ‏`uv venv --python 3.11` — محیط را روی آن بساز\n\n' +
      'uv واقعی interpreterهای غایب را خودکار دانلود می‌کند — دستورهای صریح ' +
      'کنترل (و بازتولیدپذیری CI) را می‌دهند.',
    hint: 'uv python list  ·  uv python install 3.11  ·  uv venv --python 3.11',
  },
  'x-05': {
    name: 'مهاجرت پروژه‌ی قدیمی — مسیر poetry',
    instructions:
      'x-04 یک requirements.txt قدیمی را با uv مهاجرت داد. همان مقصد با poetry:\n\n' +
      '1. ‏`poetry new legacy-shop` — پروژه را شروع کنید\n' +
      '2. ‏`poetry add requests==2.32.3 rich==13.9.4` — پین‌ها را منتقل کنید؛ poetry ' +
      'pyproject + poetry.lock می‌نویسد و نصب می‌کند\n\n' +
      'با x-04 مقایسه کنید: همان artifact ها به‌طور مفهومی، ابزار دیگر. ' +
      'هدف artifact های poetry و محیط sync شده را بررسی می‌کند.',
    hint: 'poetry new legacy-shop  ·  poetry add requests==2.32.3 rich==13.9.4',
  },
};
