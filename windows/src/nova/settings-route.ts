import { Bridge, IS_TAURI } from "../core/bridge";

// The capsule still uses the original section names. The hub groups related settings.
const sections: Record<string, string> = {
  accounts: "agents", capsule: "general", models: "chat", limits: "chat", support: "general",
};

export async function openSettingsSection(id: string) {
  const page = sections[id] ?? id;
  if (!IS_TAURI) {
    window.location.assign(`/settings.html#${encodeURIComponent(page)}`);
    return;
  }
  await Bridge.openSettingsWindow(page);
}
