import { Box } from "lucide-react";
import { FoundationPanel } from "../../components/foundation-panel";
import { PageFrame } from "../../components/page-frame";

export function ContainersPage() {
  return (
    <PageFrame title="Containers" description="Container inventory and lifecycle controls will appear after an engine is connected." icon={<Box size={22} />} resourceControls>
      <FoundationPanel />
    </PageFrame>
  );
}
