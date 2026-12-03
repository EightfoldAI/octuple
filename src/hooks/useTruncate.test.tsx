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

  test('absoluteWidths reports 100.74px of text in a 100px element as truncated', async () => {
    // Rounded widths are 100 vs 101, inside the default 1px allowance.
    Object.defineProperties(HTMLElement.prototype, {
      clientWidth: { get: () => 100, configurable: true },
      scrollWidth: { get: () => 101, configurable: true },
    });
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 100 } as DOMRect);
    // jsdom's Range has no layout, so stub the text's absolute width.
    Range.prototype.getBoundingClientRect = jest.fn(
      () => ({ width: 100.74 } as DOMRect)
    );
    const TestComponent = ({
      absoluteWidths,
    }: {
      absoluteWidths?: boolean;
    }) => {
      const { TruncateText } = useTruncate({ lineClamp: 1, absoluteWidths });
      return <TruncateText data-testid="test-truncate-id">Text</TruncateText>;
    };
    const { getByTestId, rerender } = render(<TestComponent />);
    const isTruncated = (): boolean =>
      getByTestId('test-truncate-id').classList.contains('text-is-truncated');
    expect(isTruncated()).toBe(false);
    rerender(<TestComponent absoluteWidths />);
    await waitFor(() => expect(isTruncated()).toBe(true));
    delete (Range.prototype as Partial<Range>).getBoundingClientRect;
    jest.restoreAllMocks();
  });

  test('absoluteWidths measures against the content box inside padding', async () => {
    // 116px border box with 8px padding a side: 100.74px of text in a 100px content box.
    Object.defineProperties(HTMLElement.prototype, {
      clientWidth: { get: () => 116, configurable: true },
      scrollWidth: { get: () => 117, configurable: true },
    });
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 116 } as DOMRect);
    Range.prototype.getBoundingClientRect = jest.fn(
      () => ({ width: 100.74 } as DOMRect)
    );
    const TestComponent = () => {
      const { TruncateText } = useTruncate({
        lineClamp: 1,
        absoluteWidths: true,
      });
      return (
        <TruncateText
          data-testid="test-truncate-id"
          style={{ paddingLeft: 8, paddingRight: 8 }}
        >
          Text
        </TruncateText>
      );
    };
    const { getByTestId } = render(<TestComponent />);
    await waitFor(() =>
      expect(
        getByTestId('test-truncate-id').classList.contains('text-is-truncated')
      ).toBe(true)
    );
    delete (Range.prototype as Partial<Range>).getBoundingClientRect;
    jest.restoreAllMocks();
  });
});
