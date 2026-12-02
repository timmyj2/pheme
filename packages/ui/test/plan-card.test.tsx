import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlanCard } from "../src/components/thread/plan-card.tsx";
import { TID } from "../src/testids.ts";

describe("PlanCard", () => {
  it("counts finished items and hides the list when every item is done", () => {
    const { rerender } = render(<PlanCard items={[{ id: "1", title: "Read", status: "done" }, { id: "2", title: "Write", status: "in_progress" }]} />);
    expect(screen.getByTestId(TID.planCard)).toHaveTextContent("1/2");
    expect(screen.getByText("Write")).toBeInTheDocument();
    rerender(<PlanCard items={[{ id: "1", title: "Read", status: "done" }, { id: "2", title: "Write", status: "completed" }]} />);
    expect(screen.getByTestId(TID.planCard)).toHaveTextContent("complete");
    expect(screen.queryByText("Write")).toBeNull();
  });
});
