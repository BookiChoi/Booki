const KEYWORD = { foreground: 'var(--text-strong)', fontStyle: 'bold' };
const VALUE = { foreground: 'var(--project-accent)' };

/**
 * Shiki theme for ( CODE ), in the colours of the page. It runs at build time; the colours are CSS
 * variables, so the accent follows the project.
 */
export const codeTheme = {
  name: 'booki',
  type: 'dark' as const,
  fg: 'var(--text-body)',
  bg: 'transparent',
  settings: [
    { settings: { foreground: 'var(--text-body)' } },
    {
      scope: ['string', 'constant.numeric', 'storage.type.string', 'storage.type.number'],
      settings: VALUE,
    },
    {
      // Docstrings too: they explain the code, like comments.
      scope: ['comment', 'punctuation.definition.comment', 'string.quoted.docstring'],
      settings: { foreground: 'var(--text-dim)' },
    },
    {
      scope: ['keyword', 'storage.type.function', 'storage.type.class', 'storage.modifier', 'constant.language'],
      settings: KEYWORD,
    },
    {
      // Symbols such as = and * are not words.
      scope: ['keyword.operator'],
      settings: { foreground: 'var(--text-body)', fontStyle: '' },
    },
    {
      scope: ['keyword.operator.logical.python'], // and, or, not, in
      settings: KEYWORD,
    },
  ],
};

interface Span {
  properties: Record<string, unknown>;
  children: { value?: string }[];
}

export const codeTransformer = {
  // The scroll area around the blocks takes the focus, not each block.
  pre(node: Span) {
    delete node.properties.tabindex;
  },
  // Two things the SQL grammar of Shiki does not know. Only their colour changes, not the code.
  span(this: { options: { lang: string } }, node: Span) {
    if (this.options.lang !== 'sql') return;
    const text = node.children[0]?.value?.trim();
    // "CURRENT" in "CURRENT ROW"
    if (text === 'CURRENT') {
      node.properties.style = `color:${KEYWORD.foreground};font-weight:${KEYWORD.fontStyle}`;
    }
    // The point in "100.0". The one in "table.column" is never alone.
    if (text === '.') node.properties.style = `color:${VALUE.foreground}`;
  },
};
