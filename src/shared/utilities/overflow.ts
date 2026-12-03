'use client';

import { canUseDom } from './canUseDom';

/**
 * A buffer or tolerance to account for any minor discrepancies
 * that might occur due to rounding errors, sub-pixel rendering, or other factors.
 */
const ROUNDING_ERROR_AFFORDANCE: number = 1;

/**
 * The smallest overflow, in CSS pixels, that `hasFractionalOverflow` treats as real.
 * Browsers lay boxes out on a sub-pixel grid (1/64px in Chromium and WebKit,
 * 1/60px in Gecko) but report text extents and computed padding with their own
 * rounding, so text in a container sized to fit it can measure a few thousandths
 * of a pixel wider than that container. Anything below this is that noise.
 */
const FRACTIONAL_OVERFLOW_TOLERANCE: number = 0.02;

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

interface FractionalContentBox {
  left: number;
  right: number;
  bottom: number;
  /**
   * Rendered pixels per layout pixel, from CSS transforms on the element or its ancestors.
   */
  scale: number;
  isRtl: boolean;
}

/**
 * Gets the element's content box (inside padding and border) in the same
 * fractional viewport coordinates that `Range.getClientRects()` uses.
 */
const getFractionalContentBox = (
  element: HTMLElement
): FractionalContentBox => {
  const rect: DOMRect = element.getBoundingClientRect();
  const style: CSSStyleDeclaration = window.getComputedStyle(element);
  const toPx = (value: string): number => parseFloat(value) || 0;
  const insetLeft: number =
    toPx(style.borderLeftWidth) + toPx(style.paddingLeft);
  const insetRight: number =
    toPx(style.borderRightWidth) + toPx(style.paddingRight);
  const insetBottom: number =
    toPx(style.borderBottomWidth) + toPx(style.paddingBottom);
  // getBoundingClientRect() is in rendered pixels, after any transform, while
  // computed padding and border are not, so scale them to match. The computed
  // width is used rather than offsetWidth because offsetWidth is rounded.
  const width: number = parseFloat(style.width);
  const layoutWidth: number =
    style.boxSizing === 'border-box' ? width : width + insetLeft + insetRight;
  const scale: number =
    layoutWidth > 0 && rect.width > 0 ? rect.width / layoutWidth : 1;
  return {
    left: rect.left + insetLeft * scale,
    right: rect.right - insetRight * scale,
    bottom: rect.bottom - insetBottom * scale,
    scale,
    isRtl: style.direction === 'rtl',
  };
};

/**
 * Detects whether an element's content overflows its content box using the
 * fractional (sub-pixel) geometry the browser laid it out with, instead of the
 * whole-pixel `clientWidth`/`scrollWidth` values and 1px affordance that
 * `hasOverflow` uses. Catches text that is truncated by less than a pixel.
 *
 * - Horizontal: content extends past the content box's end edge (right in LTR,
 *   left in RTL), which is where overflowing inline content and its ellipsis go.
 * - Vertical: content sits on a line whose center is below the content box,
 *   i.e. a line hidden by line clamping. Comparing the line's center instead of
 *   its edges keeps glyphs taller than a tight line-height from counting.
 *
 * Falls back to `hasOverflow` where the DOM cannot report the geometry of
 * text (e.g. jsdom).
 *
 * @public
 * @param element - Element to check for overflow
 * @returns True if element's content overflows
 */
export function hasFractionalOverflow(element: HTMLElement): boolean {
  if (!canUseDom() || typeof document.createRange !== 'function') {
    return hasOverflow(element);
  }
  const range: Range = document.createRange();
  if (typeof range.getClientRects !== 'function') {
    return hasOverflow(element);
  }
  range.selectNodeContents(element);
  const contentRects: DOMRect[] = Array.from(range.getClientRects()).filter(
    (rect: DOMRect): boolean => rect.width > 0 || rect.height > 0
  );
  if (!contentRects.length) {
    return false;
  }
  const box: FractionalContentBox = getFractionalContentBox(element);
  const tolerance: number = FRACTIONAL_OVERFLOW_TOLERANCE * box.scale;
  return contentRects.some((rect: DOMRect): boolean => {
    const overflowsEndEdge: boolean = box.isRtl
      ? box.left - rect.left > tolerance
      : rect.right - box.right > tolerance;
    const isOnHiddenLine: boolean = (rect.top + rect.bottom) / 2 > box.bottom;
    return overflowsEndEdge || isOnHiddenLine;
  });
}
