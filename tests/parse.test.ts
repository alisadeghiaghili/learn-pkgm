import { describe, expect, it } from 'vitest';
import { parseCommand, splitCommands, tokenize } from '../src/commands/parse';
import {
  matchVersionExact,
  parseRequirement,
  getPackage,
} from '../src/core/registry';

describe('tokenize', () => {
  it('splits on whitespace and respects quotes', () => {
    expect(tokenize("pip install 'flask==3.0.3'")).toEqual([
      'pip',
      'install',
      'flask==3.0.3',
    ]);
  });
});

describe('parseCommand', () => {
  it('parses pip install', () => {
    const cmd = parseCommand('pip install requests==2.32.3');
    expect(cmd?.tool).toBe('pip');
    expect(cmd?.action).toBe('install');
    expect(cmd?.args).toEqual(['requests==2.32.3']);
  });

  it('parses python -m venv', () => {
    const cmd = parseCommand('python -m venv .venv');
    expect(cmd?.tool).toBe('shell');
    expect(cmd?.action).toBe('venv');
    expect(cmd?.args).toEqual(['.venv']);
  });

  it('parses conda create -n', () => {
    const cmd = parseCommand('conda create -n geo python=3.11');
    expect(cmd?.tool).toBe('conda');
    expect(cmd?.action).toBe('create');
    expect(cmd?.flags['name']).toBe('geo');
  });

  it('parses uv add', () => {
    const cmd = parseCommand('uv add flask');
    expect(cmd?.tool).toBe('uv');
    expect(cmd?.action).toBe('add');
    expect(cmd?.args).toEqual(['flask']);
  });

  it('splits semicolon lists', () => {
    expect(splitCommands('pip install a; pip install b')).toEqual([
      'pip install a',
      'pip install b',
    ]);
  });
});

describe('registry', () => {
  it('normalizes names', () => {
    expect(parseRequirement('Flask==3.0.3').name).toBe('flask');
    expect(parseRequirement('python_dateutil').name).toBe('python-dateutil');
  });

  it('matches versions strictly', () => {
    expect(matchVersionExact(['2.32.3', '2.31.0'], '==2.31.0')).toBe('2.31.0');
    expect(matchVersionExact(['2.32.3', '2.31.0'], '>=2.32')).toBe('2.32.3');
    expect(matchVersionExact(['2.32.3'], '==2.0.0')).toBeNull();
  });

  it('knows conda-only packages', () => {
    expect(getPackage('gdal')?.condaOnly).toBe(true);
    expect(getPackage('requests')?.condaOnly).toBeUndefined();
  });
});
