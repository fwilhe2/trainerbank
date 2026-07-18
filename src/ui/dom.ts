/** Tiny element builder — our entire "framework". */
type Child = Node | string | null | undefined;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: {
    class?: string;
    style?: Partial<CSSStyleDeclaration>;
    onClick?: (ev: MouseEvent) => void;
    title?: string;
    value?: string;
    placeholder?: string;
  },
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) {
    if (props.class) el.className = props.class;
    if (props.style) Object.assign(el.style, props.style);
    if (props.onClick) el.addEventListener("click", props.onClick as EventListener);
    if (props.title) el.title = props.title;
    if (props.value !== undefined && "value" in el) {
      (el as HTMLInputElement).value = props.value;
    }
    if (props.placeholder !== undefined && "placeholder" in el) {
      (el as HTMLInputElement).placeholder = props.placeholder;
    }
  }
  for (const child of children) {
    if (child == null) continue;
    el.append(child);
  }
  return el;
}
