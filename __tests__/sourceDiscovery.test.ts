import { parseExposedVideoSources } from '@/features/downloads/sourceDiscovery';

describe('parseExposedVideoSources', () => {
  const page = 'https://cinejoy.pk/watch/title';
  it('keeps supported HTTPS direct files and HLS manifests', () => {
    const result = parseExposedVideoSources([
      { src: '/media/movie.mp4', type: 'video/mp4' },
      { src: 'https://cdn.example/movie.m3u8' },\n      { src: 'https://cdn.example/video?id=123', type: 'video/mp4', quality: '1080p' },
      { src: 'https://cdn.example/poster.jpg' },
    ], page);
    expect(result).toHaveLength(3);
    expect(result[0].kind).toBe('file');
    expect(result[0].url).toBe('https://cinejoy.pk/media/movie.mp4');
    expect(result[1].kind).toBe('hls');\n    expect(result[2].kind).toBe('file');\n    expect(result[2].quality).toBe('1080p');
  });

  it('rejects non-HTTPS, invalid, duplicate, and unsupported inputs', () => {
    const result = parseExposedVideoSources([
      { src: 'http://cdn.example/movie.mp4' },
      { src: 'javascript:alert(1)' },
      { src: 'https://cdn.example/poster.jpg' },
      { src: 'https://cdn.example/movie.mp4' },
      { src: 'https://cdn.example/movie.mp4' },
      { src: 'not a url' },
    ], page);
    expect(result).toHaveLength(1);
  });

  it('returns no sources for malformed page URLs or non-array messages', () => {
    expect(parseExposedVideoSources({}, page)).toEqual([]);
    expect(parseExposedVideoSources([{src:'/movie.mp4'}], 'not-a-url')).toEqual([]);
  });
});
