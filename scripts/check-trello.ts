declare const process: { env: Record<string, string | undefined>; exitCode: number };

const board = "JnBwhtM9";

function credential(name: string): string {
  const value = process.env[name]?.trim();
  if (!value || !/^[a-zA-Z0-9_-]+$/.test(value)) {
    throw new Error(`Check ${name} in the environment or .env.`);
  }
  return value;
}

async function checkBoard(): Promise<void> {
  const key = credential("TRELLO_API_KEY");
  const token = credential("TRELLO_TOKEN");
  const url = `https://api.trello.com/1/boards/${board}/lists?filter=open&fields=name`;
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Authorization: `OAuth oauth_consumer_key="${key}", oauth_token="${token}"` },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch (cause) {
    throw new Error("Trello request failed. Check network access to api.trello.com.", { cause });
  }
  if (!response.ok) {
    throw new Error(`Trello returned HTTP ${response.status}. Check the key, token and access to board ${board}.`);
  }
  let lists: unknown;
  try {
    lists = await response.json();
  } catch (cause) {
    throw new Error("Trello returned invalid JSON. Check the API response format.", { cause });
  }
  if (!Array.isArray(lists)) throw new Error("Expected a list array. Check the Trello endpoint.");
  const rows = lists.map((list: unknown) => {
    if (
      !list ||
      typeof list !== "object" ||
      !("id" in list) ||
      !("name" in list) ||
      typeof list.id !== "string" ||
      typeof list.name !== "string"
    ) {
      throw new Error("Invalid list. Check the id and name fields in Trello.");
    }
    return { name: list.name, id: list.id };
  });
  console.log(`Board ${board}: ${rows.length} open lists`);
  console.table(rows);
}

try {
  await checkBoard();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Check the Trello connection.");
  process.exitCode = 1;
}

export {};
