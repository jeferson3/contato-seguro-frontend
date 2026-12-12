import { afterEach, beforeEach, type MockInstance, vi } from 'vitest';

let logSpy: MockInstance<typeof console.log>;

beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    if (typeof window !== 'undefined') {
        const getComputedStyle = window.getComputedStyle.bind(window);
        vi.stubGlobal('getComputedStyle', (element: Element, pseudoElement?: string | null) =>
            getComputedStyle(element, pseudoElement === '::-webkit-scrollbar' ? undefined : pseudoElement));
        vi.stubGlobal('matchMedia', vi.fn(() => ({
            matches: false,
            addListener: vi.fn(),
            removeListener: vi.fn(),
        })));
    }
});

afterEach(() => {
    logSpy.mockRestore();
    vi.unstubAllGlobals();
});
