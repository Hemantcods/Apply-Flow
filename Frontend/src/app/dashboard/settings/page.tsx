import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { SettingsView } from "@/components/settings/settings-view";
import { getCandidate, getSystemSettings, getSystemStatus } from "@/lib/data";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const [settings, system, candidate] = await Promise.all([
    getSystemSettings(),
    getSystemStatus(),
    getCandidate(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Connections, AI behaviour, and safety caps. These values live on the backend and apply to every send."
      />
      <SettingsView
        settings={settings}
        system={system}
        candidateEmail={candidate?.email ?? ""}
      />
    </>
  );
}
