import AppProviders from "./app/providers.jsx";
import AppRouter from "./app/router.jsx";

function App() {
  return (
    <div className="app">
      <AppProviders>
        <AppRouter />
      </AppProviders>
    </div>
  );
}

export default App;