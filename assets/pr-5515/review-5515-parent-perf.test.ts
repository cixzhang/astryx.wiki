import {describe, expect, it} from 'vitest';
import {createIncrementalState, parseMarkdownIncremental} from './parser';

describe('review #5515 parent operation counts', () => {
  it('counts the cumulative inputs traversed by the parent implementation', () => {
    const section =
      'Fixed-length paragraph with enough text to cross a stream boundary.\n\n';
    const rows = [20, 200, 1000, 2000].map(sections => {
      const state = createIncrementalState();
      let input = '';
      let splitCharacters = 0;
      let boundaryLines = 0;
      let definitionCharacters = 0;
      let renderedBlocks = 0;
      for (let index = 0; index < sections; index++) {
        input += section;
        const result = parseMarkdownIncremental(input, state);
        splitCharacters += input.length;
        boundaryLines += input.split('\n').length;
        definitionCharacters += input.length;
        renderedBlocks += result.length;
      }
      return {
        sections,
        splitCharacters,
        boundaryLines,
        definitionCharacters,
        renderedBlocks,
      };
    });
    console.log(`REVIEW_5515_PARENT_WORK=${JSON.stringify(rows)}`);
    expect(rows).toHaveLength(4);
  });
});
