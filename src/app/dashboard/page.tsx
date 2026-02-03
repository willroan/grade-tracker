"use client";

import { FormEvent, useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

type Subject = {
  id: string;
  name: string;
  gradingMode: "WEIGHTED" | "POINTS";
  totals: {
    score: number;
    outOf: number;
  };
  percent: number | null;
};

export default function DashboardPage() {
  const router = useRouter();
  const { status } = useSession();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectName, setSubjectName] = useState("");
  const [subjectMode, setSubjectMode] = useState<"WEIGHTED" | "POINTS">(
    "WEIGHTED"
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated") {
      loadSubjects();
    }
  }, [status]);

  async function loadSubjects() {
    setLoading(true);
    setError("");
    const response = await fetch("/api/subjects");
    if (!response.ok) {
      setError("Could not load subjects.");
      setLoading(false);
      return;
    }
    const data = await response.json();
    setSubjects(data.subjects ?? []);
    setLoading(false);
  }

  async function createSubject(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: subjectName, gradingMode: subjectMode }),
    });
    const isJson = response.headers
      .get("content-type")
      ?.includes("application/json");
    const data = isJson ? await response.json() : null;
    if (!response.ok) {
      setError(data?.error ?? "Could not add subject.");
      return;
    }
    setSubjects((prev) => [...prev, data.subject]);
    setSubjectName("");
    setSubjectMode("WEIGHTED");
  }

  async function deleteSubject(id: string) {
    setError("");
    const response = await fetch(`/api/subjects/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Could not delete subject.");
      return;
    }
    setSubjects((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <main className="page">
      <div className="topbar">
        <div>
          <p className="pill">Dashboard</p>
          <h2>Your subjects</h2>
        </div>
        <button className="button secondary" onClick={() => signOut()}>
          Sign out
        </button>
      </div>

      <section className="panel">
        <div className="topbar">
          <div>
            <h3 className="panel-title">Add a subject</h3>
            <p className="muted">Examples: Biology, Math 1101, History</p>
          </div>
        </div>
        <form className="form" onSubmit={createSubject}>
          <div className="row">
            <input
              className="input"
              placeholder="Subject name"
              value={subjectName}
              onChange={(event) => setSubjectName(event.target.value)}
              required
            />
            <select
              className="select"
              value={subjectMode}
              onChange={(event) =>
                setSubjectMode(event.target.value as "WEIGHTED" | "POINTS")
              }
            >
              <option value="WEIGHTED">Weighted</option>
              <option value="POINTS">Points</option>
            </select>
            <button className="button" type="submit">
              Add subject
            </button>
          </div>
        </form>
      </section>

      {error ? <p className="error">{error}</p> : null}
      {loading ? <p className="muted">Loading subjects...</p> : null}

      <section className="grid">
        {subjects.map((subject) => (
          <div key={subject.id} className="category">
            <header>
              <div>
                <strong>{subject.name}</strong>
                <p className="muted">
                  {subject.percent !== null
                    ? subject.gradingMode === "POINTS"
                      ? `${subject.percent}% (${subject.totals.score}/${subject.totals.outOf} pts)`
                      : `${subject.percent}% weighted`
                    : "No grades yet"}
                </p>
              </div>
              <div className="row">
                <button
                  className="button secondary"
                  onClick={() => router.push(`/subjects/${subject.id}`)}
                >
                  Open
                </button>
                <button
                  className="button secondary"
                  onClick={() => deleteSubject(subject.id)}
                >
                  Delete
                </button>
              </div>
            </header>
          </div>
        ))}
      </section>
    </main>
  );
}
