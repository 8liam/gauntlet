import type { ComponentChild, ComponentChildren, VNode } from 'preact';

/** Attributes that reach the accessibility tree or the DOM as readable strings. */
const STRING_ATTRIBUTES = ['aria-label', 'title', 'alt', 'placeholder', 'value', 'name'] as const;

export interface RenderedFacts {
  readonly text: string[];
  readonly attributes: string[];
  readonly dataKeys: string[];
}

function isVNode(node: unknown): node is VNode<Record<string, unknown>> {
  return typeof node === 'object' && node !== null && 'props' in node && 'type' in node;
}

function visit(node: ComponentChildren, facts: RenderedFacts): void {
  if (node === null || node === undefined || typeof node === 'boolean') return;
  if (typeof node === 'string' || typeof node === 'number') {
    facts.text.push(String(node));
    return;
  }
  if (Array.isArray(node)) {
    const children: readonly ComponentChildren[] = node;
    for (const child of children) visit(child, facts);
    return;
  }
  if (!isVNode(node)) return;
  const { props } = node;
  for (const name of STRING_ATTRIBUTES) {
    const value = props[name];
    if (typeof value === 'string') facts.attributes.push(value);
  }
  for (const key of Object.keys(props)) if (key.startsWith('data-')) facts.dataKeys.push(key);
  visit(props['children'], facts);
}

/** Collects every string a view puts in the document. Views hold only DOM elements, so no hooks run. */
export function collectRendered(root: VNode): RenderedFacts {
  const facts: RenderedFacts = { text: [], attributes: [], dataKeys: [] };
  visit(root, facts);
  return facts;
}

export interface ButtonFact {
  readonly label: string;
  readonly disabled: boolean;
}

/** Narrows a function component's output to a vnode. */
export function asVNode(node: ComponentChild): VNode {
  if (!isVNode(node)) throw new Error('view did not render an element');
  return node;
}

export function findButtons(root: VNode): ButtonFact[] {
  const found: ButtonFact[] = [];
  const walk = (node: ComponentChildren): void => {
    if (Array.isArray(node)) {
      const children: readonly ComponentChildren[] = node;
      children.forEach(walk);
      return;
    }
    if (!isVNode(node)) return;
    if (node.type === 'button') {
      found.push({ label: collectRendered(node).text.join(''), disabled: node.props['disabled'] === true });
    }
    walk(node.props['children']);
  };
  walk(root);
  return found;
}
