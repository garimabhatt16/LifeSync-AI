
import { google } from "googleapis";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  rmSync,
} from "node:fs";
import { resolve } from "node:path";

const credentialsPath = resolve(
  process.cwd(),
  "gmail-credentials.json"
);

const tokenPath = resolve(
  process.cwd(),
  "gmail-token.json"
);

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
];

export const GMAIL_SOURCE_ID = "gmail-live";

export function createGmailClient() {
  const credentials = JSON.parse(
    readFileSync(credentialsPath, "utf8")
  );

  const config = credentials.web;

  if (!config) {
    throw new Error("Invalid Gmail OAuth credentials.");
  }

  const client = new google.auth.OAuth2(
    config.client_id,
    config.client_secret,
    "http://localhost:5000/api/integrations/gmail/callback"
  );

  if (existsSync(tokenPath)) {
    client.setCredentials(
      JSON.parse(readFileSync(tokenPath, "utf8"))
    );
  }

  return client;
}

export function isGmailConnected() {
  return existsSync(tokenPath);
}

export function getGmailAuthUrl(state: string) {
  const client = createGmailClient();

  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
  });
}

export async function connectGmail(code: string) {
  const client = createGmailClient();

  const { tokens } = await client.getToken(code);

  writeFileSync(
    tokenPath,
    JSON.stringify(tokens, null, 2),
    { mode: 0o600 }
  );
}

export async function disconnectGmail() {
  if (existsSync(tokenPath)) {
    const client = createGmailClient();

    try {
      await client.revokeCredentials();
    } finally {
      rmSync(tokenPath, { force: true });
    }
  }
}

export async function fetchGmailMessages() {
  if (!isGmailConnected()) {
    return [];
  }

  const auth = createGmailClient();

  const gmail = google.gmail({
    version: "v1",
    auth,
  });

  const labels = await gmail.users.labels.list({
    userId: "me",
  });

  const label = labels.data.labels?.find(
    (item) => item.name === "LifeSync"
  );

  if (!label?.id) {
    return [];
  }

  const response = await gmail.users.messages.list({
    userId: "me",
    labelIds: [label.id],
    maxResults: 15,
  });

  const result = [];

  for (const item of response.data.messages ?? []) {
    if (!item.id) continue;

    const email = await gmail.users.messages.get({
      userId: "me",
      id: item.id,
      format: "full",
    });

    if (!email.data.labelIds?.includes(label.id)) {
      continue;
    }

    const headers = email.data.payload?.headers ?? [];

    const getHeader = (name: string) =>
      headers.find(
        (h) => h.name?.toLowerCase() === name.toLowerCase()
      )?.value ?? "";

    const subject = getHeader("Subject");
    const sender = getHeader("From");

    const timestamp = new Date(
      Number(email.data.internalDate || Date.now())
    ).toISOString();

    result.push({
      id: `gmail:${item.id}`,
      sourceId: GMAIL_SOURCE_ID,
      sender,
      timestamp,
      content: `Subject: ${subject}\n${email.data.snippet ?? ""}`,
    });
  }

  return result;
}
