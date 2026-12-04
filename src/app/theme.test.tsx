import { act } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ThemeControl } from "./theme-control";
import { THEME_STORAGE_KEY, ThemeProvider } from "./theme";
import { mediaQueryMock } from "../test/setup";

describe("theme preference", () => {
  it("defaults to the system preference and resolves it", () => {
    render(<ThemeProvider><ThemeControl /></ThemeProvider>);

    expect(screen.getByRole("button", { name: "System theme" })).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("restores a stored explicit preference and ignores invalid values", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    const { unmount } = render(<ThemeProvider><ThemeControl /></ThemeProvider>);
    expect(screen.getByRole("button", { name: "Dark theme" })).toHaveAttribute("aria-pressed", "true");
    unmount();

    window.localStorage.setItem(THEME_STORAGE_KEY, "invalid");
    render(<ThemeProvider><ThemeControl /></ThemeProvider>);
    expect(screen.getByRole("button", { name: "System theme" })).toHaveAttribute("aria-pressed", "true");
  });

  it("tracks system preference changes and removes its listener on unmount", () => {
    mediaQueryMock.matches = true;
    const { unmount } = render(<ThemeProvider><ThemeControl /></ThemeProvider>);

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(mediaQueryMock.listeners.size).toBe(1);

    act(() => mediaQueryMock.setMatches(false));
    expect(document.documentElement.dataset.theme).toBe("light");

    unmount();
    expect(mediaQueryMock.listeners.size).toBe(0);
  });

  it("keeps an explicit preference when the system preference changes", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><ThemeControl /></ThemeProvider>);

    await user.click(screen.getByRole("button", { name: "Dark theme" }));
    act(() => mediaQueryMock.setMatches(false));

    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("changes and persists the preference", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><ThemeControl /></ThemeProvider>);

    await user.click(screen.getByRole("button", { name: "Light theme" }));

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
