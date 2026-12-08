/** A piece of the analysis code, shown by ( CODE ). One file per project in src/data/code/. */
export interface Snippet {
  /** What the code does, in one plain sentence. Only what the lines shown do. */
  about: string;
  /** Path in the analysis repo. */
  file: string;
  /** First and last line of each part, in order. Between two parts, `code` has a "# ..." line. */
  lines: [number, number][];
  /** The code, unchanged. */
  code: string;
}

/** The commit the snippets were copied from. A link to it keeps its line numbers for good. */
const COMMIT = '69b190532075b64c75d4f7e1b7c1dc69cb2f4a24';

/** "Projects/…/analyze.py:48-55, 85-92" */
export function sourceOf({ file, lines }: Snippet) {
  return `${file}:${lines.map(([from, to]) => (from === to ? from : `${from}-${to}`)).join(', ')}`;
}

/** The file on GitHub, from the first line shown to the last. */
export function githubUrl({ file, lines }: Snippet) {
  return `https://github.com/BookiChoi/BA-Portfolio/blob/${COMMIT}/${file}#L${lines[0][0]}-L${lines.at(-1)![1]}`;
}
