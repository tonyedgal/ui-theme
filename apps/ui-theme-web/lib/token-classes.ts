const tokenStyles = new Map<string, string>();

function hash(text: string) {
  let value = 0x811c9dc5;

  for (let index = 0; index < text.length; index++) {
    value = Math.imul(value ^ text.charCodeAt(index), 0x01000193);
  }

  return (value >>> 0).toString(36);
}

// class names hash the style, so every build worker names a style the same way
export function tokenClass(style: string) {
  const name = `sk-${hash(style)}`;
  const known = tokenStyles.get(name);

  if (known !== undefined && known !== style)
    throw new Error(`Code token classes collide: ${name}.`);

  tokenStyles.set(name, style);

  return name;
}

export function tokenCss(names: Iterable<string>) {
  return [...new Set(names)]
    .sort()
    .map((name) => `.${name}{${tokenStyles.get(name)}}`)
    .join('');
}

export function tokenSheetId(css: string) {
  return `code-${hash(css)}`;
}
