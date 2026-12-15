import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import WorkspacePages from "./components/WorkspacePages";
import TaskManager from "./components/TaskManager";
import { useEffect, useState, useRef } from "react";
import {
  Layers,
  LayoutDashboard,
  MessageSquare,
  CalendarDays,
  ShieldCheck,
  Activity,
  ListTodo,
  Clock,
  AlertTriangle,
  Sparkles,
  Settings,
  LoaderCircle,
  CheckCircle2,
  Square,
} from "lucide-react";

import api, {
  streamAgent,
  fetchTasks,
  getPrivacySources,
} from "./services/api";

import type {
  AgentResponse,
  TaskStats,
  AgentActivity,
} from "./services/api";

import PrivacyCenter from "./components/PrivacyCenter";
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState<
  | "dashboard"
  | "privacy"
  | "tasks"
  | "sources"
  | "planner"
  | "activity"
  | "settings"
>("dashboard");
  const [status, setStatus] = useState("Connecting...");
  const [gmailConnected, setGmailConnected] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [result, setResult] =
    useState<AgentResponse | null>(null);

  const [liveAnswer, setLiveAnswer] = useState("");

  const [liveActivity, setLiveActivity] = useState<
    AgentActivity[]
  >([]);

  const [cancelled, setCancelled] = useState(false);

  const controllerRef = useRef<AbortController | null>(
    null
  );

  useEffect(() => {
    api
      .get("/api/health")
      .then((response) => {
        if (response.data.status === "success") {
          setStatus("Connected");
        } else {
          setStatus("Unexpected response");
        }
      })
      .catch(() => setStatus("Disconnected"));
  }, []);

  const [taskStats, setTaskStats] =
  useState<TaskStats | null>(null);

const [authorizedCount, setAuthorizedCount] =
  useState<number | null>(null);

