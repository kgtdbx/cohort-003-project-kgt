import { readFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

export function getAblyApiKey(): string {
  const keyPath = join(homedir(), ".ably", "api.txt");
  return readFileSync(keyPath, "utf-8").trim();
}
