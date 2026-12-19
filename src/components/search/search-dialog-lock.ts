/** Lock the page behind a portalled search dialog and restore prior state on close. */
export function lockSearchDialog(root: HTMLElement | null): () => void {
  if (!root || typeof document === "undefined") return () => undefined;

  const body = document.body;
  const paddingProperty = document.documentElement.dir === "rtl" ? "paddingLeft" : "paddingRight";
  const previousOverflow = body.style.overflow;
  const previousPadding = body.style[paddingProperty];
  const pageRoots = Array.from(body.children)
    .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== root);
  const previousInert = pageRoots.map((element) => element.hasAttribute("inert"));
  const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
  const computedPadding = Number.parseFloat(window.getComputedStyle(body)[paddingProperty]) || 0;

  body.style.overflow = "hidden";
  if (scrollbarWidth > 0) body.style[paddingProperty] = `${computedPadding + scrollbarWidth}px`;
  pageRoots.forEach((element) => element.setAttribute("inert", ""));

  return () => {
    body.style.overflow = previousOverflow;
    body.style[paddingProperty] = previousPadding;
    pageRoots.forEach((element, index) => {
      if (!previousInert[index]) element.removeAttribute("inert");
    });
  };
}
