import {
  Navigate,
  RouterProvider,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from "@tanstack/react-router";

import { BuildsPage } from "../features/builds/builds-page";
import { ContainersPage } from "../features/containers/containers-page";
import { ImagesPage } from "../features/images/images-page";
import { SettingsPage } from "../features/settings/settings-page";
import { VolumesPage } from "../features/volumes/volumes-page";
import { AppProviders } from "./providers";
import { AppShell } from "./shell";

const rootRoute = createRootRoute({ component: AppShell });
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => <Navigate replace to="/containers" />,
});
const containersRoute = createRoute({ getParentRoute: () => rootRoute, path: "/containers", component: ContainersPage });
const imagesRoute = createRoute({ getParentRoute: () => rootRoute, path: "/images", component: ImagesPage });
const volumesRoute = createRoute({ getParentRoute: () => rootRoute, path: "/volumes", component: VolumesPage });
const buildsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/builds", component: BuildsPage });
const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/settings", component: SettingsPage });
const routeTree = rootRoute.addChildren([indexRoute, containersRoute, imagesRoute, volumesRoute, buildsRoute, settingsRoute]);

export function createAppRouter(history: RouterHistory = createHashHistory()) {
  return createRouter({ routeTree, history, defaultPreload: "intent" });
}

export const appRouter = createAppRouter();
export type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof appRouter;
  }
}

export function App({ router = appRouter }: { router?: AppRouter }) {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
