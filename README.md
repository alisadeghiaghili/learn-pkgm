# LearnPkgM

Interactive package & environment management tutorial for **pip**, **conda**, and **uv**.

Inspired by [learnGitBranching](https://github.com/pcottle/learnGitBranching): a
sandbox, level series, live state visualization, undo/reset, and command golf —
but the state is Python environments and dependency graphs instead of commits.

## Why

Git branching is invisible until you draw it. Packaging is the same problem:
venvs, transitive wheels, lockfiles, conda envs, and project metadata only click
when you *see* the graph change under each command.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine + level solutions
npm run build    # static bundle in dist/
```

## Modes

- **Sandbox** (default) — free exploration. `undo`, `reset`, `help`.
- **Levels** — type `levels` or `level pip-01`. Goal checklist fills live;
  solve under par for golf credit.

## Tool surface (simulated)

| Tool | Commands |
|------|----------|
| venv | `python -m venv NAME`, `activate NAME`, `deactivate` |
| pip | `install`, `install -r`, `uninstall`, `list`, `freeze`, `show`, `check` |
| conda | `create -n`, `install`, `remove`, `list`, `env list`, `env export`, `env create -f` |
| uv | `venv`, `pip install/list/freeze/uninstall`, `init`, `add`, `remove`, `lock`, `sync`, `run` |
| meta | `levels`, `level <id>`, `goal`, `hint`, `solution`, `undo`, `reset`, `clear`, `sandbox` |

`pip freeze` writes `requirements.txt` (same effect as `pip freeze > requirements.txt`).
`conda env export` writes `environment.yml` and locks the env.
`uv add` / `uv lock` / `uv sync` maintain `pyproject.toml` + `uv.lock`.

## Level series

1. **pip basics** — venv, install, pin, uninstall
2. **pip deps** — transitive trees, requirements.txt, conflicts, freeze
3. **conda** — create, non-Python stacks (GDAL), environment.yml
4. **uv** — venv, project mode, lock & sync
5. **cross-tool** — when to pick which; freeze vs lock

## Architecture

```
src/
  core/       pure domain: types, registry, resolver, state, compare
  commands/   parse + execute (pip / conda / uv / shell)
  levels/     level definitions (start + goal + solution)
  viz/        SVG environment cards + dependency DAG
  ui/         terminal, level rail, HUD
tests/        vitest — solutions must satisfy their own goals
```

- **No DOM in `core/`** — the engine is unit-testable headlessly.
- **Goal compare** mirrors LGB's TreeCompare: env kinds, python, package sets,
  project files, lock state, optional asserts.
- **Resolver** is a constraint accumulator over a curated mock index (requests,
  flask, pandas, rich, conda-only GDAL, …) so conflict drills work offline.

## Teaching model

| Concept | Where it lands |
|---------|----------------|
| isolation | venv / conda env / uv venv cards |
| transitive deps | dependency DAG |
| pins vs ranges | `==`, `>=`, `~=` resolution |
| freeze vs lock | requirements.txt vs uv.lock |
| conda vs pip | `gdal` refuses pip, accepts conda |
| project metadata | pyproject.toml + uv add/remove |

## License

MIT
