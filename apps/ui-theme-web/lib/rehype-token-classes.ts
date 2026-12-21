import { tokenClass, tokenCss, tokenSheetId } from './token-classes';

type PropertyValue =
  string | number | boolean | (string | number)[] | null | undefined;

type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, PropertyValue>;
  children?: Node[];
};

function applyTokenClasses(node: Node, names: Set<string>) {
  const { properties } = node;

  if (node.tagName === 'span' && properties?.style != null) {
    const name = tokenClass(String(properties.style));

    delete properties.style;
    properties.class = [properties.class, name]
      .flat()
      .filter(Boolean)
      .join(' ');
    names.add(name);
  }

  for (const child of node.children ?? []) applyTokenClasses(child, names);
}

function codeBlocks(node: Node): Node[] {
  if (node.tagName === 'pre') return [node];

  return (node.children ?? []).flatMap(codeBlocks);
}

export function rehypeTokenClasses() {
  return (tree: Node) => {
    const names = new Set<string>();

    for (const block of codeBlocks(tree)) applyTokenClasses(block, names);

    if (names.size === 0) return;
    const css = tokenCss(names);

    // href and precedence make react hoist the sheet, which keeps :last-child prose spacing intact
    tree.children?.push({
      type: 'element',
      tagName: 'style',
      properties: { href: tokenSheetId(css), precedence: 'code' },
      children: [{ type: 'text', value: css }],
    });
  };
}
