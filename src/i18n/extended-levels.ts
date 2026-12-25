/**
 * Trilingual (en / fa / de) localization for the Extended Level Pack.
 */

export type ExtendedLocale = 'en' | 'fa' | 'de';

export interface LocalizedLevelCopy {
  name: string;
  instructions: string;
  hint: string;
}

export const EXTENDED_LEVEL_I18N: Readonly<
  Record<ExtendedLocale, Readonly<Record<string, LocalizedLevelCopy>>>
> = {
  en: {
    'build-01': {
      name: 'Build & verify sdist + wheel',
      instructions:
        'Build both a source distribution (sdist) and a pure-Python wheel from pyproject.toml using `uv build`, then validate the distribution metadata with `twine check`.',
      hint: 'Run `uv build` first, then `twine check`.',
    },
    'build-02': {
      name: 'Trusted Publishing to TestPyPI',
      instructions:
        'Build your package and publish it to TestPyPI using OIDC Trusted Publishing (no long-lived API tokens).',
      hint: 'Use `uv publish --testpypi --oidc` after `uv build`.',
    },
    'publish-03': {
      name: 'Strict checks & OIDC trusted publishing',
      instructions:
        'Harden the release pipeline: run `twine check --strict` — strict mode turns README/license metadata warnings into hard failures, catching gaps that a loose `twine check` waves through — then wire zero-token releases with `publish init-oidc demo-pkg`, which generates a GitHub Actions workflow using PyPI Trusted Publishing (`permissions: id-token: write`, `environment: pypi`, `pypa/gh-action-pypi-publish@release/v1`) instead of stored API tokens.',
      hint: 'Run `twine check --strict`, then `publish init-oidc demo-pkg`.',
    },
    'wheel-01': {
      name: 'Why Alpine compiles NumPy from source',
      instructions:
        'Check whether `numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` is compatible with an Alpine Linux container (`--alpine`, musl libc).',
      hint: 'Run `wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine`.',
    },
    'wheel-02': {
      name: 'Deep wheel & ABI inspection',
      instructions:
        'Decode a binary wheel before shipping it: run `wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` for a PEP 425 breakdown — distribution/version, the `cp312` Python tag (CPython 3.12 only), the `cp312` ABI tag (exact C-API, not the stable `abi3` Limited API), the `manylinux_2_17_x86_64` platform tag (glibc >= 2.17), and the C-compiler fallback risk when no matching wheel exists and pip compiles the sdist.',
      hint: 'Run `wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl`.',
    },
    'pixi-01': {
      name: 'Hybrid conda-forge + PyPI with Pixi',
      instructions:
        'Initialize a Pixi manifest for `sci-lab` and add a PyPI dependency (`fastapi`) alongside conda-forge packages.',
      hint: 'Use `pixi init sci-lab` and `pixi add fastapi --pypi`.',
    },
    'pixi-02': {
      name: 'Pixi tasks & the unified lockfile',
      instructions:
        'Drive a Pixi project through its full workflow: define a task with `pixi task add test pytest -q` (written to `[tasks]` in pixi.toml), resolve conda-forge + PyPI together with `pixi lock` (one deterministic pixi.lock for both ecosystems), then execute the task inside the locked environment with `pixi run test`.',
      hint: 'Run `pixi task add test pytest -q`, then `pixi lock`, then `pixi run test`.',
    },
    'docker-01': {
      name: 'Production multi-stage uv Dockerfile',
      instructions:
        'Generate a hardened, layer-cached multi-stage Dockerfile for a `uv` project using `python:3.12-slim` and `uv sync --frozen --no-dev`.',
      hint: 'Run `docker init-uv`.',
    },
    'docker-02': {
      name: 'Docker layer-cache auditing',
      instructions:
        'See why naive Dockerfiles rebuild slowly: audit the naive pattern with `docker audit-cache --naive` — `COPY . .` before `uv sync` busts the dependency layer cache on every code edit — then compare with the cache-safe two-step pattern via `docker audit-cache --optimized` (copy pyproject.toml + uv.lock first, `--mount=type=cache` + `--no-install-project`, then copy the source).',
      hint: 'Run `docker audit-cache --naive`, then `docker audit-cache --optimized`.',
    },
    'ops-01': {
      name: 'Diagnose PEP 668 externally-managed-environment',
      instructions:
        'Debian/Ubuntu refuses `pip install` into system Python with `externally-managed-environment`. Diagnose the safe fix without using `--break-system-packages`.',
      hint: 'Run `diagnose externally-managed-environment`.',
    },
    'advise-01': {
      name: 'Choose the right tool for native C/CUDA stacks',
      instructions:
        'Ask the packaging tool advisor which modern manager fits a team that needs non-Python native libraries (C/CUDA/GDAL).',
      hint: 'Run `advise --native`.',
    },
    'sec-08': {
      name: 'Audit supply-chain policy & dependency confusion',
      instructions:
        'Run the supply-chain policy auditor on a suspicious install of `request` with `--extra-index-url` to catch both typosquatting and dependency-confusion risk.',
      hint: 'Run `audit-policy request --extra-index-url`.',
    },
    'offline-01': {
      name: 'Air-gapped offline install with wheelhouse',
      instructions:
        'Prepare an air-gapped deployment: download `requests` and its transitive wheels into `wheelhouse/` with `pip download -d wheelhouse requests`, then install strictly offline using `pip install --no-index --find-links wheelhouse requests`.',
      hint: 'Run `pip download -d wheelhouse requests`, then `pip install --no-index --find-links wheelhouse requests`.',
    },
    'piptools-01': {
      name: 'Lock & exact-sync with pip-tools',
      instructions:
        'Separate direct dependencies (`requirements.in`) from the pinned lockfile: run `pip-compile requirements.in --generate-hashes` to produce a hashed `requirements.txt`, then run `pip-sync requirements.txt` to sync and prune orphans.',
      hint: 'Run `pip-compile requirements.in --generate-hashes`, then `pip-sync requirements.txt`.',
    },
    'ws-01': {
      name: 'uv workspace: monorepo init + member sync',
      instructions:
        'Bootstrap a uv monorepo: initialize the `acme-mono` workspace with members `packages/core` and `services/api` via `uv workspace init acme-mono --members packages/core,services/api` (writes the root `[tool.uv.workspace]` TOML; all members share one `uv.lock`), then sync only the `services/api` member against that shared lockfile with `uv sync --package services/api`.',
      hint: 'Run `uv workspace init acme-mono --members packages/core,services/api`, then `uv sync --package services/api`.',
    },
    'pep735-01': {
      name: 'PEP 735 dependency groups with uv',
      instructions:
        'PEP 735 adds `[dependency-groups]` to pyproject.toml — dev-team tooling (lint/test) that never ships to users, kept separate from `[project.optional-dependencies]`. Add `ruff` to a new `lint` group with `uv add --group lint ruff`, then install the base project plus that group with `uv sync --group lint`.',
      hint: 'Run `uv add --group lint ruff`, then `uv sync --group lint`.',
    },
    'pep723-01': {
      name: 'PEP 723 inline script metadata',
      instructions:
        'PEP 723 stores a script\'s dependencies inside the .py file itself (`# /// script` block), so a single file carries its own environment. Add `httpx` to `report.py` with `uv add --script report.py httpx`, then run the script in an ephemeral, isolated environment with `uv run --script report.py`.',
      hint: 'Run `uv add --script report.py httpx`, then `uv run --script report.py`.',
    },
    'layout-01': {
      name: 'src/ layout & [project.scripts] entry points',
      instructions:
        'Choose the safe project layout and ship a console command: audit the `src/` layout with `layout check --src` — it keeps the package out of the import path during pytest, so tests can only see the installed wheel (no shadowing of uninstalled local code) — then register a CLI entry point with `script add demo-cli demo.cli:main`, which writes `[project.scripts]` and simulates `uv run demo-cli`.',
      hint: 'Run `layout check --src`, then `script add demo-cli demo.cli:main`.',
    },
    'policy-01': {
      name: 'Library vs app policy & binary-only CI',
      instructions:
        'Enforce two policy gates: audit a LIBRARY spec with `policy check --library requests==2.32.3` — exact `==` pins in published pyproject.toml over-constrain downstream resolvers, so libraries should declare bounded ranges (`>=2.32.3,<3`) and pin exactly only in lockfiles — then run `policy binary-only requests`, which shows how `--only-binary=:all:` blocks arbitrary `setup.py` code execution from sdists in CI by refusing sdist-only packages.',
      hint: 'Run `policy check --library requests==2.32.3`, then `policy binary-only requests`.',
    },
    'pylock-01': {
      name: 'PEP 751 pylock.toml export & verify',
      instructions:
        'Export the project\'s resolved graph as a standard PEP 751 lockfile with `uv export --format pylock.toml` — pylock.toml records lock-version, tool provenance (created-by), and per-package name/version/wheels/sha256 hashes, so installers need no dependency resolution — then validate the file with `pylock verify`.',
      hint: 'Run `uv export --format pylock.toml`, then `pylock verify`.',
    },
    'sbom-01': {
      name: 'CycloneDX SBOM for supply-chain audits',
      instructions:
        'Produce a machine-readable Software Bill of Materials: run `sbom generate --format cyclonedx` to emit a CycloneDX 1.5 JSON document listing every dependency with its `pkg:pypi` PURL and SHA-256 hash — the standard artifact downstream security teams and auditors consume for supply-chain review.',
      hint: 'Run `sbom generate --format cyclonedx`.',
    },
    'pep621-01': {
      name: 'setup.py → PEP 517/621 migration & audit',
      instructions:
        'Modernize a legacy package: migrate `setup.py` to PEP 517 + PEP 621 with `pyproject migrate-setup legacy-app` (writes the `[build-system]` + `[project]` tables), choose the build backend with `pyproject backend hatchling`, then validate the metadata with `pyproject audit --pep621` — PEP 621 requires `name`, `version`, `requires-python`, and `dependencies` in pyproject.toml.',
      hint: 'Run `pyproject migrate-setup legacy-app`, `pyproject backend hatchling`, then `pyproject audit --pep621`.',
    },
    'cap-final': {
      name: '0-to-100 Production Capstone (Security + Build + Air-gap + Docker)',
      instructions:
        'Ship a production Python service end-to-end: (1) verify supply-chain policy with `audit-policy requests`, (2) build sdist+wheel with `uv build`, (3) validate metadata with `twine check`, (4) stage an offline wheelhouse with `pip download -d wheelhouse requests`, and (5) generate a hardened multi-stage Dockerfile with `docker init-uv`.',
      hint: 'Run in order: `audit-policy requests`, `uv build`, `twine check`, `pip download -d wheelhouse requests`, `docker init-uv`.',
    },
    'conda-ops-01': {
      name: 'Conda daily ops: list, portable export & clean',
      instructions:
        'Practice daily conda environment hygiene: inspect available environments with `conda env list`, export a cross-OS portable manifest using `conda env export --from-history` (only explicitly requested specs, no OS-locked build hashes), and reclaim disk space with `conda clean --all`.',
      hint: 'Run `conda env list`, then `conda env export --from-history`, then `conda clean --all`.',
    },
    'daily-ops-01': {
      name: 'Cross-tool daily maintenance: uv, pip & poetry',
      instructions:
        'Run routine maintenance across ecosystems: inspect the dependency graph with `uv tree`, perform a targeted single-package upgrade with `uv lock --upgrade-package requests` (avoiding full lockfile churn), clear cached downloads with `pip cache purge`, and verify project metadata consistency with `poetry check`.',
      hint: 'Run `uv tree`, `uv lock --upgrade-package requests`, `pip cache purge`, then `poetry check`.',
    },
  },
  fa: {
    'build-01': {
      name: 'ساخت و اعتبارسنجی sdist و wheel',
      instructions:
        'با دستور `uv build` هر دو فایل sdist و wheel را از `pyproject.toml` بسازید و سپس متادیتای توزیع را با `twine check` اعتبارسنجی کنید.',
      hint: 'ابتدا `uv build` و بعد `twine check` را اجرا کنید.',
    },
    'build-02': {
      name: 'انتشار امن (Trusted Publishing) در TestPyPI',
      instructions:
        'بسته خود را بسازید و بدون نیاز به توکن بلندمدت، با OIDC Trusted Publishing روی TestPyPI منتشر کنید.',
      hint: 'پس از `uv build` دستور `uv publish --testpypi --oidc` را بزنید.',
    },
    'publish-03': {
      name: 'بررسی سختگیرانه و انتشار امن OIDC',
      instructions:
        'چین انتشار را سخت کنید: با `twine check --strict` اجرا کنید — حالت سختگیرانه هشدارهای متادیتای README/license را به خطای قطعی تبدیل می‌کند و شکاف‌هایی را می‌گیرد که `twine check` معمولی می‌بخشد — سپس با `publish init-oidc demo-pkg` انتشار بدون توکن را راه بیندازید که یک ورک‌فلو GitHub Actions با Trusted Publishing پای‌پی‌آی تولید می‌کند (`permissions: id-token: write`، `environment: pypi`، `pypa/gh-action-pypi-publish@release/v1`) به‌جای توکن API ذخیره‌شده.',
      hint: 'ابتدا `twine check --strict` و بعد `publish init-oidc demo-pkg` را اجرا کنید.',
    },
    'wheel-01': {
      name: 'چرا Alpine پکیج NumPy را از سورس کامپایل می‌کند؟',
      instructions:
        'سازگاری فایل `numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` را با کانتینر Alpine Linux (`--alpine`، کتابخانه musl) بررسی کنید.',
      hint: 'دستور `wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine` را اجرا کنید.',
    },
    'wheel-02': {
      name: 'بازرسی عمیق ویل و ABI',
      instructions:
        'پیش از انتشار، یک ویل باینری را رمزگشایی کنید: با `wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` تجزیهٔ PEP 425 را ببینید — نام و نسخهٔ توزیع، تگ پایتون `cp312` (فقط CPython 3.12)، تگ ABI `cp312` (C-API دقیق، نه Limited API پایدار به‌نام `abi3`)، تگ پلتفرم `manylinux_2_17_x86_64` (glibc نسخهٔ ۲.۱۷ به بالا)، و یادداشت ریسک fallback به کامپایل sdist وقتی ویل منطبقی وجود ندارد و pip باید از سورس کامپایل کند.',
      hint: 'دستور `wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` را اجرا کنید.',
    },
    'pixi-01': {
      name: 'پروژه ترکیبی conda-forge و PyPI با Pixi',
      instructions:
        'مانیفست Pixi برای پروژه `sci-lab` بسازید و یک وابستگی PyPI (`fastapi`) در کنار پکیج‌های conda-forge اضافه کنید.',
      hint: 'از `pixi init sci-lab` و سپس `pixi add fastapi --pypi` استفاده کنید.',
    },
    'pixi-02': {
      name: 'تسک‌های Pixi و فایل قفل یکپارچه',
      instructions:
        'پروژه Pixi را با جریان کاری کامل پیش ببرید: ابتدا با `pixi task add test pytest -q` یک تسک تعریف کنید (در `[tasks]` فایل pixi.toml نوشته می‌شود)، سپس با `pixi lock` وابستگی‌های conda-forge و PyPI را یکجا حل کنید (یک فایل pixi.lock قطعی برای هر دو اکوسیستم) و در نهایت با `pixi run test` تسک را داخل محیط قفل‌شده اجرا کنید.',
      hint: 'ابتدا `pixi task add test pytest -q` و بعد `pixi lock` و سپس `pixi run test` را اجرا کنید.',
    },
    'docker-01': {
      name: 'Dockerfile چندمرحله‌ای تولیدی برای uv',
      instructions:
        'یک Dockerfile چندمرحله‌ای و کش‌شده با `python:3.12-slim` و `uv sync --frozen --no-dev` تولید کنید.',
      hint: 'دستور `docker init-uv` را اجرا کنید.',
    },
    'docker-02': {
      name: 'ممیزی لایه‌های کش Docker',
      instructions:
        'ببینید چرا Dockerfileهای ساده کند بیلد می‌شوند: با `docker audit-cache --naive` الگوی ساده را ممیزی کنید — `COPY . .` قبل از `uv sync` باعث می‌شود کش لایه وابستگی‌ها با هر ویرایش کد باطل شود — سپس با `docker audit-cache --optimized` الگوی امن و دومرحله‌ای را مقایسه کنید (ابتدا pyproject.toml و uv.lock را کپی کنید، سپس `--mount=type=cache` و `--no-install-project`، و در نهایت سورس را کپی کنید).',
      hint: 'ابتدا `docker audit-cache --naive` و بعد `docker audit-cache --optimized` را اجرا کنید.',
    },
    'ops-01': {
      name: 'عیب‌یابی خطای PEP 668 (externally-managed-environment)',
      instructions:
        'سیستم دبیان/اوبونتو نصب با `pip` در پایتون سیستم را رد می‌کند. راه‌حل امن را بدون `--break-system-packages` تشخیص دهید.',
      hint: 'دستور `diagnose externally-managed-environment` را اجرا کنید.',
    },
    'advise-01': {
      name: 'انتخاب ابزار مناسب برای پشته‌های C/CUDA',
      instructions:
        'از مشاور انتخاب ابزار بپرسید کدام مدیر پکیج مدرن برای تیم‌هایی با کتابخانه‌های بومی غیرپایتونی (C/CUDA/GDAL) مناسب است.',
      hint: 'دستور `advise --native` را اجرا کنید.',
    },
    'sec-08': {
      name: 'ممیزی امنیت زنجیره تأمین و Dependency Confusion',
      instructions:
        'ممیز سیاست امنیتی را روی نصب مشکوک `request` همراه با `--extra-index-url` اجرا کنید تا هم typosquatting و هم dependency confusion شناسایی شود.',
      hint: 'دستور `audit-policy request --extra-index-url` را اجرا کنید.',
    },
    'offline-01': {
      name: 'نصب کاملاً آفلاین (Air-gapped) با wheelhouse',
      instructions:
        'ابتدا روی سیستم آنلاین با `pip download -d wheelhouse requests` فایل‌های wheel را دانلود کنید، سپس روی سرور بدون اینترنت با `pip install --no-index --find-links wheelhouse requests` نصب را انجام دهید.',
      hint: 'ابتدا `pip download -d wheelhouse requests` و بعد `pip install --no-index --find-links wheelhouse requests`.',
    },
    'piptools-01': {
      name: 'قفل‌گذاری و همگام‌سازی دقیق با pip-tools',
      instructions:
        'وابستگی‌های مستقیم (`requirements.in`) را از فایل قفل جدا کنید: ابتدا با `pip-compile requirements.in --generate-hashes` فایل `requirements.txt` هش‌شده بسازید، سپس با `pip-sync requirements.txt` محیط را دقیق همگام و پکیج‌های یتیم را پاک کنید.',
      hint: 'ابتدا `pip-compile requirements.in --generate-hashes` و بعد `pip-sync requirements.txt`.',
    },
    'ws-01': {
      name: 'فضای کاری uv: مقداردهی مونورپو و همگام‌سازی یک عضو',
      instructions:
        'یک مونورپوی uv راه بیندازید: ابتدا با `uv workspace init acme-mono --members packages/core,services/api` فضای کاری `acme-mono` را با عضوهای `packages/core` و `services/api` مقداردهی کنید (این دستور TOML ریشه‌ی `[tool.uv.workspace]` را می‌نویسد و همهٔ اعضا از یک `uv.lock` مشترک استفاده می‌کنند)، سپس فقط عضو `services/api` را با `uv sync --package services/api` همگام کنید.',
      hint: 'ابتدا `uv workspace init acme-mono --members packages/core,services/api` و بعد `uv sync --package services/api` را اجرا کنید.',
    },
    'pep735-01': {
      name: 'گروه‌های وابستگی PEP 735 با uv',
      instructions:
        'PEP 735 بخش `[dependency-groups]` را به `pyproject.toml` اضافه می‌کند — ابزارهای تیم توسعه (lint/test) که هرگز برای کاربران نهایی منتشر نمی‌شوند و جدا از `[project.optional-dependencies]` نگه داشته می‌شوند. با `uv add --group lint ruff` پکیج `ruff` را به گروه جدید `lint` اضافه کنید، سپس با `uv sync --group lint` وابستگی‌های پایهٔ پروژه را به همراه این گروه نصب کنید.',
      hint: 'ابتدا `uv add --group lint ruff` و بعد `uv sync --group lint` را اجرا کنید.',
    },
    'pep723-01': {
      name: 'متادیتای درون‌خطی اسکریپت PEP 723',
      instructions:
        'PEP 723 وابستگی‌های یک اسکریپت را داخل خودِ فایل .py نگه می‌دارد (بلوک `# /// script`)، بنابراین یک فایل تنها، محیط خودش را حمل می‌کند. با `uv add --script report.py httpx` پکیج `httpx` را به `report.py` اضافه کنید، سپس با `uv run --script report.py` اسکریپت را در یک محیط موقت و ایزوله اجرا کنید.',
      hint: 'ابتدا `uv add --script report.py httpx` و بعد `uv run --script report.py` را اجرا کنید.',
    },
    'layout-01': {
      name: 'چیدمان src/ و نقطه ورود [project.scripts]',
      instructions:
        'چیدمان امن پروژه را انتخاب کنید و یک فرمان کنسول تعریف کنید: با `layout check --src` چیدمان `src/` را بررسی کنید — این چیدمان پکیج را از مسیر import در زمان pytest دور نگه می‌دارد، بنابراین تست‌ها فقط wheel نصب‌شده را می‌بینند و کد محلیِ نصب‌نشده هرگز سایه نمی‌سازد — سپس با `script add demo-cli demo.cli:main` یک نقطه ورود CLI ثبت کنید که `[project.scripts]` را می‌نویسد و اجرای `uv run demo-cli` را شبیه‌سازی می‌کند.',
      hint: 'ابتدا `layout check --src` و بعد `script add demo-cli demo.cli:main` را اجرا کنید.',
    },
    'policy-01': {
      name: 'سیاست کتابخانه در برابر اپ و باینری-فقط در CI',
      instructions:
        'دو دروازهٔ سیاست را اعمال کنید: با `policy check --library requests==2.32.3` یک وابستگی کتابخانه‌ای را ممیزی کنید — پین دقیق `==` در `pyproject.toml` منتشرشده، رزولوترهای پایین‌دست را محدود می‌کند؛ بنابراین کتابخانه‌ها باید بازهٔ کران‌دار اعلام کنند (`>=2.32.3,<3`) و فقط در فایل قفل پین دقیق داشته باشند — سپس `policy binary-only requests` را اجرا کنید تا ببینید `--only-binary=:all:` چگونه در CI از اجرای کد دلخواه `setup.py` روی sdistها جلوگیری می‌کند: پکیج‌های بدون wheel رد می‌شوند.',
      hint: 'ابتدا `policy check --library requests==2.32.3` و بعد `policy binary-only requests` را اجرا کنید.',
    },
    'pylock-01': {
      name: 'صادر و اعتبارسنجی pylock.toml با PEP 751',
      instructions:
        'گراف حل‌شدهٔ پروژه را با `uv export --format pylock.toml` به‌ عنوان فایل قفل استاندارد PEP 751 صادر کنید — pylock.toml شامل lock-version، ابزار سازنده (created-by) و برای هر پکیج نام/نسخه/wheelها/هش‌های sha256 است، بنابراین نصب‌کننده در زمان نصب هیچ حل وابستگی انجام نمی‌دهد — سپس فایل را با `pylock verify` اعتبارسنجی کنید.',
      hint: 'ابتدا `uv export --format pylock.toml` و بعد `pylock verify` را اجرا کنید.',
    },
    'sbom-01': {
      name: 'تولید SBOM با CycloneDX برای ممیزی زنجیره تأمین',
      instructions:
        'یک فهرست مواد نرم‌افزاری (SBOM) ماشین‌خوان تولید کنید: با `sbom generate --format cyclonedx` سندی JSON از نوع CycloneDX 1.5 خروجی بگیرید که هر وابستگی را با شناسهٔ `pkg:pypi` (PURL) و هش SHA-256 فهرست می‌کند — همان فایل استانداردی که تیم‌های امنیت و حسابرس آن را در پایین‌دست برای ممیزی زنجیره تأمین مصرف می‌کنند.',
      hint: 'دستور `sbom generate --format cyclonedx` را اجرا کنید.',
    },
    'pep621-01': {
      name: 'مهاجرت setup.py به PEP 517/621 و ممیزی متادیتا',
      instructions:
        'یک پکیج قدیمی را مدرن کنید: با `pyproject migrate-setup legacy-app` فایل `setup.py` را به PEP 517 + PEP 621 مهاجرت دهید (جداول `[build-system]` و `[project]` نوشته می‌شوند)، با `pyproject backend hatchling` بیلد بک‌اند را انتخاب کنید، سپس با `pyproject audit --pep621` متادیتا را اعتبارسنجی کنید — PEP 621 فیلدهای `name`، `version`، `requires-python` و `dependencies` را در pyproject.toml الزامی می‌داند.',
      hint: 'ابتدا `pyproject migrate-setup legacy-app` و `pyproject backend hatchling` را اجرا کنید، سپس `pyproject audit --pep621`.',
    },
    'cap-final': {
      name: 'کپستون نهایی ۰ تا ۱۰۰ (امنیت + بیلد + آفلاین + Docker)',
      instructions:
        'یک سرویس تولیدی پایتون را از صفر تا صد آمادهٔ استقرار کنید: (۱) ممیزی سیاست امنیتی با `audit-policy requests`، (۲) ساخت بسته با `uv build`، (۳) بررسی متادیتا با `twine check`، (۴) آماده‌سازی wheelhouse آفلاین با `pip download -d wheelhouse requests` و (۵) ساخت Dockerfile چندمرحله‌ای با `docker init-uv`.',
      hint: 'به ترتیب اجرا کنید: `audit-policy requests`، `uv build`، `twine check`، `pip download -d wheelhouse requests`، `docker init-uv`.',
    },
    'conda-ops-01': {
      name: 'عملیات روزمره conda: فهرست، خروجی پرتابل و پاک‌سازی',
      instructions:
        'بهداشت روزمرهٔ محیط‌های conda را تمرین کنید: ابتدا محیط‌ها را با `conda env list` ببینید، با `conda env export --from-history` یک خروجی قابل‌انتقال بین سیستم‌عامل‌ها بگیرید (فقط پکیج‌های درخواستی بدون هش بیلد وابسته به OS) و با `conda clean --all` فضای کش را آزاد کنید.',
      hint: 'به ترتیب اجرا کنید: `conda env list`، سپس `conda env export --from-history`، سپس `conda clean --all`.',
    },
    'daily-ops-01': {
      name: 'نگهداری روزمره چندابزاری: uv، pip و poetry',
      instructions:
        'عملیات نگهداری روزمره را در اکوسیستم‌های مختلف اجرا کنید: گراف وابستگی را با `uv tree` ببینید، با `uv lock --upgrade-package requests` فقط یک پکیج را بدون دست‌کاری کل فایل قفل ارتقا دهید، کش را با `pip cache purge` پاک کنید و سلامت متادیتا را با `poetry check` بررسی کنید.',
      hint: 'به ترتیب اجرا کنید: `uv tree`، `uv lock --upgrade-package requests`، `pip cache purge`، سپس `poetry check`.',
    },
  },
  de: {
    'build-01': {
      name: 'sdist + Wheel bauen & prüfen',
      instructions:
        'Baue mit `uv build` sowohl eine Quelldistribution (sdist) als auch ein Pure-Python-Wheel aus `pyproject.toml` und prüfe die Metadaten mit `twine check`.',
      hint: 'Führe zuerst `uv build` und danach `twine check` aus.',
    },
    'build-02': {
      name: 'Trusted Publishing zu TestPyPI',
      instructions:
        'Baue dein Paket und veröffentliche es per OIDC Trusted Publishing auf TestPyPI (ohne langlebige API-Tokens).',
      hint: 'Nutze `uv publish --testpypi --oidc` nach `uv build`.',
    },
    'publish-03': {
      name: 'Strict Checks & OIDC Trusted Publishing',
      instructions:
        'Härte die Release-Pipeline ab: Führe `twine check --strict` aus — der Strict-Modus macht README-/Lizenz-Metadaten-Warnungen zu harten Fehlern und deckt Lücken auf, die loses `twine check` durchwinkt — und binde anschließend mit `publish init-oidc demo-pkg` Token-freie Releases ein: ein GitHub-Actions-Workflow mit PyPI Trusted Publishing (`permissions: id-token: write`, `environment: pypi`, `pypa/gh-action-pypi-publish@release/v1`) statt gespeicherter API-Tokens.',
      hint: 'Führe `twine check --strict` und danach `publish init-oidc demo-pkg` aus.',
    },
    'wheel-01': {
      name: 'Warum Alpine NumPy aus dem Quellcode kompiliert',
      instructions:
        'Prüfe, ob `numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` mit einem Alpine-Linux-Container (`--alpine`, musl libc) kompatibel ist.',
      hint: 'Führe `wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine` aus.',
    },
    'wheel-02': {
      name: 'Tiefe Wheel- & ABI-Inspektion',
      instructions:
        'Dekodiere ein Binär-Wheel vor dem Release: Führe `wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` aus für die PEP-425-Aufschlüsselung — Distribution/Version, das Python-Tag `cp312` (nur CPython 3.12), das ABI-Tag `cp312` (exakte C-API, nicht die stabile `abi3` Limited API), das Plattform-Tag `manylinux_2_17_x86_64` (glibc >= 2.17) und den C-Compiler-Fallback-Risiko-Hinweis, wenn kein passendes Wheel existiert und pip das sdist aus dem Quellcode kompilieren muss.',
      hint: 'Führe `wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` aus.',
    },
    'pixi-01': {
      name: 'Hybrides conda-forge + PyPI mit Pixi',
      instructions:
        'Initialisiere ein Pixi-Manifest für `sci-lab` und füge eine PyPI-Abhängigkeit (`fastapi`) neben conda-forge-Paketen hinzu.',
      hint: 'Nutze `pixi init sci-lab` und `pixi add fastapi --pypi`.',
    },
    'pixi-02': {
      name: 'Pixi-Tasks & der einheitliche Lockfile',
      instructions:
        'Führe ein Pixi-Projekt durch den vollständigen Arbeitsablauf: Definiere mit `pixi task add test pytest -q` eine Task (geschrieben nach `[tasks]` in pixi.toml), löse conda-forge + PyPI gemeinsam mit `pixi lock` auf (ein deterministisches pixi.lock für beide Ökosysteme) und führe die Task anschließend mit `pixi run test` in der gesperrten Umgebung aus.',
      hint: 'Führe `pixi task add test pytest -q`, dann `pixi lock`, danach `pixi run test` aus.',
    },
    'docker-01': {
      name: 'Produktionsreifes Multi-Stage-uv-Dockerfile',
      instructions:
        'Erzeuge ein gehärtetes Multi-Stage-Dockerfile mit Layer-Caching für ein `uv`-Projekt (`python:3.12-slim` und `uv sync --frozen --no-dev`).',
      hint: 'Führe `docker init-uv` aus.',
    },
    'docker-02': {
      name: 'Docker-Layer-Cache-Audits',
      instructions:
        'Erkenne, warum naive Dockerfiles langsam bauen: Prüfe mit `docker audit-cache --naive` das naive Muster — `COPY . .` vor `uv sync` invalidiert bei jedem Code-Edit den Abhängigkeiten-Layer-Cache — und vergleiche anschließend mit `docker audit-cache --optimized` das cache-sichere Zwei-Schritt-Muster (zuerst pyproject.toml + uv.lock kopieren, dann `--mount=type=cache` + `--no-install-project`, zuletzt den Quellcode kopieren).',
      hint: 'Führe `docker audit-cache --naive` und danach `docker audit-cache --optimized` aus.',
    },
    'ops-01': {
      name: 'PEP 668 externally-managed-environment diagnostizieren',
      instructions:
        'Debian/Ubuntu verweigert `pip install` im System-Python mit `externally-managed-environment`. Ermittle die sichere Lösung ohne `--break-system-packages`.',
      hint: 'Führe `diagnose externally-managed-environment` aus.',
    },
    'advise-01': {
      name: 'Das richtige Tool für native C/CUDA-Stacks wählen',
      instructions:
        'Frage den Tool-Berater, welcher moderne Paketmanager zu einem Team mit nativen Nicht-Python-Bibliotheken (C/CUDA/GDAL) passt.',
      hint: 'Führe `advise --native` aus.',
    },
    'sec-08': {
      name: 'Supply-Chain-Policy & Dependency Confusion prüfen',
      instructions:
        'Starte das Supply-Chain-Audit für eine verdächtige Installation von `request` mit `--extra-index-url`, um Typosquatting und Dependency Confusion aufzudecken.',
      hint: 'Führe `audit-policy request --extra-index-url` aus.',
    },
    'offline-01': {
      name: 'Offline-Installation (Air-gapped) mit Wheelhouse',
      instructions:
        'Lade zuerst `requests` samt transitiver Wheels mit `pip download -d wheelhouse requests` herunter und installiere anschließend strikt offline mit `pip install --no-index --find-links wheelhouse requests`.',
      hint: 'Führe `pip download -d wheelhouse requests` und dann `pip install --no-index --find-links wheelhouse requests` aus.',
    },
    'piptools-01': {
      name: 'Locking & exakter Sync mit pip-tools',
      instructions:
        'Trenne direkte Abhängigkeiten (`requirements.in`) vom Lockfile: führe `pip-compile requirements.in --generate-hashes` aus und synchronisiere anschließend mit `pip-sync requirements.txt`.',
      hint: 'Führe `pip-compile requirements.in --generate-hashes` und danach `pip-sync requirements.txt` aus.',
    },
    'ws-01': {
      name: 'uv-Workspace: Monorepo-Init + Member-Sync',
      instructions:
        'Starte ein uv-Monorepo: Initialisiere mit `uv workspace init acme-mono --members packages/core,services/api` den Workspace `acme-mono` mit den Members `packages/core` und `services/api` (schreibt das Root-`[tool.uv.workspace]`-TOML; alle Members teilen eine gemeinsame `uv.lock`), synchronisiere anschließend nur den Member `services/api` gegen diesen gemeinsamen Lockfile mit `uv sync --package services/api`.',
      hint: 'Führe `uv workspace init acme-mono --members packages/core,services/api` und danach `uv sync --package services/api` aus.',
    },
    'pep735-01': {
      name: 'PEP-735-Abhängigkeitsgruppen mit uv',
      instructions:
        'PEP 735 fügt `[dependency-groups]` in pyproject.toml hinzu — Dev-Team-Werkzeuge (Lint/Test), die nie an Nutzer ausgeliefert werden und getrennt von `[project.optional-dependencies]` bleiben. Füge `ruff` mit `uv add --group lint ruff` einer neuen Gruppe `lint` hinzu und installiere anschließend mit `uv sync --group lint` das Basisprojekt samt dieser Gruppe.',
      hint: 'Führe `uv add --group lint ruff` und danach `uv sync --group lint` aus.',
    },
    'pep723-01': {
      name: 'PEP-723-Inline-Metadaten für Skripte',
      instructions:
        'PEP 723 speichert die Abhängigkeiten eines Skripts direkt in der .py-Datei (`# /// script`-Block) — eine einzige Datei trägt ihre eigene Umgebung. Füge `httpx` mit `uv add --script report.py httpx` zu `report.py` hinzu und führe das Skript anschließend mit `uv run --script report.py` in einer flüchtigen, isolierten Umgebung aus.',
      hint: 'Führe `uv add --script report.py httpx` und danach `uv run --script report.py` aus.',
    },
    'layout-01': {
      name: 'src/-Layout & [project.scripts]-Einstiegspunkte',
      instructions:
        'Wähle das sichere Projekt-Layout und definiere einen Konsolen-Befehl: Prüfe mit `layout check --src` das `src/`-Layout — es hält das Paket während von pytest außerhalb des Importpfads, sodass Tests nur das installierte Wheel sehen (kein Shadowing durch nicht installierten lokalen Code) — und registriere anschließend mit `script add demo-cli demo.cli:main` einen CLI-Einstiegspunkt, der `[project.scripts]` schreibt und `uv run demo-cli` simuliert.',
      hint: 'Führe `layout check --src` und danach `script add demo-cli demo.cli:main` aus.',
    },
    'policy-01': {
      name: 'Library-vs-App-Policy & Binary-only in CI',
      instructions:
        'Erzwinge zwei Richtlinien-Gates: Prüfe eine LIBRARY-Spec mit `policy check --library requests==2.32.3` — exakte `==`-Pins in einem veröffentlichten pyproject.toml können Downstream-Resolver zu stark einschränken; Libraries sollten begrenzte Bereiche deklarieren (`>=2.32.3,<3`) und nur im Lockfile exakt pinnen — und führe dann `policy binary-only requests` aus, das zeigt, wie `--only-binary=:all:` in CI die beliebige `setup.py`-Codeausführung aus SDists blockiert, indem es sdist-only-Pakete ablehnt.',
      hint: 'Führe `policy check --library requests==2.32.3` und danach `policy binary-only requests` aus.',
    },
    'pylock-01': {
      name: 'PEP-751-pylock.toml-Export & Verifikation',
      instructions:
        'Exportiere den aufgelösten Abhängigkeitsgraph des Projekts mit `uv export --format pylock.toml` als standardbasierten PEP-751-Lockfile — pylock.toml erfasst lock-version, Tool-Provenienz (created-by) sowie pro Paket name/version/wheels/sha256-Hashes, damit Installer zur Installationszeit keine Abhängigkeiten mehr auflösen müssen — und validiere die Datei anschließend mit `pylock verify`.',
      hint: 'Führe `uv export --format pylock.toml` und danach `pylock verify` aus.',
    },
    'sbom-01': {
      name: 'CycloneDX-SBOM für Supply-Chain-Audits',
      instructions:
        'Erzeuge eine maschinenlesbare Software Bill of Materials: Führe `sbom generate --format cyclonedx` aus, um ein CycloneDX-1.5-JSON-Dokument zu erzeugen, das jede Abhängigkeit mit `pkg:pypi`-PURL und SHA-256-Hash listet — das Standardartefakt, das Sicherheits-Teams und Auditoren in der Lieferkette für die Supply-Chain-Prüfung konsumieren.',
      hint: 'Führe `sbom generate --format cyclonedx` aus.',
    },
    'pep621-01': {
      name: 'setup.py → PEP-517/621-Migration & Audit',
      instructions:
        'Modernisiere ein Legacy-Paket: Migriere `setup.py` mit `pyproject migrate-setup legacy-app` nach PEP 517 + PEP 621 (schreibt die Tabellen `[build-system]` + `[project]`), wähle mit `pyproject backend hatchling` das Build-Backend, und validiere die Metadaten mit `pyproject audit --pep621` — PEP 621 verlangt `name`, `version`, `requires-python` und `dependencies` in pyproject.toml.',
      hint: 'Führe `pyproject migrate-setup legacy-app` und `pyproject backend hatchling` aus, danach `pyproject audit --pep621`.',
    },
    'cap-final': {
      name: '0-auf-100 Produktions-Capstone (Sicherheit + Build + Offline + Docker)',
      instructions:
        'Mache einen Produktionsservice komplett einsatzbereit: (1) `audit-policy requests`, (2) `uv build`, (3) `twine check`, (4) `pip download -d wheelhouse requests` und (5) `docker init-uv`.',
      hint: 'In dieser Reihenfolge: `audit-policy requests`, `uv build`, `twine check`, `pip download -d wheelhouse requests`, `docker init-uv`.',
    },
    'conda-ops-01': {
      name: 'Conda-Alltagsbetrieb: Liste, portabler Export & Cleanup',
      instructions:
        'Übe die tägliche Pflege von Conda-Umgebungen: Liste alle Umgebungen mit `conda env list` auf, exportiere ein plattformübergreifendes Manifest mit `conda env export --from-history` (nur explizit angeforderte Pakete ohne OS-spezifische Build-Hashes) und gib mit `conda clean --all` Cache-Speicher frei.',
      hint: 'Führe `conda env list`, dann `conda env export --from-history` und schließlich `conda clean --all` aus.',
    },
    'daily-ops-01': {
      name: 'Tool-übergreifende Alltagspflege: uv, pip & poetry',
      instructions:
        'Führe Routinewartung über mehrere Ökosysteme aus: Prüfe den Abhängigkeitsbaum mit `uv tree`, aktualisiere gezielt ein Paket mit `uv lock --upgrade-package requests` (ohne unnötiges Lockfile-Churn), leere den Cache mit `pip cache purge` und prüfe die Projektkonsistenz mit `poetry check`.',
      hint: 'Führe `uv tree`, `uv lock --upgrade-package requests`, `pip cache purge` und danach `poetry check` aus.',
    },
  },
};

/** Retrieve localized copy for an extended level, falling back to English. */
export function getExtendedLevelCopy(
  levelId: string,
  locale: ExtendedLocale = 'en',
): LocalizedLevelCopy | undefined {
  return EXTENDED_LEVEL_I18N[locale][levelId] ?? EXTENDED_LEVEL_I18N.en[levelId];
}
