import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  ArrowUp,
  GitMerge,
  CheckCircle2,
  CircleDot,
  Search,
  BookOpen,
  ChevronRight,
  History,
  Plus,
  Box,
  ArrowUpRight,
} from "lucide-react";
import "./style.css";

type Row = {
  id: number;
  title: string;
  status: "merged" | "closed" | "open";
  body: string;
};
type Result = {
  sources: Row[];
  message: string;
  answer: null | { text: string; citations: number[] };
};
type Health = { generation: boolean; modes: string[] };
async function api(path: string, init?: RequestInit) {
  const res = await fetch("/api/" + path, init);
  if (!res.ok) throw Error("Request failed");
  return res.json();
}
function Records({
  items,
  expanded = false,
}: {
  items: Row[];
  expanded?: boolean;
}) {
  return (
    <section>
      {items.map((r) => {
        const Icon = {
          merged: GitMerge,
          closed: CheckCircle2,
          open: CircleDot,
        }[r.status];
        return (
          <details key={r.id} id={"r" + r.id} open={expanded}>
            <summary>
              <Icon className={r.status} />
              <strong>{r.title}</strong>
              <small>#{r.id}</small>
              <span className={r.status}>{r.status}</span>
              <ChevronRight />
            </summary>
            <p>{r.body}</p>
          </details>
        );
      })}
    </section>
  );
}
function App() {
  const [health, setHealth] = useState<Health>(),
    [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState(""),
    [mode, setMode] = useState("keyword"),
    [ai, setAI] = useState(false);
  const [result, setResult] = useState<Result>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [history, setHistory] = useState<string[]>([]),
    [library, setLibrary] = useState(false);
  useEffect(() => {
    Promise.all([api("health"), api("records")])
      .then(([h, r]) => {
        setHealth(h);
        setRows(r);
        setMode(h.modes[0]);
      })
      .catch(() =>
        setError("Cannot connect to the API. Start the backend and refresh."),
      );
  }, []);
  function reset(all = false) {
    setLibrary(all);
    setQ("");
    setResult(undefined);
    if (health) setError("");
  }
  async function ask(question: string) {
    if (!question.trim() || busy || !health) return;
    setLibrary(false);
    setBusy(true);
    setError("");
    setQ(question);
    setResult(undefined);
    try {
      const data = await api("search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, mode, generate: ai }),
      });
      setResult(data);
      setHistory((old) =>
        [question, ...old.filter((x) => x !== question)].slice(0, 6),
      );
    } catch {
      setError("Search failed. Check the backend and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="layout">
      <aside>
        <header>
          <b>
            <Layers />
          </b>
          NexusAI
        </header>
        <button className="new" disabled={busy} onClick={() => reset()}>
          <Plus /> New search
        </button>
        <button
          className={!library ? "active" : ""}
          disabled={busy}
          onClick={() => setLibrary(false)}
        >
          <Search /> Ask Atlas
        </button>
        <button
          className={library ? "active" : ""}
          disabled={busy}
          onClick={() => setLibrary(true)}
        >
          <BookOpen /> All records <small>{rows.length}</small>
        </button>
        <div className="recent">
          <h4>
            <History /> Recent searches
          </h4>
          {history.length ? (
            history.map((x) => (
              <button key={x} title={x} disabled={busy} onClick={() => ask(x)}>
                <span>{x}</span>
              </button>
            ))
          ) : (
            <p>Your searches will appear here during this session.</p>
          )}
        </div>
        <footer>
          <Box /> Sample workspace
        </footer>
      </aside>
      <main>
        <nav>
          <Box /> Project Atlas <ChevronRight />{" "}
          {library ? "Records" : "Ask Atlas"}
          <em>{health ? "Connected" : "Connecting"}</em>
        </nav>
        <article>
          <h4>PROJECT ATLAS &nbsp; / &nbsp; DEMO</h4>
          <h1>{library ? "Project records" : "What’s happening in Atlas?"}</h1>
          <p>
            Explore {rows.length} sample issues and pull requests from a
            fictional software team.
          </p>
          {!library && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ask(q);
                }}
              >
                <input
                  placeholder="Ask about a bug, feature or release…"
                  aria-label="Question"
                  maxLength={500}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  disabled={busy}
                />
                <div className="tools">
                  <select
                    aria-label="Search method"
                    value={mode}
                    disabled={busy}
                    onChange={(e) => {
                      setMode(e.target.value);
                      setResult(undefined);
                    }}
                  >
                    {(health?.modes || [mode]).map((x) => (
                      <option key={x} value={x}>
                        {x === "keyword" ? "Keyword" : "Semantic"} search
                      </option>
                    ))}
                  </select>
                  {health?.generation ? (
                    <label>
                      <input
                        type="checkbox"
                        checked={ai}
                        disabled={busy}
                        onChange={() => {
                          setAI(!ai);
                          setResult(undefined);
                        }}
                      />{" "}
                      Send to Gemini
                    </label>
                  ) : (
                    <small>Evidence only</small>
                  )}
                  <button
                    disabled={busy || !health || !q.trim()}
                    aria-label="Search"
                  >
                    <ArrowUp />
                  </button>
                </div>
              </form>
              <div className="suggest">
                {["Release blockers", "Android login", "CSV export"].map(
                  (x) => (
                    <button disabled={busy} key={x} onClick={() => ask(x)}>
                      {x}
                      <ArrowUpRight />
                    </button>
                  ),
                )}
              </div>
            </>
          )}
          <div aria-live="polite">
            {error || (busy ? "Searching project records…" : "")}
            {!library && result && (
              <div className="answer">
                {result.answer && (
                  <>
                    <strong>{result.answer.text}</strong>{" "}
                    {result.answer.citations.map((id) => (
                      <a key={id} href={"#r" + id}>
                        {" "}
                        #{id}
                      </a>
                    ))}
                  </>
                )}
                <p>{result.message}</p>
              </div>
            )}
          </div>
          {!busy && (
            <>
              <div className="heading">
                <h3>
                  {library
                    ? "All records"
                    : result
                      ? "Search results"
                      : "Featured records"}
                </h3>
                {!library && (
                  <button onClick={() => setLibrary(true)}>
                    View all <ChevronRight />
                  </button>
                )}
              </div>
              <Records
                key={String(library) + String(!!result)}
                items={
                  library ? rows : result ? result.sources : rows.slice(0, 4)
                }
                expanded={!!result && !library}
              />
            </>
          )}
        </article>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
