import { useEffect, useState } from "react";

const API = "http://localhost:4000";
const FALLBACK_IMG =
  "https://images.pexels.com/photos/2232/pizza-restaurant-italian-pizza.jpg?auto=compress&cs=tinysrgb&w=800";



function App() {
  // UI state
  const [section, setSection] = useState("gallery"); // gallery | admin | contact
  const [pizzas, setPizzas] = useState([]);
  const [loading, setLoading] = useState(false);

  // filters
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [type, setType] = useState("");

  // auth
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const isAdmin = user?.role === "admin";

  // modals
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [showRecipe, setShowRecipe] = useState(null); // pizza object
  const [showEdit, setShowEdit] = useState(null); // pizza object

  // forms
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [signupForm, setSignupForm] = useState({
    email: "",
    password: "",
    password2: "",
  });
  const [adminForm, setAdminForm] = useState({
    name: "",
    type: "",
    difficulty: "",
    img: "",
    video: "",
    ingredients: "",
    steps: "",
  });
  const [editForm, setEditForm] = useState(adminForm);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    message: "",
  });

  const [loginMsg, setLoginMsg] = useState("");
  const [signupMsg, setSignupMsg] = useState("");
  const [adminMsg, setAdminMsg] = useState("");
  const [editMsg, setEditMsg] = useState("");
  const [contactMsg, setContactMsg] = useState("");

  // === Load pizzas whenever filters change ===
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          q: search.trim(),
          difficulty,
          type,
        });
        const res = await fetch(`${API}/api/pizzas?${params.toString()}`);
        const data = await res.json();
        const items = Array.isArray(data.items) ? data.items : data.data;
        setPizzas(items && Array.isArray(items) ? items : seedPizzas);
      } catch (err) {
        console.error(err);
        setPizzas(seedPizzas);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [search, difficulty, type]);

  // === Auth helpers ===
  const handleSignup = async (e) => {
    e.preventDefault();
    setSignupMsg("");
    if (signupForm.password !== signupForm.password2) {
      setSignupMsg("Passwords do not match.");
      return;
    }
    try {
      const res = await fetch(`${API}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: signupForm.email,
          password: signupForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Signup failed");
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setSignupMsg("Account created!");
      setTimeout(() => setShowSignup(false), 700);
    } catch (err) {
      setSignupMsg(err.message);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginMsg("");
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setLoginMsg("Logged in.");
      setTimeout(() => setShowLogin(false), 600);
    } catch (err) {
      setLoginMsg(err.message);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setSection("gallery");
  };

  // === Admin create ===
  const handleCreatePizza = async (e) => {
    e.preventDefault();
    if (!token) {
      setAdminMsg("Please login as admin first.");
      return;
    }
    try {
      const payload = {
        name: adminForm.name.trim(),
        type: adminForm.type.trim(),
        difficulty: adminForm.difficulty,
        img: adminForm.img.trim(),
        video: adminForm.video.trim(),
        ingredients: adminForm.ingredients
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
        steps: adminForm.steps
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
      };
      const res = await fetch(`${API}/api/pizzas`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create pizza");
      setAdminMsg("Pizza created!");
      setAdminForm({
        name: "",
        type: "",
        difficulty: "",
        img: "",
        video: "",
        ingredients: "",
        steps: "",
      });
      // refresh list
      setPizzas((prev) => [data.data, ...prev]);
      setSection("gallery");
    } catch (err) {
      setAdminMsg(err.message);
    }
  };

  // === Admin delete ===
  const handleDelete = async (id) => {
    if (!token || !isAdmin) {
      alert("Admin only.");
      return;
    }
    if (!window.confirm("Delete this pizza?")) return;
    try {
      const res = await fetch(`${API}/api/pizzas/${id}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setPizzas((prev) => prev.filter((p) => (p._id || p.id) !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  // === Admin edit ===
  const openEdit = (pizza) => {
    setShowEdit(pizza);
    setEditForm({
      name: pizza.name || "",
      type: pizza.type || "",
      difficulty: pizza.difficulty || "",
      img: pizza.img || "",
      video: pizza.video || "",
      ingredients: (pizza.ingredients || []).join("\n"),
      steps: (pizza.steps || []).join("\n"),
    });
    setEditMsg("");
  };

  const handleUpdatePizza = async (e) => {
    e.preventDefault();
    if (!token || !showEdit) return;
    const id = showEdit._id || showEdit.id;
    try {
      const payload = {
        name: editForm.name.trim(),
        type: editForm.type.trim(),
        difficulty: editForm.difficulty,
        img: editForm.img.trim(),
        video: editForm.video.trim(),
        ingredients: editForm.ingredients
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
        steps: editForm.steps
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
      };
      const res = await fetch(`${API}/api/pizzas/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setEditMsg("Changes saved!");
      setPizzas((prev) =>
        prev.map((p) => ((p._id || p.id) === id ? data.data : p))
      );
      setTimeout(() => setShowEdit(null), 600);
    } catch (err) {
      setEditMsg(err.message);
    }
  };

  // === Contact (frontend-only) ===
  const handleContact = (e) => {
    e.preventDefault();
    setContactMsg("Thank you for your message. (Demo only – not sent.)");
    setContactForm({ name: "", email: "", message: "" });
  };

  // === Component helpers ===
  const renderCards = () => {
    if (loading) {
      return (
        <div
          style={{
            gridColumn: "1 / -1",
            textAlign: "center",
            opacity: 0.8,
            padding: 30,
          }}
        >
          Loading…
        </div>
      );
    }
    if (!pizzas.length) {
      return (
        <div
          style={{
            gridColumn: "1 / -1",
            textAlign: "center",
            opacity: 0.8,
            padding: 30,
          }}
        >
          No pizzas found
        </div>
      );
    }
    return pizzas.map((p) => {
      const id = p._id || p.id;
      return (
        <div className="card" key={id}>
          <img
            src={p.img || ""}
            alt={p.name}
            onError={(e) => {
              e.target.src = FALLBACK_IMG;
            }}
          />
          <div className="body">
            <p className="title">{p.name}</p>
            <p className="small">{p.type}</p>
            <div>
              <span className="badge">{p.difficulty}</span>
              <span className="badge">{p.type}</span>
            </div>
            <button className="open" onClick={() => setShowRecipe(p)}>
              View
            </button>
            {isAdmin && (
              <div
                style={{
                  marginTop: 10,
                  display: "flex",
                  gap: 8,
                  justifyContent: "center",
                }}
              >
                <button className="navbtn" onClick={() => openEdit(p)}>
                  Edit
                </button>
                <button
                  className="navbtn"
                  style={{ background: "#ef4444", borderColor: "#ef4444" }}
                  onClick={() => handleDelete(id)}
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      );
    });
  };

  return (
    <>
      {/* NAVBAR */}
      <nav className="topnav">
        <div className="brand">🍕 Pizza Recipe Finder</div>
        <span className="user-badge">
          {user ? `(${isAdmin ? "admin: " : ""}${user.email})` : ""}
        </span>
        <div className="nav-actions">
          <button className="navbtn" onClick={() => setSection("gallery")}>
            Recipes
          </button>
          <button className="navbtn" onClick={() => setSection("admin")}>
            Admin Panel
          </button>
          <button className="navbtn" onClick={() => setSection("contact")}>
            Contact
          </button>
          {!user ? (
            <>
              <button
                id="loginBtn"
                className="navbtn outline"
                onClick={() => {
                  setLoginMsg("");
                  setShowLogin(true);
                }}
              >
                Login
              </button>
              <button
                id="signupBtn"
                className="navbtn outline"
                onClick={() => {
                  setSignupMsg("");
                  setShowSignup(true);
                }}
              >
                Sign Up
              </button>
            </>
          ) : (
            <button className="navbtn outline" onClick={logout}>
              Logout
            </button>
          )}
        </div>
      </nav>

      <header>
        <h1>
          Discover delicious pizza recipes and learn how to make them step by
          step
        </h1>
      </header>

      {/* GALLERY */}
      {section === "gallery" && (
        <section id="gallerySec">
          <div className="filters">
            <input
              type="text"
              placeholder="Search pizza recipe..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="">All Difficulties</option>
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All Types</option>
              <option>Vegetarian</option>
              <option>Non-Vegetarian</option>
              <option>Vegan</option>
              <option>Cheese Lover</option>
            </select>
            <button
              id="clear"
              onClick={() => {
                setSearch("");
                setDifficulty("");
                setType("");
              }}
            >
              Clear
            </button>
          </div>
          <main id="results">{renderCards()}</main>
        </section>
      )}

      {/* ADMIN PANEL */}
      {section === "admin" && (
        <section id="adminSec">
          <div className="panel">
            <h2>Admin Panel</h2>
            <p className="muted">
              Add or edit pizza recipes. (Admin login required for saving.)
            </p>
            <form className="grid" onSubmit={handleCreatePizza}>
              <input
                placeholder="Recipe Name"
                required
                value={adminForm.name}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, name: e.target.value })
                }
              />
              <input
                placeholder="Type (Vegetarian, etc.)"
                required
                value={adminForm.type}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, type: e.target.value })
                }
              />
              <select
                required
                value={adminForm.difficulty}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, difficulty: e.target.value })
                }
              >
                <option value="">Difficulty</option>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
              <input
                placeholder="Image URL (https://...)"
                required
                value={adminForm.img}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, img: e.target.value })
                }
              />
              <input
                placeholder="YouTube link (optional)"
                value={adminForm.video}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, video: e.target.value })
                }
              />
              <textarea
                rows={4}
                placeholder="Ingredients (one per line)"
                value={adminForm.ingredients}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, ingredients: e.target.value })
                }
              />
              <textarea
                rows={4}
                placeholder="Steps (one per line)"
                value={adminForm.steps}
                onChange={(e) =>
                  setAdminForm({ ...adminForm, steps: e.target.value })
                }
              />
              <button className="primary">Add Recipe</button>
            </form>
            <div className="muted" style={{ marginTop: 10 }}>
              {adminMsg}
            </div>
          </div>
        </section>
      )}

      {/* CONTACT */}
      {section === "contact" && (
        <section id="contactSec">
          <div className="panel">
            <h2>Contact</h2>
            <p className="muted">Send us a message (demo only).</p>
            <form className="grid" onSubmit={handleContact}>
              <input
                placeholder="Your name"
                required
                value={contactForm.name}
                onChange={(e) =>
                  setContactForm({ ...contactForm, name: e.target.value })
                }
              />
              <input
                placeholder="Your email"
                required
                type="email"
                value={contactForm.email}
                onChange={(e) =>
                  setContactForm({ ...contactForm, email: e.target.value })
                }
              />
              <textarea
                rows={4}
                placeholder="Message"
                required
                value={contactForm.message}
                onChange={(e) =>
                  setContactForm({ ...contactForm, message: e.target.value })
                }
              />
              <button className="primary">Send</button>
            </form>
            <div className="muted" style={{ marginTop: 10 }}>
              {contactMsg}
            </div>
          </div>
        </section>
      )}

      <footer>
        <p>© 2025 Pizza Recipe Finder | Eat • Bake • Enjoy</p>
      </footer>

      {/* RECIPE MODAL */}
      {showRecipe && (
        <div className="overlay" onClick={() => setShowRecipe(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setShowRecipe(null)}>
              ✖
            </button>
            <h2>{showRecipe.name}</h2>
            <p className="small">
              {showRecipe.type} · {showRecipe.difficulty}
            </p>
            <img
              src={showRecipe.img || ""}
              alt={showRecipe.name}
              onError={(e) => {
                e.target.src = FALLBACK_IMG;
              }}
            />
            <h4>Ingredients</h4>
            <ul>
              {(showRecipe.ingredients || []).map((i, idx) => (
                <li key={idx}>{i}</li>
              ))}
            </ul>
            <h4>Steps</h4>
            <ul>
              {(showRecipe.steps || []).map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* LOGIN MODAL */}
      {showLogin && (
        <div className="overlay" onClick={() => setShowLogin(false)}>
          <div className="modal smallmodal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setShowLogin(false)}>
              ✖
            </button>
            <h3>Login</h3>
            <form className="grid" onSubmit={handleLogin}>
              <input
                placeholder="Email"
                required
                value={loginForm.email}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, email: e.target.value })
                }
              />
              <input
                placeholder="Password"
                required
                type="password"
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, password: e.target.value })
                }
              />
              <button className="primary">Login</button>
            </form>
            <div className="muted" style={{ marginTop: 10 }}>
              {loginMsg}
            </div>
          </div>
        </div>
      )}

      {/* SIGNUP MODAL */}
      {showSignup && (
        <div className="overlay" onClick={() => setShowSignup(false)}>
          <div
            className="modal smallmodal"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close" onClick={() => setShowSignup(false)}>
              ✖
            </button>
            <h3>Create Account</h3>
            <p className="small muted">
              Sign up with your email to explore pizza recipes.
            </p>
            <form className="grid" onSubmit={handleSignup}>
              <input
                placeholder="Email"
                type="email"
                required
                value={signupForm.email}
                onChange={(e) =>
                  setSignupForm({ ...signupForm, email: e.target.value })
                }
              />
              <input
                placeholder="Password (min 6 chars)"
                type="password"
                required
                value={signupForm.password}
                onChange={(e) =>
                  setSignupForm({ ...signupForm, password: e.target.value })
                }
              />
              <input
                placeholder="Confirm password"
                type="password"
                required
                value={signupForm.password2}
                onChange={(e) =>
                  setSignupForm({ ...signupForm, password2: e.target.value })
                }
              />
              <button className="primary">Sign Up</button>
            </form>
            <div className="muted" style={{ marginTop: 10 }}>
              {signupMsg}
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {showEdit && (
        <div className="overlay" onClick={() => setShowEdit(null)}>
          <div className="modal smallmodal" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setShowEdit(null)}>
              ✖
            </button>
            <h3>Edit Recipe</h3>
            <form className="grid" onSubmit={handleUpdatePizza}>
              <input
                placeholder="Recipe Name"
                required
                value={editForm.name}
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
              />
              <input
                placeholder="Type"
                required
                value={editForm.type}
                onChange={(e) =>
                  setEditForm({ ...editForm, type: e.target.value })
                }
              />
              <select
                required
                value={editForm.difficulty}
                onChange={(e) =>
                  setEditForm({ ...editForm, difficulty: e.target.value })
                }
              >
                <option value="">Difficulty</option>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
              <input
                placeholder="Image URL"
                required
                value={editForm.img}
                onChange={(e) =>
                  setEditForm({ ...editForm, img: e.target.value })
                }
              />
              <input
                placeholder="YouTube link"
                value={editForm.video}
                onChange={(e) =>
                  setEditForm({ ...editForm, video: e.target.value })
                }
              />
              <textarea
                rows={4}
                placeholder="Ingredients (one per line)"
                value={editForm.ingredients}
                onChange={(e) =>
                  setEditForm({ ...editForm, ingredients: e.target.value })
                }
              />
              <textarea
                rows={4}
                placeholder="Steps (one per line)"
                value={editForm.steps}
                onChange={(e) =>
                  setEditForm({ ...editForm, steps: e.target.value })
                }
              />
              <button className="primary">Save Changes</button>
            </form>
            <div className="muted" style={{ marginTop: 10 }}>
              {editMsg}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
