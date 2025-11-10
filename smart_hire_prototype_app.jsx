// SmartHire Prototype - Single-file React component (App.jsx)
// Instructions:
// 1. Create a new React app (e.g., `npx create-react-app smarthire-proto`).
// 2. Replace src/App.js with this file's contents (rename to App.jsx or App.js).
// 3. Install Tailwind or remove Tailwind classes; this component uses basic Tailwind classes for layout.
// 4. Run `npm start`.

import React, { useState, useMemo } from "react";

// Mock skill keywords used by the simple scoring algorithm
const ROLE_KEYWORDS = {
  "frontend": ["react", "javascript", "typescript", "html", "css"],
  "backend": ["node", "express", "python", "django", "sql"],
  "data": ["python", "pandas", "sql", "ml", "tensorflow"],
};

function scoreCandidateForRole(candidate, role) {
  const text = (candidate.summary + " " + (candidate.skills || []).join(" ")).toLowerCase();
  const keywords = ROLE_KEYWORDS[role] || [];
  let score = 0;
  keywords.forEach((kw) => {
    if (text.includes(kw)) score += 1;
  });
  // Bonus for years of experience
  score += Math.min(candidate.experience || 0, 10) / 10;
  return Math.round(score * 100) / 100; // two decimals
}

// Utility: robust copy-to-clipboard with fallbacks and clear user messaging.
async function copyToClipboard(text) {
  // Primary: navigator.clipboard.writeText (async)
  if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    } catch (err) {
      // Permission denied or blocked in some environments (e.g., sandboxed iframe).
      // Fall through to other fallbacks.
      console.warn('navigator.clipboard.writeText failed:', err);
    }
  }

  // Fallback 1: use a temporary textarea and document.execCommand('copy')
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    // Move it off-screen
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const successful = document.execCommand && document.execCommand('copy');
    document.body.removeChild(textarea);
    if (successful) return { ok: true };
  } catch (err) {
    console.warn('execCommand copy fallback failed:', err);
  }

  // Final fallback: open a prompt so user can copy manually
  try {
    // window.prompt is synchronous and widely available; show the email so user can copy
    window.prompt('Copy the email address manually (Ctrl/Cmd+C):', text);
    return { ok: false };
  } catch (err) {
    // If even prompt is blocked, return failure
    console.warn('prompt fallback failed:', err);
    return { ok: false };
  }
}

