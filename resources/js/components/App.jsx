import { useState } from "react";
import NameColor from "./NameColor.jsx";
import Flashcard from "./Flashcard.jsx";

function App() {
    const [view, setView] = useState("namecolor");

    return (
        <div className="app-shell">
            <header className="app-header">
                <div className="app-header-inner">
                    <div className="brand">
                        <h1 className="brand-title">Study Hub</h1>
                        <p className="brand-sub">
                            Name &amp; colors · Finnish vocabulary flashcards
                        </p>
                    </div>
                    <nav className="view-switch" role="tablist" aria-label="App section">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={view === "namecolor"}
                            onClick={() => setView("namecolor")}
                        >
                            Name &amp; color
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={view === "flashcards"}
                            onClick={() => setView("flashcards")}
                        >
                            Flashcards
                        </button>
                    </nav>
                </div>
            </header>

            <main className="app-main">
                {view === "namecolor" ? <NameColor /> : <Flashcard />}
            </main>

            <footer className="footer-note">
                Blade version:{" "}
                <a href="/blade">/blade</a>
                {" · "}
                API:{" "}
                <a href="/api/name-colors">name-colors</a>
                {" · "}
                <a href="/api/words">words</a>
            </footer>
        </div>
    );
}

export default App;
