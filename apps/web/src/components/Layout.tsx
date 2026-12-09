import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../lib/auth";

function InstallButton() {
  const [prompt, setPrompt] = useState<any>(null);
  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setPrompt(event); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  if (!prompt) return null;
  return <button className="button button-quiet" onClick={async () => { await prompt.prompt(); setPrompt(null); }}>Install app</button>;
}

export function Header() {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const close = () => setOpen(false);
  return <header className="header">
    <Link to="/" className="brand"><span className="brand-mark">M</span><span>Mali<span className="green">Link</span></span></Link>
    <nav className={open ? "nav nav-open" : "nav"} onClick={close}>
      <Link to="/properties">Explore properties</Link>
      <Link to="/how-it-works">How it works</Link>
      <Link to="/how-it-works">Our verification</Link>
      {user ? <Link to="/dashboard">Dashboard</Link> : <Link to="/sell">List a property</Link>}
    </nav>
    <div className="header-actions">
      <InstallButton />
      {user
        ? <>
            <Link className="button button-primary" to="/dashboard"><LayoutDashboard size={16}/> <span className="desktop-only">{user.fullName.split(" ")[0]}</span></Link>
            <button className="button button-quiet desktop-only" onClick={() => { signOut(); navigate("/"); }}><LogOut size={15}/> Sign out</button>
          </>
        : <>
            <Link className="button button-quiet desktop-only" to="/login">Sign in</Link>
            <Link className="button button-primary" to="/register">Get started <ArrowRight size={16}/></Link>
          </>}
    </div>
    <button className="menu-button" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
  </header>;
}

export function Footer() {
  return <footer className="footer"><div className="brand"><span className="brand-mark">M</span><span>Mali<span className="green">Link</span></span></div><p>Property investment, without borders.</p><div className="footer-links"><Link to="/properties">Explore</Link><Link to="/how-it-works">How it works</Link><Link to="/register">Create account</Link><a href="mailto:hello@malilink.example">Contact</a></div><small>© {new Date().getFullYear()} MaliLink. Property information must be independently verified before purchase.</small></footer>;
}
