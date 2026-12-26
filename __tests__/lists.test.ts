import { fixtures } from '@/dev/fixtures';
import { selectDownloads } from '@/features/downloads/list';
import { selectLibrary } from '@/features/library/select';

const ids = (items: { id: string }[]) => items.map((i) => i.id);

test('downloads filter, sort and search', () => {
  expect(ids(selectDownloads(fixtures, { filter: 'all', sort: 'newest', query: '' }))).toEqual(['f1', 'f2', 'f3', 'f4', 'f5']);
  expect(ids(selectDownloads(fixtures, { filter: 'completed', sort: 'size', query: '' }))).toEqual(['f5', 'f4']);
  expect(ids(selectDownloads(fixtures, { filter: 'active', sort: 'title', query: ' SP' }))).toEqual(['f2']);
});

test('library separates unfinished from finished videos', () => {
  const library = selectLibrary(fixtures);
  expect(ids(library.continueWatching)).toEqual(['f4']);
  expect(ids(library.finished)).toEqual(['f5']);
  expect(ids(library.history)).toEqual(['f4', 'f5']);
});
