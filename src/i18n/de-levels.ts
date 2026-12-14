import type { LevelCopy } from './types';

/**
 * German level copies (WP-G). English in levels.ts is the single source of
 * truth; these override name/instructions/hint per level id. Commands stay
 * untranslated (they are code); prose is translated.
 */
export const deLevels: Record<string, LevelCopy> = {
  'pip-01': {
    name: 'Hallo, venv',
    instructions:
      'Python allein reicht nicht — installiere in eine isolierte Umgebung.\n\n' +
      '1. Erstelle ein virtualenv namens `.venv`\n' +
      '2. Aktiviere es mit dem echten Befehl für dein OS — Linux/macOS: `source .venv/bin/activate` · Windows cmd: `.venv\\Scripts\\activate` · PowerShell: `.\\.venv\\Scripts\\Activate.ps1`\n\n' +
      'Befehle: `python -m venv .venv` und dann `source .venv/bin/activate` (der Simulator akzeptiert auch das kurze `activate .venv`)',
    hint: 'python -m venv .venv  ·  source .venv/bin/activate',
  },
  'pip-02': {
    name: 'Erste Installation',
    instructions:
      'Installiere die HTTP-Bibliothek `requests` in `.venv`.\n\n' +
      'Schau auf den Graphen: requests zieht certifi, charset-normalizer, idna und urllib3 mit herein.\n\n' +
      'Befehl: `pip install requests`',
    hint: 'pip install requests',
  },
  'pip-03': {
    name: 'Version pinnen',
    instructions:
      'Reproduzierbarkeit beginnt mit Pins. Installiere Flask **exakt** 2.3.3.\n\n' +
      'Befehl: `pip install flask==2.3.3`',
    hint: 'pip install flask==2.3.3',
  },
  'pip-04': {
    name: 'Deinstallation — und die orphan-Wahrheit',
    instructions:
      '`pip uninstall rich` entfernt rich — und SONST NICHTS. Seine Abhängigkeiten bleiben als verwaiste Pakete (orphans) zurück.\n\n' +
      'Das ist echtes pip-Verhalten — und der Grund, warum alte Umgebungen vermodern: Nach einem Jahr Installationen gehören die Hälfte der site-packages niemandem.\n\n' +
      '1. Deinstalliere `rich`\n' +
      '2. Räume die orphans NICHT auf — sieh zu, wie die Ziel-Checkliste sich füllt\n\n' +
      'Befehl: `pip uninstall rich`',
    hint: 'pip uninstall rich',
  },
  'pip-05': {
    name: 'Metadaten lesen',
    instructions:
      'Dein Teamleiter fragt: Was zieht flask eigentlich mit herein, und ist die Umgebung konsistent?\n\n' +
      '1. `pip show flask` — Requires / Required-by erzählen die Geschichte\n' +
      '2. Prüfe gegen den Abhängigkeits-DAG in der Viz\n' +
      '3. `pip check` — bestätige, dass nichts kaputt ist\n\n' +
      'Das Ziel prüft, dass du beide Befehle wirklich ausgeführt hast (die Engine merkt sich deinen Befehlsverlauf).',
    hint: 'pip show flask  ·  pip check',
  },
  'pip-06': {
    name: 'Umgebungen wechseln',
    instructions:
      '`prod` läuft mit requests 2.31.0 — Finger weg. Das neue Feature geht nach `dev`.\n\n' +
      '1. Aktiviere `dev` (`source dev/bin/activate` — Windows: `dev\\Scripts\\activate`)\n' +
      '2. Installiere `rich==13.9.4` dort\n\n' +
      'In die falsche Umgebung zu installieren ist der klassische Tag-eins-Fehler — das Ziel prüft BEIDE Umgebungen.',
    hint: 'source dev/bin/activate  ·  pip install rich==13.9.4',
  },
  'deps-01': {
    name: 'Transitiver Baum',
    instructions:
      'Installiere `pandas==2.2.3`. Der Graph zeigt den kompletten Abhängigkeits-DAG:\n' +
      'pandas → numpy, python-dateutil, pytz, tzdata (und six über dateutil).\n\n' +
      'Das Ziel verlangt nur pandas@2.2.3 — der Rest muss transitiv erscheinen.',
    hint: 'pip install pandas==2.2.3',
  },
  'deps-02': {
    name: 'requirements.txt rein und raus',
    instructions:
      'Dein Teamkollege hat dir eine requirements.txt mit den Ziel-Pins gegeben:\n' +
      '  requests==2.32.3\n' +
      '  rich==13.9.4\n\n' +
      '1. Installiere aus SEINER Datei: `pip install -r requirements.txt`\n' +
      '2. Schreibe DEINE eigene requirements.txt: `pip freeze`\n\n' +
      'freeze muss diese zwei Pins listen (plus alles, was sie mitgebracht haben).',
    hint: 'pip install -r requirements.txt  ·  pip freeze  (schreibt requirements.txt)',
  },
  'deps-03': {
    name: 'Legacy-Stack',
    instructions:
      'Legacy-Projekte pinnen alte Stacks. Installiere `requests==2.25.1` und sieh zu, wie der Resolver die ALTE Abhängigkeitsära zieht:\n' +
      'urllib3 <1.27, idna <3 und chardet statt charset-normalizer.\n\n' +
      'Gleicher Paketname, komplett anderer Baum — der DAG unten zeigt, warum "auf meinem Rechner funktioniert" passiert.\n\n' +
      '(Eine echte Konflikt-Übung folgt weiter in der Serie — diese Stufe geht ums Lesen des Baums.)',
    hint: 'pip install requests==2.25.1',
  },
  'deps-04': {
    name: 'Freeze-Treue',
    instructions:
      'Installiere numpy und pytest, dann friere die Umgebung mit freeze in requirements.txt ein.\n' +
      'freeze muss JEDES installierte Paket pinnen, nicht nur die zwei angefragten.',
    hint: 'pip install numpy pytest  ·  pip freeze',
  },
  'deps-05': {
    name: 'Versionsbereiche',
    instructions:
      'Ein Pin sagt "genau diese". Ein Bereich sagt "Diese Ära".\n\n' +
      'Installiere das neueste flask in [2.0, 3.0):\n' +
      '  pip install "flask>=2.0,<3.0"\n\n' +
      'In einer echten Shell musst du Bereiche quoten (`>`/`<` sind Shell-Redirektion). Der Resolver wählt 2.3.3 — die neueste Version INNERHALB BEIDER Grenzen.',
    hint: 'pip install "flask>=2.0,<3.0"',
  },
  'deps-06': {
    name: 'Konflikt-Übung',
    instructions:
      'flask 3.0.3 ist installiert. Eine legacy requirements.txt deines Teamkollegen pinnt `jinja2==2.11.3`.\n\n' +
      '1. Probier es: `pip install jinja2==2.11.3` — lies den Fehler. Er nennt flask und die genaue Bedingung, die dich blockiert.\n' +
      '2. Installiere ein jinja2, das zum INSTALLIERTEN flask passt — kein Pin nötig; lass den Resolver innerhalb der Bedingungen wählen.\n\n' +
      'Konflikte sind die Lektion: Die Fehlermeldung ist die Dokumentation.',
    hint: 'pip install jinja2==2.11.3  (schau zu, wie es scheitert)  ·  pip install jinja2',
  },
  'deps-07': {
    name: 'Diagnostizieren und reparieren',
    instructions:
      'Jemand hat jinja2 unter flask 3.0.3 von der Hand downgegradet. Die Umgebung ist kaputt, aber nichts stürzt ab — stille Verrottung.\n\n' +
      '1. `pip check` — meldet die kaputte Bedingung in pips eigenen Worten\n' +
      '2. Repariere: installiere das jinja2, das flask wirklich braucht\n' +
      '3. `pip check` nochmal — es muss sauber zurückkommen\n\n' +
      'Das Ziel prüft den reparierten Zustand UND dass du pip check zweimal ausgeführt hast.',
    hint: 'pip check  ·  pip install jinja2==3.1.4  ·  pip check',
  },
  'conda-01': {
    name: 'conda-Umgebung erstellen',
    instructions:
      'Conda verwaltet Umgebungen UND Pakete — auch nicht-Python-Bibliotheken.\n\n' +
      'Erstelle Umgebung `geo` mit Python 3.11:\n' +
      '  conda create -n geo python=3.11',
    hint: 'conda create -n geo python=3.11',
  },
  'conda-02': {
    name: 'Nicht-Python-Stack',
    instructions:
      'Installiere GDAL — ein klassisches conda-only-Paket. pip kann es nicht installieren.\n\n' +
      'Aktive Umgebung: `geo`\n' +
      '  conda install gdal',
    hint: 'conda install gdal  (probier zuerst pip install gdal — es sollte ablehnen)',
  },
  'conda-03': {
    name: 'environment.yml exportieren',
    instructions:
      'Teile deine Umgebung mit dem Team. Exportiere sie nach environment.yml.\n\n' +
      '  conda env export\n\n' +
      'Das schreibt environment.yml und markiert die Umgebung als locked.',
    hint: 'conda env export',
  },
  'conda-04': {
    name: 'Aus yml neu aufbauen',
    instructions:
      'Ein Teamkollege hat dir environment.yml geschickt. Erstelle seine Umgebung neu.\n\n' +
      '  conda env create -f environment.yml\n\n' +
      'Dann aktiviere die neue Umgebung.',
    hint: 'conda env create -f environment.yml',
  },
  'conda-05': {
    name: 'Aus conda entfernen',
    instructions:
      'Das geo-Projekt ist fertig — entferne gdal aus der Umgebung.\n\n' +
      '  conda remove gdal\n\n' +
      'Hinweis: Wie pip entfernt dieser Simulator nur, was du beim Namen nennst — libgdal bleibt als orphan. (Der echte conda-Solver räumt oft nicht mehr benötigte Abhängigkeiten mit auf; die Gewohnheit, danach `conda list` zu prüfen, ist das Wichtige.)',
    hint: 'conda remove gdal',
  },
  'conda-06': {
    name: 'pip in conda mischen',
    instructions:
      'GDAL kommt von conda-forge, aber die App braucht auch pandas. pip KANN in eine conda-Umgebung installieren:\n' +
      '  pip install pandas==2.2.3\n\n' +
      'Es funktioniert — aber pip-installierte Pakete sind für den conda-Solver unsichtbar. Faustregel: erst conda-forge; pip nur für das, was conda-forge fehlt.',
    hint: 'pip install pandas==2.2.3',
  },
  'uv-01': {
    name: 'uv venv',
    instructions:
      'uv ist das schnelle moderne Toolkit. Starte mit einem virtualenv:\n\n' +
      '  uv venv\n\n' +
      'Das erstellt `.venv` (uv-Typ) und aktiviert es im Simulator.',
    hint: 'uv venv',
  },
  'uv-02': {
    name: 'uv pip install',
    instructions:
      'Ohne Projekt: behandle uv als blitzschnellen pip:\n\n' +
      '  uv pip install requests',
    hint: 'uv pip install requests',
  },
  'uv-03': {
    name: 'Projekt + uv add',
    instructions:
      'Der Projektmodus ist uvs Stärke. Bootstrape und füge eine Abhängigkeit hinzu:\n\n' +
      '  uv init\n' +
      '  uv add flask\n\n' +
      'Sieh zu, wie pyproject.toml und uv.lock entstehen.',
    hint: 'uv init  ·  uv add flask',
  },
  'uv-04': {
    name: 'lock & sync',
    instructions:
      'Trenne Auflösung von Installation:\n\n' +
      '1. `uv lock` — auflösen und uv.lock schreiben\n' +
      '2. `uv sync` — exakt installieren, was locked ist\n\n' +
      'Beide müssen laufen. Das Ziel prüft Lock-Datei und locked-Zustand.',
    hint: 'uv lock  ·  uv sync',
  },
  'uv-05': {
    name: 'uv remove',
    instructions:
      'Das Produkt hat rich gestrichen. Im uv-Projektmodus:\n' +
      '  uv remove rich\n\n' +
      'uv aktualisiert pyproject.toml, deinstalliert das Paket und INVALIDIERT uv.lock (es verschwindet — das nächste `uv lock` oder `uv sync` erzeugt es neu). Schau ins Ledger.',
    hint: 'uv remove rich',
  },
  'x-01': {
    name: 'Werkzeug wählen',
    instructions:
      'Du brauchst GDAL (conda-only) UND einen gelockten Python-App-Stack.\n\n' +
      'Plan:\n' +
      '1. conda-Umgebung `geo` mit gdal\n' +
      '2. separates uv-Projekt mit gelocktem requests\n\n' +
      'Fertig, wenn beide Umgebungen da sind und das uv-Projekt gelockt ist.',
    hint: 'conda create -n geo python=3.11  ·  conda install gdal\nuv add requests',
  },
  'x-02': {
    name: 'freeze vs lock',
    instructions:
      'Gleicher Stack (requests + rich), zwei Philosophien.\n\n' +
      'A) pip-Welt: installieren + `pip freeze` → requirements.txt — ein EXPORT dessen, was du hast.\n' +
      'B) uv-Welt: `uv init` + `uv add requests rich` → pyproject.toml + uv.lock — ein Resolver-OUTPUT, das du überall mit `uv sync` abspielen kannst.\n\n' +
      'Mach beides und vergleiche dann die beiden Dateien im Ledger: freeze listet flache Pins; uv.lock trägt den gesamten aufgelösten Graphen.',
    hint: 'pip install requests==2.32.3 rich==13.9.4  ·  pip freeze\nuv init  ·  uv add requests rich',
  },
  'adv-01': {
    name: 'Extras',
    instructions:
      'Optionale Abhängigkeitsgruppen deklariert der Paketautor (PEP 508).\n' +
      '`requests[socks]` installiert requests PLUS SOCKS-Proxy-Support (PySocks):\n\n' +
      '  pip install "requests[socks]"\n\n' +
      'Das Ziel prüft, dass PySocks als Abhängigkeit von requests angekommen ist — quot die Klammer in einer echten Shell.',
    hint: 'pip install "requests[socks]"',
  },
  'adv-02': {
    name: 'Editable-Installationen',
    instructions:
      'Du entwickelst eine Bibliothek (sieh pyproject.toml im Ledger). `pip install -e .` installiert DEIN Projekt im editable-Modus:\n\n' +
      '  pip install -e .\n\n' +
      'Quelländerungen wirken ohne Neuinstallation — und die Abhängigkeiten des Projekts werden auch installiert. So funktioniert lokale Entwicklung.',
    hint: 'pip install -e .',
  },
  'adv-03': {
    name: 'Constraints-Dateien',
    instructions:
      'Eine Constraints-Datei setzt die DECKE einer Abhängigkeit, ohne selbst etwas zu installieren.\n\n' +
      '  pip install -c constraints.txt rich\n\n' +
      'constraints.txt sagt `rich<13.0` → das neueste rich unter 13 (12.6.0) wird installiert, mit seiner legacy commonmark-Abhängigkeit. Constraints ≠ requirements: Es wird nur installiert, was rich mitbringt.',
    hint: 'pip install -c constraints.txt rich',
  },
  'adv-04': {
    name: 'pipx: isolierte CLI-Tools',
    instructions:
      'CLI-Tools sollen deine Projektumgebungen nicht verunreinigen. pipx gibt jedem Tool ein eigenes venv:\n\n' +
      '  pipx install rich\n\n' +
      'Das Tool landet in einer isolierten Umgebung (`tool-rich`) — deine Projektumgebungen bleiben sauber. Das Ziel duldet keine zusätzlichen Umgebungen (strictCleanup).',
    hint: 'pipx install rich',
  },
  'adv-05': {
    name: 'Python-Versionen',
    instructions:
      'Moderne Toolchains verwalten auch Python-Versionen:\n\n' +
      '  uv venv --python 3.11\n\n' +
      'erstellt eine uv-Umgebung mit festgelegtem CPython 3.11 (uv kann fehlende Interpreter sogar mit `uv python install 3.11` holen; pyenv macht dasselbe für normale venvs). Das Ziel prüft die Python-Version der Umgebung.',
    hint: 'uv venv --python 3.11',
  },
  'adv-06': {
    name: 'Reproduzierbarkeits-Capstone',
    instructions:
      'Deine dev-Umgebung ist drift: requests 2.31.0 + rich 13.7.1 — niemand erinnert sich, warum. Der Server muss EXAKT die Pins deines Teamkollegen laufen lassen (seine requirements.txt).\n\n' +
      'Rekonstruiere eine saubere `prod`-Umgebung NUR aus dem Artifact — fasse dev NICHT an:\n' +
      '1. python -m venv prod\n' +
      '2. activate prod (`source prod/bin/activate` — Windows: `prod\\Scripts\\activate`)\n' +
      '3. pip install -r requirements.txt\n' +
      '4. pip freeze (schreib prod\'s eigene requirements.txt)\n\n' +
      'Das Ziel prüft, dass prod den Pins entspricht UND dev unberührt bleibt. Drift wird durch Neuaufbau aus dem Artifact behoben, nicht durch Herumfummeln an der alten Umgebung.',
    hint: 'python -m venv prod  ·  source prod/bin/activate  ·  pip install -r requirements.txt  ·  pip freeze',
  },
  'adv-07': {
    name: 'Drei Ökosysteme, ein Rechner',
    instructions:
      'Capstone-Entscheidung — ein Rechner, drei Jobs, drei Tools:\n\n' +
      '1. GDAL (conda-only Geospatial) → conda-Umgebung `geo`\n' +
      '2. Gelockerter Python-Web-Stack (requests + rich) → uv-Projekt\n' +
      '3. Ein isoliertes CLI-Tool (rich als Demo) → pipx\n\n' +
      'Jedes Tool für seinen Job. Das Ziel prüft alle drei Umgebungen vom RICHTIGEN TYP plus die uv-Projektdateien — und duldet keine zusätzlichen Umgebungen.',
    hint: 'conda create -n geo python=3.11  ·  conda install gdal\nuv add requests rich\npipx install rich',
  },
  'sec-01': {
    name: 'Hash-verifizierte Installation',
    instructions:
      'Ein sicherheitsbewusster Teamkollege hat eine requirements.txt mit gepinnten `--hash`-Digests geschickt.\n' +
      'Hashs binden die Datei an das exakte Artefakt: ändert sich ein byte des Pakets, muss die Installation scheitern.\n\n' +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'Ziel: requests + rich installiert und verifiziert. (Simulator-Hinweis: Digests sind deterministische Ersatzwerte, keine echten PyPI-Hashs.)',
    hint: 'pip install --require-hashes -r requirements.txt',
  },
  'sec-02': {
    name: 'Manipulierter hash scheitert',
    instructions:
      'Dieselbe Datei — aber der rich-Digest wurde unterwegs ausgetauscht. pip muss die GESAMTE Transaktion ablehnen: ein fehlerhafter hash verunreinigt alles.\n\n' +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'Lies den Fehler: Er nennt das Paket, dessen hash nicht passt. Nichts wird installiert — diese Atomizität ist das Feature.',
    hint: 'pip install --require-hashes -r requirements.txt',
  },
  'sec-03': {
    name: 'Typosquatting',
    instructions:
      'Eine requirements.txt aus unbekanlicher Quelle: `requezts==1.0.0`. Etwas stimmt nicht — schau VERY closely auf den Namen, dann auf die WARNING-Meldung von pip.\n\n' +
      '1. Installiere es und lies die WARNING, die pip ausgibt\n' +
      '2. Repariere die Umgebung: der Teamkollege meinte `requests`\n\n' +
      'Das Ziel prüft: echtes Paket drin, Impostor raus.',
    hint: 'pip install requezts==1.0.0  ·  pip uninstall requezts  ·  pip install requests',
  },
  'deps-08': {
    name: 'Der Upgrade-Tanz',
    instructions:
      'Die Umgebung läuft mit requests 2.31.0 — es funktioniert, aber der Team-Standard ist die neueste Version.\n\n' +
      '1. `pip install --upgrade requests` (oder `-U`) — löst UNTER DEMSELBEN Constraints neu auf und ersetzt inplace\n' +
      '2. Schau auf den Versions-Chip; die transitiven Abhängigkeiten folgen dem Resolver\n\n' +
      'Upgrade ist nicht uninstall+install: der Resolver hält die Transaktion atomar und respektiert die Constraints, die der installierte Stack auferlegt.',
    hint: 'pip install --upgrade requests',
  },
  'deps-09': {
    name: 'Kompatible Releases',
    instructions:
      'Ein Pin sagt "genau diese". Ein Bereich sagt "einer davon". PEP 440 hat eine dritte Form:\n\n' +
      '  pip install "flask~=2.3"\n\n' +
      '`~=2.3` bedeutet ">=2.3, <3.0" — beliebig viele 2.3-x-Releases, nie einen neuen Minor. Der Resolver wählt 2.3.3, die neueste passende Version.\n\n' +
      'Kompatible Releases sind der Mittelweg zwischen Über-Pinning und offenen Bereichen.',
    hint: 'pip install "flask~=2.3"',
  },
  'uv-06': {
    name: 'Der veraltete Lock',
    instructions:
      "uv.lock ist ein SNAPSHOT, kein Live-Link. Diese Umgebung wurde aus dem Lock von letztem Monat installiert — requests 2.31.0, rich 13.7.1.\n\n" +
      '1. `uv lock` — pyproject.toml neu auflösen und uv.lock auffrischen\n' +
      '2. `uv sync` — GENAU den aufgefrischten Lock installieren\n\n' +
      'Nach `uv lock` allein ist die Umgebung noch veraltet: der Lock hat sich geändert, aber nichts wurde neu installiert. Sync ist die Installations-Hälfte des Paares.',
    hint: 'uv lock  ·  uv sync',
  },
  'sec-04': {
    name: 'Der fehlende Hash',
    instructions:
      "Die requirements.txt deines Teamkollegen trägt einen Hash bei requests... aber NICHT bei rich.\n\n" +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'pip lehnt die GESAMTE Transaktion ab: im --require-hashes-Modus muss jede Anforderung einen Digest tragen — eine stille Zeile zerstört die Garantie. Nichts wird installiert. Repariere die Datei (oder das Vertrauensmodell) und versuche es erneut.',
    hint: 'pip install --require-hashes -r requirements.txt  (lies den Fehler)',
  },
  'pip-08': {
    name: 'Der Mirror',
    instructions:
      'Aus manchen Netzen ist PyPI langsam oder unerreichbar — Teams lenken pip auf einen Mirror:\n\n' +
      '  pip install -i https://mirror.example.com/simple requests\n\n' +
      'Das `-i`-Flag (oder `pip config set global.index-url`) leitet JEDEN Download auf den angegebenen Index um. ' +
      'Der Simulator gibt den benutzten Index aus — in der echten Welt muss der Mirror dieselben Pakete tragen.\n\n' +
      'Installiere requests über den Mirror.',
    hint: 'pip install -i https://mirror.example.com/simple requests',
  },
  'pip-09': {
    name: 'Die Wartung',
    instructions:
      'Umgebungen altern. Zwei Wartungsbefehle halten sie ehrlich:\n\n' +
      '1. `pip list --outdated` — was hat neuere Versionen im Index\n' +
      '2. `python -m pip install -U pip` — pip selbst upgraden (der Installer ist auch ein Paket)\n\n' +
      'Das Ziel prüft: beide wurden ausgeführt. Wartung ist eine Gewohnheit, keine Krise: monatlich ausführen, nicht um 3 Uhr nachts während eines Vorfalls.',
    hint: 'pip list --outdated  ·  python -m pip install -U pip',
  },
  'deps-10': {
    name: 'Die Downgrade-Übung',
    instructions:
      'Ein Hotfix braucht das ALTE requests 2.31.0 — 2.32.3 hat etwas stromabwärts kaputtgemacht.\n\n' +
      '  pip install requests==2.31.0\n\n' +
      'Downgrade ist derselbe Mechanismus wie Upgrade: ein explizites Spec löst das Paket inplace neu auf. ' +
      'Kein uninstall nötig — der Resolver ersetzt, was da ist. (Deshalb ändert ein bloßes `pip install requests` ohne Spec niemals eine Version: das Fidelity-Gate.)',
    hint: 'pip install requests==2.31.0',
  },
  'conda-07': {
    name: 'Inventur und Aufräumen',
    instructions:
      'Bevor du anfasst, schauen: welche Umgebungen gibt es und was ist in der aktiven?\n\n' +
      '1. `conda env list` — das Umgebungs-Inventar\n' +
      '2. `conda list` — Pakete in der aktiven Umgebung\n' +
      '3. Entferne die verlassene `scratch`-Umgebung: `conda env remove -n scratch`\n\n' +
      'Das Ziel prüft: du hast inspectiert UND die richtige Umgebung entfernt (und `geo` am Leben gelassen).',
    hint: 'conda env list  ·  conda list  ·  conda env remove -n scratch',
  },
  'uv-07': {
    name: 'uv run',
    instructions:
      'uv run führt einen Befehl in der Umgebung aus — ohne Aktivierungs-Tanz:\n\n' +
      '1. Installiere pytest in die uv-Umgebung\n' +
      '2. `uv run pytest` — läuft in der Umgebung, nicht im System-python\n\n' +
      'Das Ziel prüft: pytest installiert UND über uv ausgeführt (die Engine merkt sich deine Befehle).',
    hint: 'uv pip install pytest  ·  uv run pytest',
  },
  'uv-08': {
    name: 'uv pip freeze',
    instructions:
      'uv spricht die pip-Sprache: `uv pip freeze` listet die Umgebung als Pins und — wie pip freeze — schreibt requirements.txt.\n\n' +
      '1. Installiere requests und rich in die uv-Umgebung\n' +
      '2. `uv pip freeze` → requirements.txt im Ledger\n\n' +
      'Dieselbe Artefakt wie `pip freeze`, anderes Tool — die Datei ist in beiden Fällen portabel.',
    hint: 'uv pip install requests rich  ·  uv pip freeze',
  },
  'adv-08': {
    name: 'pipx-Haltbarkeit',
    instructions:
      'Tools kommen und gehen. pipx behält ein Inventar:\n\n' +
      '1. `pipx install rich` — isolierte Tool-Umgebung\n' +
      '2. `pipx list` — was ist wo installiert\n\n' +
      'Das Ziel prüft: die isolierte Umgebung existiert UND du hast den Inventar-Befehl ausgeführt.',
    hint: 'pipx install rich  ·  pipx list',
  },
  'pip-10': {
    name: 'In welcher Umgebung bin ich?',
    instructions:
      'Der klassische Tag-eins-Bug: Installation in den falschen Interpreter. Weiß vor jeder Installation, wo du bist:\n\n' +
      '  python -c "import sys; print(sys.executable)"\n\n' +
      'Der Simulator antwortet mit dem Executable der AKTIVEN Umgebung. (Reale Gegenstücke: `which python` ' +
      'unter Linux/macOS, `where python` unter Windows.)\n\n' +
      'Führe die Prüfung einmal aus, damit das Ziel sie sieht.',
    hint: 'python -c "import sys; print(sys.executable)"',
  },
  'deps-11': {
    name: 'Wenn der Resolver aufgibt',
    instructions:
      'Ein Teamkollege hat werkzeug 2.3.8 gepinnt. Probier es mit flask:\n\n' +
      '  pip install flask werkzeug==2.3.8\n\n' +
      'Der Fehler nennt BEIDE Constraints: flask (neueste) braucht werkzeug>=3.0.0; der Pin sagt ==2.3.8.\n\n' +
      'Echtes pip backtrackt und findet flask 2.3.3 (braucht werkzeug>=2.3.7 — 2.3.8 passt). ' +
      'Der Resolver dieses Simulators ist gierig und gibt auf — also backtrackst DU: lies den Konflikt, ' +
      'finde die flask-Version, die zum Pin passt, und installiere sie explizit.',
    hint: 'pip install flask werkzeug==2.3.8  (beobachte den Fehlschlag)  ·  pip install flask==2.3.3 werkzeug==2.3.8',
  },
  'uv-11': {
    name: 'Die Orphans beschneiden',
    instructions:
      'Diese uv-Umgebung ist drift: requests 2.31.0 ist veraltet, und rich samt Abhängigkeiten sind ' +
      'Überbleibsel eines Experiments, das nie shipped wurde. Der Lock sagt: nur requests.\n\n' +
      '  uv sync\n\n' +
      'uv sync macht die Umgebung EXACT zu uv.lock: es upgradet Veraltetes und ENFERNT, was nicht im Lock ' +
      'steht — die Orphan-Bereinigung, die pip nie gab. (adv-06 lehrte die andere Antwort: aus dem Artifact ' +
      'neu bauen. Prune ist schneller; rebuild ist sauberer.)',
    hint: 'uv sync',
  },
  'adv-10': {
    name: 'Bau dein Paket',
    instructions:
      'pyproject.toml im Ledger beschreibt DEINE Bibliothek (mylib, braucht rich).\n\n' +
      '  pip install .\n\n' +
      'pip baut das Projekt (wheel) und installiert es — eine reguläre Installation, nicht editable. ' +
      'Quelländerungen erfordern eine Neuinstallation. (adv-11 vergleicht als Nächstes mit -e.)',
    hint: 'pip install .',
  },
  'adv-11': {
    name: 'Editable vs regulär',
    instructions:
      'Dieselbe Projekt, zwei Installationsarten:\n\n' +
      '1. `pip install .` — regulär: eine gebaute Kopie landet in site-packages; Quelländerungen bewirken ' +
      'NICHTS bis zur Neuinstallation\n' +
      '2. `pip uninstall mylib`\n' +
      '3. `pip install -e .` — editable: ein Zeiger auf den Quell; Änderungen wirken sofort\n\n' +
      'Das Ziel prüft: der FINALE Zustand ist editable (der Flag ist jetzt Teil der Umgebung).',
    hint: 'pip install .  ·  pip uninstall mylib  ·  pip install -e .',
  },
  'p-01': {
    name: 'poetry new',
    instructions:
      'Poetry startet Projekte anders — das Tool besitzt die Projektdatei:\n\n' +
      '  poetry new myapp\n\n' +
      'Im Ledger siehst du pyproject.toml auftauchen (der Simulator schreibt es in den Projekt-Root, ' +
      'nicht in einen Unterordner — offengelegt). Weiter: poetry add.',
    hint: 'poetry new myapp',
  },
  'p-02': {
    name: 'poetry add',
    instructions:
      'Füge die erste Abhängigkeit hinzu — poetry trägt sie in pyproject.toml ein, installiert sie ' +
      'in .venv und schreibt poetry.lock:\n\n' +
      '  poetry add flask\n\n' +
      'Alle drei Artefakte erscheinen im Ledger.',
    hint: 'poetry add flask',
  },
  'p-03': {
    name: 'Lock auffrischen',
    instructions:
      'poetry.lock ist ein SNAPSHOT. Diese Umgebung wurde aus dem Lock von letztem Monat installiert ' +
      '(requests 2.31.0, rich 13.7.1).\n\n' +
      '  poetry lock\n\n' +
      'Löst neu auf und schreibt das Artefakt neu — dieselbe Lektion wie uv lock: der Lock hat sich ' +
      'geändert, aber noch wurde nichts installiert.',
    hint: 'poetry lock',
  },
  'p-04': {
    name: 'poetry install',
    instructions:
      'Ein leerer Rechner, ein vollständiger Lock. poetry install erstellt .venv und installiert ' +
      'GENAU die Lock-Menge — nicht die neuesten PyPI-Versionen, die gelockten:\n\n' +
      '  poetry install',
    hint: 'poetry install',
  },
  'p-05': {
    name: 'poetry remove',
    instructions:
      'Das Produkt hat rich gestrichen:\n\n' +
      '  poetry remove rich\n\n' +
      'poetry entfernt es aus pyproject.toml, deinstalliert es und invalidiert poetry.lock ' +
      '(wird beim nächsten lock/install neu erzeugt) — dieselbe Lektion wie uv remove.',
    hint: 'poetry remove rich',
  },
  'p-06': {
    name: 'poetry show',
    instructions:
      'Inspektion mit poetrys eigenen Augen:\n\n' +
      '1. `poetry show` — die Tabelle der Pakete in der Umgebung\n' +
      '2. `poetry show --tree` — der Abhängigkeitsbaum\n\n' +
      'Das Ziel prüft: beide wurden ausgeführt (die Engine merkt sich deine Befehle).',
    hint: 'poetry show  ·  poetry show --tree',
  },
  'x-03': {
    name: 'poetry.lock vs freeze',
    instructions:
      'Ein Stack, zwei Artefakt-Philosophien:\n\n' +
      '1. poetry-Welt: `poetry add requests` → poetry.lock — Resolver-Output mit vollständigem ' +
      'gelöstem Graph\n' +
      '2. pip-Welt: `pip freeze` in derselben Umgebung → requirements.txt — flache Pins\n\n' +
      'Mache beides, dann vergliche die beiden Dateien im Ledger: der Lock trägt den gelösten ' +
      'Graph; freeze listet nur, was installiert ist.',
    hint: 'poetry add requests  ·  pip freeze',
  },
  'uv-12': {
    name: 'Der 3.9-Server',
    instructions:
      'pyproject.toml deklariert `requires-python = ">=3.10"`, aber die .venv des Servers läuft mit 3.9.\n\n' +
      '1. Probiere `uv sync` — lies den Fehler: uv verweigert Interpreter unterhalb von requires-python.\n' +
      '2. Fix: `uv sync --python 3.11` — uv holt einen verwalteten CPython 3.11 und fährt fort.\n\n' +
      'requires-python ist ein Vertrag mit deinen Nutzern: der Fehler ist der Vertrag, der sich selbst durchsetzt.',
    hint: 'uv sync  (beobachte den Fehlschlag)  ·  uv sync --python 3.11',
  },
  'uv-13': {
    name: 'Das CI-Idiom',
    instructions:
      'Ein CI-Job darf nicht neu resolvier: installiere EXACT was der Lock sagt.\n\n' +
      'Dieser Lock stammt aus einer älteren Ära (requests 2.31.0). Drei Sync-Modi:\n' +
      '- `uv sync` — re-locked automatisch bei Veraltung (bequem, aber CI driftet)\n' +
      '- `uv sync --frozen` — berührt den Lock nie; installiert EXACT den Geschriebenen\n' +
      '- `uv sync --locked` — verweigert bei veraltetem Lock (lauter Fehler)\n\n' +
      'CI will --frozen (oder --locked mit frischem Lock). Installiere diesen Lock frozen.',
    hint: 'uv sync --frozen',
  },
  'uv-14': {
    name: 'Dev-Deps gehören nicht nach prod',
    instructions:
      'Diese Umgebung wurde MIT Dev-Abhängigkeiten synchronisiert — pytest samt Deps ist drin. ' +
      'Production sollte sie nicht tragen:\n\n' +
      '  uv sync --no-dev\n\n' +
      'uv sync --no-dev installiert den Runtime-Graph und PRUNET die Dev-Pakete, die nicht Teil ' +
      'davon sind. Dieselbe exact-sync-Garantie, kleinere Menge.',
    hint: 'uv sync --no-dev',
  },
  'x-04': {
    name: 'Das Legacy-Projekt migrieren',
    instructions:
      'Das Team hat dir eine legacy requirements.txt gegeben. Migriere sie in ein uv-Projekt — artefakt-first:\n\n' +
      '1. `uv init` — Projekt starten (pyproject.toml)\n' +
      '2. `uv add requests==2.32.3 rich==13.9.4` — die PINS mitnehmen; uv schreibt pyproject + ' +
      'uv.lock und installiert\n\n' +
      'Das Ziel prüft die neuen Artefakte UND die syncte Umgebung. Ab jetzt fährt CI `uv sync` — ' +
      'nicht mehr pip install -r.',
    hint: 'uv init  ·  uv add requests==2.32.3 rich==13.9.4',
  },
  'adv-09': {
    name: 'pipx vs uv tool',
    instructions:
      'adv-04 lehrte pipx: CLI-Tools bekommen isolierte venvs. Das Ökosystem konsolidierte — uv ' +
      'vergrößerte dieselbe Idee:\n\n' +
      '  uv tool install rich\n\n' +
      'Dieselbe Isolation (tool-rich-Umgebung), ein Tool weniger zu verwalten: uv tool/uvx kommt ' +
      'mit uv. Faustregel: schon auf uv → uv tool; sonst funktioniert pipx genauso. Das Ziel ' +
      'prüft die isolierte Umgebung.',
    hint: 'uv tool install rich',
  },
  'sec-05': {
    name: 'Was hat der Index?',
    instructions:
      'Bevor du pinnst, sieh dir den Index mit eigenen Augen an:\n\n' +
      '1. `pip index versions requests` — jede Version, die der Index führt\n' +
      '2. Installiere die neueste gelistete Version\n\n' +
      'Zwei Warnungen: `pip index` ist in echtem pip experimentell (die Gewohnheit ist die Lektion), ' +
      'und Vorsicht mit `--extra-index-url` — ein bösartiges Paket auf einem Extra-Index kann Namen ' +
      'schatten, aus denen du nie installieren wolltest (Dependency Confusion). Der Simulator warnt, ' +
      'wenn du es benutzt.',
    hint: 'pip index versions requests  ·  pip install requests==2.32.3',
  },
  'sec-06': {
    name: 'Der Audit-Zyklus',
    instructions:
      'Ein CI-Gate führt pip-audit aus (Advisory-Datenbank — simuliert; echte Advisories, verifizierte IDs):\n\n' +
      '1. `pip-audit` — requests 2.31.0 löst DREI Advisories aus (das Gate wird rot)\n' +
      '2. Upgrade auf die neueste Version im Index: `pip install requests==2.32.3`\n' +
      '3. `pip-audit` erneut — lies, was übrig ist\n\n' +
      'Die neueste Version in diesem Simulator-Index (2.32.3) bereinigt CVE-2024-35195, aber ' +
      'CVE-2024-47081 braucht 2.32.4 und CVE-2026-25645 braucht 2.33.0 — noch nicht in diesem Index. ' +
      'Die Lektion: "latest" heißt nicht "gepatcht". Nach jedem Upgrade erneut auditieren und ' +
      'Fix-Verfügbarkeit verfolgen.',
    hint: 'pip-audit  ·  pip install requests==2.32.3  ·  pip-audit',
  },
  'sec-07': {
    name: 'Die manipulierte Attestation',
    instructions:
      'Deine Supply-Chain-Policy verlangt Attestationen: jede gepinnte Anforderung muss eine ' +
      'verifizierte sigstore-artige Attestation tragen (--require-attestations).\n\n' +
      "Die requirements.txt hat gültige Hashes — aber rich's Attestations-Datensatz wurde unterwegs " +
      'ausgetauscht.\n\n' +
      '  pip install --require-attestations -r requirements.txt\n\n' +
      'pip lehnt die GESAMTE Transaktion ab: eine schlechte Attestation verunreinigt alles ' +
      '(dieselbe Atomizität wie Hashes). Nichts wird installiert.',
    hint: 'pip install --require-attestations -r requirements.txt  (lies den Fehler)',
  },
  'cap-01': {
    name: 'Die frische Maschine',
    instructions:
      'Abschlussübung 1 — eine brandneue CI-Maschine. Das Team hat dir seine legacy requirements.txt ' +
      'gegeben. Baue die Umgebung NUR aus dem Artefakt und beweise dann den Round-Trip:\n\n' +
      '1. `python -m venv .venv`\n' +
      '2. Aktiviere sie (`source .venv/bin/activate`)\n' +
      '3. `pip install -r requirements.txt`\n' +
      '4. `pip freeze` — schreib die eigene requirements.txt der Umgebung und vergleiche mit dem Input\n\n' +
      'Das Ziel prüft die gebaute Umgebung UND das freeze-Artefakt. Kein vorhandener Zustand — ' +
      'das ist die frische-Maschine-Geschichte von Anfang bis Ende.',
    hint: 'python -m venv .venv  ·  source .venv/bin/activate  ·  pip install -r requirements.txt  ·  pip freeze',
  },
  'cap-02': {
    name: 'Ein Lock, zwei Welten',
    instructions:
      'Abschlussübung 2 — ein uv-Projekt, zwei Umgebungen daraus:\n\n' +
      '1. `uv sync` — die Dev-Maschine: alles, was der Lock trägt (runtime + dev)\n' +
      '2. `uv sync --no-dev` — die Prod-Maschine: nur runtime, dev-Pakete werden weggeschnitten\n\n' +
      'Dieselbe Lock-Datei, dieselbe exact-sync-Garantie beide Male. Das Ziel prüft den FINALLEN ' +
      'Zustand: requests drin, pytest draußen, Umgebung gelockt.',
    hint: 'uv sync  ·  uv sync --no-dev',
  },
  'cap-03': {
    name: 'Die gehärtete Migration',
    instructions:
      'Abschlussübung 3 — die ganze Geschichte auf einem Rechner. Das Legacy-Team gibt dir eine ' +
      'requirements.txt; du modernisierst UND härtestest:\n\n' +
      '1. `uv init` — das uv-Projekt starten\n' +
      '2. `uv add requests==2.32.3 rich==13.9.4` — die Pins mitnehmen; lock + Installation\n' +
      '3. `uv tool install rich` — das CLI-Tool bekommt eine isolierte Umgebung (uv tool, nicht pipx)\n' +
      '4. `uv sync --locked` — das CI-Gate: beweise, dass der Lock frisch ist\n\n' +
      'Das Ziel prüft das migrierte Projekt, das isolierte Tool und das CI-Gate.',
    hint: 'uv init  ·  uv add requests==2.32.3 rich==13.9.4  ·  uv tool install rich  ·  uv sync --locked',
  },
  'pip-11': {
    name: 'Das System sehen',
    instructions:
      'Manche Tools brauchen Pakete, die im SYSTEM-python leben (Distro-Tools, ' +
      'Jupyter-Kernels):\n\n' +
      '  python -m venv .venv --system-site-packages\n\n' +
      'Das venv kann dann systeminstallierte Pakete über PATH sehen — das ' +
      'Schlupfloch, wenn Isolation zu viel ist. Bevorzuge einfache venvs; nutze ' +
      'das, wenn du weißt, warum.\n\n' +
      '1. Erstelle das venv mit dem Flag\n' +
      '2. Aktiviere es\n\n' +
      'Das Ziel prüft, dass das Flag an der Umgebung aufgezeichnet ist.',
    hint: 'python -m venv .venv --system-site-packages  ·  source .venv/bin/activate',
  },
  'conda-08': {
    name: 'Kanäle',
    instructions:
      'Conda-Pakete kommen aus Kanäle. `defaults` (Anaconda) ist der Standard; ' +
      'conda-forge ist der Community-Kanal — neuere Pakete, schnellere Updates.\n\n' +
      '1. `conda create -n geo python=3.11`\n' +
      '2. `conda install -c conda-forge gdal` — Kanal explizit pinnen (oder `conda-forge::gdal`)\n\n' +
      'Das Ziel prüft gdal UND seinen aufgezeichneten Kanal. Echtes conda trackt ' +
      'Kanäle pro Paket mit vollständiger Repodata; der Simulator zeichnet einen ' +
      'Kanal pro Befehl auf (offengelegt).',
    hint: 'conda create -n geo python=3.11  ·  conda install -c conda-forge gdal',
  },
  'uv-15': {
    name: 'Das Interpreter-Regal',
    instructions:
      'uv verwaltet Python-Versionen selbst. Das Regal:\n\n' +
      '1. `uv python list` — welche verwalteten CPython-Builds verfügbar sind\n' +
      '2. `uv python install 3.11` — einen bestimmten Interpreter vorladen\n' +
      '3. `uv venv --python 3.11` — die Umgebung darauf erstellen\n\n' +
      'Echtes uv lädt fehlende Interpreter on demand herunter — die expliziten ' +
      'Befehle geben Kontrolle (und CI-Reproduzierbarkeit).',
    hint: 'uv python list  ·  uv python install 3.11  ·  uv venv --python 3.11',
  },
  'x-05': {
    name: 'Legacy migrieren — der poetry-Weg',
    instructions:
      'x-04 hat eine legacy requirements.txt mit uv migriert. Dasselbe Ziel mit poetry:\n\n' +
      '1. `poetry new legacy-shop` — das Projekt starten\n' +
      '2. `poetry add requests==2.32.3 rich==13.9.4` — die Pins mitnehmen; poetry ' +
      'schreibt pyproject + poetry.lock und installiert\n\n' +
      'Vergleiche mit x-04: dieselben Artefakte konzeptionell, anderes Tool. ' +
      'Das Ziel prüft die poetry-Artefakte UND die syncte Umgebung.',
    hint: 'poetry new legacy-shop  ·  poetry add requests==2.32.3 rich==13.9.4',
  },
};
