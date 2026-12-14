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
];
