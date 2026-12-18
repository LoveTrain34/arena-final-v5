/* eslint-disable */
// @ts-nocheck
// Маршруты локальной сборки: те же страницы, что и на сайте, но без серверного маршрута /api/auth.
import { Route as rootRoute } from "./root";
import { Route as IndexRouteImport } from "@/routes/index";
import { Route as HeroesRouteImport } from "@/routes/heroes";
import { Route as LoginRouteImport } from "@/routes/login";
import { Route as PrepRouteImport } from "@/routes/prep";
import { Route as ProfileRouteImport } from "@/routes/profile";
import { Route as HeroesHeroIdRouteImport } from "@/routes/heroes.$heroId";

const IndexRoute = IndexRouteImport.update({ id: "/", path: "/", getParentRoute: () => rootRoute } as any);
const HeroesRoute = HeroesRouteImport.update({ id: "/heroes", path: "/heroes", getParentRoute: () => rootRoute } as any);
const LoginRoute = LoginRouteImport.update({ id: "/login", path: "/login", getParentRoute: () => rootRoute } as any);
const PrepRoute = PrepRouteImport.update({ id: "/prep", path: "/prep", getParentRoute: () => rootRoute } as any);
const ProfileRoute = ProfileRouteImport.update({ id: "/profile", path: "/profile", getParentRoute: () => rootRoute } as any);
const HeroesHeroIdRoute = HeroesHeroIdRouteImport.update({ id: "/$heroId", path: "/$heroId", getParentRoute: () => HeroesRoute } as any);

const HeroesRouteWithChildren = HeroesRoute._addFileChildren({ HeroesHeroIdRoute });

export const routeTree = rootRoute._addFileChildren({
  IndexRoute,
  HeroesRoute: HeroesRouteWithChildren,
  LoginRoute,
  PrepRoute,
  ProfileRoute,
});
