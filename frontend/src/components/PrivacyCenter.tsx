
import { useEffect, useState } from "react";
import {
  ShieldCheck,
  ShieldOff,
  MessageSquare,
  Lock,
  Unlock,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  getPrivacySources,
  updateSourcePermission,
} from "../services/api";

import type {
  ConversationSource,
  PrivacyStats,
} from "../services/api";

function PrivacyCenter() {
  const [sources, setSources] = useState<
    ConversationSource[]
  >([]);

  const [stats, setStats] = useState<PrivacyStats>({
    totalSources: 0,
    authorizedSources: 0,
    blockedSources: 0,
  });

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<
    string | null
  >(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadSources() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await getPrivacySources();

      setSources(response.sources);
      setStats(response.stats);
    } catch {
      setError("Unable to load conversation sources.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSources();
  }, []);

  async function handlePermissionChange(
    source: ConversationSource
  ) {
    setUpdatingId(source.id);
    setError("");
    setMessage("");

    try {
      const response = await updateSourcePermission(
        source.id,
        !source.allowed
      );

      setSources((previous) =>
        previous.map((item) =>
          item.id === source.id
            ? response.source
            : item
        )
      );

      setStats(response.stats);
      setMessage(response.message);
    } catch {
      setError(
        "Unable to update permission. Please try again."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="privacy-center">
      <div className="privacy-header">
        <div>
          <h1>
            <ShieldCheck size={28} />
            Privacy Center
          </h1>

          <p>
            Control which conversations your AI agent
            is allowed to access.
          </p>
        </div>

        <button
          className="privacy-refresh"
          onClick={loadSources}
          disabled={loading || updatingId !== null}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="privacy-banner">
        <ShieldCheck size={24} />

        <div>
          <h3>Your conversations. Your control.</h3>

          <p>
            LifeSync AI retrieves messages only from
            authorized conversation sources.
            Blocked conversations are excluded from
            new message retrievals.
          </p>

          <small>
            Demo mode — no personal accounts are
            connected.
          </small>
        </div>
      </div>

      <div className="privacy-stats-grid">
        <div className="privacy-stat-card">
          <MessageSquare size={23} />
          <p>Total Sources</p>
          <h2>{stats.totalSources}</h2>
        </div>

        <div className="privacy-stat-card authorized">
          <ShieldCheck size={23} />
          <p>Authorized Sources</p>
          <h2>{stats.authorizedSources}</h2>
        </div>

        <div className="privacy-stat-card blocked">
          <ShieldOff size={23} />
          <p>Blocked Sources</p>
          <h2>{stats.blockedSources}</h2>
        </div>
      </div>

      {error && (
        <div className="privacy-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {message && (
        <div className="privacy-success">
          <ShieldCheck size={18} />
          {message}
        </div>
      )}

      <section className="privacy-sources-panel">
        <div className="section-heading">
          <Lock size={22} />
          <h2>Conversation Permissions</h2>
        </div>

        <p>
          Allow or block individual conversation
          sources using the switches below.
        </p>

        {loading ? (
          <p>Loading conversation sources...</p>
        ) : (
          <div className="privacy-source-list">
            {sources.map((source) => (
              <div
                className="privacy-source-card"
                key={source.id}
              >
                <div
                  className={
                    source.allowed
                      ? "source-icon allowed"
                      : "source-icon denied"
                  }
                >
                  {source.allowed ? (
                    <Unlock size={23} />
                  ) : (
                    <Lock size={23} />
                  )}
                </div>

                <div className="source-details">
                  <h3>{source.conversation}</h3>

                  <p>{source.application}</p>

                  <span
                    className={
                      source.allowed
                        ? "permission-badge allowed"
                        : "permission-badge denied"
                    }
                  >
                    {source.allowed
                      ? "Authorized"
                      : "Blocked"}
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={source.allowed}
                  aria-label={
                    `Access to ${source.conversation}`
                  }
                  className={
                    source.allowed
                      ? "permission-toggle enabled"
                      : "permission-toggle"
                  }
                  disabled={updatingId !== null}
                  onClick={() =>
                    handlePermissionChange(source)
                  }
                >
                  <span />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="privacy-footer">
        <ShieldCheck size={18} />

        <p>
          Task proposals require user approval.
          LifeSync AI does not automatically execute
          proposed changes.
        </p>
      </div>
    </div>
  );
}

export default PrivacyCenter;
