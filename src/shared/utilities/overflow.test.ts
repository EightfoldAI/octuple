import {
  hasFractionalOverflow,
  hasHorizontalOverflow,
  hasVerticalOverflow,
  hasOverflow,
} from './overflow';

describe('overflow', () => {
  test('returns false when no overflow is present', () => {
    expect(
      hasOverflow({
        clientWidth: 10,
        clientHeight: 10,
        scrollWidth: 10,
        scrollHeight: 10,
      } as HTMLElement)
    ).toEqual(false);
  });
  test('detects horizontal overflow', () => {
    const elementWithOverflow = {
      clientWidth: 10,
      clientHeight: 10,
      scrollWidth: 20,
      scrollHeight: 10,
    };
    expect(hasOverflow(elementWithOverflow as HTMLElement)).toEqual(true);
    expect(hasHorizontalOverflow(elementWithOverflow as HTMLElement)).toEqual(
      true
    );
  });
  test('detects vertical overflow', () => {
    const elementWithOverflow = {
      clientWidth: 10,
      clientHeight: 10,
      scrollWidth: 10,
      scrollHeight: 20,
    };
    expect(hasOverflow(elementWithOverflow as HTMLElement)).toEqual(true);
    expect(hasVerticalOverflow(elementWithOverflow as HTMLElement)).toEqual(
      true
    );
  });
});

describe('hasFractionalOverflow', () => {
  const originalGetClientRects: Range['getClientRects'] =
    Range.prototype.getClientRects;

  const toRect = (
    left: number,
    top: number,
    width: number,
    height: number
  ): DOMRect =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
    } as DOMRect);

  /**
   * jsdom does no layout, so stub the element's box and its text's line boxes.
   */
  const createElement = (
    box: DOMRect,
    contentRects: DOMRect[],
    style: Partial<CSSStyleDeclaration> = {}
  ): HTMLElement => {
    const element: HTMLElement = document.createElement('span');
    Object.assign(element.style, style);
    element.textContent = 'Some text';
    document.body.appendChild(element);
    jest.spyOn(element, 'getBoundingClientRect').mockReturnValue(box);
    Range.prototype.getClientRects = jest.fn(
      () => contentRects as unknown as DOMRectList
    );
    return element;
  };

  afterEach(() => {
    if (originalGetClientRects) {
      Range.prototype.getClientRects = originalGetClientRects;
    } else {
      delete (Range.prototype as Partial<Range>).getClientRects;
    }
    document.body.innerHTML = '';
    jest.restoreAllMocks();
  });

  test('falls back to hasOverflow when text geometry is unavailable', () => {
    // jsdom's Range has no getClientRects.
    expect(typeof Range.prototype.getClientRects).toBe('undefined');
    expect(
      hasFractionalOverflow({
        clientWidth: 10,
        clientHeight: 10,
        scrollWidth: 20,
        scrollHeight: 10,
      } as HTMLElement)
    ).toEqual(true);
    expect(
      hasFractionalOverflow({
        clientWidth: 10,
        clientHeight: 10,
        scrollWidth: 11,
        scrollHeight: 10,
      } as HTMLElement)
    ).toEqual(false);
  });

  test('detects horizontal overflow of less than a pixel', () => {
    const element: HTMLElement = createElement(toRect(0, 0, 100, 20), [
      toRect(0, 2, 100.4, 16),
    ]);
    expect(hasFractionalOverflow(element)).toEqual(true);
  });

  test('returns false when content fits exactly', () => {
    const element: HTMLElement = createElement(toRect(0, 0, 100, 20), [
      toRect(0, 2, 100, 16),
    ]);
    expect(hasFractionalOverflow(element)).toEqual(false);
  });

  test('ignores sub-pixel rounding noise below the tolerance', () => {
    const element: HTMLElement = createElement(toRect(0, 0, 100, 20), [
      toRect(0, 2, 100.006, 16),
    ]);
    expect(hasFractionalOverflow(element)).toEqual(false);
  });

  test('measures against the content box inside padding and border', () => {
    const style: Partial<CSSStyleDeclaration> = {
      paddingLeft: '8px',
      paddingRight: '8px',
      borderLeftWidth: '2px',
      borderRightWidth: '2px',
      borderStyle: 'solid',
    };
    // Content box spans 10px to 110px.
    expect(
      hasFractionalOverflow(
        createElement(toRect(0, 0, 120, 20), [toRect(10, 2, 100, 16)], style)
      )
    ).toEqual(false);
    expect(
      hasFractionalOverflow(
        createElement(toRect(0, 0, 120, 20), [toRect(10, 2, 100.3, 16)], style)
      )
    ).toEqual(true);
  });

  test('scales padding when the element is transformed', () => {
    // 120px wide in layout, rendered at 0.5 scale, so the content box spans 5px to 55px.
    const style: Partial<CSSStyleDeclaration> = {
      width: '100px',
      paddingLeft: '10px',
      paddingRight: '10px',
    };
    expect(
      hasFractionalOverflow(
        createElement(toRect(0, 0, 60, 10), [toRect(5, 1, 50.2, 8)], style)
      )
    ).toEqual(true);
    expect(
      hasFractionalOverflow(
        createElement(toRect(0, 0, 60, 10), [toRect(5, 1, 50.004, 8)], style)
      )
    ).toEqual(false);
  });

  test('detects overflow past the left edge in RTL', () => {
    const style: Partial<CSSStyleDeclaration> = { direction: 'rtl' };
    expect(
      hasFractionalOverflow(
        createElement(
          toRect(0, 0, 100, 20),
          [toRect(-0.4, 2, 100.4, 16)],
          style
        )
      )
    ).toEqual(true);
    expect(
      hasFractionalOverflow(
        createElement(toRect(0, 0, 100, 20), [toRect(0, 2, 100, 16)], style)
      )
    ).toEqual(false);
  });

  test('detects content on a line hidden by line clamping', () => {
    const element: HTMLElement = createElement(toRect(0, 0, 100, 20), [
      toRect(0, 2, 96, 16),
      toRect(0, 22, 40, 16),
    ]);
    expect(hasFractionalOverflow(element)).toEqual(true);
  });

  test('ignores glyphs taller than a tight line-height', () => {
    // 14px line box with 17px tall glyphs that poke 1.5px above and below it.
    const element: HTMLElement = createElement(toRect(0, 0, 100, 14), [
      toRect(0, -1.5, 80, 17),
    ]);
    expect(hasFractionalOverflow(element)).toEqual(false);
  });

  test('returns false when there is no rendered content', () => {
    const element: HTMLElement = createElement(toRect(0, 0, 100, 20), [
      toRect(0, 0, 0, 0),
    ]);
    expect(hasFractionalOverflow(element)).toEqual(false);
  });
});
