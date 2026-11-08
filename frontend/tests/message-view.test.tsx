import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MessageView } from "@/components/message-view";
import type { ChatMessage, Citation } from "@/lib/schemas";

const citation: Citation = {
  source_id: "S1",
  chunk_id: "c1",
  document_id: "d1",
  document_name: "modul.pdf",
  page_number: 3,
  snippet: "kutipan",
};

const assistant = (content: string, citations: Citation[]): ChatMessage => ({
  id: "m1",
  role: "assistant",
  content,
  citations,
  created_at: null,
});

describe("MessageView", () => {
  it("renders a clickable page badge for a real citation", async () => {
    const onOpen = vi.fn();
    const message = assistant("Klaim penting. [S1]", [citation]);
    render(<MessageView message={message} activeSourceId={null} onOpenCitation={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: /halaman 3/i }));
    expect(onOpen).toHaveBeenCalledWith(message, citation);
  });

  it("never renders a badge for a marker without a citation", () => {
    render(<MessageView message={assistant("Klaim. [S9]", [])} activeSourceId={null} onOpenCitation={vi.fn()} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/S9/)).toBeNull();
  });

  it("does not render images or live links from model output", () => {
    const content = "![x](https://evil.example/a.png) [klik](https://evil.example) [S1]";
    render(<MessageView message={assistant(content, [citation])} activeSourceId={null} onOpenCitation={vi.fn()} />);
    expect(document.querySelector("img")).toBeNull();
    expect(document.querySelector("a")).toBeNull();
  });

  it("marks the active citation as pressed", () => {
    render(<MessageView message={assistant("A [S1]", [citation])} activeSourceId="S1" onOpenCitation={vi.fn()} />);
    expect(screen.getByRole("button", { name: /halaman 3/i })).toHaveAttribute("aria-pressed", "true");
  });

  it("renders user messages as plain text", () => {
    const message: ChatMessage = { id: "u", role: "user", content: "<b>halo</b>", citations: [], created_at: null };
    render(<MessageView message={message} activeSourceId={null} onOpenCitation={vi.fn()} />);
    expect(screen.getByText("<b>halo</b>")).toBeInTheDocument();
  });
});
