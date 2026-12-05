import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BranchChip } from "../src/BranchChip.tsx";
import { BranchSetup } from "../src/BranchSetup.tsx";
import { WorktreeList } from "../src/WorktreeList.tsx";
import { api, type GitStatus } from "../src/api.ts";

vi.mock("../src/api.ts", async (orig) => {
  const actual = await orig<typeof import("../src/api.ts")>();
  return { ...actual, api: { ...actual.api, gitWorktrees: vi.fn(), gitStartBranch: vi.fn(), gitWorktreeAdd: vi.fn(), gitBranches: vi.fn(), gitSwitch: vi.fn(), gitWorktreeMerge: vi.fn(), gitWorktreeRemove: vi.fn(), gitWorktreePrune: vi.fn(), newChat: vi.fn(), patchChat: vi.fn() } };
});
const m = (k: keyof typeof api) => api[k] as unknown as ReturnType<typeof vi.fn>;
const status = (over: Partial<GitStatus> = {}): GitStatus => ({ repo: true, branch: "main", protectedBranch: true, hasCommits: true, ahead: 1, behind: 2, upstream: "origin/main", files: [], ...over });

beforeEach(() => {
  for (const k of ["gitWorktrees", "gitStartBranch", "gitWorktreeAdd", "gitBranches", "gitSwitch", "gitWorktreeMerge", "gitWorktreeRemove", "gitWorktreePrune", "newChat", "patchChat"] as const) m(k).mockReset();
  m("gitWorktrees").mockResolvedValue({ base: "main", worktrees: [{ path: "/repo", branch: "main", detached: false, head: "abc", main: true, dirty: false, changed: 0, ahead: 0, behind: 0, chats: [] }, { path: "/repo-worktrees/feature", branch: "feature", detached: false, head: "def", main: false, dirty: true, changed: 2, ahead: 1, behind: 0, chats: [{ id: "c2", title: "Feature chat" }] }] });
  m("gitBranches").mockResolvedValue({ current: "main", detached: false, more: 0, branches: [{ name: "main", current: true, sha: "a", subject: "init", date: 0 }, { name: "feature", current: false, sha: "b", subject: "work", date: 0 }] });
});

describe("branch setup", () => {
  it("shows the current branch, a warning on main, and stays without creating anything", async () => {
    const onDone = vi.fn();
    render(<BranchSetup chatId="c" title="Plan the season" status={status()} busy={false} onDone={onDone} />);
    expect(document.querySelector(".branch-setup-name")).toHaveTextContent("main");
    expect(document.querySelector(".branch-setup-name")?.className).toMatch(/warn/);
    expect(screen.getByText(/1 ahead, 2 behind/)).toBeInTheDocument();
    expect(screen.getByLabelText("New branch name")).toHaveValue("plan-the-season");
    await userEvent.setup().click(screen.getByRole("button", { name: "Stay on main" }));
    expect(onDone).toHaveBeenCalled();
    expect(m("gitStartBranch")).not.toHaveBeenCalled();
  });

  it("creates a branch that carries a dirty tree", async () => {
    m("gitStartBranch").mockResolvedValue({ branch: "plan-the-season", created: true, stashed: false });
    const onDone = vi.fn();
    render(<BranchSetup chatId="c" title="Plan" status={status({ files: [{ path: "a.txt", staged: "", unstaged: "modified", additions: 1, deletions: 0, binary: false }] })} busy={false} onDone={onDone} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Create branch" }));
    expect(m("gitStartBranch")).toHaveBeenCalledWith("c", { name: "plan", base: "main", carry: true });
    expect(onDone).toHaveBeenCalled();
  });
});

describe("branch chip", () => {
  it("opens a popover that can switch branch and open Changes", async () => {
    m("gitSwitch").mockResolvedValue({ branch: "feature", created: false, stashed: false });
    const onOpen = vi.fn();
    const onChanged = vi.fn();
    render(<BranchChip chatId="c" status={status({ worktree: true, files: [{ path: "a.txt", staged: "", unstaged: "modified", additions: 1, deletions: 0, binary: false }] })} busy={false} onOpenChanges={onOpen} onChanged={onChanged} />);
    expect(screen.getByLabelText("Worktree")).toBeInTheDocument();
    expect(screen.getByLabelText("Uncommitted changes")).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByTestId("branch-chip"));
    await user.click(await screen.findByRole("button", { name: "feature" }));
    expect(m("gitSwitch")).toHaveBeenCalledWith("c", { name: "feature" });
    await user.click(screen.getByTestId("branch-chip"));
    await user.click(screen.getByRole("button", { name: "Open Changes" }));
    expect(onOpen).toHaveBeenCalled();
  });
});

describe("worktree list", () => {
  it("lists worktrees and removes a dirty one only by stashing", async () => {
    m("gitWorktreeRemove").mockResolvedValue({ removed: true, stashed: true, branchDeleted: false });
    render(<WorktreeList chatId="c" currentDir="/repo-worktrees/feature" busy={false} onOpenChat={vi.fn()} onChanged={vi.fn()} />);
    expect(await screen.findByText(/Feature chat/)).toBeInTheDocument();
    expect(screen.getByText(/2 changed/)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Stash and remove" }));
    expect(m("gitWorktreeRemove")).toHaveBeenCalledWith("c", { path: "/repo-worktrees/feature", stash: true, deleteBranch: true });
  });
});
