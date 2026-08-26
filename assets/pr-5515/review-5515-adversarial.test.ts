import {describe, expect, it} from 'vitest';
import {
  createIncrementalState,
  getIncrementalParseWork,
  parseMarkdown,
  parseMarkdownIncremental,
} from './parser';
import type {ParseOptions} from './parser';

const documents = {
  mixed: [
    '# Title',
    '',
    'Paragraph with **bold**, *italic*, `code`, [inline](https://example.com), and ![alt](/img.png).',
    '',
    '> Quote one',
    '> Quote two',
    '',
    '- [ ] Task one',
    '- [x] Task two',
    '',
    '1. First',
    '',
    '2. Second',
    '',
    '| Left | Center | Right |',
    '| :--- | :---: | ---: |',
    '| a | b | c |',
    '',
    '---',
    '',
    'Tail',
  ].join('\n'),
  fences: [
    '# Before',
    '',
    '```ts',
    'const union = a | b;',
    '',
    '- not a list',
    '````',
    'still code',
    '```',
    '',
    '~~~python',
    'print("x")',
    '~~~~',
    '',
    'After',
  ].join('\n'),
  definitions: [
    'Use [alpha], [beta][b], and ![logo][img].',
    '',
    '[alpha]: /first',
    '',
    'Middle with [alpha].',
    '',
    '[alpha]: /ignored',
    '[b]: https://example.com/b',
    '[img]: /image.png',
    '',
    'After',
  ].join('\n'),
  unsafeDefinitions: [
    'Use [bad] and ![bad image][img].',
    '',
    '[bad]: javascript:alert(1)',
    '[img]: data:text/html,boom',
    '',
    'After',
  ].join('\n'),
  crlf: '# One\r\n\r\nParagraph\r\n\r\n- A\r\n- B\r\n\r\nTail',
  duplicateHeadings: '# Same\n\n# Same\n\n## Same\n\nTail',
  nested: [
    '> Quote',
    '> - nested one',
    '> - nested two',
    '',
    '- outer',
    '  - inner',
    '',
    'Tail',
  ].join('\n'),
} as const;

const optionSets: Array<{name: string; options?: ParseOptions}> = [
  {name: 'default'},
  {name: 'ranges', options: {sourceRanges: true}},
  {name: 'autolink', options: {autolink: 'gfm'}},
  {name: 'ranges+autolink', options: {sourceRanges: true, autolink: 'gfm'}},
];

function incremental(input: string, state = createIncrementalState(), options?: ParseOptions) {
  return options == null
    ? parseMarkdownIncremental(input, state)
    : parseMarkdownIncremental(input, state, options);
}

describe('review #5515 append-only semantic equivalence', () => {
  for (const [documentName, document] of Object.entries(documents)) {
    for (const {name: optionName, options} of optionSets) {
      it(`${documentName}, ${optionName}: every character boundary matches a fresh state`, () => {
        const state = createIncrementalState();
        for (let end = 1; end <= document.length; end++) {
          const input = document.slice(0, end);
          const actual = incremental(input, state, options);
          const fresh = incremental(input, createIncrementalState(), options);
          expect(actual, `prefix ${end}/${document.length}`).toEqual(fresh);
        }
      });
    }

    it(`${documentName}: final result is independent of chunk size`, () => {
      const expected = parseMarkdown(document);
      for (let chunkSize = 1; chunkSize <= Math.min(31, document.length); chunkSize++) {
        const state = createIncrementalState();
        for (let end = chunkSize; end < document.length; end += chunkSize) {
          incremental(document.slice(0, end), state);
        }
        expect(incremental(document, state), `chunk size ${chunkSize}`).toEqual(expected);
      }
    });
  }
});

describe('review #5515 resets and replacements', () => {
  it('resets through empty input before a new stream', () => {
    const state = createIncrementalState();
    incremental('# Alpha\n\nOld body\n\nTail', state);
    incremental('', state);
    const replacement = '# Bravo\n\nNew body\n\nTail';
    expect(incremental(replacement, state)).toEqual(
      incremental(replacement, createIncrementalState()),
    );
  });

  it('resets when the replacement is shorter than the settled prefix', () => {
    const state = createIncrementalState();
    incremental('# Alpha\n\nOld body\n\nTail', state);
    const replacement = '# New';
    expect(incremental(replacement, state)).toEqual(
      incremental(replacement, createIncrementalState()),
    );
  });

  it('reparses a same-length replacement of settled text', () => {
    const state = createIncrementalState();
    incremental('# Alpha\n\nOld body\n\nTail', state);
    const replacement = '# Bravo\n\nNew body\n\nTail';
    expect(replacement).toHaveLength('# Alpha\n\nOld body\n\nTail'.length);
    expect(incremental(replacement, state)).toEqual(
      incremental(replacement, createIncrementalState()),
    );
  });

  it('reparses a longer replacement of settled text', () => {
    const state = createIncrementalState();
    incremental('# Alpha\n\nOld body\n\nTail', state);
    const replacement = '# Replaced heading\n\nNew and longer body\n\nTail';
    expect(incremental(replacement, state)).toEqual(
      incremental(replacement, createIncrementalState()),
    );
  });

  it('allows the unsettled tail to be replaced', () => {
    const state = createIncrementalState();
    incremental('# Stable\n\nTail one', state);
    const replacement = '# Stable\n\nTail two is longer';
    expect(incremental(replacement, state)).toEqual(
      incremental(replacement, createIncrementalState()),
    );
  });

  it('does not mutate a previously returned public parse result', () => {
    const state = createIncrementalState();
    const first = incremental('# Stable\n\nTail one', state);
    const snapshot = structuredClone(first);
    incremental('# Stable\n\nTail two is longer', state);
    expect(first).toEqual(snapshot);
  });
});

describe('review #5515 deterministic work counts', () => {
  it('compares cumulative old-algorithm work with tail work at realistic N', () => {
    const section =
      'Fixed-length paragraph with enough text to cross a stream boundary.\n\n';
    const rows = [20, 200, 1000, 2000].map(sections => {
      const state = createIncrementalState();
      let input = '';
      let oldSplitCharacters = 0;
      let oldBoundaryLines = 0;
      let oldDefinitionCharacters = 0;
      let oldRenderedBlocks = 0;
      let newSplitCharacters = 0;
      let newBoundaryLines = 0;
      let newDefinitionCharacters = 0;
      let newRenderedBlocks = 0;
      for (let index = 0; index < sections; index++) {
        input += section;
        const result = incremental(input, state);
        const work = getIncrementalParseWork(state);
        oldSplitCharacters += input.length;
        oldBoundaryLines += input.split('\n').length;
        oldDefinitionCharacters += input.length;
        oldRenderedBlocks += result.length;
        newSplitCharacters += work.splitCharacters;
        newBoundaryLines += work.boundaryLines;
        newDefinitionCharacters += work.definitionCharacters;
        newRenderedBlocks += work.renderedBlocks;
      }
      return {
        sections,
        oldSplitCharacters,
        newSplitCharacters,
        oldBoundaryLines,
        newBoundaryLines,
        oldDefinitionCharacters,
        newDefinitionCharacters,
        oldRenderedBlocks,
        newRenderedBlocks,
      };
    });
    console.log(`REVIEW_5515_WORK=${JSON.stringify(rows)}`);
    expect(rows.map(row => row.newSplitCharacters)).toEqual(
      rows.map(row => row.sections * (section.length + 2) - 2),
    );
  });
});
