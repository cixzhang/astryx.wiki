import {describe, expect, it} from 'vitest';
import {createIncrementalState, parseMarkdownIncremental} from './parser';

const parse = (input: string, state = createIncrementalState()) =>
  parseMarkdownIncremental(input, state);

describe('review #5515 replacement and snapshot compatibility', () => {
  it('reparses a same-length replacement of settled text', () => {
    const state = createIncrementalState();
    parse('# Alpha\n\nOld body\n\nTail', state);
    const replacement = '# Bravo\n\nNew body\n\nTail';
    expect(parse(replacement, state)).toEqual(parse(replacement));
  });

  it('reparses a longer replacement of settled text', () => {
    const state = createIncrementalState();
    parse('# Alpha\n\nOld body\n\nTail', state);
    const replacement = '# Replaced heading\n\nNew and longer body\n\nTail';
    expect(parse(replacement, state)).toEqual(parse(replacement));
  });

  it('does not mutate an earlier returned parse result', () => {
    const state = createIncrementalState();
    const first = parse('# Stable\n\nTail one', state);
    const snapshot = structuredClone(first);
    parse('# Stable\n\nTail two is longer', state);
    expect(first).toEqual(snapshot);
  });
});
