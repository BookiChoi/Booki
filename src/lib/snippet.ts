/** A piece of the analysis code, shown by ( CODE ). One file per project in src/data/code/. */
export interface Snippet {
  /** What the code does, in one plain sentence. Only what the lines shown do. */
  about: string;
  /** Path in the analysis repo. */
  file: string;
  /** In order. Lines between two parts are left out. */
  parts: {
    /** First and last line in the file. */
    lines: [number, number];
    /** SQL inside a Python string is `sql`. */
    language: 'python' | 'sql';
    /** The code, unchanged. */
    code: string;
  }[];
}

/** The commit the snippets were copied from. A link to it keeps its line numbers for good. */
const COMMIT = '69b190532075b64c75d4f7e1b7c1dc69cb2f4a24';

/** "Projects/…/analyze.py:48-55, 85-92" */
export function sourceOf({ file, parts }: Snippet) {
  const ranges = parts.map(({ lines: [from, to] }) => (from === to ? from : `${from}-${to}`));
  return `${file}:${ranges.join(', ')}`;
}

/** The file on GitHub, from the first line shown to the last. */
export function githubUrl({ file, parts }: Snippet) {
  return `https://github.com/BookiChoi/BA-Portfolio/blob/${COMMIT}/${file}#L${parts[0].lines[0]}-L${parts.at(-1)!.lines[1]}`;
}
