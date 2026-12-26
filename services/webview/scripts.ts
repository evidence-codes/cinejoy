/** Script that navigates the page itself, which keeps its back history. */
export function navigateScript(url: string): string {
  // Escaped so the URL cannot end the string or the script early.
  const literal = JSON.stringify(url).replace(
    /[<\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
  return `window.location.assign(${literal});true;`;
}
