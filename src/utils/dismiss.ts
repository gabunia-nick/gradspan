// Pointer events inside an iframe do not bubble to the application document.
export const listenForOutsidePointer = (elements: (HTMLElement | null)[], onOutside: () => void) => {
  const documents = new Set<Document>();
  const frames = Array.from(document.querySelectorAll<HTMLIFrameElement>('iframe[title="Gradient preview"]'));
  const handle = (event: PointerEvent) => {
    if (!elements.some(element => element?.contains(event.target as Node))) onOutside();
  };
  const attach = (target: Document | null) => {
    if (!target || documents.has(target)) return;
    documents.add(target);
    target.addEventListener('pointerdown', handle);
  };
  const loaded = () => frames.forEach(frame => attach(frame.contentDocument));
  attach(document);
  loaded();
  frames.forEach(frame => frame.addEventListener('load', loaded));
  return () => {
    documents.forEach(target => target.removeEventListener('pointerdown', handle));
    frames.forEach(frame => frame.removeEventListener('load', loaded));
  };
};