useEffect(() => {
  if (activePage !== "dashboard" || loading) return;

  let active = true;

  api.get("/api/integrations/gmail/status")
    .then(({ data }) => {
      if (active) setGmailConnected(data.success ? data.connected === true : null);
    })
    .catch(() => { if (active) setGmailConnected(null); });

  fetchTasks()
    .then((data) => {
      if (active) {
        setTaskStats(data.success ? data.stats : null);
      }
    })
    .catch(() => {
      if (active) setTaskStats(null);
    });

  getPrivacySources()
    .then((data) => {
      if (active) {
        setAuthorizedCount(
          data.success
            ? data.stats.authorizedSources
            : null
        );
      }
    })
    .catch(() => {
      if (active) setAuthorizedCount(null);
    });

  return () => {
    active = false;
  };
}, [activePage, loading, result]);

  useEffect(() => {
    if (activePage === "privacy" || activePage === "sources") {
      setResult(null);
      setLiveAnswer("");
      setLiveActivity([]);
      setCancelled(false);
      setError("");
    }
  }, [activePage]);

  async function handleRunAgent() {
    if (!prompt.trim() || controllerRef.current) return;

    const controller = new AbortController();

    controllerRef.current = controller;

    setLoading(true);
    setError("");
    setResult(null);
    setLiveAnswer("");
    setLiveActivity([]);
    setCancelled(false);

    try {
      const response = await streamAgent(
        prompt.trim(),
        {
          signal: controller.signal,

          onText: (text) => {
            if (!controller.signal.aborted) {
              setLiveAnswer(
                (previous) => previous + text
              );
            }
          },

          onActivity: (activity) => {
            if (!controller.signal.aborted) {
              setLiveActivity((previous) => [
                ...previous,
                activity,
              ]);
            }
          },
        }
      );

      if (!controller.signal.aborted) {
        setResult(response);
      } else {
        setCancelled(true);
      }
    } catch (err) {
      if (controller.signal.aborted) {
        setCancelled(true);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      }
    } finally {
      controllerRef.current = null;
      setLoading(false);
    }
  }

  function handleStopAgent() {
    controllerRef.current?.abort();
  }

  const proposedTasks =
    result?.proposals
      .filter(
        (proposal) =>
          proposal.status === "approval_required"
      )
      .flatMap((proposal) => proposal.tasks ?? []) ?? [];

  const upcomingDeadlines = proposedTasks.filter(
    (task) =>
      task.deadline &&
      new Date(task.deadline).getTime() > Date.now()
  ).length;

  const displayedActivity =
    result?.activity ?? liveActivity;

  const stats = [
    {
      title: "Proposed Tasks",
      value: proposedTasks.length,
      icon: ListTodo,
    },
    {
      title: "Upcoming Deadlines",
      value: upcomingDeadlines,
      icon: Clock,
    },
    {
      title: "Agent Steps",
      value: displayedActivity.length,
      icon: Activity,
    },
    {
      title: "Authorized Sources",
      value: authorizedCount ?? "—",
      icon: MessageSquare,
    },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <Layers size={30} />
          <span>LifeSync AI</span>
        </div>

        <p className="brand-caption">
          Your personal action agent
        </p>

        <nav className="navigation">
          <button className={`nav-item ${activePage === "dashboard" ? "active" : ""}`} onClick={() => setActivePage("dashboard")}>
            <LayoutDashboard size={19} /> Dashboard
          </button>

          <button
            className={`nav-item ${activePage === "sources" ? "active" : ""}`}
            disabled={loading}
            onClick={() => setActivePage("sources")}
          >
            <MessageSquare size={19} /> Sources
          </button>

          <button className={`nav-item ${activePage === "tasks" ? "active" : ""}`}
            disabled={loading} onClick={() => setActivePage("tasks")}>
            <ListTodo size={19} /> Tasks
          </button>

          <button
            className={`nav-item ${activePage === "planner" ? "active" : ""}`}
            disabled={loading}
            onClick={() => setActivePage("planner")}
          >
            <CalendarDays size={19} /> Planner
          </button>

          <button className={`nav-item ${activePage === "privacy" ? "active" : ""}`} disabled={loading} onClick={() => setActivePage("privacy")}>
            <ShieldCheck size={19} /> Privacy Center
          </button>

          <button
            className={`nav-item ${activePage === "activity" ? "active" : ""}`}
            disabled={loading}
            onClick={() => setActivePage("activity")}
          >
            <Activity size={19} /> Agent Activity
          </button>

          <button
            className={`nav-item ${activePage === "settings" ? "active" : ""}`}
            disabled={loading}
            onClick={() => setActivePage("settings")}
          >
            <Settings size={19} /> Settings
          </button>
        </nav>

        <div className="privacy-note">
          <ShieldCheck size={20} />

          <p>Privacy-first by design</p>

          <small>
            Your conversations. Your permissions.
          </small>
        </div>
      </aside>

      <main className="main-content">
        {activePage === "privacy" ? (
          <PrivacyCenter />
        ) : activePage === "tasks" ? (
          <TaskManager />
        ) : activePage !== "dashboard" ? (
          <WorkspacePages
            key={activePage}
            page={activePage}
            activity={displayedActivity}
            onPrivacy={() => setActivePage("privacy")}
          />
        ) : (
          <>
        <header className="header">
          <div>
            <h1>Overview</h1>

            <p>
              Manage your commitments intelligently.
            </p>
          </div>

          <div className="server-status">
            <span
              className={
                status === "Connected"
                  ? "status-dot online"
                  : "status-dot offline"
              }
            />

            Backend: {status}
          </div>
        </header>

        <section className="welcome">
          <span className="eyebrow">
            YOUR INTELLIGENT WORKSPACE
          </span>

          <h2>Less noise. More clarity.</h2>

          <p>
            Discover commitments, organize deadlines and
            plan your day using authorized conversations.
          </p>
        </section>

        <section className="stats-grid">
          {stats.map((item) => (
            <div className="stat-card" key={item.title}>
              <item.icon size={22} />

              <p>{item.title}</p>

              <h2>{item.value}</h2>
            </div>
          ))}
        </section>

        <section className="stats-grid">
          {[
            { label: "Pending Approval", count: taskStats?.pendingTasks, color: "#fbbf24", icon: Clock },
            { label: "Approved Tasks", count: taskStats?.approvedTasks, color: "#34d399", icon: CheckCircle2 },
            { label: "Rejected Tasks", count: taskStats?.rejectedTasks, color: "#f87171", icon: AlertTriangle },
          ].map((item) => (
            <div className="stat-card" key={item.label}>
              <item.icon size={22} style={{ color: item.color }} />
              <p>{item.label}</p>
              <h2 style={{ color: item.color }}>{item.count ?? "—"}</h2>
              <button className="primary-button" disabled={loading} onClick={() => setActivePage("tasks")}>
                Review tasks
              </button>
            </div>
          ))}
        </section>

        <section className="agent-panel">
          <div className="section-heading">
            <Sparkles size={24} />

            <h2>AI Agent Workspace</h2>
          </div>

          <p>
            Tell LifeSync what you want to accomplish.
          </p>

          <div className="demo-notice">
            <ShieldCheck size={16} />

            {gmailConnected === true
              ? "Gmail connected — read-only access to LifeSync-labeled emails, subject to Privacy Center permissions. Demo sources may also be available."
              : gmailConnected === false
                ? "Demo mode — Gmail is not connected."
                : "Gmail connection status unavailable."}
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={loading}
            maxLength={3000}
            placeholder="Analyze my authorized conversations and prepare a plan for this week..."
          />

          <div className="agent-footer">
            <span>
              {loading
                ? "Agent is processing your request..."
                : cancelled
                  ? "Agent execution stopped"
                  : error
                    ? "Execution failed. Please retry."
                    : result
                      ? "Agent execution completed"
                      : "Ready to analyze authorized conversations"}
            </span>

            {loading ? (
              <button
                className="stop-button"
                onClick={handleStopAgent}
              >
                <Square size={17} />
                Stop Agent
              </button>
            ) : (
              <button
                className="primary-button"
                onClick={handleRunAgent}
                disabled={!prompt.trim()}
              >
                <Sparkles size={18} />
                Run Agent
              </button>
            )}
          </div>

          {loading && (
            <div className="loading-box" role="status">
              <LoaderCircle
                size={26}
                className="spinner"
              />

              <div>
                <h4>Agent execution in progress</h4>

                <p>
                  Analyzing conversations and using tools
                  to prepare your response.
                </p>

                <small>
                  {liveActivity.length} steps completed.
                  This may take up to a minute or longer.
                </small>
              </div>
            </div>
          )}

          {error && (
            <div className="error-box" role="alert">
              <AlertTriangle size={20} />

              <div>
                <strong>Execution failed</strong>

                <p>{error}</p>

                <button
                  className="retry-button"
                  onClick={handleRunAgent}
                  disabled={loading || !prompt.trim()}
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {cancelled && (
            <div className="cancelled-box" role="status">
              <Square size={18} />

              <div>
                <strong>Agent execution stopped</strong>

                <p>
                  The request was cancelled by the user.
                  Any received partial results are shown below.
                </p>
              </div>
            </div>
          )}

          {!result && liveAnswer && (
            <div className="agent-result">
              <div className="result-heading">
                <Sparkles size={22} />

                <h3>
                  {loading
                    ? "Live Agent Response"
                    : "Partial Agent Response"}
                </h3>
              </div>

              <div className="agent-answer">
                <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{liveAnswer}</ReactMarkdown>

                {loading && (
                  <span className="streaming-cursor">
                    ▍
                  </span>
                )}
              </div>
            </div>
          )}

          {result && (
            <div className="agent-result">
              <div className="result-heading">
                <CheckCircle2 size={22} />

                <h3>Agent Response</h3>
              </div>

              <div className="agent-answer">
                <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
                  {result.answer || "Execution finished without a text response."}
                </ReactMarkdown>
              </div>

              <div className="execution-metrics">
                <div>
                  <span>Execution time</span>

                  <strong>
                    {(
                      result.totalLatencyMs / 1000
                    ).toFixed(2)}
                    s
                  </strong>
                </div>

                <div>
                  <span>Total tokens</span>

                  <strong>
                    {result.usage?.totalTokens ?? "N/A"}
                  </strong>
                </div>

                <div>
                  <span>Agent steps</span>

                  <strong>
                    {result.activity.length}
                  </strong>
                </div>

                <div>
                  <span>Proposed tasks</span>

                  <strong>
                    {proposedTasks.length}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="bottom-grid">
          <div className="panel">
            <div className="section-heading">
              <h3>Upcoming Commitments</h3>
              <button className="primary-button" disabled={loading} onClick={() => setActivePage("tasks")}>
                <ListTodo size={16} /> Manage Tasks
              </button>
            </div>

            {proposedTasks.length === 0 ? (
              <p>
                {loading
                  ? "Discovering tasks and commitments..."
                  : "No task proposals yet."}
              </p>
            ) : (
              <div className="task-list">
                {proposedTasks.map((task, index) => (
                  <div className="task-item" key={index}>
                    <div className="task-title">
                      <strong>{task.title}</strong>

                      <span
                        className={`priority ${task.priority}`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    <p>
                      <CalendarDays size={15} />

                      {task.deadline ? new Date(task.deadline).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST" : "No confirmed deadline"}
                    </p>

                    <small className="approval-label">
                      Agent proposal — review current status in Tasks
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <h3>Agent Execution Activity</h3>

            {displayedActivity.length === 0 ? (
              <p>
                {loading
                  ? "Waiting for the first execution step..."
                  : "No completed execution steps yet."}
              </p>
            ) : (
              <div className="activity-list">
                {displayedActivity.map((item) => (
                  <div
                    className="activity-item"
                    key={item.step}
                  >
                    <CheckCircle2 size={19} />

                    <div>
                      <strong>
                        Step {item.step}
                      </strong>

                      <p>
                        {item.tools.length > 0
                          ? item.tools.join(", ")
                          : "Model response"}
                      </p>

                      <small>
                        {item.latencyMs} ms
                      </small>
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="activity-item">
                    <LoaderCircle
                      size={19}
                      className="spinner"
                    />

                    <div>
                      <strong>
                        Processing next step...
                      </strong>

                      <p>
                        Agent is working on your request.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
                </>
        )}
      </main>
    </div>
  );
}

export default App;