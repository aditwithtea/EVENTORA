
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Eye,
  EyeOff,
  UserRound,
  BriefcaseBusiness,
  Mic2,
  LogOut,
  Sparkles
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./index.css";

const roles = [
  {
    id: "client",
    name: "Client",
    description: "I want to plan an event.",
    icon: UserRound
  },
  {
    id: "organizer",
    name: "Organizer",
    description: "I want to manage events.",
    icon: BriefcaseBusiness
  },
  {
    id: "host",
    name: "Host",
    description: "I want to host events.",
    icon: Mic2
  }
];

function App() {
  const [mode, setMode] = useState("signup");
  const [role, setRole] = useState("client");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async (user) => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (mounted) {
        if (error) {
          setError("Could not load your profile. Please try again.");
          setProfile(null);
        } else {
          setProfile(data);
        }
      }
    };

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;

      setSession(data.session);

      if (data.session?.user) {
        await loadProfile(data.session.user);
      }

      if (mounted) setCheckingSession(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      setSession(newSession);

      if (!newSession) {
        setProfile(null);
        return;
      }

      if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        setTimeout(() => {
          if (mounted) loadProfile(newSession.user);
        }, 0);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (mode === "signup") {
        if (!fullName.trim()) {
          throw new Error("Please enter your full name.");
        }

        if (password.length < 8) {
          throw new Error("Password must contain at least 8 characters.");
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim(),
              role
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          setMessage("Account created successfully!");
        } else {
          setMessage(
            "Registration successful! Please check your email and verify your account before logging in."
          );
        }

        setPassword("");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;

        setMessage("Login successful!");
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setMode("login");
    setMessage("");
    setError("");
  };

  if (checkingSession) {
    return (
      <div className="loading-screen">
        <span className="brand">EVENTORA<span>.</span></span>
        <p>Preparing your experience...</p>
      </div>
    );
  }

  if (session && profile) {
    return (
      <div className="dashboard-screen">
        <nav className="navbar">
          <a href="#" className="brand">EVENTORA<span>.</span></a>
          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </nav>

        <main className="welcome-dashboard">
          <span className="eyebrow">
            <Sparkles size={15} /> YOUR EVENTORA SPACE
          </span>
          <h1>Welcome, {profile.full_name}!</h1>
          <p>
            You're signed in as a{" "}
            <strong>{profile.role}</strong>.
          </p>

          <div className="dashboard-card">
            <div className="dashboard-icon">
              <CalendarDays size={28} />
            </div>
            <h2>
              {profile.role === "client"
                ? "Your event journey starts here."
                : profile.role === "organizer"
                ? "Ready to organize amazing events?"
                : "Ready to host unforgettable events?"}
            </h2>
            <p>
              Your {profile.role} dashboard is ready for the next development
              phase.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <nav className="navbar">
        <a href="#" className="brand">EVENTORA<span>.</span></a>
        <a href="https://eventora-alpha-ten.vercel.app" className="back-home">
          Main website <ArrowRight size={15} />
        </a>
      </nav>

      <main className="auth-layout">
        <section className="auth-intro">
          <span className="eyebrow">
            <Sparkles size={15} /> PLAN. CONNECT. CELEBRATE.
          </span>

          <h1>
            Great events begin
            <br />
            with <span>great connections.</span>
          </h1>

          <p>
            Find your people, discover beautiful venues and
            bring your event ideas to life with EVENTORA.
          </p>

          <div className="intro-feature">
            <CalendarDays size={20} />
            <div>
              <strong>Everything in one place</strong>
              <span>Organizers, hosts and venues, connected.</span>
            </div>
          </div>
        </section>

        <section className="auth-card">
          <div className="auth-heading">
            <span className="section-label">
              {mode === "signup" ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}
            </span>
            <h2>
              {mode === "signup" ? "Join EVENTORA." : "Sign in."}
            </h2>
            <p>
              {mode === "signup"
                ? "Create an account to get started."
                : "Enter your details to access your account."}
            </p>
          </div>

          <div className="mode-switch">
            <button
              className={mode === "signup" ? "active" : ""}
              onClick={() => {
                setMode("signup");
                setError("");
                setMessage("");
              }}
              type="button"
            >
              Sign up
            </button>
            <button
              className={mode === "login" ? "active" : ""}
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
              type="button"
            >
              Log in
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "signup" && (
              <>
                <label>Full name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />

                <label>I want to join as</label>
                <div className="role-options">
                  {roles.map((item) => {
                    const Icon = item.icon;

                    return (
                      <button
                        type="button"
                        key={item.id}
                        className={`role-option ${
                          role === item.id ? "selected" : ""
                        }`}
                        onClick={() => setRole(item.id)}
                      >
                        <Icon size={20} />
                        <strong>{item.name}</strong>
                        <span>{item.description}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <label>Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            {error && <div className="form-message error">{error}</div>}
            {message && <div className="form-message success">{message}</div>}

            <button className="submit-button" type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "signup"
                ? "Create Account"
                : "Log In"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-footer">
            {mode === "signup"
              ? "Already have an account?"
              : "Don't have an account?"}{" "}
            <button
              onClick={() => {
                setMode(mode === "signup" ? "login" : "signup");
                setError("");
                setMessage("");
              }}
              type="button"
            >
              {mode === "signup" ? "Log in" : "Sign up"}
            </button>
          </p>
        </section>
      </main>

      <footer className="auth-bottom">
        © 2026 EVENTORA. Every event deserves a perfect plan.
      </footer>
    </div>
  );
}

export default App;
