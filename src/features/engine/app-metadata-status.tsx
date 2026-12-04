import { useEffect, useState } from "react";

import { commands, type AppMetadata } from "../../bindings";

type MetadataLoader = () => Promise<AppMetadata>;

function loadMetadata(): Promise<AppMetadata> {
  return commands.getAppMetadata().then((result) => {
    if (result.status === "error") {
      const error = new Error(result.error.message);
      Object.assign(error, { appError: result.error });
      return Promise.reject(error);
    }
    return result.data;
  });
}

export function AppMetadataStatus({ loader = loadMetadata }: { loader?: MetadataLoader }) {
  const [metadata, setMetadata] = useState<AppMetadata | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    void loader()
      .then((value) => {
        if (active) setMetadata(value);
      })
      .catch(() => {
        if (active) setUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, [loader]);

  if (metadata) return <span>{metadata.name} v{metadata.version}</span>;
  if (unavailable) return <span>App metadata unavailable</span>;
  return <span>Loading app metadata</span>;
}
