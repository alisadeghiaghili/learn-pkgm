import type { Catalog } from './types';
import { faLevels } from './fa-levels';

export const fa: Catalog = {
  dir: 'rtl',
  levels: faLevels,
  ui: {
    sandbox: 'سندباکس',
    levels: 'لول‌ها',
    lesson: 'درس',
    goal: 'هدف',
    hint: 'راهنمایی',
    solution: 'راه‌حل',
    undo: 'واگرد',
    reset: 'بازنشانی',
    sandboxBtn: 'سندباکس',
    help: 'راهنما',
    language: 'زبان',
    menuLabel: 'فهرست',
    support: 'حمایت',
    githubTitle: 'مخزن گیت‌هاب',
    supportTitle: 'حمایت از این پروژه',
    buymeacoffeeTitle: 'Buy Me a Coffee',
    coffeebedeTitle: 'حمایت با ریال در کافی‌بده',
    visitorsTitle: 'بازدیدکنندگان یکتا',
    visitorsLabel: 'بازدیدکنندگان یکتا',
    sandboxNoGoal: 'در میز کار آزاد موجود نیست',
    undoNothing: 'هنوز چیزی برای واگرد کردن نیست',
    solutionLocked: 'راه‌حل بعد از اولین تلاش ناموفق فعال می‌شود',
    idealCmds: 'دستور بهینه',
    par: 'پار',
    solved: 'حل شد',
    inProgress: 'در حال انجام',
    ready: 'آماده',
    statEnv: 'محیط',
    statCmds: 'دستورها',
    welcome1: 'LearnPkgM — گلفِ پکیج و محیط',
    welcome2: 'حالت سندباکس · `help` را بنویسید · `levels` برای شروع یادگیری',
    welcomeTry: 'امتحان کنید: pip install flask==3.0.3',
    noLevelLesson: 'هیچ لولی فعال نیست — اول از فهرست لول‌ها یکی را شروع کنید.',
    welcomeTitle: 'Welcome to Learn PkgM',
    welcomeTitleHtml: 'Welcome to Learn <span>PkgM</span>',
    welcomeIntro:
      'آموزش تعاملی **مدیریت پکیج** — سندباکس + لول‌های هدایت‌شده. هیچ‌چیز اینجا نمی‌تواند سیستم واقعی شما را خراب کند.',
    welcomeBoard:
      'بورد **ترمینال → گراف محیط‌ها** را نشان می‌دهد: فرمان‌های واقعی‌شکل `pip` / `conda` / `uv` را تایپ می‌کنید و در سمت راست حرکت محیط‌ها و پکیج‌ها را می‌بینید.',
    welcomeTracks:
      '- pip و PyPI: `pip install`، پین کردن، گراف وابستگی‌ها، `pip check`\n' +
      '- venv: `python -m venv`، `activate` — جداسازی به ازای هر پروژه\n' +
      '- conda: `conda create`، `conda install` — محیط‌ها و باینری‌های غیرپایتون\n' +
      '- uv: `uv venv`، `uv add`، `uv lock`، `uv sync` — جعبه‌ابزار مدرن',
    welcomeMeta:
      'متا: `levels`, `lesson`, `goal`, `hint`, `solution`, `undo`, `reset`, `sandbox`, `clear`.',
    welcomeLevelsCount: (n) =>
      `**${n}** لول گنجانده شده. برای شروع لول‌ها را باز کنید، یا در سندباکس بمانید.`,
    welcomeWhat: '**LearnPkgM چیست؟**',
    welcomeWhatBody:
      'یک آزمایشگاه مرورگری برای مدیریت پکیج: فرمان‌های واقعی‌شکل `pip` / `conda` / `uv` تایپ می‌کنید و محیط‌ها، درخت‌های وابستگی و lockها را می‌بینید. برای هسته‌ی آموزش نصب لازم نیست.',
    welcomePublisher: '**ناشر**',
    welcomePublisherBody:
      'انتشار و نگهداری توسط **علی صادقی عقیلی** — برنامه‌نویس، مهندس/دانشمند داده، مهندس ML. [linktr.ee/aliaghili](https://linktr.ee/aliaghili)',
    welcomeGithub: '- [گیت‌هاب — سورس و ایشو](https://github.com/alisadeghiaghili/learn-pkgm)',
    welcomeCoffee: 'Buy Me a Coffee (از ناشر حمایت می‌کند):',
    welcomeSandboxBtn: 'سندباکس',
    welcomeOpenLevels: 'باز کردن لول‌ها',
    allLevelsTitle: 'نقشه راه و فهرست لول‌ها',
    pickChallenge: 'یک لول را انتخاب کن. پیشرفت تو در حافظه مرورگر ذخیره می‌شود.',
    howToRead: 'راهنمای نشانه‌ها و نمادها',
    difficultyTerm: 'درجه سختی',
    difficultyDesc: '— مقیاس ۱ تا ۵؛ نقطه‌های پرتر یعنی ابزار و مفاهیم بیشتری ترکیب شده.',
    idealTerm: 'تعداد بهینه دستور',
    idealDesc: '— طول راه‌حل تمیز (هدف بهینه، نه محدودیت سخت).',
    solvedTerm: 'وضعیت حل',
    solvedDesc: '— لول تکمیل شده؛ عدد، بهترین رکورد تو در تعداد دستور است.',
    solvedLabel: 'حل شد',
    difficultyOf: 'درجه سختی: {n} از ۵',
    close: 'بستن',
    stepOf: 'گام',
    of: 'از',
    back: 'قبلی',
    next: 'بعدی',
    start: 'شروع حل تمرین',
    uiGuideTitle: 'راهنمای رابط کاربری',
    uiGuideIntro:
      'هر بخش از صفحه چه کاری انجام می‌دهد و چطور استفاده می‌شود را ببینید. با «هایلایت» می‌توانید بخش موردنظر را روی صفحه مشخص کنید.',
    uiGuideHighlight: 'هایلایت',
    uiGuideHowTo: 'نحوه استفاده:',
  },
  series: {
    'pip-basics': {
      title: 'پایه‌های pip',
      blurb: 'venv، نصب، پین کردن، حذف، بازرسی و جابه‌جایی محیط',
    },
    'pip-deps': {
      title: 'وابستگی‌های pip',
      blurb: 'درخت‌های وابستگی، freeze، بازه‌های نسخه، تضادهای واقعی و عیب‌یابی',
    },
    conda: {
      title: 'conda',
      blurb: 'محیط‌ها، پکیج‌های غیرپایتونی، environment.yml، حذف و ترکیب با pip',
    },
    uv: {
      title: 'uv',
      blurb: 'venv، حالت پروژه، lock و sync، حذف',
    },
    'cross-tool': {
      title: 'میان‌ابزاری',
      blurb: 'کدام ابزار را انتخاب کنیم؛ freeze در برابر lock',
    },
    advanced: {
      title: 'پیشرفته',
      blurb: 'extras، نصب editable، constraints، pipx و بازتولیدپذیری',
    },
    security: {
      title: 'امنیت',
      blurb: 'هش‌ها، دستکاری و typosquatting',
    },
  },
};
