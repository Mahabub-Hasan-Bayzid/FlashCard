import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import axios from "axios";

function extractWordsFromResponse(data) {
    if (!data) return [];
    if (Array.isArray(data.words)) return data.words;
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data)) return data;
    return [];
}

/** Stable key for flip state (must not depend on filtered list index). */
function deckKey(word, prefix) {
    if (word?.id != null && String(word.id) !== "") {
        return `${prefix}:${word.id}`;
    }
    return `${prefix}:${word.finnish}\0${word.english}\0${word.example ?? ""}`;
}

function wordMatchesQuery(word, query) {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const fin = (word.finnish ?? "").toLowerCase();
    const en = (word.english ?? "").toLowerCase();
    const ex = String(word.example ?? "").toLowerCase();
    return fin.includes(q) || en.includes(q) || ex.includes(q);
}

function HeartIcon({ filled }) {
    if (filled) {
        return (
            <svg
                className="fav-icon"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                aria-hidden
            >
                <path
                    fill="currentColor"
                    d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                />
            </svg>
        );
    }
    return (
        <svg
            className="fav-icon"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            aria-hidden
        >
            <path
                fill="none"
                stroke="currentColor"
                strokeWidth="1.85"
                strokeLinejoin="round"
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            />
        </svg>
    );
}

