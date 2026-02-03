"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { useParams, useRouter } from "next/navigation";

type Assignment = {
  id: string;
  name: string;
  score: number;
  outOf: number;
};

type Category = {
  id: string;
  name: string;
  weight: number;
  assignments?: Assignment[];
};

export default function SubjectPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const subjectId = params?.id;
  const { status } = useSession();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryName, setCategoryName] = useState("");
  const [categoryWeight, setCategoryWeight] = useState("20");
  const [subjectName, setSubjectName] = useState("");
  const [gradingMode, setGradingMode] = useState<"weighted" | "points">(
    "weighted"
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated" && subjectId) {
      loadSubject();
      loadCategories();
    }
  }, [status, subjectId]);

  async function loadSubject() {
    const response = await fetch(`/api/subjects/${subjectId}`);
    if (!response.ok) {
      setError("Could not load subject.");
      return;
    }
    const data = await response.json();
    setSubjectName(data?.subject?.name ?? "Subject");
    setGradingMode(
      data?.subject?.gradingMode === "POINTS" ? "points" : "weighted"
    );
  }

  async function loadCategories() {
    setLoading(true);
    setError("");
    const response = await fetch(`/api/categories?subjectId=${subjectId}`);
    if (!response.ok) {
      setError("Could not load categories.");
      setLoading(false);
      return;
    }
    const data = await response.json();
    setCategories(data.categories ?? []);
    setLoading(false);
  }

  async function createCategory(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: categoryName,
        weight: gradingMode === "weighted" ? Number(categoryWeight) : 100,
        subjectId,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? "Could not add category.");
      return;
    }
    setCategories((prev) => [...prev, data.category]);
    setCategoryName("");
    setCategoryWeight("20");
  }

  async function deleteCategory(id: string) {
    setError("");
    const response = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Could not delete category.");
      return;
    }
    setCategories((prev) => prev.filter((item) => item.id !== id));
  }

  async function addAssignment(
    event: FormEvent,
    categoryId: string,
    name: string,
    score: string,
    outOf: string,
    reset: () => void
  ) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId,
        name,
        score: Number(score),
        outOf: Number(outOf),
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? "Could not add assignment.");
      return;
    }
    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              assignments: [...(category.assignments ?? []), data.assignment],
            }
          : category
      )
    );
    reset();
  }

  async function deleteAssignment(id: string) {
    setError("");
    const response = await fetch(`/api/assignments/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Could not delete assignment.");
      return;
    }
    setCategories((prev) =>
      prev.map((category) => ({
        ...category,
        assignments: (category.assignments ?? []).filter((item) => item.id !== id),
      }))
    );
  }

  const metrics = useMemo(() => {
    const categorySummaries = categories.map((category) => {
      const assignments = category.assignments ?? [];
      const totalOutOf = assignments.reduce(
        (sum, item) => sum + item.outOf,
        0
      );
      const totalScore = assignments.reduce(
        (sum, item) => sum + item.score,
        0
      );
      const percent =
        totalOutOf > 0 ? Math.round((totalScore / totalOutOf) * 1000) / 10 : null;
      return {
        id: category.id,
        weight: category.weight,
        percent,
      };
    });

    const weightedTotal = categorySummaries.reduce((sum, item) => {
      if (item.percent === null) return sum;
      return sum + item.percent * item.weight;
    }, 0);

    const weightSum = categorySummaries.reduce((sum, item) => {
      if (item.percent === null) return sum;
      return sum + item.weight;
    }, 0);

    const weightedOverall =
      weightSum > 0 ? Math.round((weightedTotal / weightSum) * 10) / 10 : null;

    const pointsTotals = categories.reduce(
      (acc, category) => {
        (category.assignments ?? []).forEach((item) => {
          acc.score += item.score;
          acc.outOf += item.outOf;
        });
        return acc;
      },
      { score: 0, outOf: 0 }
    );

    const pointsOverall =
      pointsTotals.outOf > 0
        ? Math.round((pointsTotals.score / pointsTotals.outOf) * 1000) / 10
        : null;

    const remaining = Math.max(
      0,
      100 - categories.reduce((sum, category) => sum + Number(category.weight), 0)
    );

    return {
      weightedOverall,
      pointsOverall,
      pointsTotals,
      remaining,
    };
  }, [categories]);

  return (
    <main className="page">
      <div className="topbar">
        <div>
          <p className="pill">Subject</p>
          <h2>{subjectName || "Grade overview"}</h2>
        </div>
        <div className="row">
          <button className="button secondary" onClick={() => router.push("/dashboard")}>
            Back to subjects
          </button>
          <button className="button secondary" onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      </div>

      <div className="topbar">
        <div className="row">
          <span className="badge">
            Overall:{" "}
            {gradingMode === "weighted"
              ? metrics.weightedOverall !== null
                ? `${metrics.weightedOverall}%`
                : "—"
              : metrics.pointsOverall !== null
                ? `${metrics.pointsOverall}%`
                : "—"}
          </span>
          <span className="badge">
            {gradingMode === "points"
              ? `${metrics.pointsTotals.score}/${metrics.pointsTotals.outOf} pts`
              : "Weighted mode"}
          </span>
        </div>
        <div className="row">
          <span className="badge">
            Mode: {gradingMode === "points" ? "Points" : "Weighted"}
          </span>
        </div>
      </div>

      <section className="panel">
        <div className="topbar">
          <div>
            <h3 className="panel-title">Categories</h3>
            <p className="muted">
              {gradingMode === "weighted"
                ? `Remaining weight: ${metrics.remaining.toFixed(0)}%`
                : "Points-based grading is active."}
            </p>
          </div>
        </div>
        <form className="form" onSubmit={createCategory}>
          <div className="row">
            <input
              className="input"
              placeholder="Category name (e.g., Exams)"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              required
            />
            {gradingMode === "weighted" ? (
              <input
                className="input"
                type="number"
                min="1"
                max="100"
                placeholder="Weight %"
                value={categoryWeight}
                onChange={(event) => setCategoryWeight(event.target.value)}
                required
              />
            ) : null}
            <button className="button" type="submit">
              Add category
            </button>
          </div>
        </form>
      </section>

      {error ? <p className="error">{error}</p> : null}
      {loading ? <p className="muted">Loading categories...</p> : null}

      <section className="grid">
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            gradingMode={gradingMode}
            onAdd={addAssignment}
            onDelete={() => deleteCategory(category.id)}
            onDeleteAssignment={deleteAssignment}
          />
        ))}
      </section>
    </main>
  );
}

function CategoryCard({
  category,
  gradingMode,
  onAdd,
  onDelete,
  onDeleteAssignment,
}: {
  category: Category;
  gradingMode: "weighted" | "points";
  onAdd: (
    event: FormEvent,
    categoryId: string,
    name: string,
    score: string,
    outOf: string,
    reset: () => void
  ) => void;
  onDelete: () => void;
  onDeleteAssignment: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [score, setScore] = useState("");
  const [outOf, setOutOf] = useState("100");

  const assignments = category.assignments ?? [];
  const totals = assignments.reduce(
    (acc, item) => {
      acc.score += item.score;
      acc.outOf += item.outOf;
      return acc;
    },
    { score: 0, outOf: 0 }
  );

  const percent =
    totals.outOf > 0 ? Math.round((totals.score / totals.outOf) * 1000) / 10 : 0;

  function resetForm() {
    setName("");
    setScore("");
    setOutOf("100");
  }

  return (
    <div className="category">
      <header>
        <div>
          <strong>{category.name}</strong>
          <p className="muted">
            {gradingMode === "weighted"
              ? `${percent}% average · ${category.weight}% weight`
              : `${percent}% average`}
          </p>
        </div>
        <button className="button secondary" onClick={onDelete}>
          Delete
        </button>
      </header>

      {assignments.map((item) => (
        <div className="assignment" key={item.id}>
          <span>
            {item.name} — {item.score}/{item.outOf}
          </span>
          <button
            className="button secondary"
            onClick={() => onDeleteAssignment(item.id)}
          >
            Remove
          </button>
        </div>
      ))}

      <form
        className="form"
        onSubmit={(event) =>
          onAdd(event, category.id, name, score, outOf, resetForm)
        }
      >
        <input
          className="input"
          placeholder="Assignment name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <div className="row">
          <input
            className="input"
            type="number"
            placeholder={
              gradingMode === "points" ? "Points achieved" : "Score"
            }
            value={score}
            onChange={(event) => setScore(event.target.value)}
            step="0.01"
            min="0"
            required
          />
          <input
            className="input"
            type="number"
            placeholder={
              gradingMode === "points" ? "Points possible" : "Out of"
            }
            value={outOf}
            onChange={(event) => setOutOf(event.target.value)}
            step="0.01"
            min="1"
            required
          />
        </div>
        <button className="button" type="submit">
          Add assignment
        </button>
      </form>
    </div>
  );
}
