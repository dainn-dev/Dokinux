import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";

type MediaListener = (event: MediaQueryListEvent) => void;

export const mediaQueryMock = {
  matches: false,
  listeners: new Set<MediaListener>(),
  setMatches(matches: boolean) {
    this.matches = matches;
    const event = { matches, media: "(prefers-color-scheme: dark)" } as MediaQueryListEvent;
    for (const listener of this.listeners) listener(event);
  },
};

beforeEach(() => {
  window.scrollTo = () => undefined;
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("color-scheme");
  mediaQueryMock.matches = false;
  mediaQueryMock.listeners.clear();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: mediaQueryMock.matches,
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
        mediaQueryMock.listeners.add(listener as MediaListener);
      },
      removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
        mediaQueryMock.listeners.delete(listener as MediaListener);
      },
      addListener: (listener) => mediaQueryMock.listeners.add(listener as MediaListener),
      removeListener: (listener) => mediaQueryMock.listeners.delete(listener as MediaListener),
      dispatchEvent: () => false,
    }),
  });
});

afterEach(() => cleanup());