function Flashcard() {
    const [words, setWords] = useState([]);
    const [wordsApi, setWordsApi] = useState([]);
    const [flippedDb, setFlippedDb] = useState({});
    const [flippedApi, setFlippedApi] = useState({});
    const [favorites, setFavorites] = useState([]);
    const [apiLoading, setApiLoading] = useState(true);
    const [apiError, setApiError] = useState(null);
    const [apiFallbackHint, setApiFallbackHint] = useState(null);
    const [fallbackHintDismissed, setFallbackHintDismissed] = useState(false);
    const [notice, setNotice] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const noticeTimer = useRef(null);

    const showNotice = useCallback((type, text) => {
        if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
        setNotice({ type, text });
        noticeTimer.current = window.setTimeout(() => setNotice(null), 3800);
    }, []);

    const fetchWords = useCallback(async () => {
        try {
            const response = await axios.get("/api/words");
            const list = response.data;
            setWords(list);
            setFavorites(list);
            setFlippedDb({});
        } catch (error) {
            console.error("Failed to fetch words", error);
            showNotice("error", "Could not load saved words from the server.");
        }
    }, [showNotice]);

    const fetchAPIWords = useCallback(async () => {
        setApiLoading(true);
        setApiError(null);
        setApiFallbackHint(null);
        setFallbackHintDismissed(false);
        try {
            const response = await axios.get("/api/finnfast-words", {
                params: { limit: 10, page: 1, all: false },
            });
            const meta = response.data?._meta;
            if (meta?.source === "local_fallback" && meta.message) {
                setApiFallbackHint(meta.message);
            }
            const list = extractWordsFromResponse(response.data);
            setWordsApi(list);
            setFlippedApi({});
        } catch (error) {
            console.error("Failed to fetch Finnfast words", error);
            setWordsApi([]);
            const hint =
                error.response?.data?.hint ||
                error.response?.data?.error ||
                null;
            setApiError(
                hint ||
                    "Could not load words. Set FINNFAST_API_KEY or X_API_KEY in .env, or enable FINNFAST_FALLBACK=true (default) for sample words."
            );
        } finally {
            setApiLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchWords();
        fetchAPIWords();
    }, [fetchWords, fetchAPIWords]);

    const filteredApi = useMemo(
        () => wordsApi.filter((w) => wordMatchesQuery(w, searchQuery)),
        [wordsApi, searchQuery]
    );

    const filteredSaved = useMemo(
        () => words.filter((w) => wordMatchesQuery(w, searchQuery)),
        [words, searchQuery]
    );

    const toggleFlipDb = (key) => {
        setFlippedDb((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleFlipApi = (key) => {
        setFlippedApi((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const isFavorite = (word) =>
        favorites.some(
            (fav) =>
                fav.finnish === word.finnish &&
                fav.english === word.english &&
                (fav.example || "") === (word.example || "")
        );

    const handleAddToFavorite = async (word) => {
        if (isFavorite(word)) {
            showNotice("error", "Already in your saved list.");
            return;
        }

        try {
            await axios.post("/api/words", {
                finnish: word.finnish,
                english: word.english,
                example: word.example ?? "",
            });
            await fetchWords();
            showNotice("success", `Saved “${word.finnish}” to your favorites.`);
        } catch (error) {
            console.error("Failed to add favorite:", error);
            showNotice(
                "error",
                "Could not save this word. It may already exist on the server."
            );
        }
    };

    const handleRemoveFromFavorite = async (word) => {
        try {
            const match = favorites.find(
                (fav) =>
                    fav.finnish === word.finnish &&
                    fav.english === word.english &&
                    (fav.example || "") === (word.example || "")
            );

            if (!match?.id) {
                showNotice("error", "Word not found in saved list.");
                return;
            }

            await axios.delete(`/api/words/${match.id}`);
            await fetchWords();
            showNotice("success", `Removed “${word.finnish}” from favorites.`);
        } catch (error) {
            console.error("Failed to remove favorite:", error);
            showNotice("error", "Could not remove this word. Try again.");
        }
    };

    const onCardKeyDown = (e, flipFn) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            flipFn();
        }
    };

    const searchActive = searchQuery.trim().length > 0;

    return (
        <div>
            <h2 className="page-title">Finnish vocabulary flashcards</h2>
            <p className="page-lead">
                Words are loaded from the Finnfast API via your Laravel backend (
                <code>/api/finnfast-words</code>). Tap a card to flip. Use the heart to
                save or remove favorites — stored in your <code>words</code> table.
            </p>

            <div className="word-search-wrap">
                <label htmlFor="word-search">Search words</label>
                <div className="word-search-field">
                    <input
                        id="word-search"
                        type="search"
                        placeholder="Finnish, English, or example…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        autoComplete="off"
                    />
                    {searchActive && (
                        <button
                            type="button"
                            className="word-search-clear"
                            onClick={() => setSearchQuery("")}
                        >
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {notice && (
                <div
                    className={
                        notice.type === "success"
                            ? "notice notice--success"
                            : "notice notice--error"
                    }
                    role="status"
                >
                    {notice.text}
                </div>
            )}

            {apiFallbackHint && !fallbackHintDismissed && (
                <div className="fallback-hint-bar" role="status">
                    <p>{apiFallbackHint}</p>
                    <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setFallbackHintDismissed(true)}
                    >
                        Dismiss
                    </button>
                </div>
            )}

            <section className="section">
                <div className="section-head">
                    <div>
                        <h3 className="section-title">From Finnfast</h3>
                        <p className="section-desc">
                            External API · click a card to reveal English &amp; example
                        </p>
                        {searchActive && (
                            <p className="filter-count">
                                Showing {filteredApi.length} of {wordsApi.length} cards
                            </p>
                        )}
                    </div>
                    <div className="flash-toolbar">
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => fetchAPIWords()}
                            disabled={apiLoading}
                        >
                            {apiLoading ? "Loading…" : "Refresh deck"}
                        </button>
                    </div>
                </div>

                <div className="flashcard-grid">
                    {apiLoading && (
                        <div className="loading-row">
                            <div className="spinner" aria-hidden />
                            Loading words from Finnfast…
                        </div>
                    )}
                    {!apiLoading && apiError && (
                        <div className="error-row">{apiError}</div>
                    )}
                    {!apiLoading &&
                        !apiError &&
                        wordsApi.length === 0 && (
                            <p className="empty-hint">No words returned. Try refresh.</p>
                        )}
                    {!apiLoading &&
                        !apiError &&
                        wordsApi.length > 0 &&
                        filteredApi.length === 0 && (
                            <p className="empty-hint">
                                No cards match “{searchQuery.trim()}”. Try another search
                                or clear the filter.
                            </p>
                        )}
                    {!apiLoading &&
                        filteredApi.map((word) => {
                            const key = deckKey(word, "api");
                            return (
                                <div
                                    key={key}
                                    className="flashcard"
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => toggleFlipApi(key)}
                                    onKeyDown={(e) =>
                                        onCardKeyDown(e, () => toggleFlipApi(key))
                                    }
                                    aria-label={`Flashcard: ${word.finnish}. Click to flip.`}
                                >
                                    <div
                                        className={
                                            "flashcard-inner " +
                                            (flippedApi[key] ? "flipped" : "")
                                        }
                                    >
                                        <div className="flashcard-face flashcard-front">
                                            <span className="flashcard-hint">
                                                Finnish · tap
                                            </span>
                                            {word.finnish}
                                            <button
                                                type="button"
                                                className={
                                                    "fav-btn " +
                                                    (isFavorite(word) ? "is-saved" : "")
                                                }
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    isFavorite(word)
                                                        ? handleRemoveFromFavorite(word)
                                                        : handleAddToFavorite(word);
                                                }}
                                                aria-label={
                                                    isFavorite(word)
                                                        ? "Remove from favorites"
                                                        : "Save to favorites"
                                                }
                                                title={
                                                    isFavorite(word)
                                                        ? "Remove from favorites"
                                                        : "Save to favorites"
                                                }
                                            >
                                                <HeartIcon filled={isFavorite(word)} />
                                            </button>
                                        </div>
                                        <div className="flashcard-face flashcard-back">
                                            <span className="word-en">{word.english}</span>
                                            {word.example && (
                                                <span className="word-ex">
                                                    {word.example}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                </div>
            </section>

            <section className="section">
                <div className="section-head">
                    <div>
                        <h3 className="section-title">Your saved words</h3>
                        <p className="section-desc">
                            Persisted in Laravel · same data as{" "}
                            <a href="/api/words">/api/words</a>
                        </p>
                        {searchActive && words.length > 0 && (
                            <p className="filter-count">
                                Showing {filteredSaved.length} of {words.length} saved
                            </p>
                        )}
                    </div>
                </div>

                <div className="flashcard-grid">
                    {words.length === 0 ? (
                        <p className="empty-hint">
                            No favorites yet. Save words from the Finnfast deck above.
                        </p>
                    ) : filteredSaved.length === 0 ? (
                        <p className="empty-hint">
                            No saved words match “{searchQuery.trim()}”.
                        </p>
                    ) : (
                        filteredSaved.map((word) => {
                            const key = deckKey(word, "saved");
                            return (
                                <div
                                    key={key}
                                    className="flashcard"
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => toggleFlipDb(key)}
                                    onKeyDown={(e) =>
                                        onCardKeyDown(e, () => toggleFlipDb(key))
                                    }
                                    aria-label={`Saved card: ${word.finnish}`}
                                >
                                    <div
                                        className={
                                            "flashcard-inner " +
                                            (flippedDb[key] ? "flipped" : "")
                                        }
                                    >
                                        <div className="flashcard-face flashcard-front">
                                            <span className="flashcard-hint">
                                                Saved · tap
                                            </span>
                                            {word.finnish}
                                        </div>
                                        <div className="flashcard-face flashcard-back">
                                            <span className="word-en">{word.english}</span>
                                            {word.example && (
                                                <span className="word-ex">
                                                    {word.example}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </section>
        </div>
    );
}

export default Flashcard;
