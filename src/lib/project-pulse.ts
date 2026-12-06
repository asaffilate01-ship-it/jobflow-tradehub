/** A deterministic, read-only summary of server-returned project state. */
export type ProjectPulseInput = {
  status: string;
  quotes: readonly { status: string }[];
  tasks: readonly { status: string }[];
  snags: readonly { status: string }[];
  dailyLogs: readonly { log_date?: string | null }[];
};

export type ProjectPulse = {
  headline: string;
  detail: string;
  stageLabel: string;
  tone: "info" | "attention" | "complete" | "neutral";
};

export function deriveProjectPulse({
  status, quotes, tasks, snags, dailyLogs,
}: ProjectPulseInput): ProjectPulse {
  const pendingQuotes = quotes.filter(quote => quote.status === "submitted").length;
  const openSnags = snags.filter(snag => snag.status === "open").length;
  const activeTasks = tasks.filter(task => task.status === "in_progress").length;
  const doneTasks = tasks.filter(task => task.status === "done").length;

  if (status === "cancelled") {
    return {
      headline: "Project cancelled",
      detail: "This project is marked as cancelled. Check the project record for any final correspondence.",
      stageLabel: "Closed", tone: "neutral",
    };
  }
  if (status === "completed") {
    return {
      headline: "Project marked complete",
      detail: "Review the recorded work, evidence and any remaining queries before closing your records.",
      stageLabel: "Completed", tone: "complete",
    };
  }
  if (status === "paused") {
    return {
      headline: "Project paused",
      detail: "The project is marked as paused. Confirm any revised dates or actions with your contractor.",
      stageLabel: "Paused", tone: "attention",
    };
  }
  if ((status === "awarded" || status === "active") && openSnags > 0) {
    return {
      headline: "Review outstanding snags",
      detail: `${openSnags} snag ${openSnags === 1 ? "item is" : "items are"} still marked open. Check the project record and agree the next action.`,
      stageLabel: "Attention needed", tone: "attention",
    };
  }
  if (status === "quoted" || (status === "posted" && pendingQuotes > 0)) {
    return {
      headline: "Quotations ready to review",
      detail: pendingQuotes > 0
        ? `${pendingQuotes} submitted ${pendingQuotes === 1 ? "quotation is" : "quotations are"} recorded. Compare the scope, exclusions and estimated costs before deciding.`
        : "The project is marked as quoted. Open the quotations section to review its current records.",
      stageLabel: "Review offers", tone: "info",
    };
  }
  if (status === "posted") {
    return {
      headline: "Your project is posted",
      detail: "There are no submitted quotations in the currently loaded records. You can review responses from your project page.",
      stageLabel: "Awaiting offers", tone: "info",
    };
  }
  if (status === "active" && activeTasks > 0) {
    return {
      headline: "Work is underway",
      detail: `${activeTasks} ${activeTasks === 1 ? "task is" : "tasks are"} marked in progress${tasks.length ? ` and ${doneTasks} of ${tasks.length} tasks are recorded as done` : ""}.`,
      stageLabel: "In progress", tone: "info",
    };
  }
  if (status === "awarded" || status === "active") {
    return {
      headline: "Follow project progress",
      detail: dailyLogs.length
        ? "The project has recorded site updates. Review the latest log, tasks and upcoming milestones."
        : "No site updates are present in the currently loaded records. Check with your contractor for the next confirmed update.",
      stageLabel: "Awarded work", tone: "info",
    };
  }
  return {
    headline: "Check the project status",
    detail: "Review the recorded tasks, quotation and site updates for the current position.",
    stageLabel: "Status available", tone: "neutral",
  };
}
