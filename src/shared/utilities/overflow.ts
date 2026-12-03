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
 * Detects horizontal overflow from the absolute (unrounded) widths of the element
 * and its content, so e.g. 100.74px of text in a 100px element counts as overflow.
 * Differences under 0.02px are layout rounding noise, not overflow.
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
  return (
    contentRange.getBoundingClientRect().width -
      element.getBoundingClientRect().width >
    0.02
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
