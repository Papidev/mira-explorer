// Replaces jsdom's matchMedia so width queries such as "(width < 48rem)" follow window.innerWidth:
// a test sets the viewport with `window.innerWidth = 390`; other queries never match.
if (typeof window !== "undefined") {
  const matches = (query: string) => {
    const width = /^\(width (<|>=) ([\d.]+)rem\)$/.exec(query);
    if (!width) return false;
    const breakpoint = Number(width[2]) * 16;
    return width[1] === "<" ? window.innerWidth < breakpoint : window.innerWidth >= breakpoint;
  };
  window.matchMedia = (query) =>
    ({
      media: query,
      get matches() {
        return matches(query);
      },
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
}
