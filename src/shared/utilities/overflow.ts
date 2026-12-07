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
  const elementWidth: number = element.getBoundingClientRect().width;
  if (
    typeof contentRange.getBoundingClientRect !== 'function' ||
    !elementWidth
  ) {
    // No layout (e.g. jsdom, or display: none), fall back to the rounded check.
    return hasHorizontalOverflow(element);
  }
  // The ellipsis is drawn at the content edge, so leave out padding and border.
  const style: CSSStyleDeclaration = window.getComputedStyle(element);
  const toPx = (value: string): number => parseFloat(value) || 0;
  const insets: number =
    toPx(style.paddingLeft) +
    toPx(style.paddingRight) +
    toPx(style.borderLeftWidth) +
    toPx(style.borderRightWidth);
  // Rects are in rendered pixels, after any transform (e.g. an opening Tooltip's
  // scale()), but computed insets are not. Take the ratio from the computed width,
  // as offsetWidth is rounded; a width of 'auto' leaves the scale at 1.
  const layoutWidth: number =
    style.boxSizing === 'border-box'
      ? parseFloat(style.width)
      : parseFloat(style.width) + insets;
  const scale: number = layoutWidth > 0 ? elementWidth / layoutWidth : 1;
  const contentBoxWidth: number = elementWidth - insets * scale;
  return (
    contentRange.getBoundingClientRect().width - contentBoxWidth > 0.02 * scale
  );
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
