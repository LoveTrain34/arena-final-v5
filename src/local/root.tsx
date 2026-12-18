import { Outlet, createRootRoute } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { AppErrorComponent } from "@/lib/error-component";
import { LocalAuthProvider } from "@/lib/local-auth";

/** Корень локальной сборки (exe/apk): без серверной оболочки <html>, её роль играет local/index.html. */
export const Route = createRootRoute({
  component: () => (
    <LocalAuthProvider>
      <Shell>
        <Outlet />
      </Shell>
    </LocalAuthProvider>
  ),
  errorComponent: AppErrorComponent,
});
