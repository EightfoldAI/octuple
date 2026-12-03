import React from 'react';
import Enzyme from 'enzyme';
import Adapter from '@wojtekmaj/enzyme-adapter-react-17';
import MatchMediaMock from 'jest-matchmedia-mock';
import { useTruncate } from './useTruncate';
import { render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/extend-expect';

Enzyme.configure({ adapter: new Adapter() });

let matchMedia: any;

const fireResize = (width: number) => {
  window.innerWidth = width;
  window.dispatchEvent(new Event('resize'));
};

describe('useTruncate', () => {
  beforeAll(() => {
    matchMedia = new MatchMediaMock();
  });
  afterEach(() => {
    matchMedia.clear();
  });
  test('truncates long text', async () => {
    // Mock clientWidth and scrollWidth
    Object.defineProperties(HTMLElement.prototype, {
      clientWidth: {
        get() {
          return 100;
        }, // Mock clientWidth to be 100
        configurable: true,
      },
      scrollWidth: {
        get() {
          return 200;
        }, // Mock scrollWidth to be larger than clientWidth to simulate truncation
        configurable: true,
      },
    });
    const TestComponent = () => {
      const { TruncateText } = useTruncate({ lineClamp: 1 });
      return (
        <div style={{ width: 100 }}>
          <TruncateText data-testid="test-truncate-id">
            Very long content that will definitely be truncated in a smaller
            viewport.
          </TruncateText>
        </div>
      );
    };
    await waitFor(() => {
      fireResize(100);
    });
    const { getByTestId } = render(<TestComponent />);
    const content = getByTestId('test-truncate-id');
    await waitFor(() =>
      expect(content.classList.contains('text-is-truncated')).toBe(true)
    );
    expect(content.classList.contains('all-text-visible')).toBe(false);
  });

  test('does not truncate short text', async () => {
    Object.defineProperties(HTMLElement.prototype, {
      clientWidth: {
        get() {
          return 100;
        },
        configurable: true,
      },
      scrollWidth: {
        get() {
          return 200;
        },
        configurable: true,
      },
    });
    const TestComponent = () => {
      const { TruncateText } = useTruncate({ lineClamp: 1 });
      return (
        <TruncateText>
          Very long content that will definitely be truncated in a smaller
          viewport.
        </TruncateText>
      );
    };
    await waitFor(() => {
      fireResize(100);
    });
    const { container, rerender } = render(<TestComponent />);
    await waitFor(() =>
      expect(container.querySelector('.text-is-truncated')).toBeInTheDocument()
    );
    expect(
      container.querySelector('.all-text-visible')
    ).not.toBeInTheDocument();
    Object.defineProperties(HTMLElement.prototype, {
      clientWidth: {
        get() {
          return 1024;
        },
        configurable: true,
      },
      scrollWidth: {
        get() {
          return 1024;
        },
        configurable: true,
      },
    });
    await waitFor(() => {
      fireResize(1024);
    });
    rerender(<TestComponent />);
    await waitFor(() =>
      expect(container.querySelector('.all-text-visible')).toBeInTheDocument()
    );
    expect(
      container.querySelector('.text-is-truncated')
    ).not.toBeInTheDocument();
  });

  describe('fractionalWidths', () => {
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
     * Text that is 100.4px wide in a 100px wide element. The whole-pixel sizes
     * round to 100 and 101, which the 1px allowance treats as not truncated.
     */
    const mockSubPixelOverflow = (): void => {
      Object.defineProperties(HTMLElement.prototype, {
        clientWidth: { get: () => 100, configurable: true },
        scrollWidth: { get: () => 101, configurable: true },
        clientHeight: { get: () => 20, configurable: true },
        scrollHeight: { get: () => 20, configurable: true },
      });
      jest
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockReturnValue(toRect(0, 0, 100, 20));
      Range.prototype.getClientRects = jest.fn(
        () => [toRect(0, 2, 100.4, 16)] as unknown as DOMRectList
      );
    };

    const TestComponent = ({
      fractionalWidths,
    }: {
      fractionalWidths?: boolean;
    }) => {
      const { TruncateText } = useTruncate({ lineClamp: 1, fractionalWidths });
      return (
        <TruncateText data-testid="test-truncate-id">
          Text that is a fraction of a pixel too wide
        </TruncateText>
      );
    };

    afterEach(() => {
      if (originalGetClientRects) {
        Range.prototype.getClientRects = originalGetClientRects;
      } else {
        delete (Range.prototype as Partial<Range>).getClientRects;
      }
      jest.restoreAllMocks();
    });

    test('reports text truncated by less than a pixel when true', async () => {
      mockSubPixelOverflow();
      const { getByTestId } = render(<TestComponent fractionalWidths />);
      const content = getByTestId('test-truncate-id');
      await waitFor(() =>
        expect(content.classList.contains('text-is-truncated')).toBe(true)
      );
    });

    test('keeps the 1px allowance by default', async () => {
      mockSubPixelOverflow();
      const { getByTestId } = render(<TestComponent />);
      const content = getByTestId('test-truncate-id');
      await waitFor(() =>
        expect(content.classList.contains('all-text-visible')).toBe(true)
      );
      expect(content.classList.contains('text-is-truncated')).toBe(false);
    });

    test('rechecks truncation when the flag changes', async () => {
      mockSubPixelOverflow();
      const { getByTestId, rerender } = render(<TestComponent />);
      await waitFor(() =>
        expect(
          getByTestId('test-truncate-id').classList.contains('all-text-visible')
        ).toBe(true)
      );
      rerender(<TestComponent fractionalWidths />);
      await waitFor(() =>
        expect(
          getByTestId('test-truncate-id').classList.contains(
            'text-is-truncated'
          )
        ).toBe(true)
      );
    });

    test('falls back to whole-pixel sizes when text geometry is unavailable', async () => {
      // jsdom's Range has no getClientRects.
      Object.defineProperties(HTMLElement.prototype, {
        clientWidth: { get: () => 100, configurable: true },
        scrollWidth: { get: () => 200, configurable: true },
      });
      const { getByTestId } = render(<TestComponent fractionalWidths />);
      const content = getByTestId('test-truncate-id');
      await waitFor(() =>
        expect(content.classList.contains('text-is-truncated')).toBe(true)
      );
    });
  });
});
