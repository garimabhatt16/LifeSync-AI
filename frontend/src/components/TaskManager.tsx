
import { useEffect, useState } from "react";
import api from "../services/api";

import {
  ListTodo,
  Clock,
  CheckCircle2,
  XCircle,
  CalendarDays,
  RefreshCw,
  Check,
  X,
  AlertCircle,
} from "lucide-react";

import {
  fetchTasks,
  approveTask,
  rejectTask,
} from "../services/api";

import type {
  ManagedTask,
  TaskStats,
  TaskActionResponse,
} from "../services/api";

type TaskFilter =
  | "all"
  | "pending"
  | "approved"
  | "rejected";

export default function TaskManager() {
  const [tasks, setTasks] = useState<ManagedTask[]>([]);

  const [stats, setStats] = useState<TaskStats>({
    totalTasks: 0,
    pendingTasks: 0,
    approvedTasks: 0,
    rejectedTasks: 0,
  });

  const [filter, setFilter] =
    useState<TaskFilter>("all");

  const [loading, setLoading] = useState(true);

  const [processingId, setProcessingId] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const [notification, setNotification] =
    useState("");

  // Load tasks from backend

  async function loadTasks() {
    setLoading(true);
    setError("");

    try {
      const response = await fetchTasks();

      setTasks(response.tasks);
      setStats(response.stats);
    } catch {
      setError(
        "Unable to load tasks. Please check the backend connection."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks();
  }, []);

  // Approve or reject task

  async function handleTaskAction(
    taskId: string,
    action: "approve" | "reject" | "restore"
  ) {
    setProcessingId(taskId);
    setError("");
    setNotification("");

    try {
      const response =
        action === "approve"
          ? await approveTask(taskId)
          : action === "reject"
          ? await rejectTask(taskId)
          : (await api.patch<TaskActionResponse>(`/api/tasks/${encodeURIComponent(taskId)}/restore`)).data;

      if (!response.success) {
        throw new Error(response.message);
      }

      setNotification(response.message);

      await loadTasks();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Task action failed."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // Format deadline

  function formatDeadline(deadline: string | null) {
    if (!deadline) {
      return "No deadline specified";
    }

    const date = new Date(deadline);

    if (Number.isNaN(date.getTime())) {
      return "Invalid deadline";
    }

    return date.toLocaleString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
  }

  // Filter tasks

  const filteredTasks = tasks.filter((task) => {
    if (filter === "all") {
      return true;
    }

    return task.status === filter;
  });

  const statCards = [
    {
      label: "Total Tasks",
      value: stats.totalTasks,
      icon: ListTodo,
      color: "purple",
    },
    {
      label: "Pending Approval",
      value: stats.pendingTasks,
      icon: Clock,
      color: "yellow",
    },
    {
      label: "Approved Tasks",
      value: stats.approvedTasks,
      icon: CheckCircle2,
      color: "green",
    },
    {
      label: "Rejected Tasks",
      value: stats.rejectedTasks,
      icon: XCircle,
      color: "red",
    },
  ];

  const filters: {
    value: TaskFilter;
    label: string;
  }[] = [
    { value: "all", label: "All Tasks" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ];

  return (
    <div className="task-manager">

      {/* Page header */}

      <div className="tm-header">
        <div>
          <h1>
            <ListTodo size={28} />
            Task Management
          </h1>

          <p>
            Review and manage AI-generated commitments.
          </p>
        </div>

        <button
          className="tm-refresh"
          onClick={loadTasks}
          disabled={loading || processingId !== null}
        >
          <RefreshCw
            size={17}
            className={loading ? "tm-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Approval information */}

      <div className="tm-banner">
        <CheckCircle2 size={25} />

        <div>
          <h3>You are always in control.</h3>

          <p>
            LifeSync AI proposes tasks based on your
            authorized conversations. Tasks require
            your approval before being accepted.
          </p>

          <small>
            Demo mode — tasks are saved locally in SQLite.
          </small>
        </div>
      </div>

      {/* Statistics */}

      <div className="tm-stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              className="tm-stat-card"
              key={card.label}
            >
              <Icon
                size={25}
                className={`tm-color-${card.color}`}
              />

              <p>{card.label}</p>

              <h2>{card.value}</h2>
            </div>
          );
        })}
      </div>

      {/* Success notification */}

      {notification && (
        <div className="tm-success" role="status">
          <CheckCircle2 size={19} />

          <span>{notification}</span>

          <button
            aria-label="Dismiss notification"
            onClick={() => setNotification("")}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Error notification */}

      {error && (
        <div className="tm-error" role="alert">
          <AlertCircle size={19} />

          <span>{error}</span>

          <button
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Task list */}

      <section className="tm-section">
        <div className="tm-section-header">
          <h2>Manage Commitments</h2>

          <p>
            Approve, reject or restore tasks discovered by
            your AI agent.
          </p>
        </div>

        {/* Filter buttons */}

        <div className="tm-filters">
          {filters.map((item) => (
            <button
              key={item.value}
              className={
                filter === item.value
                  ? "tm-filter active"
                  : "tm-filter"
              }
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Loading state */}

        {loading ? (
          <div className="tm-empty">
            <RefreshCw
              size={30}
              className="tm-spin"
            />

            <p>Loading tasks...</p>
          </div>
        ) : error ? (
          <div className="tm-empty">
            <AlertCircle size={32} />

            <p>Refresh to retrieve the latest tasks.</p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="tm-empty">
            <ListTodo size={38} />

            <h3>No tasks found</h3>

            <p>
              {filter === "all"
                ? "Run the AI agent to discover new commitments."
                : `There are no ${filter} tasks.`}
            </p>
          </div>
        ) : (
          <div className="tm-task-list">
            {filteredTasks.map((task) => (
              <div
                className="tm-task-card"
                key={task.id}
              >
                <div className="tm-task-top">
                  <h3>{task.title}</h3>

                  <span
                    className={`tm-priority ${task.priority}`}
                  >
                    {task.priority.toUpperCase()}
                  </span>
                </div>

                <div className="tm-deadline">
                  <CalendarDays size={16} />

                  {formatDeadline(task.deadline)}
                </div>

                <div className="tm-references">
                  Source references:{" "}
                  {task.sourceMessageIds.join(", ")}
                </div>

                <div className="tm-task-bottom">
                  <span
                    className={`tm-status ${task.status}`}
                  >
                    {task.status === "pending" && (
                      <Clock size={15} />
                    )}

                    {task.status === "approved" && (
                      <CheckCircle2 size={15} />
                    )}

                    {task.status === "rejected" && (
                      <XCircle size={15} />
                    )}

                    {task.status === "pending"
                      ? "Pending approval"
                      : task.status === "approved"
                      ? "Approved"
                      : "Rejected"}
                  </span>

                  {task.status === "pending" && (
                    <div className="tm-actions">
                      <button
                        className="tm-approve"
                        disabled={processingId !== null}
                        onClick={() =>
                          handleTaskAction(
                            task.id,
                            "approve"
                          )
                        }
                      >
                        <Check size={16} />

                        {processingId === task.id
                          ? "Processing..."
                          : "Approve"}
                      </button>

                      <button
                        className="tm-reject"
                        disabled={processingId !== null}
                        onClick={() =>
                          handleTaskAction(
                            task.id,
                            "reject"
                          )
                        }
                      >
                        <X size={16} />
                        Reject
                      </button>
                    </div>
                  )}
                  {task.status !== "pending" && (
                    <div className="tm-actions">
                      <button className="tm-refresh"
                        disabled={processingId !== null}
                        onClick={() => handleTaskAction(task.id, "restore")}>
                        <RefreshCw size={16} />
                        {processingId === task.id ? "Processing..." : task.status === "approved" ? "Undo Approval" : "Restore to Pending"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}