"use client";

import { FormEvent, useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  const { status } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [issuedToken, setIssuedToken] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/dashboard");
    }
  }, [status, router]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Login failed. Check your email and password.");
      return;
    }

    router.push("/dashboard");
  }

  async function handleRegister(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: registerEmail,
        password: registerPassword,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? "Could not create account.");
      setLoading(false);
      return;
    }

    setNotice("Account created. Signing you in...");
    await signIn("credentials", {
      email: registerEmail,
      password: registerPassword,
      redirect: false,
    });
    setLoading(false);
    router.push("/dashboard");
  }

  async function handleResetRequest(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setIssuedToken("");
    setLoading(true);

    const response = await fetch("/api/reset/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: resetEmail }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? "Could not request reset.");
      setLoading(false);
      return;
    }

    if (data?.token) {
      setIssuedToken(data.token);
    }
    setNotice("If that email exists, a reset token was created.");
    setLoading(false);
  }

  async function handleResetConfirm(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    const response = await fetch("/api/reset/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: resetToken, password: resetPassword }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? "Could not reset password.");
      setLoading(false);
      return;
    }

    setNotice("Password reset. You can sign in now.");
    setResetToken("");
    setResetPassword("");
    setLoading(false);
  }

  return (
    <main className="page">
      <section className="hero">
        <div className="hero-card">
          <p className="pill">Weighted grade tracker</p>
          <h1 className="title">Atlas Grade Tracker</h1>
          <p className="subtitle">
            Build clear, weighted grade categories and see your live course
            average update in real time.
          </p>
          <div className="stats">
            <div className="stat">
              <strong>Real-time</strong>
              <span className="muted">Weighted averages</span>
            </div>
            <div className="stat">
              <strong>Course-ready</strong>
              <span className="muted">Categories & assignments</span>
            </div>
            <div className="stat">
              <strong>Private</strong>
              <span className="muted">Your own account</span>
            </div>
          </div>
        </div>
        <div className="hero-card">
          <h2 className="panel-title">Sign in or create account</h2>
          <div className="login-grid">
            <form className="form" onSubmit={handleLogin}>
              <strong>Sign in</strong>
              <input
                className="input"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
              />
              <button className="button" type="submit" disabled={loading}>
                Sign in
              </button>
            </form>
            <form className="form" onSubmit={handleRegister}>
              <strong>Create account</strong>
              <input
                className="input"
                type="email"
                placeholder="Email"
                value={registerEmail}
                onChange={(event) => setRegisterEmail(event.target.value)}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="Password (8+ chars)"
                value={registerPassword}
                onChange={(event) => setRegisterPassword(event.target.value)}
                minLength={8}
                required
              />
              <button className="button" type="submit" disabled={loading}>
                Create account
              </button>
            </form>
            <form className="form" onSubmit={handleResetRequest}>
              <strong>Forgot password</strong>
              <input
                className="input"
                type="email"
                placeholder="Email"
                value={resetEmail}
                onChange={(event) => setResetEmail(event.target.value)}
                required
              />
              <button className="button secondary" type="submit" disabled={loading}>
                Request reset
              </button>
              {issuedToken ? (
                <p className="note">Reset token: {issuedToken}</p>
              ) : null}
            </form>
            <form className="form" onSubmit={handleResetConfirm}>
              <strong>Set new password</strong>
              <input
                className="input"
                placeholder="Reset token"
                value={resetToken}
                onChange={(event) => setResetToken(event.target.value)}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="New password (8+ chars)"
                value={resetPassword}
                onChange={(event) => setResetPassword(event.target.value)}
                minLength={8}
                required
              />
              <button className="button" type="submit" disabled={loading}>
                Reset password
              </button>
            </form>
          </div>
          {error ? <p className="error">{error}</p> : null}
          {notice ? <p className="success">{notice}</p> : null}
          <p className="note">
            Your grades are stored securely in your database and only visible
            after you sign in.
          </p>
        </div>
      </section>
    </main>
  );
}
