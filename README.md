
# LifeSync AI — Personal Action Agent

LifeSync AI is a privacy-first, AI-powered personal productivity agent that discovers commitments, extracts deadlines, identifies scheduling conflicts, and converts authorized conversations into actionable task proposals.

## Problem Statement

Important tasks and deadlines are often scattered across multiple communication platforms. Manually tracking these commitments is time-consuming and can lead to missed deadlines.

LifeSync AI addresses this problem by intelligently analyzing authorized conversations and helping users organize their commitments while maintaining control over their personal data.

## Key Features

- AI-powered task and deadline extraction
- Real Gmail integration using Google OAuth 2.0
- Model Context Protocol (MCP) client-server architecture
- Conversation-level privacy controls
- Deadline update detection
- Duplicate task detection
- Scheduling conflict detection
- Personalized action planning
- Human-in-the-loop task approval and rejection
- Task restoration and approval reversal
- Real-time AI response streaming
- Agent execution cancellation
- Agent activity and token usage tracking
- Persistent local storage using SQLite
- Interactive dashboard and task management interface

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| AI Model | Google Gemini |
| AI Framework | Vercel AI SDK |
| Tool Integration | Model Context Protocol (MCP) |
| Database | SQLite |
| Authentication | Google OAuth 2.0 |
| External API | Gmail API |
| Communication | REST APIs, Server-Sent Events |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Dashboard]
    B --> C[Express Backend]
    C --> D[LifeSync AI Agent]
    D <--> E[Google Gemini]
    D <--> F[MCP Client]
    F <--> G[MCP Server]
    G --> H[Privacy and Authorization Layer]
    H --> I[Demo Conversations]
    H --> J[Live Gmail API]
    G --> K[Task and Schedule Tools]
    K --> L[SQLite Database]
    G --> M[Task Proposals]
    M --> N[User Approval or Rejection]
    N --> L
    D --> O[Streaming Response]
    O --> B
```

## How It Works

1. The user enters a natural language request.
2. The AI agent discovers authorized conversation sources through MCP.
3. Relevant messages are retrieved from permitted sources.
4. Gemini identifies commitments, deadlines, and priorities.
5. The agent checks existing tasks and scheduling conflicts when relevant.
6. Task proposals are generated for user approval.
7. The user can approve, reject, or restore tasks.
8. Task information and execution history are maintained locally.

## MCP Tools

| Tool | Purpose |
|---|---|
| getAllowedSources | Discover authorized conversation sources |
| retrieveMessages | Retrieve permitted messages |
| getExistingTasks | Retrieve existing commitments |
| getCurrentSchedule | Retrieve occupied time slots |
| checkConflicts | Detect scheduling conflicts |
| proposeChanges | Register task proposals for approval |

## Privacy and Security

- Users control which conversation sources the agent can access.
- Unauthorized sources are excluded from message retrieval.
- Gmail integration uses read-only OAuth permissions.
- Application-level Gmail retrieval is restricted to emails labeled LifeSync.
- Task proposals require explicit user approval.
- Retrieved messages are treated as untrusted data.
- API keys, OAuth credentials, tokens, and local databases are excluded from version control.

## Project Structure

```text
LifeSync-AI/
├── backend/
│   ├── src/
│   │   ├── agent/
│   │   ├── data/
│   │   ├── integrations/
│   │   ├── mcp/
│   │   ├── routes/
│   │   ├── tools/
│   │   └── server.ts
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── App.css
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js 24 or compatible version
- npm
- Google Gemini API key
- Google Cloud OAuth credentials for optional live Gmail integration

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference and configure the required API key.

```bash
npm run dev
```

Backend runs at http://localhost:5000.

### Frontend Setup

Open another terminal.

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at http://localhost:5173.

## Live Gmail Integration

1. Create a Google Cloud project.
2. Enable the Gmail API.
3. Configure the OAuth consent screen.
4. Create Web Application OAuth credentials.
5. Register the following authorized redirect URI:

   http://localhost:5000/api/integrations/gmail/callback

6. Download the credentials as gmail-credentials.json and place the file inside the backend directory.
7. Create a Gmail label named LifeSync.
8. Apply the label to relevant emails.
9. Connect Gmail and enable the source through the application.

## Example Prompts

- Identify my upcoming commitments and deadlines.
- Find updated deadlines from authorized conversations.
- Create a realistic action plan for my pending tasks.
- Retrieve my real Gmail emails and identify assignment deadlines.
- Prepare task proposals using authorized message references.

## Current Limitations

- WhatsApp and Instagram sources use demonstration data.
- Calendar events currently use demonstration data.
- Gmail OAuth is configured for development and testing.
- Gmail API authorization is read-only, but the OAuth scope itself is not restricted to a single label.
- AI-generated recommendations require user review.

## Future Enhancements

- Live Google Calendar integration
- Additional communication platform integrations
- Automated deadline notifications
- Multi-user authentication
- Production deployment
- Enhanced task prioritization

## Automated MCP Evaluations

LifeSync AI includes an automated MCP evaluation suite using Node.js assertions to validate tool discovery, authorized data retrieval, privacy restrictions, scheduling tool responses, and unauthorized action prevention.

### Run Evaluations

```bash
cd backend
npm test
```

**Evaluation Results: 8/8 checks passed.**

The evaluation suite verifies:
- MCP tool discovery
- Authorized source and message retrieval
- Existing task and calendar retrieval
- Scheduling conflict tool availability
- Prevention of blocked conversation retrieval
- Prevention of unauthorized action execution

Failed assertions return a non-zero exit code, supporting automated testing workflows.

## Key Technical Decisions and Trade-offs

- **Vercel AI SDK:** Selected for multi-step tool calling, streaming responses, cancellation, and execution limits.
- **MCP:** Selected instead of tightly coupled backend functions to provide a standardized interface between the AI agent and application tools.
- **Single-Agent Architecture:** A single orchestrating agent was selected because the current workflow does not require independent agents. This reduces complexity, latency, and unnecessary model calls.
- **SQLite:** Selected for lightweight local persistence instead of introducing a separate database service.
- **Human-in-the-Loop:** Task proposals require explicit user approval to prevent unintended actions.
- **Privacy Enforcement:** Source permissions are enforced at the backend rather than relying solely on model instructions.

## AI-Assisted Development

I used ChatGPT as a development assistant for architecture planning, code generation, debugging, and testing.

One important correction involved the live Gmail integration. The initial implementation retrieved real Gmail messages but failed to register task proposals because source validation only recognized demonstration message IDs.

I modified the validation workflow to recognize authorized Gmail message references while preserving source-level privacy restrictions. I then tested the integration using a real labeled email.

Another improvement involved converting console-based MCP tests into automated assertion-based evaluations. All eight checks passed during local testing.

## Deployment and Known Limitations

- Frontend: https://life-sync-ai-zeta.vercel.app/
- Backend: https://lifesync-ai-backend-867m.onrender.com
- The public deployment uses demonstration conversations to protect personal information.
- Live Gmail integration is available in the local development environment.
- Render's free instance may introduce cold-start delays.
- Cloud SQLite data may reset after redeployment or instance replacement.
- The current public prototype does not provide individual user isolation.
- WhatsApp, Instagram, and calendar integrations currently use demonstration data.
- Advanced multi-agent orchestration and model routing are future enhancements.

## Author

**Garima Bhatt**

B.Tech — Computer Science and Engineering

Maharaja Surajmal Institute of Technology, New Delhi

GitHub: https://github.com/garimabhatt16
