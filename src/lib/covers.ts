const defaultCovers = [
  '/img/blog/cover-1.svg',
  '/img/blog/cover-2.svg',
  '/img/blog/cover-3.svg',
  '/img/blog/cover-4.svg',
  '/img/blog/cover-5.svg',
  '/img/blog/cover-6.svg',
  '/img/blog/cover-7.svg',
  '/img/blog/cover-8.svg',
  '/img/blog/cover-9.svg',
  '/img/blog/cover-10.svg',
];

export function getPostCover(explicitCover?: string | null, title = '', index = 0, _body?: string): string {
  if (
    explicitCover &&
    typeof explicitCover === 'string' &&
    (explicitCover.startsWith('/img/') || explicitCover.startsWith('https://'))
  ) {
    return explicitCover;
  }
  if (title) {
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
      hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
    }
    return defaultCovers[(hash + index * 3) % defaultCovers.length];
  }
  return defaultCovers[index % defaultCovers.length];
}
