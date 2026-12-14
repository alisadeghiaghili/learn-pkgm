/**
 * Trilingual (en / fa / de) localization for the Phase 18 Extended Level Pack.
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
    'wheel-01': {
      name: 'Why Alpine compiles NumPy from source',
      instructions:
        'Check whether `numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` is compatible with an Alpine Linux container (`--alpine`, musl libc).',
      hint: 'Run `wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine`.',
    },
    'pixi-01': {
      name: 'Hybrid conda-forge + PyPI with Pixi',
      instructions:
        'Initialize a Pixi manifest for `sci-lab` and add a PyPI dependency (`fastapi`) alongside conda-forge packages.',
      hint: 'Use `pixi init sci-lab` and `pixi add fastapi --pypi`.',
    },
    'docker-01': {
      name: 'Production multi-stage uv Dockerfile',
      instructions:
        'Generate a hardened, layer-cached multi-stage Dockerfile for a `uv` project using `python:3.12-slim` and `uv sync --frozen --no-dev`.',
      hint: 'Run `docker init-uv`.',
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
    'wheel-01': {
      name: 'چرا Alpine پکیج NumPy را از سورس کامپایل می‌کند؟',
      instructions:
        'سازگاری فایل `numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` را با کانتینر Alpine Linux (`--alpine`، کتابخانه musl) بررسی کنید.',
      hint: 'دستور `wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine` را اجرا کنید.',
    },
    'pixi-01': {
      name: 'پروژه ترکیبی conda-forge و PyPI با Pixi',
      instructions:
        'مانیفست Pixi برای پروژه `sci-lab` بسازید و یک وابستگی PyPI (`fastapi`) در کنار پکیج‌های conda-forge اضافه کنید.',
      hint: 'از `pixi init sci-lab` و سپس `pixi add fastapi --pypi` استفاده کنید.',
    },
    'docker-01': {
      name: 'Dockerfile چندمرحله‌ای تولیدی برای uv',
      instructions:
        'یک Dockerfile چندمرحله‌ای و کش‌شده با `python:3.12-slim` و `uv sync --frozen --no-dev` تولید کنید.',
      hint: 'دستور `docker init-uv` را اجرا کنید.',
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
    'wheel-01': {
      name: 'Warum Alpine NumPy aus dem Quellcode kompiliert',
      instructions:
        'Prüfe, ob `numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` mit einem Alpine-Linux-Container (`--alpine`, musl libc) kompatibel ist.',
      hint: 'Führe `wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine` aus.',
    },
    'pixi-01': {
      name: 'Hybrides conda-forge + PyPI mit Pixi',
      instructions:
        'Initialisiere ein Pixi-Manifest für `sci-lab` und füge eine PyPI-Abhängigkeit (`fastapi`) neben conda-forge-Paketen hinzu.',
      hint: 'Nutze `pixi init sci-lab` und `pixi add fastapi --pypi`.',
    },
    'docker-01': {
      name: 'Produktionsreifes Multi-Stage-uv-Dockerfile',
      instructions:
        'Erzeuge ein gehärtetes Multi-Stage-Dockerfile mit Layer-Caching für ein `uv`-Projekt (`python:3.12-slim` und `uv sync --frozen --no-dev`).',
      hint: 'Führe `docker init-uv` aus.',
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
  },
};

/** Retrieve localized copy for an extended level, falling back to English. */
export function getExtendedLevelCopy(
  levelId: string,
  locale: ExtendedLocale = 'en',
): LocalizedLevelCopy | undefined {
  return EXTENDED_LEVEL_I18N[locale][levelId] ?? EXTENDED_LEVEL_I18N.en[levelId];
}
