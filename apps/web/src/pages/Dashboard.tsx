import { useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Compass, LayoutDashboard, ListChecks, LogOut, Menu, PlusCircle, ShieldCheck, Store, X } from "lucide-react";
import { useAuth } from "../lib/auth";
import { MyListings, NewListing, Overview, ReviewQueue } from "./dashboard/views";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const isAdmin = user.roles.includes("ADMIN");
  const isSeller = isAdmin || user.roles.includes("SELLER");
  const initials = user.fullName.split(" ").filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join("");
  const item = (to: string, icon: React.ReactNode, text: string, end = false) =>
    <NavLink to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => isActive ? "dx-link dx-link-on" : "dx-link"}>{icon}<span>{text}</span></NavLink>;
  return <div className="dx">
    <aside className={open ? "dx-side dx-side-open" : "dx-side"}>
      <Link to="/" className="brand"><span className="brand-mark">M</span><span>Mali<span className="green">Link</span></span></Link>
      <nav>
        <small className="dx-group">Workspace</small>
        {item("/dashboard", <LayoutDashboard size={19}/>, "Overview", true)}
        {isAdmin && item("/dashboard/review", <ShieldCheck size={19}/>, "Review queue")}
        {isSeller && item("/dashboard/listings", <ListChecks size={19}/>, "My listings")}
        {isSeller && item("/dashboard/new", <PlusCircle size={19}/>, "New listing")}
        <small className="dx-group">Marketplace</small>
        <Link to="/properties" className="dx-link"><Compass size={19}/><span>Explore properties</span></Link>
        {!isSeller && <Link to="/register?role=seller" className="dx-link"><Store size={19}/><span>Become a seller</span></Link>}
      </nav>
      <div className="dx-user"><span className="dx-avatar">{initials}</span><div><strong>{user.fullName}</strong><small>{isAdmin ? "Administrator" : isSeller ? "Seller" : "Buyer"}</small></div>
        <button aria-label="Sign out" title="Sign out" onClick={() => { signOut(); navigate("/"); }}><LogOut size={18}/></button></div>
    </aside>
    {open && <div className="dx-scrim" onClick={() => setOpen(false)}/>}
    <div className="dx-main">
      <header className="dx-top"><button className="dx-menu" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
        <Link to="/" className="dx-site">← Back to site</Link></header>
      <div className="dx-content">
        <Routes>
          <Route index element={<Overview/>}/>
          <Route path="listings" element={isSeller ? <MyListings/> : <Navigate to="/dashboard" replace/>}/>
          <Route path="new" element={isSeller ? <NewListing/> : <Navigate to="/dashboard" replace/>}/>
          <Route path="review" element={isAdmin ? <ReviewQueue/> : <Navigate to="/dashboard" replace/>}/>
          <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
        </Routes>
      </div>
    </div>
  </div>;
}
