import { Hammer } from "lucide-react";
import { FoundationPanel } from "../../components/foundation-panel";
import { PageFrame } from "../../components/page-frame";

export function BuildsPage() {
  return (
    <PageFrame title="Builds" description="Builder capability detection and build history are reserved for the Builds phase." icon={<Hammer size={22} />} resourceControls>
      <FoundationPanel />
    </PageFrame>
  );
}
