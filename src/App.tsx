import { useEffect } from "react";
import { ErrorBoundary } from "./ErrorBoundary";
import { TabBar } from "./components";
import { parse, useHash } from "./lib/router";
import { AddPage } from "./views/AddPage";
import { CategoriesPage } from "./views/CategoriesPage";
import { CategoryPage } from "./views/CategoryPage";
import { Home } from "./views/Home";
import { ItemPage } from "./views/ItemPage";
import { SearchPage } from "./views/SearchPage";
import { MapPage } from "./views/MapPage";
import { SettingsPage } from "./views/SettingsPage";
import { dismissError, useStore } from "./lib/store";

export function App() {
  const hash = useHash();
  const route = parse(hash);
  const { loading, error } = useStore();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name, "id" in route ? route.id : ""]);

  let page;
  switch (route.name) {
    case "category":
      page = <CategoryPage key={route.id} id={route.id} />;
      break;
    case "item":
      page = <ItemPage key={route.id} id={route.id} />;
      break;
    case "add":
      page = <AddPage url={route.url} text={route.text} note={route.note} desc={route.desc} img={route.img} />;
      break;
    case "search":
      page = <SearchPage />;
      break;
    case "map":
      page = <MapPage />;
      break;
    case "settings":
      page = <SettingsPage />;
      break;
    case "categories":
      page = <CategoriesPage />;
      break;
    default:
      page = <Home />;
  }
  if (loading) return <main className="loading">Loading…</main>;
  return (
    <>
      {error && (
        <div className="errbar" role="alert">
          <span>{error}</span>
          <button className="linkbtn" onClick={dismissError}>Dismiss</button>
        </div>
      )}
      <main>
        <ErrorBoundary key={hash}>{page}</ErrorBoundary>
      </main>
      <TabBar current={route.name} />
    </>
  );
}
