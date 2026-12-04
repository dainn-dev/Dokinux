import { Database } from "lucide-react";
import { FoundationPanel } from "../../components/foundation-panel";
import { PageFrame } from "../../components/page-frame";

export function VolumesPage() {
  return (
    <PageFrame title="Volumes" description="Persistent data controls will be added without direct host mount access." icon={<Database size={22} />} resourceControls>
      <FoundationPanel />
    </PageFrame>
  );
}
