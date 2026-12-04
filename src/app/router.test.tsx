import { createMemoryHistory } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App, createAppRouter } from "./router";
import { THEME_STORAGE_KEY } from "./theme";

vi.mock("../bindings", () => ({
  commands: {
    getAppMetadata: vi.fn().mockResolvedValue({ status: "ok", data: { name: "Dokinux", version: "0.1.0" } }),
  },
}));

async function renderAt(path: string) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  render(<App router={router} />);
  await screen.findByRole("heading", { level: 1 });
  return router;
}

describe("application shell", () => {
  beforeEach(() => vi.clearAllMocks());

  it("redirects the root route to Containers and shows disconnected placeholders", async () => {
    await renderAt("/");

    expect(await screen.findByRole("heading", { name: "Containers" })).toBeInTheDocument();
    expect(screen.getAllByText("Disconnected").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /refresh engine data/i })).toBeDisabled();
    expect(await screen.findByText("Dokinux v0.1.0")).toBeInTheDocument();
  });

  it("navigates between required primary sections", async () => {
    const user = userEvent.setup();
    await renderAt("/containers");
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });

    for (const label of ["Images", "Volumes", "Builds", "Settings"]) {
      await user.click(screen.getByRole("link", { name: label }));
      expect(await screen.findByRole("heading", { name: label })).toBeInTheDocument();
    }
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("aria-current", "page");
  });

  it("opens a deep route directly and keeps local controls honest", async () => {
    await renderAt("/builds");

    expect(screen.getByRole("heading", { name: "Builds" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: /search builds/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /visible builds columns/i })).toBeDisabled();
  });

  it("persists the selected theme preference", async () => {
    const user = userEvent.setup();
    await renderAt("/settings");

    await user.click(screen.getAllByRole("button", { name: "Dark theme" })[0]!);

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
