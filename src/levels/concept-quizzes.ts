/**
 * Concept & Quiz Lessons (0-to-100 Deep Mental Models)
 * Multi-step conceptual lessons + scenario-based MCQs with instant explanations,
 * localized in EN, FA, and DE.
 */

export interface QuizQuestion {
  prompt: { en: string; fa: string; de: string };
  options: Array<{ en: string; fa: string; de: string }>;
  correctIndex: number;
  explanation: { en: string; fa: string; de: string };
}

export interface ConceptLesson {
  id: string;
  title: { en: string; fa: string; de: string };
  subtitle: { en: string; fa: string; de: string };
  steps: Array<{
    heading: { en: string; fa: string; de: string };
    body: { en: string; fa: string; de: string };
  }>;
  questions: QuizQuestion[];
}

export const CONCEPT_LESSONS: ConceptLesson[] = [
  {
    id: 'concept-venv',
    title: {
      en: '1. Under the Hood of venv',
      fa: '۱. زیر کاپوت venv چه خبر است؟',
      de: '1. Wie venv unter der Haube funktioniert',
    },
    subtitle: {
      en: 'PATH, sys.prefix, pyvenv.cfg & why activation is per-shell',
      fa: 'PATH، sys.prefix، فایل pyvenv.cfg و چرا فعال‌سازی مخصوص هر ترمینال است',
      de: 'PATH, sys.prefix, pyvenv.cfg & warum Aktivierung pro Shell gilt',
    },
    steps: [
      {
        heading: {
          en: 'Why global Python breaks',
          fa: 'چرا نصب سراسری پایتون پروژه را می‌شکند؟',
          de: 'Warum globales Python Projekte kaputt macht',
        },
        body: {
          en: 'Python imports packages from a single site-packages directory per interpreter. If Project A needs django==3.2 and Project B needs django==5.0 in the same global site-packages, installing one overwrites the other. A virtual environment gives each project its own isolated site-packages folder without duplicating the entire Python installation.',
          fa: 'پایتون به‌صورت پیش‌فرض همهٔ پکیج‌ها را از یک پوشهٔ site-packages می‌خواند. اگر پروژهٔ A به django==3.2 و پروژهٔ B به django==5.0 نیاز داشته باشد، نصب دومی اولی را پاک می‌کند. محیط مجازی (venv) بدون کپی کردن کل پایتون، برای هر پروژه یک پوشهٔ site-packages مستقل می‌سازد.',
          de: 'Python importiert Pakete aus einem einzigen site-packages-Ordner pro Interpreter. Braucht Projekt A django==3.2 und Projekt B django==5.0, überschreibt die zweite Installation die erste. Eine virtuelle Umgebung gibt jedem Projekt ein eigenes site-packages-Verzeichnis.',
        },
      },
      {
        heading: {
          en: 'What is actually inside .venv/',
          fa: 'داخل پوشهٔ .venv دقیقاً چه فایل‌هایی است؟',
          de: 'Was steckt eigentlich in .venv/?',
        },
        body: {
          en: 'A venv is just a lightweight directory containing: (1) pyvenv.cfg pointing to the base Python binary, (2) bin/ (or Scripts/ on Windows) with a symlink/shim to python and pip, and (3) lib/python3.x/site-packages/ where packages are installed. When .venv/bin/python starts, it sees pyvenv.cfg and sets sys.prefix to .venv.',
          fa: 'پوشهٔ .venv یک دایرکتوری سبک است شامل: (۱) فایل pyvenv.cfg که مسیر پایتون پایه را نگه می‌دارد، (۲) پوشهٔ bin/ (یا Scripts/ در ویندوز) شامل لینک به python و pip، و (۳) پوشهٔ lib/python3.x/site-packages/ برای نصب پکیج‌ها. هر وقت .venv/bin/python اجرا شود، pyvenv.cfg را می‌بیند و sys.prefix را روی .venv تنظیم می‌کند.',
          de: 'Ein venv ist ein leichtes Verzeichnis mit: (1) pyvenv.cfg mit Verweis auf das Basis-Python, (2) bin/ (bzw. Scripts/ unter Windows) mit python/pip, und (3) lib/python3.x/site-packages/. Beim Start erkennt .venv/bin/python die pyvenv.cfg und setzt sys.prefix auf .venv.',
        },
      },
      {
        heading: {
          en: 'What activate really does (and does NOT do)',
          fa: 'دستور activate دقیقاً چه‌کار می‌کند (و چه‌کار نمی‌کند)؟',
          de: 'Was activate wirklich tut (und was nicht)',
        },
        body: {
          en: 'Running `source .venv/bin/activate` does NOT change your OS or your project files — it only prepends `.venv/bin` to the current shell’s PATH and sets VIRTUAL_ENV. That is why opening a new terminal tab requires activating again, and why calling `.venv/bin/python` directly works even without running activate!',
          fa: 'اجرای `source .venv/bin/activate` سیستم‌عامل یا فایل‌های پروژه را تغییر نمی‌دهد؛ فقط مسیر `.venv/bin` را به ابتدای متغیر PATH در همین ترمینال اضافه می‌کند. به همین دلیل در تب جدید باید دوباره activate بزنید، و اجرای مستقیم `.venv/bin/python` حتی بدون activate هم دقیقاً از همان محیط استفاده می‌کند!',
          de: '`source .venv/bin/activate` ändert nichts am Betriebssystem — es stellt nur `.venv/bin` an den Anfang von PATH in der aktuellen Shell. Deshalb muss man in einem neuen Tab erneut aktivieren, während `.venv/bin/python` direkt auch ohne activate funktioniert.',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'What does `source .venv/bin/activate` primarily change?',
          fa: 'دستور `source .venv/bin/activate` در اصل چه چیزی را تغییر می‌دهد؟',
          de: 'Was ändert `source .venv/bin/activate` hauptsächlich?',
        },
        options: [
          {
            en: 'It copies the entire Python standard library into .venv/',
            fa: 'کل کتابخانهٔ استاندارد پایتون را داخل .venv کپی می‌کند',
            de: 'Es kopiert die gesamte Python-Standardbibliothek nach .venv/',
          },
          {
            en: 'It prepends .venv/bin to the current shell PATH',
            fa: 'مسیر .venv/bin را به ابتدای PATH ترمینال فعلی اضافه می‌کند',
            de: 'Es stellt .venv/bin an den Anfang von PATH der aktuellen Shell',
          },
          {
            en: 'It locks pyproject.toml permanently',
            fa: 'فایل pyproject.toml را به‌صورت دائمی قفل می‌کند',
            de: 'Es sperrt pyproject.toml dauerhaft',
          },
        ],
        correctIndex: 1,
        explanation: {
          en: 'Activation only modifies environment variables (PATH, VIRTUAL_ENV) in the current shell session.',
          fa: 'فعال‌سازی فقط متغیرهای محیطی (PATH و VIRTUAL_ENV) را در نشست فعلی ترمینال تغییر می‌دهد.',
          de: 'Die Aktivierung ändert nur Umgebungsvariablen (PATH, VIRTUAL_ENV) in der aktuellen Shell.',
        },
      },
      {
        prompt: {
          en: 'Which file tells `.venv/bin/python` that it belongs to a virtual environment?',
          fa: 'کدام فایل به `.venv/bin/python` می‌گوید متعلق به یک محیط مجازی است؟',
          de: 'Welche Datei signalisiert `.venv/bin/python`, dass es zu einem venv gehört?',
        },
        options: [
          { en: 'requirements.txt', fa: 'requirements.txt', de: 'requirements.txt' },
          { en: 'pyvenv.cfg', fa: 'pyvenv.cfg', de: 'pyvenv.cfg' },
          { en: 'setup.py', fa: 'setup.py', de: 'setup.py' },
        ],
        correctIndex: 1,
        explanation: {
          en: 'Python checks for pyvenv.cfg one directory above the executable to set sys.prefix and isolate site-packages.',
          fa: 'پایتون وجود فایل pyvenv.cfg را یک پوشه بالاتر از فایل اجرایی بررسی می‌کند تا sys.prefix و site-packages را ایزوله کند.',
          de: 'Python sucht nach pyvenv.cfg oberhalb der ausführbaren Datei, um sys.prefix zu setzen.',
        },
      },
      {
        prompt: {
          en: 'In a CI script, can you run `.venv/bin/pytest` without calling `activate` first?',
          fa: 'در اسکریپت CI، آیا می‌توان `.venv/bin/pytest` را بدون اجرای `activate` اجرا کرد؟',
          de: 'Kann man in einem CI-Skript `.venv/bin/pytest` ohne vorheriges `activate` ausführen?',
        },
        options: [
          {
            en: 'Yes — invoking the binary inside .venv/bin automatically uses that venv',
            fa: 'بله — اجرای مستقیم باینری داخل .venv/bin خودکار از همان محیط استفاده می‌کند',
            de: 'Ja — der direkte Aufruf aus .venv/bin nutzt automatisch dieses venv',
          },
          {
            en: 'No — Python refuses to import packages unless activate was sourced',
            fa: 'خیر — بدون activate پایتون هیچ پکیجی را import نمی‌کند',
            de: 'Nein — Python verweigert Imports ohne activate',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Direct invocation via `.venv/bin/<tool>` is actually preferred in Dockerfiles and CI pipelines.',
          fa: 'اجرای مستقیم از مسیر `.venv/bin/<tool>` در Dockerfile و CI حتی روش استانداردتر و امن‌تری است.',
          de: 'Der direkte Aufruf über `.venv/bin/<tool>` ist in Dockerfiles und CI sogar Best Practice.',
        },
      },
    ],
  },
  {
    id: 'concept-wheel-sdist',
    title: {
      en: '2. wheel vs sdist & ABI Tags',
      fa: '۲. تفاوت wheel و sdist و تگ‌های ABI',
      de: '2. wheel vs. sdist & ABI-Tags',
    },
    subtitle: {
      en: 'Why pip install sometimes asks for a C compiler, and how to stay safe',
      fa: 'چرا pip install گاهی ناگهان کامپایلر C می‌خواهد و چطور امن بمانیم؟',
      de: 'Warum pip install manchmal einen C-Compiler verlangt und wie man sicher bleibt',
    },
    steps: [
      {
        heading: {
          en: 'sdist (.tar.gz) vs wheel (.whl)',
          fa: 'تفاوت بستهٔ سورس (sdist) با بستهٔ آماده (wheel)',
          de: 'sdist (.tar.gz) vs. wheel (.whl)',
        },
        body: {
          en: 'A source distribution (sdist, `.tar.gz`) contains raw source code and build instructions — pip must run a build backend (and possibly a C/Rust compiler) on your machine to install it. A wheel (`.whl`) is a pre-built ZIP archive ready to unpack directly into site-packages in milliseconds with zero code execution.',
          fa: 'بستهٔ سورس (sdist یا `.tar.gz`) کد خام و دستور ساخت دارد؛ pip برای نصبش باید روی سیستم شما بیلد بگیرد (و گاهی کامپایلر C یا Rust لازم دارد). اما wheel (`.whl`) یک فایل ZIP از پیش ساخته‌شده است که در کسری از ثانیه بدون اجرای هیچ کد نصبی مستقیم داخل site-packages باز می‌شود.',
          de: 'Eine sdist (`.tar.gz`) enthält Quellcode und muss lokal gebaut/kompiliert werden. Ein Wheel (`.whl`) ist ein vorgefertigtes ZIP-Archiv, das ohne Codeausführung direkt in site-packages entpackt wird.',
        },
      },
      {
        heading: {
          en: 'Reading a Wheel filename',
          fa: 'چطور نام یک فایل Wheel را بخوانیم؟',
          de: 'Einen Wheel-Dateinamen lesen',
        },
        body: {
          en: 'Example: `numpy-2.1.0-cp312-cp312-manylinux_2_17_x86_64.whl`. Here `cp312` means CPython 3.12, the second `cp312` is the ABI tag, and `manylinux_2_17_x86_64` is the Linux platform tag. Pure-Python wheels use `py3-none-any.whl` and work on every OS.',
          fa: 'مثال: `numpy-2.1.0-cp312-cp312-manylinux_2_17_x86_64.whl`. بخش `cp312` یعنی CPython 3.12، دومی تگ ABI است و `manylinux_2_17_x86_64` پلتفرم لینوکس. پکیج‌های تماماً پایتونی پسوند `py3-none-any.whl` دارند و روی همهٔ سیستم‌عامل‌ها کار می‌کنند.',
          de: 'Beispiel: `numpy-2.1.0-cp312-cp312-manylinux_2_17_x86_64.whl` — CPython 3.12, ABI cp312, Linux x86_64. Reine Python-Wheels enden auf `py3-none-any.whl` und laufen überall.',
        },
      },
      {
        heading: {
          en: 'Security & Speed: --only-binary=:all:',
          fa: 'امنیت و سرعت با --only-binary=:all:',
          de: 'Sicherheit & Tempo: --only-binary=:all:',
        },
        body: {
          en: 'Because installing an sdist executes arbitrary Python code during the build step (`setup.py` / backend), malicious packages often hide payloads in sdists. Passing `--only-binary=:all:` forces pip to install only pre-built wheels and fail fast instead of compiling unknown code.',
          fa: 'چون نصب sdist هنگام بیلد کد پایتون (`setup.py`) را روی سیستم شما اجرا می‌کند، بدافزارها اغلب کد مخرب را داخل sdist پنهان می‌کنند. فلگ `--only-binary=:all:` به pip دستور می‌دهد فقط wheel آماده نصب کند و هرگز سورس کامپایل نکند.',
          de: 'Da sdist-Installationen beliebigen Build-Code ausführen, verstecken Angreifer Schadcode oft in sdists. `--only-binary=:all:` zwingt pip, ausschließlich fertige Wheels zu installieren.',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'Why does `pip install` suddenly fail with "error: Microsoft Visual C++ 14.0 or greater is required"?',
          fa: 'چرا `pip install` گاهی ناگهان خطای نبود کامپایلر C می‌دهد؟',
          de: 'Warum meldet `pip install` plötzlich einen fehlenden C-Compiler?',
        },
        options: [
          {
            en: 'No matching pre-built wheel existed for your Python/OS, so pip fell back to compiling the sdist',
            fa: 'فایل wheel منطبق با نسخهٔ پایتون/سیستم‌عامل شما نبود و pip مجبور به کامپایل sdist شد',
            de: 'Es gab kein passendes Wheel für Python/OS, sodass pip die sdist kompilieren musste',
          },
          {
            en: 'Your virtual environment was not activated',
            fa: 'محیط مجازی شما فعال نبوده است',
            de: 'Das venv war nicht aktiviert',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'When PyPI lacks a wheel matching your Python version + OS + architecture, pip downloads the sdist and tries to compile it locally.',
          fa: 'وقتی روی PyPI فایل wheel متناسب با نسخهٔ پایتون، سیستم‌عامل یا معماری پردازنده نباشد، pip سراغ sdist می‌رود و سعی می‌کند آن را محلی کامپایل کند.',
          de: 'Fehlt ein passendes Wheel auf PyPI, lädt pip die sdist herunter und versucht sie lokal zu kompilieren.',
        },
      },
      {
        prompt: {
          en: 'What does `py3-none-any.whl` mean?',
          fa: 'عبارت `py3-none-any.whl` به چه معناست؟',
          de: 'Was bedeutet `py3-none-any.whl`?',
        },
        options: [
          {
            en: 'Pure Python 3 wheel — no C ABI dependency, works on any OS',
            fa: 'wheel تماماً پایتون ۳ — بدون وابستگی به ABI و قابل اجرا روی هر سیستم‌عامل',
            de: 'Reines Python-3-Wheel — keine ABI-Abhängigkeit, läuft auf jedem OS',
          },
          {
            en: 'Only works on Python 3.0 on Linux',
            fa: 'فقط روی پایتون 3.0 در لینوکس کار می‌کند',
            de: 'Läuft nur unter Python 3.0 auf Linux',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: '`py3` = any Python 3, `none` = no compiled ABI, `any` = any platform.',
          fa: '`py3` یعنی هر نسخه از پایتون ۳، `none` یعنی بدون باینری کامپایل‌شده و `any` یعنی هر سیستم‌عاملی.',
          de: '`py3` = beliebiges Python 3, `none` = keine ABI, `any` = jede Plattform.',
        },
      },
      {
        prompt: {
          en: 'Which pip flag blocks sdist code execution during installation?',
          fa: 'کدام فلگ pip جلوی اجرای کد هنگام نصب از sdist را می‌گیرد؟',
          de: 'Welches pip-Flag verhindert die Codeausführung von sdists bei der Installation?',
        },
        options: [
          { en: '--no-deps', fa: '--no-deps', de: '--no-deps' },
          { en: '--only-binary=:all:', fa: '--only-binary=:all:', de: '--only-binary=:all:' },
          { en: '--editable', fa: '--editable', de: '--editable' },
        ],
        correctIndex: 1,
        explanation: {
          en: '`--only-binary=:all:` rejects all sdists and only unpacks pre-built wheels.',
          fa: 'فلگ `--only-binary=:all:` تمام sdistها را رد می‌کند و فقط wheelهای آماده را باز می‌کند.',
          de: '`--only-binary=:all:` lehnt alle sdists ab und entpackt nur fertige Wheels.',
        },
      },
    ],
  },
  {
    id: 'concept-twine-oidc',
    title: {
      en: '3. build, twine & Trusted Publishing',
      fa: '۳. ساخت بسته، twine و انتشار امن (OIDC)',
      de: '3. build, twine & Trusted Publishing',
    },
    subtitle: {
      en: 'How packages reach PyPI safely without long-lived API tokens',
      fa: 'چطور پکیج‌ها بدون API Token دائمی و امن روی PyPI منتشر می‌شوند',
      de: 'Wie Pakete sicher und ohne langlebige API-Tokens auf PyPI landen',
    },
    steps: [
      {
        heading: {
          en: 'Step 1: Building with PEP 517 (`python -m build`)',
          fa: 'گام ۱: ساخت بسته با استاندارد PEP 517 (`python -m build`)',
          de: 'Schritt 1: Bauen mit PEP 517 (`python -m build`)',
        },
        body: {
          en: 'Modern projects never run `python setup.py sdist bdist_wheel`. Instead, `pyproject.toml` declares a `[build-system]` (such as `hatchling`, `setuptools`, or `flit_core`), and `python -m build` builds both an sdist and a wheel inside `dist/` in an isolated build environment.',
          fa: 'در پروژه‌های مدرن دیگر هرگز `python setup.py sdist bdist_wheel` اجرا نمی‌شود. در `pyproject.toml` یک `[build-system]` (مثل `hatchling` یا `setuptools`) تعریف می‌شود و `python -m build` در یک محیط ایزوله هم sdist و هم wheel را داخل پوشهٔ `dist/` می‌سازد.',
          de: 'Moderne Projekte nutzen kein `setup.py` mehr. `[build-system]` in `pyproject.toml` legt das Backend fest (z. B. `hatchling`), und `python -m build` erzeugt sdist und wheel sauber in `dist/`.',
        },
      },
      {
        heading: {
          en: 'Step 2: What `twine` actually does',
          fa: 'گام ۲: ابزار `twine` دقیقاً چه کار می‌کند؟',
          de: 'Schritt 2: Was `twine` eigentlich macht',
        },
        body: {
          en: '`twine` does NOT build your code — it validates and uploads already-built artifacts from `dist/`. Running `twine check dist/*` catches broken README Markdown/metadata before upload, and `twine upload --repository testpypi dist/*` lets you test installation from TestPyPI first.',
          fa: 'ابزار `twine` کد شما را بیلد نمی‌گیرد؛ فقط فایل‌های ساخته‌شده داخل `dist/` را بررسی و آپلود می‌کند. دستور `twine check dist/*` خطاهای متادیتا و README را قبل از انتشار می‌گیرد و با TestPyPI می‌توانید نصب را پیش از انتشار اصلی تست کنید.',
          de: '`twine` baut keinen Code — es prüft (`twine check dist/*`) und lädt fertige Artefakte aus `dist/` sicher per HTTPS hoch, idealerweise zuerst auf TestPyPI.',
        },
      },
      {
        heading: {
          en: 'Step 3: Trusted Publishing (OIDC) — Zero API Tokens',
          fa: 'گام ۳: انتشار امن بدون توکن (Trusted Publishing / OIDC)',
          de: 'Schritt 3: Trusted Publishing (OIDC) ohne API-Tokens',
        },
        body: {
          en: 'Storing a PyPI API token in GitHub Secrets risks credential leaks if a workflow is compromised. With PyPI Trusted Publishing, you register your GitHub repo + workflow filename on PyPI; at release time, GitHub Actions mints a short-lived OIDC token that PyPI verifies automatically — no static secrets to rotate or leak.',
          fa: 'نگهداری API Token دائمی PyPI داخل GitHub Secrets خطر لو رفتن دارد. با Trusted Publishing، نام مخزن و فایل workflow گیت‌هاب را روی PyPI ثبت می‌کنید؛ هنگام انتشار، GitHub Actions یک توکن OIDC کوتاه‌عمر تولید می‌کند و PyPI خودکار هویت را تأیید می‌کند — بدون هیچ توکن ثابتی!',
          de: 'Langlebige PyPI-Tokens in GitHub Secrets können leaken. Mit Trusted Publishing registrierst du Repo + Workflow auf PyPI; beim Release erstellt GitHub Actions ein kurzlebiges OIDC-Token — ganz ohne gespeicherte Secrets.',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'What is the role of `twine` in Python packaging?',
          fa: 'نقش ابزار `twine` در پکیجینگ پایتون چیست؟',
          de: 'Welche Rolle hat `twine` beim Python-Packaging?',
        },
        options: [
          {
            en: 'Validating and securely uploading pre-built dist/* files to PyPI/TestPyPI',
            fa: 'اعتبارسنجی و آپلود امن فایل‌های ساخته‌شدهٔ dist/* به PyPI یا TestPyPI',
            de: 'Prüfen und sicheres Hochladen fertiger dist/*-Dateien zu PyPI/TestPyPI',
          },
          {
            en: 'Resolving dependency conflicts inside a virtual environment',
            fa: 'حل تضاد وابستگی‌ها داخل محیط مجازی',
            de: 'Auflösen von Abhängigkeitskonflikten im venv',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: '`python -m build` builds the artifacts; `twine` checks and uploads them.',
          fa: '`python -m build` فایل‌ها را می‌سازد و `twine` آن‌ها را چک و آپلود می‌کند.',
          de: '`python -m build` erzeugt die Artefakte; `twine` prüft und lädt sie hoch.',
        },
      },
      {
        prompt: {
          en: 'Why is PyPI Trusted Publishing (OIDC) preferred over static API tokens in CI?',
          fa: 'چرا Trusted Publishing (OIDC) در CI از API Token ثابت بهتر است؟',
          de: 'Warum ist Trusted Publishing (OIDC) in CI besser als statische API-Tokens?',
        },
        options: [
          {
            en: 'It uses short-lived cryptographic identity tokens from the CI provider — no static secret can leak',
            fa: 'از توکن هویتی کوتاه‌عمر CI استفاده می‌کند و هیچ رمز ثابتی برای لو رفتن وجود ندارد',
            de: 'Es nutzt kurzlebige OIDC-Tokens des CI-Anbieters — keine statischen Secrets können leaken',
          },
          {
            en: 'It skips building wheels completely',
            fa: 'نیاز به ساخت wheel را حذف می‌کند',
            de: 'Es überspringt das Bauen von Wheels',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'OIDC Trusted Publishing eliminates stored PyPI secrets and binds releases to a specific repository and workflow.',
          fa: 'روش OIDC نیاز به ذخیرهٔ توکن PyPI را حذف می‌کند و انتشار را دقیقاً به یک مخزن و workflow مشخص گره می‌زند.',
          de: 'OIDC eliminiert gespeicherte PyPI-Secrets und bindet Releases an ein konkretes Repo + Workflow.',
        },
      },
      {
        prompt: {
          en: 'Which command validates your README and package metadata before uploading?',
          fa: 'کدام دستور قبل از آپلود، سلامت README و متادیتای بسته را چک می‌کند؟',
          de: 'Welcher Befehl prüft README und Paket-Metadaten vor dem Upload?',
        },
        options: [
          { en: 'twine check dist/*', fa: 'twine check dist/*', de: 'twine check dist/*' },
          { en: 'pip freeze > dist.txt', fa: 'pip freeze > dist.txt', de: 'pip freeze > dist.txt' },
        ],
        correctIndex: 0,
        explanation: {
          en: '`twine check dist/*` verifies long_description rendering and metadata before PyPI rejects your upload.',
          fa: 'دستور `twine check dist/*` پیش از آپلود، رندر شدن توضیحات و متادیتا را بررسی می‌کند.',
          de: '`twine check dist/*` prüft README-Rendering und Metadaten vor dem Upload.',
        },
      },
    ],
  },
  {
    id: 'concept-peps-modern',
    title: {
      en: '4. Modern PEPs: 621, 723, 735 & 751 (pylock.toml)',
      fa: '۴. استانداردهای مدرن پایتون (PEP 621، 723، 735 و 751)',
      de: '4. Moderne PEPs: 621, 723, 735 & 751 (pylock.toml)',
    },
    subtitle: {
      en: 'Library vs App, dependency-groups, inline scripts & tool-agnostic lockfiles',
      fa: 'تفاوت کتابخانه و اپلیکیشن، dependency-groups، اسکریپت خودکفا و pylock.toml',
      de: 'Library vs. App, dependency-groups, Inline-Skripte & pylock.toml',
    },
    steps: [
      {
        heading: {
          en: 'PEP 621 & Library vs Application',
          fa: 'PEP 621 و تفاوت کتابخانه با اپلیکیشن',
          de: 'PEP 621 & Library vs. Application',
        },
        body: {
          en: 'PEP 621 standardized `[project]` in `pyproject.toml` so uv, PDM, Hatch, and Poetry all read the same metadata. Golden rule: reusable **libraries** declare wide compatible version ranges (e.g. `requests>=2.28,<3`) so users don’t hit conflicts; **applications** commit an exact lockfile so every deploy is identical.',
          fa: 'استاندارد PEP 621 بخش `[project]` در `pyproject.toml` را بین uv، PDM، Hatch و Poetry یکسان کرد. قانون طلایی: **کتابخانه‌ها** بازهٔ نسخهٔ منعطف (مثل `requests>=2.28,<3`) می‌نویسند تا برای کاربران تضاد نسازند؛ اما **اپلیکیشن‌ها** فایل قفل دقیق (lockfile) کامیت می‌کنند تا همهٔ سرورها دقیقاً یکسان باشند.',
          de: 'PEP 621 vereinheitlicht `[project]` in `pyproject.toml`. Faustregel: **Libraries** nutzen flexible Versionsbereiche (`>=2.28,<3`), **Apps** committen exakte Lockfiles für identische Deployments.',
        },
      },
      {
        heading: {
          en: 'PEP 735 (`[dependency-groups]`) & PEP 723 (Inline Scripts)',
          fa: 'PEP 735 (`[dependency-groups]`) و PEP 723 (اسکریپت خودکفا)',
          de: 'PEP 735 (`[dependency-groups]`) & PEP 723 (Inline-Skripte)',
        },
        body: {
          en: 'PEP 735 introduces `[dependency-groups]` (like `dev`, `test`, `lint`) strictly for development — unlike `optional-dependencies`, they are NOT published into your wheel metadata. PEP 723 lets a single `.py` file declare its own dependencies inside a `# /// script` comment block so `uv run script.py` runs it anywhere with zero manual venv setup.',
          fa: 'PEP 735 بخش `[dependency-groups]` را برای وابستگی‌های توسعه (مثل `dev` و `test`) آورد که برخلاف `extras` داخل متادیتای wheel منتشر نمی‌شوند. PEP 723 هم اجازه می‌دهد یک فایل `.py` تکی وابستگی‌هایش را در کامنت `# /// script` بنویسد تا با `uv run script.py` بدون ساخت venv اجرا شود.',
          de: 'PEP 735 trennt Dev-Tools in `[dependency-groups]` sauber von Wheel-Metadaten. PEP 723 erlaubt `# /// script`-Blöcke direkt in einzelnen `.py`-Dateien für `uv run script.py`.',
        },
      },
      {
        heading: {
          en: 'PEP 751 (`pylock.toml`) & PDM',
          fa: 'PEP 751 (`pylock.toml`) و نقش PDM',
          de: 'PEP 751 (`pylock.toml`) & PDM',
        },
        body: {
          en: 'Until 2025, every tool had its own proprietary lockfile (`poetry.lock`, `uv.lock`, `pdm.lock`). PEP 751 standardized `pylock.toml` — a tool-agnostic, hash-verified lockfile format separating **Lockers** (like PDM or uv that resolve and write `pylock.toml`) from **Installers** (like pip or cloud builders that install directly from it).',
          fa: 'تا سال ۲۰۲۵ هر ابزار فرمت قفل اختصاصی خودش را داشت (`poetry.lock`، `uv.lock`، `pdm.lock`). استاندارد PEP 751 فایل `pylock.toml` را به‌عنوان قفل استاندارد و مستقل از ابزار (با هش امنیتی) معرفی کرد تا **Lockerها** (مثل PDM که اولین پشتیبان کاملش بود) از **Installerها** (مثل pip یا سرورهای ابری) جدا شوند.',
          de: 'PEP 751 standardisiert `pylock.toml` als werkzeugunabhängiges Lockfile mit Hashes — es trennt **Locker** (z. B. PDM als Vorreiter) von **Installern** (z. B. pip oder Cloud-Builder).',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'Why should a reusable Python library avoid pinning exact `==` versions in `pyproject.toml`?',
          fa: 'چرا یک کتابخانهٔ پایتونی نباید در `pyproject.toml` نسخه‌ها را با `==` دقیق قفل کند؟',
          de: 'Warum sollte eine Python-Library keine exakten `==`-Pins in `pyproject.toml` setzen?',
        },
        options: [
          {
            en: 'Exact pins create unsolvable dependency conflicts when combined with other libraries in a user’s app',
            fa: 'قفل دقیق باعث تضاد غیرقابل‌حل با سایر کتابخانه‌ها در پروژهٔ کاربران می‌شود',
            de: 'Exakte Pins verursachen unlösbare Konflikte mit anderen Libraries in Nutzer-Apps',
          },
          {
            en: 'PyPI rejects any package that contains `==`',
            fa: 'سایت PyPI هر پکیجی که `==` داشته باشد را رد می‌کند',
            de: 'PyPI lehnt Pakete mit `==` grundsätzlich ab',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Libraries declare compatible ranges; applications pin exact versions via a lockfile.',
          fa: 'کتابخانه‌ها بازهٔ سازگار اعلام می‌کنند؛ اپلیکیشن‌ها با lockfile نسخهٔ دقیق می‌بندند.',
          de: 'Libraries nutzen kompatible Bereiche; Apps pinnen exakt über ein Lockfile.',
        },
      },
      {
        prompt: {
          en: 'What problem does PEP 723 (`# /// script`) solve?',
          fa: 'استاندارد PEP 723 (`# /// script`) چه مشکلی را حل می‌کند؟',
          de: 'Welches Problem löst PEP 723 (`# /// script`)?',
        },
        options: [
          {
            en: 'Declaring dependencies directly inside a standalone `.py` script so tools like `uv run` execute it reproducibly',
            fa: 'اعلام وابستگی‌ها داخل خود یک فایل `.py` تکی تا ابزارهایی مثل `uv run` آن را بدون venv دستی اجرا کنند',
            de: 'Abhängigkeiten direkt in einem einzelnen `.py`-Skript deklarieren für `uv run`',
          },
          {
            en: 'Compiling C extensions without a compiler',
            fa: 'کامپایل کردن افزونه‌های C بدون کامپایلر',
            de: 'C-Extensions ohne Compiler kompilieren',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'PEP 723 makes single-file utility scripts self-contained and shareable without a separate requirements.txt.',
          fa: 'PEP 723 اسکریپت‌های تک‌فایله را خودکفا و قابل اشتراک‌گذاری بدون نیاز به requirements.txt جداگانه می‌کند.',
          de: 'PEP 723 macht Ein-Datei-Skripte eigenständig und teilbar ohne separate requirements.txt.',
        },
      },
      {
        prompt: {
          en: 'What is `pylock.toml` (PEP 751)?',
          fa: 'فایل `pylock.toml` (استاندارد PEP 751) چیست؟',
          de: 'Was ist `pylock.toml` (PEP 751)?',
        },
        options: [
          {
            en: 'The official tool-agnostic Python lockfile standard with hashes, separating lockers from installers',
            fa: 'فرمت رسمی و مستقل از ابزار برای lockfile در پایتون با هش امنیتی که Locker را از Installer جدا می‌کند',
            de: 'Der offizielle, werkzeugunabhängige Python-Lockfile-Standard mit Hashes',
          },
          {
            en: 'A replacement for Python virtual environments',
            fa: 'جایگزینی برای محیط‌های مجازی پایتون',
            de: 'Ein Ersatz für virtuelle Umgebungen',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'PEP 751 lets any compliant locker (like PDM) generate `pylock.toml` and any compliant installer deploy it.',
          fa: 'PEP 751 اجازه می‌دهد هر Locker استاندارد (مثل PDM) فایل `pylock.toml` بسازد و هر Installer آن را نصب کند.',
          de: 'PEP 751 ermöglicht, dass jeder Locker (z. B. PDM) `pylock.toml` schreibt und jeder Installer es nutzt.',
        },
      },
    ],
  },
  {
    id: 'concept-dep-confusion',
    title: {
      en: '5. Private Indexes, Air-gapped & Dependency Confusion',
      fa: '۵. رجیستری خصوصی، نصب آفلاین و حملهٔ Dependency Confusion',
      de: '5. Private Indexes, Air-gapped & Dependency Confusion',
    },
    subtitle: {
      en: 'Why `--extra-index-url` can get your company hacked, and how to defend',
      fa: 'چرا `--extra-index-url` می‌تواند شرکت شما را هک کند و چطور جلویش را بگیریم',
      de: 'Warum `--extra-index-url` gefährlich ist und wie man sich schützt',
    },
    steps: [
      {
        heading: {
          en: '`--index-url` vs `--extra-index-url`',
          fa: 'تفاوت حیاتی `--index-url` با `--extra-index-url`',
          de: '`--index-url` vs. `--extra-index-url`',
        },
        body: {
          en: '`--index-url` REPLACES PyPI completely with your private company registry. `--extra-index-url` ADDS your private registry alongside public PyPI — and pip checks BOTH indexes and installs whichever has the **highest version number**!',
          fa: 'فلگ `--index-url` رجیستری PyPI را کاملاً با رجیستری خصوصی شرکت جایگزین می‌کند. اما `--extra-index-url` رجیستری خصوصی را کنار PyPI عمومی اضافه می‌کند و pip از بین هر دو، **بالاترین شماره نسخه** را نصب می‌کند!',
          de: '`--index-url` ersetzt PyPI komplett durch deine private Registry. `--extra-index-url` fügt sie nur hinzu — pip prüft BEIDE und installiert die **höchste Versionsnummer**!',
        },
      },
      {
        heading: {
          en: 'How Dependency Confusion attacks work',
          fa: 'حملهٔ Dependency Confusion چطور اتفاق می‌افتد؟',
          de: 'Wie Dependency-Confusion-Angriffe funktionieren',
        },
        body: {
          en: 'Suppose your company has an internal package `acme-auth==1.2.0` on a private registry, and CI uses `--extra-index-url`. An attacker registers `acme-auth==99.0.0` on public PyPI. Because `99.0.0 > 1.2.0`, pip silently downloads and executes the attacker’s malicious package! Defense: use a single proxy `--index-url` (Artifactory/Devpi) + hash-pinned lockfiles.',
          fa: 'فرض کنید شرکت شما پکیج داخلی `acme-auth==1.2.0` را روی رجیستری خصوصی دارد و CI از `--extra-index-url` استفاده می‌کند. مهاجم پکیج `acme-auth==99.0.0` را روی PyPI عمومی ثبت می‌کند؛ چون `99.0.0 > 1.2.0` است، pip بی‌سروصدا کد مخرب مهاجم را نصب می‌کند! دفاع: استفاده از یک پروکسی واحد با `--index-url` و قفل هش.',
          de: 'Hat deine Firma intern `acme-auth==1.2.0` und nutzt `--extra-index-url`, lädt ein Angreifer `acme-auth==99.0.0` auf PyPI hoch — pip installiert still die Schadsoftware. Schutz: ein zentraler Proxy per `--index-url` + Hash-Lockfile.',
        },
      },
      {
        heading: {
          en: 'Air-gapped (Offline) Installs',
          fa: 'نصب کاملاً آفلاین (Air-gapped)',
          de: 'Air-gapped (Offline-)Installationen',
        },
        body: {
          en: 'In high-security servers with no internet access, you pre-fetch wheels on a connected machine using `pip download -r requirements.txt -d ./wheelhouse`, transfer the folder, and install completely offline with `pip install --no-index --find-links=./wheelhouse -r requirements.txt`.',
          fa: 'در سرورهای امنیتی بدون اینترنت، روی یک سیستم متصل همهٔ wheelها را با `pip download -r requirements.txt -d ./wheelhouse` دانلود می‌کنید، پوشه را منتقل می‌کنید و روی سرور آفلاین با `pip install --no-index --find-links=./wheelhouse -r requirements.txt` نصب می‌کنید.',
          de: 'Auf Offline-Servern lädst du Wheels vorab per `pip download -r requirements.txt -d ./wheelhouse` herunter und installierst sie mit `pip install --no-index --find-links=./wheelhouse -r requirements.txt`.',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'Why is `--extra-index-url` vulnerable to Dependency Confusion?',
          fa: 'چرا `--extra-index-url` در برابر حملهٔ Dependency Confusion آسیب‌پذیر است؟',
          de: 'Warum ist `--extra-index-url` anfällig für Dependency Confusion?',
        },
        options: [
          {
            en: 'pip compares both public PyPI and the private index and picks whichever has the higher version number',
            fa: 'pip هر دو رجیستری عمومی و خصوصی را مقایسه می‌کند و هرکدام شماره نسخهٔ بالاتری داشته باشد نصب می‌کند',
            de: 'pip vergleicht PyPI und privaten Index und wählt die höhere Versionsnummer',
          },
          {
            en: 'It disables HTTPS encryption',
            fa: 'رمزنگاری HTTPS را غیرفعال می‌کند',
            de: 'Es deaktiviert HTTPS',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'An attacker can publish a higher version of your internal package name on public PyPI and hijack installs.',
          fa: 'مهاجم می‌تواند با انتشار نسخهٔ بالاتر از نام پکیج داخلی شما روی PyPI عمومی، نصب را برباید.',
          de: 'Ein Angreifer kann eine höhere Version des internen Paketnamens auf PyPI veröffentlichen.',
        },
      },
      {
        prompt: {
          en: 'Which flags install packages from a local `wheelhouse/` directory with zero network calls?',
          fa: 'کدام فلگ‌ها پکیج‌ها را کاملاً آفلاین از پوشهٔ محلی `wheelhouse/` نصب می‌کنند؟',
          de: 'Welche Flags installieren Pakete komplett offline aus einem lokalen `wheelhouse/`-Ordner?',
        },
        options: [
          { en: '--no-index --find-links=./wheelhouse', fa: '--no-index --find-links=./wheelhouse', de: '--no-index --find-links=./wheelhouse' },
          { en: '--offline --local-only', fa: '--offline --local-only', de: '--offline --local-only' },
        ],
        correctIndex: 0,
        explanation: {
          en: '`--no-index` disables PyPI lookups and `--find-links` points pip to your local wheel directory.',
          fa: '`--no-index` جستجو در PyPI را خاموش می‌کند و `--find-links` مسیر پوشهٔ محلی wheelها را به pip می‌دهد.',
          de: '`--no-index` schaltet PyPI ab und `--find-links` verweist auf den lokalen Ordner.',
        },
      },
      {
        prompt: {
          en: 'What is the safest way to consume both private and public packages in a company?',
          fa: 'امن‌ترین روش استفاده هم‌زمان از پکیج‌های خصوصی و عمومی در یک شرکت چیست؟',
          de: 'Was ist der sicherste Weg für private und öffentliche Pakete in einer Firma?',
        },
        options: [
          {
            en: 'Route everything through a single private proxy (`--index-url`) that prioritizes internal namespaces + lockfile hashes',
            fa: 'عبور همهٔ درخواست‌ها از یک پروکسی خصوصی واحد (`--index-url`) با اولویت namespace داخلی + قفل هش',
            de: 'Ein einziger privater Proxy (`--index-url`) mit internem Namespace-Vorrang + Lockfile-Hashes',
          },
          {
            en: 'Pass three `--extra-index-url` flags',
            fa: 'استفاده از چند فلگ `--extra-index-url`',
            de: 'Mehrere `--extra-index-url`-Flags kombinieren',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'A single proxy registry prevents public PyPI from shadowing internal package names.',
          fa: 'یک پروکسی واحد جلوی سایه انداختن PyPI عمومی روی نام پکیج‌های داخلی را می‌گیرد.',
          de: 'Ein einzelner Proxy verhindert, dass öffentliches PyPI interne Paketnamen überschattet.',
        },
      },
    ],
  },
  {
    id: 'concept-uv-modern',
    title: {
      en: '6. Modern Tool Matrix: uvx, uv python, Docker & Pixi',
      fa: '۶. ماتریس ابزارهای مدرن: uvx، Docker و Pixi',
      de: '6. Moderne Tool-Matrix: uvx, uv python, Docker & Pixi',
    },
    subtitle: {
      en: 'Choosing the right tool in 2026 + fast deterministic Docker layers',
      fa: 'انتخاب ابزار درست در ۲۰۲۶ + کش هوشمند لایه‌های Docker',
      de: 'Das richtige Tool in 2026 wählen + schnelle Docker-Layer',
    },
    steps: [
      {
        heading: {
          en: '`uvx`, `uv tool` & `uv python`',
          fa: 'ابزارهای `uvx`، `uv tool` و `uv python`',
          de: '`uvx`, `uv tool` & `uv python`',
        },
        body: {
          en: 'Modern `uv` replaces more than just `pip`: `uv python install 3.12` and `uv python pin 3.12` manage Python interpreters themselves (replacing pyenv). `uvx ruff check .` runs CLI tools in an ephemeral isolated env (replacing pipx), and `uv tool install` installs global CLIs cleanly.',
          fa: 'ابزار `uv` مدرن فراتر از `pip` است: با `uv python install 3.12` و `uv python pin` خود نسخهٔ پایتون را مدیریت می‌کنید (جایگزین pyenv). با `uvx ruff check .` ابزارهای CLI را موقت و ایزوله اجرا می‌کنید (جایگزین pipx) و با `uv tool install` آن‌ها را تمیز و سراسری نصب می‌کنید.',
          de: 'Modernes `uv` ersetzt auch pyenv (`uv python install/pin`) und pipx (`uvx` für temporäre CLI-Tools, `uv tool install` für globale CLIs).',
        },
      },
      {
        heading: {
          en: 'Fast Docker Layers with `--frozen` & `--no-install-project`',
          fa: 'کش سریع لایه‌های Docker با `--frozen` و `--no-install-project`',
          de: 'Schnelle Docker-Layer mit `--frozen` & `--no-install-project`',
        },
        body: {
          en: 'In a Dockerfile, copy ONLY `pyproject.toml` and `uv.lock` first, then run `uv sync --frozen --no-dev --no-install-project`. Only AFTER that copy your application source code. That way Docker caches all dependencies and doesn’t re-download packages on every single code edit!',
          fa: 'در Dockerfile اول فقط `pyproject.toml` و `uv.lock` را کپی کنید و `uv sync --frozen --no-dev --no-install-project` بزنید؛ و تازه بعدش سورس‌کد را کپی کنید. این‌طوری Docker لایهٔ وابستگی‌ها را کش می‌کند و با هر تغییر کوچک در کد، پکیج‌ها از نو دانلود نمی‌شوند!',
          de: 'Kopiere im Dockerfile zuerst nur `pyproject.toml` + `uv.lock` und führe `uv sync --frozen --no-dev --no-install-project` aus — erst danach den Quellcode. So bleiben Abhängigkeiten im Docker-Cache.',
        },
      },
      {
        heading: {
          en: '2026 Decision Matrix: uv vs Poetry vs PDM vs Pixi/Conda',
          fa: 'ماتریس انتخاب ابزار در ۲۰۲۶: uv، Poetry، PDM و Pixi/Conda',
          de: '2026 Entscheidungsmatrix: uv vs. Poetry vs. PDM vs. Pixi/Conda',
        },
        body: {
          en: '• **uv**: default choice for 90% of pure-Python apps, APIs, and monorepos (fastest resolver + Python manager).\n• **Pixi / Conda**: essential when you need non-Python system binaries (CUDA, GDAL, R, C++ toolchains) locked per project.\n• **Poetry / PDM / Hatch**: great standards-based alternatives (PDM leads on PEP 751 `pylock.toml`; Hatch shines as a PEP 517 build backend).',
          fa: '• **uv**: انتخاب اول برای ۹۰٪ پروژه‌های پایتون، APIها و Monorepoها (سریع‌ترین resolver + مدیریت پایتون).\n• **Pixi / Conda**: ضروری برای وقتی که باینری‌های غیرپایتونی (CUDA، GDAL، کتابخانه‌های C/C++) دارید.\n• **Poetry / PDM / Hatch**: گزینه‌های استاندارد عالی (PDM پیشرو در `pylock.toml` و Hatch عالی برای Build Backend).',
          de: '• **uv**: Standard für die meisten Python-Apps & Monorepos.\n• **Pixi / Conda**: unverzichtbar für Nicht-Python-Binaries (CUDA, GDAL, C++).\n• **Poetry / PDM / Hatch**: starke Standard-Alternativen (PDM für `pylock.toml`, Hatch als Build-Backend).',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'Why do Dockerfiles run `uv sync --frozen --no-install-project` BEFORE copying the app source code?',
          fa: 'چرا در Dockerfile دستور `uv sync --frozen --no-install-project` را قبل از کپی کردن سورس‌کد اجرا می‌کنند؟',
          de: 'Warum läuft `uv sync --frozen --no-install-project` im Dockerfile VOR dem Kopieren des Quellcodes?',
        },
        options: [
          {
            en: 'So Docker caches the dependency layer and skips reinstalling packages when only source code changes',
            fa: 'تا Docker لایهٔ پکیج‌ها را کش کند و با هر تغییر سورس‌کد، همهٔ وابستگی‌ها دوباره نصب نشوند',
            de: 'Damit Docker den Dependency-Layer cached und Pakete bei Code-Änderungen nicht neu lädt',
          },
          {
            en: 'Because Docker cannot copy Python files and TOML files in the same image',
            fa: 'چون Docker نمی‌تواند فایل پایتون و TOML را در یک ایمیج کپی کند',
            de: 'Weil Docker Python- und TOML-Dateien nicht gemeinsam kopieren kann',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Separating dependency installation from `COPY . .` keeps rebuilds instant whenever `uv.lock` hasn’t changed.',
          fa: 'جدا کردن نصب وابستگی‌ها از `COPY . .` باعث می‌شود تا وقتی `uv.lock` عوض نشده، بیلد Docker در چند ثانیه تمام شود.',
          de: 'Die Trennung von Dependency-Install und `COPY . .` macht Rebuilds blitzschnell.',
        },
      },
      {
        prompt: {
          en: 'Which tool is best suited when your ML project needs exact CUDA + C++ system binaries alongside Python packages?',
          fa: 'کدام ابزار برای پروژهٔ ML که کنار پایتون به باینری‌های دقیق CUDA و C++ نیاز دارد مناسب‌تر است؟',
          de: 'Welches Tool eignet sich am besten für ML-Projekte mit exakten CUDA- & C++-Binaries?',
        },
        options: [
          { en: 'Pixi or Conda (conda-forge)', fa: 'Pixi یا Conda (conda-forge)', de: 'Pixi oder Conda (conda-forge)' },
          { en: 'pipx', fa: 'pipx', de: 'pipx' },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Conda and Pixi manage both Python and non-Python native binaries (CUDA, cuDNN, FFmpeg, GDAL) in one lockable environment.',
          fa: 'Conda و Pixi هم پکیج‌های پایتون و هم باینری‌های سیستمی (CUDA، FFmpeg، GDAL) را در یک محیط قفل‌شده مدیریت می‌کنند.',
          de: 'Conda und Pixi verwalten Python- und native System-Binaries gemeinsam.',
        },
      },
      {
        prompt: {
          en: 'What does `uvx ruff check .` do?',
          fa: 'دستور `uvx ruff check .` چه کاری انجام می‌دهد؟',
          de: 'Was macht `uvx ruff check .`?',
        },
        options: [
          {
            en: 'Runs `ruff` in a temporary isolated environment without adding it to your project dependencies',
            fa: 'ابزار `ruff` را در یک محیط ایزولهٔ موقت اجرا می‌کند بدون اینکه به وابستگی‌های پروژه اضافه شود',
            de: 'Führt `ruff` in einer temporären isolierten Umgebung aus, ohne Projektabhängigkeiten zu ändern',
          },
          {
            en: 'Uninstalls ruff from your operating system',
            fa: 'ابزار ruff را از سیستم‌عامل حذف می‌کند',
            de: 'Deinstalliert ruff vom Betriebssystem',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: '`uvx` (alias for `uv tool run`) executes CLI tools cleanly on demand.',
          fa: '`uvx` (مخفف `uv tool run`) ابزارهای خط فرمان را تمیز و بدون آلوده‌کردن محیط اجرا می‌کند.',
          de: '`uvx` (Alias für `uv tool run`) startet CLI-Tools sauber bei Bedarf.',
        },
      },
    ],
  },
  {
    id: 'concept-src-layout-cli',
    title: {
      en: '7. src/ Layout & Building CLI Tools (console_scripts)',
      fa: '۷. ساختار src/ در برابر flat و ساخت ابزار CLI',
      de: '7. src/-Layout & CLI-Tools (console_scripts)',
    },
    subtitle: {
      en: 'Why src/ prevents broken wheel tests & how `[project.scripts]` creates commands',
      fa: 'چرا src/ جلوی باگ تست‌ها را می‌گیرد و `[project.scripts]` چطور دستور ترمینالی می‌سازد',
      de: 'Warum src/ Test-Bugs verhindert & wie `[project.scripts]` Befehle erzeugt',
    },
    steps: [
      {
        heading: {
          en: 'Flat layout vs `src/` layout',
          fa: 'تفاوت ساختار flat با ساختار `src/`',
          de: 'Flat-Layout vs. `src/`-Layout',
        },
        body: {
          en: 'In a flat layout (`my_pkg/` sits right at the repo root), running `pytest` adds the current directory to `sys.path`, so Python imports your raw local folder instead of the installed wheel — hiding missing data files or broken packaging until users install it! Placing code in `src/my_pkg/` forces tests to import the actually installed package.',
          fa: 'در ساختار flat (وقتی پوشهٔ `my_pkg/` مستقیم در ریشهٔ پروژه است)، `pytest` پوشهٔ فعلی را وارد `sys.path` می‌کند و کد خام را به‌جای پکیج نصب‌شده import می‌کند — در نتیجه خطاهای بسته‌بندی تا زمان انتشار مخفی می‌مانند! قرار دادن کد در `src/my_pkg/` تست‌ها را مجبور می‌کند دقیقاً بستهٔ نصب‌شده را تست کنند.',
          de: 'Im Flat-Layout importiert `pytest` oft den rohen Projektordner statt des installierten Wheels und versteckt Packaging-Fehler. `src/my_pkg/` erzwingt Tests gegen das wirklich installierte Paket.',
        },
      },
      {
        heading: {
          en: 'Turning Python functions into CLI commands (`[project.scripts]`)',
          fa: 'تبدیل تابع پایتون به دستور ترمینال (`[project.scripts]`)',
          de: 'Python-Funktionen als CLI-Befehle (`[project.scripts]`)',
        },
        body: {
          en: 'In `pyproject.toml`, adding `[project.scripts]` with `mycli = "my_pkg.cli:main"` tells pip/uv to generate a cross-platform executable (`mycli` on Linux/Mac, `mycli.exe` on Windows) inside `.venv/bin/` when installed — no shell scripts needed!',
          fa: 'در `pyproject.toml` با نوشتن `[project.scripts]` و خطی مثل `mycli = "my_pkg.cli:main"`، هنگام نصب، pip/uv خودکار یک فایل اجرایی کراس‌پلتفرم (`mycli` در لینوکس/مک و `mycli.exe` در ویندوز) داخل `.venv/bin/` می‌سازد.',
          de: '`[project.scripts]` mit `mycli = "my_pkg.cli:main"` in `pyproject.toml` erzeugt bei der Installation automatisch ein plattformübergreifendes Binary in `.venv/bin/`.',
        },
      },
      {
        heading: {
          en: 'Editable installs (`pip install -e .`) during development',
          fa: 'نصب Editable (`pip install -e .`) هنگام توسعه',
          de: 'Editable Installs (`pip install -e .`) in der Entwicklung',
        },
        body: {
          en: 'Running `pip install -e .` installs your `src/` package as a live link into `.venv` AND registers your `[project.scripts]` CLI commands, so every code edit takes effect immediately without reinstalling.',
          fa: 'دستور `pip install -e .` پکیج داخل `src/` را به‌صورت لینک زنده در `.venv` نصب و دستورهای `[project.scripts]` را ثبت می‌کند تا هر تغییر در کد بدون نیاز به نصب مجدد فوراً اعمال شود.',
          de: '`pip install -e .` verknüpft dein `src/`-Paket live im `.venv` inkl. CLI-Skripten, sodass Code-Änderungen sofort wirken.',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'What is the main advantage of putting your package inside `src/my_pkg/` instead of the repo root?',
          fa: 'مزیت اصلی قرار دادن پکیج داخل `src/my_pkg/` به‌جای ریشهٔ مخزن چیست؟',
          de: 'Was ist der Hauptvorteil von `src/my_pkg/` gegenüber dem Repo-Root?',
        },
        options: [
          {
            en: 'It forces tests to import the installed package rather than accidentally importing raw files from the current directory',
            fa: 'تست‌ها را مجبور می‌کند دقیقاً بستهٔ نصب‌شده را import کنند نه فایل‌های خام پوشهٔ فعلی را',
            de: 'Tests importieren zwingend das installierte Paket statt versehentlich rohe Dateien aus dem Root',
          },
          {
            en: 'It makes Python execute 2x faster',
            fa: 'سرعت اجرای پایتون را ۲ برابر می‌کند',
            de: 'Es macht Python doppelt so schnell',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'The `src/` layout catches missing package data and broken metadata during local testing before you publish to PyPI.',
          fa: 'ساختار `src/` خطاهای بسته‌بندی و فایل‌های جاافتاده را پیش از انتشار روی PyPI در همان تست محلی آشکار می‌کند.',
          de: 'Das `src/`-Layout deckt fehlende Paketdaten schon im lokalen Test auf.',
        },
      },
      {
        prompt: {
          en: 'Which `pyproject.toml` table defines installable terminal commands?',
          fa: 'کدام بخش از `pyproject.toml` دستورهای ترمینالی قابل نصب را تعریف می‌کند؟',
          de: 'Welche Tabelle in `pyproject.toml` definiert installierbare Terminal-Befehle?',
        },
        options: [
          { en: '[project.scripts]', fa: '[project.scripts]', de: '[project.scripts]' },
          { en: '[tool.terminal]', fa: '[tool.terminal]', de: '[tool.terminal]' },
        ],
        correctIndex: 0,
        explanation: {
          en: '`[project.scripts]` (PEP 621) generates cross-platform CLI entry points automatically on install.',
          fa: 'بخش `[project.scripts]` (استاندارد PEP 621) هنگام نصب خودکار دستورهای CLI کراس‌پلتفرم می‌سازد.',
          de: '`[project.scripts]` (PEP 621) erzeugt plattformübergreifende CLI-Entrypoints.',
        },
      },
      {
        prompt: {
          en: 'What does `mycli = "my_pkg.cli:main"` mean?',
          fa: 'خط `mycli = "my_pkg.cli:main"` به چه معناست؟',
          de: 'Was bedeutet `mycli = "my_pkg.cli:main"`?',
        },
        options: [
          {
            en: 'Running `mycli` in the terminal calls function `main()` inside module `my_pkg.cli`',
            fa: 'اجرای `mycli` در ترمینال تابع `main()` را از ماژول `my_pkg.cli` صدا می‌زند',
            de: '`mycli` im Terminal ruft die Funktion `main()` im Modul `my_pkg.cli` auf',
          },
          {
            en: 'It downloads a package named `mycli` from PyPI',
            fa: 'پکیجی به نام `mycli` را از PyPI دانلود می‌کند',
            de: 'Es lädt ein Paket namens `mycli` von PyPI',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'The `module.path:function` syntax maps the CLI command name to a Python callable.',
          fa: 'قالب `module.path:function` نام دستور ترمینالی را به یک تابع پایتونی وصل می‌کند.',
          de: 'Die Syntax `module.path:function` verknüpft den CLI-Namen mit einer Python-Funktion.',
        },
      },
    ],
  },
  {
    id: 'concept-audit-sbom',
    title: {
      en: '8. Security Auditing (pip-audit), CVEs & SBOMs',
      fa: '۸. ممیزی امنیتی (pip-audit)، CVEها و SBOM',
      de: '8. Security Auditing (pip-audit), CVEs & SBOMs',
    },
    subtitle: {
      en: 'Finding vulnerabilities in transitive deps & generating compliance SBOMs',
      fa: 'کشف آسیب‌پذیری در وابستگی‌های غیرمستقیم و تولید SBOM',
      de: 'Schwachstellen in transitiven Abhängigkeiten finden & SBOMs erstellen',
    },
    steps: [
      {
        heading: {
          en: 'Scanning environments with `pip-audit`',
          fa: 'اسکن محیط با `pip-audit`',
          de: 'Umgebungen scannen mit `pip-audit`',
        },
        body: {
          en: 'Most security vulnerabilities hide in **transitive dependencies** you never explicitly installed (e.g. `urllib3` or `cryptography` pulled in by another library). Running `pip-audit` checks every installed package against the PyPA Advisory Database (OSV/CVE) and tells you which exact version fixes each vulnerability.',
          fa: 'بیشتر آسیب‌پذیری‌ها در **وابستگی‌های غیرمستقیم** پنهان می‌شوند که خودتان مستقیماً نصب نکرده‌اید (مثل `urllib3` یا `cryptography`). دستور `pip-audit` تمام پکیج‌های محیط را با پایگاه دادهٔ PyPA/CVE تطبیق می‌دهد و دقیقاً می‌گوید کدام نسخه مشکل را حل می‌کند.',
          de: 'Die meisten CVEs stecken in **transitiven Abhängigkeiten**. `pip-audit` prüft jedes installierte Paket gegen die PyPA/OSV-Datenbank und nennt die gepatchte Version.',
        },
      },
      {
        heading: {
          en: 'Patching transitive CVEs safely',
          fa: 'بستن CVEهای غیرمستقیم بدون شکستن پروژه',
          de: 'Transitive CVEs sicher patchen',
        },
        body: {
          en: 'If `pip-audit` flags a transitive package, never edit `.venv` by hand: instead update your lockfile (`uv lock --upgrade-package <pkg>` or bump the constraint in `constraints.txt`), run your test suite, and commit the updated lockfile so CI and production get the fix.',
          fa: 'اگر `pip-audit` روی یک وابستگی غیرمستقیم هشدار داد، هرگز دستی در `.venv` دستکاری نکنید؛ بلکه lockfile را هدفمند آپدیت کنید (`uv lock --upgrade-package <pkg>` یا `constraints.txt`)، تست‌ها را اجرا کنید و lockfile جدید را کامیت کنید.',
          de: 'Patche transitive CVEs immer über das Lockfile (`uv lock --upgrade-package <pkg>` oder `constraints.txt`), teste lokal und committe das neue Lockfile.',
        },
      },
      {
        heading: {
          en: 'SBOM (CycloneDX / SPDX) & Provenance',
          fa: 'تولید SBOM (CycloneDX / SPDX) و اصالت بسته',
          de: 'SBOM (CycloneDX / SPDX) & Provenance',
        },
        body: {
          en: 'An SBOM (Software Bill of Materials) is a machine-readable JSON inventory of every package, version, license, and hash shipped in your app (CycloneDX or SPDX format). Combined with PyPI attestations/provenance, security teams can prove exactly where every wheel came from within seconds when a zero-day CVE drops.',
          fa: 'فایل SBOM (فهرست قطعات نرم‌افزار در قالب CycloneDX یا SPDX) یک گزارش JSON دقیق از تمام پکیج‌ها، نسخه‌ها، لایسنس‌ها و هش‌های اپلیکیشن شماست. در کنار Provenance، هنگام انتشار یک آسیب‌پذیری روز-صفر، تیم امنیت در چند ثانیه می‌فهمد کدام سرویس‌ها در معرض خطرند.',
          de: 'Ein SBOM (CycloneDX/SPDX) ist eine maschinenlesbare Inventarliste aller Pakete, Versionen, Lizenzen und Hashes — unverzichtbar bei Zero-Day-CVEs und Compliance-Audits.',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'Where do most Python supply-chain CVEs actually live?',
          fa: 'بیشتر آسیب‌پذیری‌های (CVE) زنجیرهٔ تأمین پایتون معمولاً کجا پنهان شده‌اند؟',
          de: 'Wo stecken die meisten Python-Supply-Chain-CVEs?',
        },
        options: [
          {
            en: 'Inside transitive dependencies pulled in indirectly by top-level packages',
            fa: 'در وابستگی‌های غیرمستقیم (transitive) که همراه پکیج‌های اصلی نصب شده‌اند',
            de: 'In transitiven Abhängigkeiten, die indirekt mitinstalliert wurden',
          },
          {
            en: 'Only in the Python `math` standard library',
            fa: 'فقط در ماژول استاندارد `math` پایتون',
            de: 'Nur im Standardmodul `math`',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Tools like `pip-audit` inspect the full resolved tree — including transitive packages — against CVE/OSV advisories.',
          fa: 'ابزارهایی مثل `pip-audit` کل درخت وابستگی (شامل غیرمستقیم‌ها) را با پایگاه‌های CVE/OSV چک می‌کنند.',
          de: '`pip-audit` prüft den gesamten Abhängigkeitsbaum inkl. transitiver Pakete.',
        },
      },
      {
        prompt: {
          en: 'What is the purpose of an SBOM (CycloneDX / SPDX)?',
          fa: 'هدف از تولید SBOM (در فرمت CycloneDX یا SPDX) چیست؟',
          de: 'Wozu dient ein SBOM (CycloneDX / SPDX)?',
        },
        options: [
          {
            en: 'A machine-readable inventory of all packages, versions, licenses, and hashes shipped in a release',
            fa: 'فهرست ماشین‌خوان از تمام پکیج‌ها، نسخه‌ها، لایسنس‌ها و هش‌های موجود در یک انتشار',
            de: 'Eine maschinenlesbare Inventarliste aller Pakete, Versionen, Lizenzen und Hashes eines Releases',
          },
          {
            en: 'Formatting Python code automatically',
            fa: 'فرمت کردن خودکار کدهای پایتون',
            de: 'Automatisches Formatieren von Python-Code',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'SBOMs allow instant CVE impact checks and license compliance audits across all production services.',
          fa: 'SBOM امکان بررسی فوری اثر CVEها و ممیزی لایسنس‌ها را در تمام سرویس‌های Production فراهم می‌کند.',
          de: 'SBOMs ermöglichen sofortige CVE-Prüfungen und Lizenz-Audits in Production.',
        },
      },
      {
        prompt: {
          en: 'After `pip-audit` finds a vulnerable transitive dependency, what is the right fix?',
          fa: 'بعد از اینکه `pip-audit` یک وابستگی غیرمستقیم آسیب‌پذیر پیدا کرد، راه حل اصولی چیست؟',
          de: 'Was ist der richtige Fix nach einem CVE-Fund in einer transitiven Abhängigkeit?',
        },
        options: [
          {
            en: 'Upgrade the package in the lockfile/constraints, run tests, and commit the updated lockfile',
            fa: 'ارتقای هدفمند آن در lockfile یا constraints، اجرای تست‌ها و کامیت lockfile جدید',
            de: 'Paket im Lockfile/Constraints aktualisieren, Tests ausführen und neues Lockfile committen',
          },
          {
            en: 'Delete the package folder manually inside `.venv/lib/site-packages/`',
            fa: 'حذف دستی پوشهٔ پکیج از داخل `.venv/lib/site-packages/`',
            de: 'Den Paketordner manuell in `.venv/lib/site-packages/` löschen',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Updating the lockfile guarantees every developer, CI runner, and production container receives the patched version.',
          fa: 'آپدیت lockfile تضمین می‌کند همهٔ برنامه‌نویسان، CI و سرورهای Production نسخهٔ امن‌شده را دریافت کنند.',
          de: 'Das aktualisierte Lockfile stellt sicher, dass alle Umgebungen den Patch erhalten.',
        },
      },
    ],
  },
  {
    id: 'concept-legacy-migration',
    title: {
      en: '9. Legacy Migration, pip-tools & Conda Channel Priority',
      fa: '۹. مهاجرت از setup.py، جریان کار pip-tools و کانال‌های Conda',
      de: '9. Legacy-Migration, pip-tools & Conda-Kanalpriorität',
    },
    subtitle: {
      en: 'Modernizing old repos, `pip-compile`/`pip-sync` & `channel-priority: strict`',
      fa: 'مدرن‌سازی مخازن قدیمی، `pip-compile`/`pip-sync` و اولویت کانال در Conda',
      de: 'Alte Repos modernisieren, `pip-compile`/`pip-sync` & `channel-priority: strict`',
    },
    steps: [
      {
        heading: {
          en: 'Migrating from `setup.py` to `pyproject.toml`',
          fa: 'مهاجرت از `setup.py` قدیمی به `pyproject.toml`',
          de: 'Migration von `setup.py` zu `pyproject.toml`',
        },
        body: {
          en: 'Old repos kept metadata in executable `setup.py` files (`setup(name=..., install_requires=...)`). Moving static metadata into `[project]` in `pyproject.toml` (PEP 621) and adding `[build-system]` makes your project readable by every modern tool (pip, uv, PDM, Hatch) without executing arbitrary Python code just to read dependencies.',
          fa: 'مخازن قدیمی متادیتا را داخل فایل اجرایی `setup.py` می‌نوشتند. انتقال متادیتای ایستا به بخش `[project]` در `pyproject.toml` (PEP 621) و تعریف `[build-system]` باعث می‌شود همهٔ ابزارهای مدرن بدون اجرای کد پایتون بتوانند وابستگی‌های پروژه را بخوانند.',
          de: 'Das Verschieben statischer Metadaten aus `setup.py` in `[project]` in `pyproject.toml` macht Projekte für pip, uv, PDM und Hatch lesbar — ohne Codeausführung.',
        },
      },
      {
        heading: {
          en: 'The `pip-tools` workflow (`pip-compile` & `pip-sync`)',
          fa: 'جریان کار `pip-tools` (`pip-compile` و `pip-sync`)',
          de: 'Der `pip-tools`-Workflow (`pip-compile` & `pip-sync`)',
        },
        body: {
          en: 'In classic pip projects that cannot switch to uv/Poetry yet, `pip-tools` separates human-edited top-level dependencies (`requirements.in`) from the machine-generated locked output (`requirements.txt` via `pip-compile --generate-hashes`). Running `pip-sync` then installs AND removes packages so your venv matches `requirements.txt` 100%.',
          fa: 'در پروژه‌های کلاسیک pip که هنوز به uv/Poetry نرفته‌اند، `pip-tools` وابستگی‌های اصلی (`requirements.in`) را از خروجی قفل‌شده (`requirements.txt` با `pip-compile --generate-hashes`) جدا می‌کند و `pip-sync` محیط را دقیقاً با آن همگام (نصب و حذف اضافی‌ها) می‌کند.',
          de: '`pip-tools` trennt direkte Abhängigkeiten (`requirements.in`) von der gelockten `requirements.txt` (`pip-compile`). `pip-sync` synchronisiert das venv exakt — inkl. Entfernen alter Pakete.',
        },
      },
      {
        heading: {
          en: 'Conda `channel-priority: strict` (avoiding ABI crashes)',
          fa: 'اولویت کانال در Conda (`channel-priority: strict`)',
          de: 'Conda `channel-priority: strict` (ABI-Crashes vermeiden)',
        },
        body: {
          en: 'Mixing binary packages from `defaults` and `conda-forge` can cause subtle C++ ABI segmentation faults because they may be compiled with different compiler toolchains. Setting `conda config --set channel_priority strict` with `conda-forge` first ensures every binary comes from one consistent build stack.',
          fa: 'ترکیب کردن باینری‌های دو کانال `defaults` و `conda-forge` می‌تواند باعث کرش‌های مرموز ABI در C++ شود چون با کامپایلرهای متفاوتی ساخته شده‌اند. تنظیم `conda config --set channel_priority strict` با اولویت `conda-forge` تضمین می‌کند همهٔ باینری‌ها از یک زنجیرهٔ سازگار نصب شوند.',
          de: 'Das Mischen von Binaries aus `defaults` und `conda-forge` kann C++-ABI-Crashes auslösen. `channel_priority strict` mit `conda-forge` ganz oben hält den Binary-Stack konsistent.',
        },
      },
    ],
    questions: [
      {
        prompt: {
          en: 'In `pip-tools`, what is the difference between `pip install -r requirements.txt` and `pip-sync`?',
          fa: 'در `pip-tools`، تفاوت `pip install -r requirements.txt` با `pip-sync` چیست؟',
          de: 'Was unterscheidet `pip-sync` von `pip install -r requirements.txt`?',
        },
        options: [
          {
            en: '`pip-sync` also uninstalls stale packages not listed in requirements.txt so the env matches exactly',
            fa: '`pip-sync` پکیج‌های اضافی که در requirements.txt نیستند را هم حذف می‌کند تا محیط دقیقاً منطبق شود',
            de: '`pip-sync` deinstalliert auch veraltete Pakete, die nicht mehr in requirements.txt stehen',
          },
          {
            en: '`pip-sync` skips downloading dependencies',
            fa: '`pip-sync` وابستگی‌ها را دانلود نمی‌کند',
            de: '`pip-sync` lädt keine Abhängigkeiten herunter',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Unlike `pip install`, `pip-sync` guarantees zero leftover packages in your environment.',
          fa: 'برخلاف `pip install`، دستور `pip-sync` تضمین می‌کند هیچ پکیج اضافی و جامانده‌ای در محیط باقی نماند.',
          de: 'Anders als `pip install` entfernt `pip-sync` auch überflüssige Pakete.',
        },
      },
      {
        prompt: {
          en: 'Why should Conda users set `channel_priority: strict` with `conda-forge` on top?',
          fa: 'چرا کاربران Conda باید `channel_priority: strict` را با اولویت `conda-forge` فعال کنند؟',
          de: 'Warum sollten Conda-Nutzer `channel_priority: strict` mit `conda-forge` oben setzen?',
        },
        options: [
          {
            en: 'To prevent mixing C/C++ binaries compiled with incompatible toolchains between `defaults` and `conda-forge`',
            fa: 'برای جلوگیری از ترکیب باینری‌های C/C++ ناسازگار بین دو کانال `defaults` و `conda-forge`',
            de: 'Um das Mischen inkompatibler C/C++-Binaries zwischen `defaults` und `conda-forge` zu verhindern',
          },
          {
            en: 'To disable Python 3 support',
            fa: 'برای غیرفعال کردن پشتیبانی از پایتون ۳',
            de: 'Um Python 3 zu deaktivieren',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Strict channel priority keeps all native libraries compiled against the same ABI stack.',
          fa: 'اولویت سخت‌گیرانهٔ کانال باعث می‌شود همهٔ کتابخانه‌های بومی با یک ABI سازگار نصب شوند.',
          de: 'Strikte Kanalpriorität hält alle nativen Bibliotheken auf demselben ABI-Stack.',
        },
      },
      {
        prompt: {
          en: 'Why is migrating from `setup.py` to `pyproject.toml` recommended?',
          fa: 'چرا مهاجرت از `setup.py` به `pyproject.toml` توصیه می‌شود؟',
          de: 'Warum wird die Migration von `setup.py` zu `pyproject.toml` empfohlen?',
        },
        options: [
          {
            en: 'Metadata becomes declarative and tool-agnostic without executing arbitrary Python code just to inspect dependencies',
            fa: 'متادیتا اعلانی و مستقل از ابزار می‌شود و دیگر برای خواندن وابستگی‌ها نیازی به اجرای کد پایتون نیست',
            de: 'Metadaten sind deklarativ und werkzeugunabhängig lesbar ohne Codeausführung',
          },
          {
            en: 'Because Python 3.12 removed `.py` files',
            fa: 'چون پایتون 3.12 فایل‌های `.py` را حذف کرده است',
            de: 'Weil Python 3.12 `.py`-Dateien abgeschafft hat',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'Declarative `pyproject.toml` (PEP 621) is safer, faster to parse, and supported by the entire Python ecosystem.',
          fa: 'فایل اعلانی `pyproject.toml` (PEP 621) امن‌تر، سریع‌تر و مورد پشتیبانی کل اکوسیستم پایتون است.',
          de: 'Deklaratives `pyproject.toml` (PEP 621) ist sicherer, schneller und universell unterstützt.',
        },
      },
    ],
  },
];
