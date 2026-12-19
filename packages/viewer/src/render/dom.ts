import type { Segment } from "../present/header.js";

type Child = Node | string;
type Attributes = Readonly<Record<string, string | number>>;

export const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: readonly Child[]
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
};

export const byId = <T extends Element>(
  id: string,
  type: abstract new () => T,
): T => {
  const element = document.querySelector(`#${id}`);
  if (!(element instanceof type)) {
    throw new TypeError(`The page has no <${type.name}> with id "${id}".`);
  }
  return element;
};

export const s = (
  tag: string,
  attributes: Attributes = {},
  ...children: readonly (SVGElement | string)[]
): SVGElement => {
  const element = document.createElementNS(
    byId("svg-root", SVGSVGElement).namespaceURI,
    tag,
  );
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  element.append(...children);
  if (!(element instanceof SVGElement)) {
    throw new TypeError(`<${tag}> is not an SVG element.`);
  }
  return element;
};

export const richText = (segments: readonly Segment[]): Child[] =>
  segments.map(({ text, strong }) => (strong ? h("b", "", text) : text));

export const mono = (text: string, title = text): HTMLElement => {
  const element = h("span", "mono", text);
  element.title = title;
  return element;
};

export const commaList = (nodes: readonly Node[]): Child[] => {
  const parts: Child[] = [];
  for (const node of nodes) {
    parts.push(...(parts.length === 0 ? [] : [", "]), node);
  }
  return parts;
};

export const breakAfterSlashes = (text: string): Child[] => {
  const names = text.split("/");
  const last = names.length - 1;
  return names
    .map((name, index) => (index === last ? name : `${name}/`))
    .filter((piece) => piece !== "")
    .flatMap((piece, index) =>
      index === 0 ? [piece] : [document.createElement("wbr"), piece],
    );
};
