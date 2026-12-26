import { truncateMiddleParts } from '../src/data/truncate-middle';

describe('truncateMiddleParts without Intl.Segmenter', () => {
  for (const cluster of ['👩‍👩‍👧‍👦', '👍🏽', 'e\u0301', '✈️', '🇰🇷']) {
    it(`keeps ${cluster} intact at the cut`, () => {
      const original = Object.getOwnPropertyDescriptor(Intl, 'Segmenter');
      Object.defineProperty(Intl, 'Segmenter', { configurable: true, value: undefined });
      try {
        const prefix = `/a/${cluster}`;
        expect(truncateMiddleParts(prefix + cluster, { end: 1 })).toEqual({
          start: prefix,
          end: cluster,
        });
      } finally {
        if (original) Object.defineProperty(Intl, 'Segmenter', original);
        else Reflect.deleteProperty(Intl, 'Segmenter');
      }
    });
  }
});
