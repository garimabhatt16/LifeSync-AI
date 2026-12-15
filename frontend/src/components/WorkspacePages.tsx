
import AgentHistory from "./AgentHistory";
import { useEffect, useState } from "react";
import api, {
  fetchTasks,
  getPrivacySources,
} from "../services/api";

import type {
  ManagedTask,
  ConversationSource,
  AgentActivity,
} from "../services/api";

import { RefreshCw } from "lucide-react";

type Event = {
  title: string;
  start: string;
  end: string;
};

type ExistingTask = {
  id: string;
  title: string;
  deadline: string;
  estimatedMinutes: number;
  status: string;
};

const format = (date: string | null) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "No confirmed deadline";

export default function WorkspacePages({
  page,
  activity,
  onPrivacy,
}: {
  page: "sources" | "planner" | "activity" | "settings";
  activity: AgentActivity[];
  onPrivacy: () => void;
}) {
  const [gmailConnected, setGmailConnected] = useState<boolean | null>(null);
  const [sources, setSources] = useState<ConversationSource[]>([]);
  const [tasks, setTasks] = useState<ManagedTask[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [existing, setExisting] = useState<ExistingTask[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let active = true;

    setError("");
    setBusy(page === "sources" || page === "planner");

    if (page === "sources" || page === "settings") {
      api.get("/api/integrations/gmail/status")
        .then(({ data }) => { if (active) setGmailConnected(data.success ? data.connected === true : null); })
        .catch(() => { if (active) setGmailConnected(null); });
    }

    async function load() {
      try {
        if (page === "sources") {
          const data = await getPrivacySources();

          if (!data.success) {
            throw new Error("Unable to load sources");
          }

          if (active) {
            setSources(data.sources);
          }
        } else if (page === "planner") {
          const [calendar, taskData] = await Promise.all([
            api.get<{
              success: boolean;
              events: Event[];
              existingTasks: ExistingTask[];
            }>("/api/planner"),
            fetchTasks(),
          ]);

          if (!calendar.data.success || !taskData.success) {
            throw new Error("Unable to load planner");
          }

          if (active) {
            setEvents(calendar.data.events);
            setExisting(calendar.data.existingTasks);
            setTasks(taskData.tasks);
          }
        }
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error ? e.message : "Request failed"
          );
        }
      } finally {
        if (active) setBusy(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [page, revision]);

  const titles = {
    sources: "Conversation Sources",
    planner: "Planner",
    activity: "Agent Activity",
    settings: "Settings",
  };

  return (
    <>
      <header className="header">
        <div>
          <h1>{titles[page]}</h1>
          <p>LifeSync AI · Personal workspace</p>
        </div>

        {(page === "sources" || page === "planner") && (
          <button
            className="primary-button"
            disabled={busy}
            onClick={() => setRevision((n) => n + 1)}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        )}
      </header>

      {busy && <p role="status">Loading...</p>}

      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}

      {/* SOURCES PAGE */}

      {!busy && !error && page === "sources" && (
        <section className="panel">
          <h3>Conversation sources ({sources.length})</h3>

          <p>
            {sources.filter((s) => s.allowed).length} authorized ·{" "}
            {sources.filter((s) => !s.allowed).length} blocked ·
            {gmailConnected === true ? "1 live Gmail account" : gmailConnected === false ? "0 live accounts" : "Gmail status unavailable"}
          </p>

          <div className="task-list">
            {sources.map((s) => (
              <div className="task-item" key={s.id}>
                <strong>{s.conversation}</strong>

                <p>
                  {s.application} · {s.id === "gmail-live" ? "Live Gmail" : "Demo"} ·{" "}
                  {s.allowed ? "Authorized" : "Blocked"}
                </p>
              </div>
            ))}
          </div>

          <button
            className="primary-button"
            onClick={onPrivacy}
          >
            Manage permissions
          </button>
        </section>
      )}

      {/* PLANNER PAGE */}

      {!busy && !error && page === "planner" && (
        <div className="bottom-grid">
          <section className="panel">
            <h3>Demo calendar events (IST)</h3>

            <div className="task-list">
              {[...events]
                .sort(
                  (a, b) =>
                    Date.parse(a.start) - Date.parse(b.start)
                )
                .map((e, i) => (
                  <div className="task-item" key={i}>
                    <strong>{e.title}</strong>

                    <p>
                      {format(e.start)} – {format(e.end)}
                    </p>
                  </div>
                ))}
            </div>

            {!events.length && <p>No calendar events.</p>}
          </section>

          <section className="panel">
            <h3>Approved deadlines (IST)</h3>

            <div className="task-list">
              {tasks
                .filter((t) => t.status === "approved")
                .sort(
                  (a, b) =>
                    (a.deadline
                      ? Date.parse(a.deadline)
                      : Infinity) -
                    (b.deadline
                      ? Date.parse(b.deadline)
                      : Infinity)
                )
                .map((t) => (
                  <div className="task-item" key={t.id}>
                    <strong>{t.title}</strong>

                    <p>{format(t.deadline)}</p>

                    <small>
                      {t.priority} priority · Approved,
                      not a calendar booking
                    </small>
                  </div>
                ))}
            </div>

            {!tasks.some((t) => t.status === "approved") && (
              <p>
                Approve tasks in Tasks to display them here.
              </p>
            )}

            <h3>Demo existing commitments</h3>

            {existing.map((t) => (
              <div className="task-item" key={t.id}>
                <strong>{t.title}</strong>

                <p>
                  {format(t.deadline)} ·{" "}
                  {t.estimatedMinutes} min
                </p>

                <small>{t.status}</small>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* AGENT ACTIVITY PAGE */}

      {page === "activity" && (
        <>
          <section className="panel">
            <h3>Latest agent execution</h3>

            <p>{activity.length} steps · Current session</p>

            <label>
              Filter steps{" "}
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All</option>
                <option value="tools">Tool calls</option>
                <option value="model">Model response</option>
              </select>
            </label>

            <div className="activity-list">
              {activity
                .filter(
                  (a) =>
                    filter === "all" ||
                    (filter === "tools"
                      ? a.tools.length > 0
                      : a.tools.length === 0)
                )
                .map((a) => (
                  <div className="activity-item" key={a.step}>
                    <div>
                      <strong>Step {a.step}</strong>

                      <p>
                        {a.tools.join(", ") || "Model response"}
                      </p>

                      <small>{a.latencyMs} ms</small>
                    </div>
                  </div>
                ))}
            </div>

            {!activity.length && (
              <p>
                Run the agent to see current execution steps.
              </p>
            )}
          </section>

          {/* PERMANENT AGENT EXECUTION HISTORY */}

          <div style={{ marginTop: "24px" }}>
            <AgentHistory />
          </div>
        </>
      )}

      {/* SETTINGS PAGE */}

      {page === "settings" && (
        <section className="panel">
          <h3>Workspace configuration</h3>

          <div className="task-list">
            <div className="task-item">
              <strong>Data mode</strong>

              <p>
                {gmailConnected === true ? "Live Gmail (read-only) + demo sources" : gmailConnected === false ? "Demo sources only · Gmail disconnected" : "Gmail connection status unavailable"}
              </p>
            </div>

            <div className="task-item">
              <strong>Timezone</strong>
              <p>Asia/Kolkata (IST)</p>
            </div>

            <div className="task-item">
              <strong>Approval policy</strong>
              <p>User approval required for task proposals.</p>
            </div>

            <div className="task-item">
              <strong>Local database</strong>
              <p>
                SQLite · Persistent tasks, privacy permissions
                and agent execution history.
              </p>
            </div>

            <div className="task-item">
              <strong>Agent history</strong>
              <p>
                Review and manage saved executions from the
                Agent Activity page.
              </p>
            </div>

            <div className="task-item">
              <strong>Privacy</strong>

              <p>
                Manage access to individual conversation sources.
              </p>

              <button
                className="primary-button"
                onClick={onPrivacy}
              >
                Open Privacy Center
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
