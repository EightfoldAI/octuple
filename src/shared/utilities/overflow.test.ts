import {
  hasAbsoluteHorizontalOverflow,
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

describe('hasAbsoluteHorizontalOverflow', () => {
  type Case = [string, Partial<CSSStyleDeclaration>, number, number, boolean];
  const padded: Partial<CSSStyleDeclaration> = {
    paddingLeft: '8px',
    paddingRight: '8px',
  };
  // 116px wide in layout (100px content box), rendered at scale(0.5).
  const scaledPadded: Partial<CSSStyleDeclaration> = {
    ...padded,
    width: '100px',
  };
  const cases: Case[] = [
    ['100.74px of text in a 100px box', {}, 100, 100.74, true],
    ['text that exactly fits', {}, 100, 100, false],
    [
      '99px of text in a scaled 100px content box',
      scaledPadded,
      58,
      49.5,
      false,
    ],
    [
      '100.74px of text in a scaled 100px content box',
      scaledPadded,
      58,
      50.37,
      true,
    ],
    ['a padded element with display: none', padded, 0, 0, false],
  ];

  afterEach(() => {
    delete (Range.prototype as Partial<Range>).getBoundingClientRect;
    jest.restoreAllMocks();
    document.body.innerHTML = '';
  });

  // jsdom has no layout, so stub the rendered widths of the element and its text.
  test.each(cases)('%s', (_name, style, elementWidth, textWidth, expected) => {
    const element: HTMLElement = document.createElement('span');
    Object.assign(element.style, style);
    element.textContent = 'Text';
    document.body.appendChild(element);
    jest
      .spyOn(element, 'getBoundingClientRect')
      .mockReturnValue({ width: elementWidth } as DOMRect);
    Range.prototype.getBoundingClientRect = jest.fn(
      () => ({ width: textWidth } as DOMRect)
    );
    expect(hasAbsoluteHorizontalOverflow(element)).toBe(expected);
  });
});
