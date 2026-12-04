import { Columns3, Search } from "lucide-react";
import type { PropsWithChildren, ReactNode } from "react";

import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface PageFrameProps extends PropsWithChildren {
  title: string;
  description: string;
  icon: ReactNode;
  resourceControls?: boolean;
}

export function PageFrame({ children, description, icon, resourceControls = false, title }: PageFrameProps) {
  return (
    <section aria-labelledby="page-title" className="page-frame">
      <header className="page-heading">
        <div className="page-heading__icon" aria-hidden="true">{icon}</div>
        <div>
          <p className="eyebrow">Workspace</p>
          <h1 id="page-title">{title}</h1>
          <p>{description}</p>
        </div>
      </header>
      {resourceControls ? (
        <div aria-label={`${title} local controls`} className="page-tools">
          <label className="search-control">
            <Search aria-hidden="true" size={16} />
            <span className="sr-only">Search {title.toLowerCase()}</span>
            <Input disabled placeholder="Search available after engine connection" type="search" />
          </label>
          <Button aria-label={`Choose visible ${title.toLowerCase()} columns`} disabled>
            <Columns3 aria-hidden="true" size={16} /> Columns
          </Button>
        </div>
      ) : null}
      <div className="page-content">{children}</div>
    </section>
  );
}
