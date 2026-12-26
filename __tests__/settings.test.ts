import { defaultSettings, parseSettings } from '@/features/settings/schema';

test('missing or corrupt data gives defaults', () => {
  for (const json of [null, '', '{', 'null', '3']) expect(parseSettings(json)).toEqual(defaultSettings);
});

test('valid values survive and invalid ones fall back', () => {
  const parsed = parseSettings('{"adBlockMode":"strict","wifiOnly":"yes","defaultSpeed":9,"toString":true}');
  expect(parsed).toEqual({ ...defaultSettings, adBlockMode: 'strict' });
});