export default function App() {
  const [candidates, setCandidates] = useState([
    {
      id: 1,
      name: "Asha Rao",
      email: "asha.rao@example.com",
      experience: 5,
      skills: ["React", "JavaScript", "HTML", "CSS"],
      summary: "Frontend engineer with React and JS expertise. Built SPAs and improved performance.",
      source: "LinkedIn",
    },
    {
      id: 2,
      name: "Rohit Singh",
      email: "rohit.singh@example.com",
      experience: 3,
      skills: ["Node", "Express", "MongoDB"],
      summary: "Backend developer focusing on Node.js APIs and microservices.",
      source: "Referral",
    },
    {
      id: 3,
      name: "Neha Gupta",
      email: "neha.gupta@example.com",
      experience: 6,
      skills: ["Python", "Pandas", "SQL", "ML"],
      summary: "Data scientist with experience in ML and analytics for product teams.",
      source: "Internal DB",
    },
  ]);

  const [query, setQuery] = useState("");
  const [role, setRole] = useState("frontend");
  const [selected, setSelected] = useState([]);
  const [outreach, setOutreach] = useState({ subject: "", body: "" });
  const [csvImport, setCsvImport] = useState("");

  // Simple ingestion function: paste CSV lines as: name,email,experience,skills,summary,source
  function handleImport() {
    const lines = csvImport.split("\n").map((l) => l.trim()).filter(Boolean);
    const newOnes = lines.map((ln, idx) => {
      const parts = ln.split(",");
      return {
        id: Date.now() + idx,
        name: (parts[0] || "").trim(),
        email: (parts[1] || "").trim(),
        experience: Number(parts[2] || 0),
        skills: (parts[3] || "").split("|").map(s => s.trim()).filter(Boolean),
        summary: (parts[4] || "").trim(),
        source: (parts[5] || "Manual").trim(),
      };
    });
    setCandidates((c) => [...newOnes, ...c]);
    setCsvImport("");
  }

  const scored = useMemo(() => {
    return candidates.map((c) => ({ ...c, score: scoreCandidateForRole(c, role) }))
      .filter(c => c.name.toLowerCase().includes(query.toLowerCase()) || c.skills.join(" ").toLowerCase().includes(query.toLowerCase()))
      .sort((a,b) => b.score - a.score);
  }, [candidates, role, query]);

  function toggleSelect(id) {
    setSelected((s) => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  }

  function quickShortlist(id) {
    // mark shortlisted by moving to top and tagging (simple)
    setCandidates((prev) => prev.map(p => p.id === id ? ({...p, shortlisted: true}) : p));
    if (!selected.includes(id)) setSelected((s) => [...s, id]);
  }

  function sendOutreach() {
    // Simulate sending
    const receivers = candidates.filter(c => selected.includes(c.id));
    console.log("Sending outreach to:", receivers.map(r => r.email));
    alert(`Outreach sent to ${receivers.length} candidate(s). Check console for details.`);
  }

  async function handleCopyEmail(email) {
    const res = await copyToClipboard(email);
    if (res.ok) {
      // If clipboard copy succeeded (or execCommand succeeded), notify user
      try {
        alert('Email copied to clipboard');
      } catch (err) {
        // alert may be blocked in some environments; silently ignore
        console.log('copy success (alert blocked?)');
      }
    } else {
      // copy failed but prompt fallback likely shown; inform user
      try {
        alert('Copy to clipboard is not available in this environment. A prompt has been shown so you can copy the email manually.');
      } catch (err) {
        console.log('copy fallback used');
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans">
      <div className="max-w-6xl mx-auto bg-white rounded-xl shadow p-6">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">SmartHire — Prototype</h1>
            <p className="text-sm text-gray-600">Vertical-slice: ingestion → scoring → shortlist → outreach</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-500">Role</div>
            <select value={role} onChange={e => setRole(e.target.value)} className="border rounded px-2 py-1">
              <option value="frontend">Frontend</option>
              <option value="backend">Backend</option>
              <option value="data">Data</option>
            </select>
          </div>
        </header>

        <main className="grid grid-cols-3 gap-6">
          {/* Left column: ingestion + filters */}
          <aside className="col-span-1">
            <section className="mb-4 p-4 border rounded bg-gray-50">
              <h2 className="font-semibold">Ingest Candidates</h2>
              <p className="text-sm text-gray-500 mb-2">Paste CSV lines: name,email,experience,skills(pipe-delimited),summary,source</p>
              <textarea value={csvImport} onChange={e => setCsvImport(e.target.value)} className="w-full h-28 p-2 border rounded" />
              <button onClick={handleImport} className="mt-2 px-3 py-1 bg-green-600 text-white rounded">Import</button>
            </section>

            <section className="mb-4 p-4 border rounded bg-gray-50">
              <h2 className="font-semibold">Search & Filters</h2>
              <input placeholder="Search name / skill" value={query} onChange={e => setQuery(e.target.value)} className="w-full p-2 border rounded my-2" />
              <div className="text-sm text-gray-500">Selected: {selected.length}</div>
            </section>

            <section className="p-4 border rounded bg-gray-50">
              <h2 className="font-semibold">Outreach</h2>
              <input placeholder="Subject" value={outreach.subject} onChange={e => setOutreach(o=>({...o,subject:e.target.value}))} className="w-full p-2 border rounded my-2" />
              <textarea placeholder="Body (use {{name}} for personalization)" value={outreach.body} onChange={e => setOutreach(o=>({...o,body:e.target.value}))} className="w-full h-28 p-2 border rounded" />
              <div className="flex gap-2 mt-2">
                <button onClick={sendOutreach} className="px-3 py-1 bg-blue-600 text-white rounded">Send</button>
                <button onClick={() => { setOutreach({subject:'', body:''}) }} className="px-3 py-1 border rounded">Clear</button>
              </div>
            </section>
          </aside>

          {/* Middle column: candidate list */}
          <section className="col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">Candidate Shortlist (scored)</h2>
              <div className="text-sm text-gray-500">{scored.length} results</div>
            </div>

            <div className="space-y-3">
              {scored.map(c => (
                <div key={c.id} className={`p-3 border rounded flex justify-between items-center ${c.shortlisted ? 'ring-2 ring-green-200' : 'bg-white'}`}>
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="font-semibold">{c.name}</div>
                      <div className="text-xs text-gray-500">{c.source}</div>
                      <div className="ml-4 px-2 py-0.5 text-xs bg-gray-100 rounded">{c.experience} yrs</div>
                    </div>
                    <div className="text-sm text-gray-600">{c.summary}</div>
                    <div className="text-xs text-gray-500 mt-1">Skills: {c.skills.join(", ")}</div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm mb-2">Score: <span className="font-bold">{c.score}</span></div>
                    <div className="flex flex-col items-end gap-2">
                      <button onClick={() => toggleSelect(c.id)} className={`px-2 py-1 text-sm rounded ${selected.includes(c.id) ? 'bg-yellow-400' : 'border'}`}>{selected.includes(c.id) ? 'Selected' : 'Select'}</button>
                      <button onClick={() => quickShortlist(c.id)} className="px-2 py-1 text-sm bg-green-600 text-white rounded">Shortlist</button>
                      <button onClick={() => handleCopyEmail(c.email)} className="px-2 py-1 text-sm border rounded">Copy Email</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer className="mt-6 text-sm text-gray-500">
          Prototype features: candidate ingestion, simple role-fit scoring, shortlist, templated outreach.
        </footer>
      </div>
    </div>
  );
}
