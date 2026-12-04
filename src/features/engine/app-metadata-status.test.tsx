import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AppMetadataStatus } from "./app-metadata-status";

describe("AppMetadataStatus", () => {
  it("renders metadata returned by the typed command loader", async () => {
    const loader = vi.fn().mockResolvedValue({ name: "Dokinux", version: "0.1.0" });
    render(<AppMetadataStatus loader={loader} />);

    expect(await screen.findByText("Dokinux v0.1.0")).toBeInTheDocument();
    expect(loader).toHaveBeenCalledOnce();
  });

  it("shows a safe unavailable state when the command fails", async () => {
    const loader = vi.fn().mockRejectedValue(new Error("native command unavailable"));
    render(<AppMetadataStatus loader={loader} />);

    expect(await screen.findByText("App metadata unavailable")).toBeInTheDocument();
  });
});
