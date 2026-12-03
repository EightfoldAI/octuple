'use client';

/**
 * A buffer or tolerance to account for any minor discrepancies
 * that might occur due to rounding errors, sub-pixel rendering, or other factors.
 */
const ROUNDING_ERROR_AFFORDANCE: number = 1;

/**
 * Detects whether an element's content has horizontal overflow
 *
 * @public
 * @param element - Element to check for overflow
 * @returns True if element's content overflows
 */
export function hasHorizontalOverflow(element: HTMLElement): boolean {
  return element.clientWidth + ROUNDING_ERROR_AFFORDANCE < element.scrollWidth;
}

/**
 * Detects horizontal overflow from the absolute (unrounded) widths of the element's
 * content box and its content, so e.g. 100.74px of text in a 100px content box counts
 * as overflow. Differences under 0.02px are layout rounding noise, not overflow.
 *
 * @public
 * @param element - Element to check for overflow
 * @returns True if element's content overflows
 */
export function hasAbsoluteHorizontalOverflow(element: HTMLElement): boolean {
  const contentRange: Range = document.createRange();
  contentRange.selectNodeContents(element);
  if (typeof contentRange.getBoundingClientRect !== 'function') {
    // No layout (e.g. jsdom), fall back to the rounded check.
    return hasHorizontalOverflow(element);
  }
  // The ellipsis is drawn at the content edge, so leave out padding and border.
  const style: CSSStyleDeclaration = window.getComputedStyle(element);
  const toPx = (value: string): number => parseFloat(value) || 0;
  const contentBoxWidth: number =
    element.getBoundingClientRect().width -
    toPx(style.paddingLeft) -
    toPx(style.paddingRight) -
    toPx(style.borderLeftWidth) -
    toPx(style.borderRightWidth);
  return contentRange.getBoundingClientRect().width - contentBoxWidth > 0.02;
}

/**
 * Detects whether an element's content has vertical overflow
 *
 * @public
 * @param element - Element to check for overflow
 * @returns True if element's content overflows
 */
export function hasVerticalOverflow(element: HTMLElement): boolean {
  return (
    element.clientHeight + ROUNDING_ERROR_AFFORDANCE < element.scrollHeight
  );
}

/**
 * Detects whether an element's content has overflow in any direction
 *
 * @public
 * @param element - Element to check for overflow
 * @returns True if element's content overflows
 */
export function hasOverflow(element: HTMLElement): boolean {
  return hasHorizontalOverflow(element) || hasVerticalOverflow(element);
}
