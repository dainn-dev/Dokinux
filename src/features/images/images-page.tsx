import { Layers3 } from "lucide-react";
import { FoundationPanel } from "../../components/foundation-panel";
import { PageFrame } from "../../components/page-frame";

export function ImagesPage() {
  return (
    <PageFrame title="Images" description="Image inventory and actions are not connected during the foundation phase." icon={<Layers3 size={22} />} resourceControls>
      <FoundationPanel />
    </PageFrame>
  );
}
