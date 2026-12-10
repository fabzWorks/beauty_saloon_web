import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Bell,
  CalendarDays,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Megaphone,
  Scissors,
  Settings,
  Sparkles,
  Star,
  Store,
  Users,
  X,
} from "lucide-react";
import {
  branchName,
  exportBookingsCsv,
  GALLERY_CATEGORIES,
  newId,
  SERVICE_CATEGORY_OPTIONS,
  useSalonDemo,
  type BookingStatus,
  type Branch,
  type DemoBooking,
  type DemoMember,
  type DemoService,
  type GalleryImage,
  type Offer,
  type Perm,
  type Review,
} from "@/features/desk/model/salon-demo";
import { ConfirmDialog, Field, GhostButton, ImageField, Modal, PrimaryButton, Toggle, fieldClass } from "@/shared/components/admin-primitives";

type Section =
  | "dashboard"
  | "bookings"
  | "branches"
  | "services"
  | "gallery"
  | "reviews"
  | "team"
  | "offers"
  | "content"
  | "settings";

const NAV: { id: Section; label: string; icon: typeof LayoutDashboard; perm: Perm }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, perm: "dashboard" },
  { id: "bookings", label: "Bookings", icon: CalendarDays, perm: "bookings" },
  { id: "branches", label: "Branches", icon: Store, perm: "branches" },
  { id: "services", label: "Services", icon: Scissors, perm: "services" },
  { id: "gallery", label: "Gallery", icon: Images, perm: "gallery" },
  { id: "reviews", label: "Reviews", icon: Star, perm: "reviews" },
  { id: "team", label: "Team", icon: Users, perm: "team" },
  { id: "offers", label: "Offers", icon: Megaphone, perm: "offers" },
  { id: "content", label: "Website", icon: Sparkles, perm: "content" },
  { id: "settings", label: "Settings", icon: Settings, perm: "settings" },
];

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function dateIn(date: string, from: Date, to: Date) {
  const t = new Date(`${date}T12:00:00`).getTime();
  return t >= from.getTime() && t <= to.getTime();
}

export function DeskApp() {
  const demo = useSalonDemo();
  const navigate = useNavigate();
  const [section, setSection] = useState<Section>("dashboard");
  const [openNav, setOpenNav] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [compose, setCompose] = useState<Section | null>(null);
  const items = NAV.filter((item) => demo.can(item.perm));
  const unread = demo.state.notices.filter((n) => !n.read).length;

  function go(id: Section) {
    setSection(id);
    setOpenNav(false);
    if (id !== "dashboard") setCompose(id);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <aside className={`${openNav ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-border bg-card transition-transform lg:translate-x-0`}>
          <div className="flex items-center justify-between px-5 py-5">
            <div>
              <p className="font-script text-3xl text-primary">Lush desk</p>
              <p className="text-xs text-muted-foreground">{demo.state.settings.salonName}</p>
            </div>
            <button type="button" className="lg:hidden" aria-label="Close menu" onClick={() => setOpenNav(false)}>
              <X className="size-5" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3">
            {items.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setCompose(null);
                    setOpenNav(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition-colors ${active ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}
                >
                  <Icon className="size-4" aria-hidden />
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="border-t border-border p-4 text-sm">
            <p className="font-medium">{demo.session?.name}</p>
            <p className="text-xs capitalize text-muted-foreground">{demo.session?.role}</p>
            <button
              type="button"
              onClick={() => {
                demo.logout();
                void navigate({ to: "/desk/login" });
              }}
              className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <LogOut className="size-4" /> Sign out
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1 lg:pl-72">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur md:px-8">
            <button type="button" className="inline-flex size-11 items-center justify-center rounded-full border border-border lg:hidden" aria-label="Open menu" onClick={() => setOpenNav(true)}>
              <Menu className="size-5" />
            </button>
            <p className="text-sm text-muted-foreground">Demo only · saved in this browser</p>
            <button type="button" onClick={() => setShowNotes(true)} className="relative inline-flex size-11 items-center justify-center rounded-full border border-border" aria-label="Notifications">
              <Bell className="size-4" />
              {unread > 0 ? <span className="absolute top-1 right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{unread}</span> : null}
            </button>
          </header>
          <div className="px-4 py-6 md:px-8 md:py-8">
            {section === "dashboard" ? <Dashboard onJump={go} /> : null}
            {section === "bookings" ? <BookingsPanel compose={compose === "bookings"} clearCompose={() => setCompose(null)} /> : null}
            {section === "branches" ? <BranchesPanel compose={compose === "branches"} clearCompose={() => setCompose(null)} /> : null}
            {section === "services" ? <ServicesPanel compose={compose === "services"} clearCompose={() => setCompose(null)} /> : null}
            {section === "gallery" ? <GalleryPanel compose={compose === "gallery"} clearCompose={() => setCompose(null)} /> : null}
            {section === "reviews" ? <ReviewsPanel compose={compose === "reviews"} clearCompose={() => setCompose(null)} /> : null}
            {section === "team" ? <TeamPanel compose={compose === "team"} clearCompose={() => setCompose(null)} /> : null}
            {section === "offers" ? <OffersPanel compose={compose === "offers"} clearCompose={() => setCompose(null)} /> : null}
            {section === "content" ? <ContentPanel /> : null}
            {section === "settings" ? <SettingsPanel /> : null}
          </div>
        </div>
      </div>
      {openNav ? <button type="button" aria-label="Close menu overlay" className="fixed inset-0 z-30 bg-foreground/30 lg:hidden" onClick={() => setOpenNav(false)} /> : null}
      {showNotes ? (
        <Modal title="Notifications" onClose={() => setShowNotes(false)}>
          <div className="mb-3 flex justify-end">
            <GhostButton onClick={demo.markNoticesRead}>Mark all read</GhostButton>
          </div>
          <ul className="space-y-2">
            {demo.state.notices.length === 0 ? <li className="text-sm text-muted-foreground">No notifications yet.</li> : null}
            {demo.state.notices.map((n) => (
              <li key={n.id} className={`rounded-2xl border border-border px-4 py-3 text-sm ${n.read ? "opacity-70" : "bg-accent/50"}`}>
                <p className="font-medium">{n.title}</p>
                <p className="mt-1 text-muted-foreground">{n.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">{new Date(n.at).toLocaleString("en-GB")}</p>
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}
    </div>
  );
}

function Dashboard({ onJump }: { onJump: (id: Section) => void }) {
  const { state, can } = useSalonDemo();
  const today = startOfDay(new Date());
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  const todayEnd = new Date(today);
  todayEnd.setHours(23, 59, 59, 999);

  const counts = {
    today: state.bookings.filter((b) => dateIn(b.date, today, todayEnd)).length,
    week: state.bookings.filter((b) => dateIn(b.date, weekStart, weekEnd)).length,
    month: state.bookings.filter((b) => dateIn(b.date, monthStart, monthEnd)).length,
    pending: state.bookings.filter((b) => b.status === "pending").length,
    confirmed: state.bookings.filter((b) => b.status === "confirmed").length,
    completed: state.bookings.filter((b) => b.status === "completed").length,
    cancelled: state.bookings.filter((b) => b.status === "cancelled").length,
  };

  const byBranch = state.branches.map((b) => ({
    name: b.name.split(",")[0],
    bookings: state.bookings.filter((item) => item.branchId === b.id).length,
  }));

  const serviceCounts = new Map<string, number>();
  for (const b of state.bookings) serviceCounts.set(b.serviceName, (serviceCounts.get(b.serviceName) ?? 0) + 1);
  const topServices = [...serviceCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const trend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const rows = state.bookings.filter((b) => b.date === key && b.status !== "cancelled");
    return {
      label: d.toLocaleDateString("en-GB", { weekday: "short" }),
      bookings: rows.length,
      revenue: rows.reduce((sum, row) => sum + row.amount, 0),
    };
  });

  const cards = [
    ["Today", counts.today],
    ["This week", counts.week],
    ["This month", counts.month],
    ["Pending", counts.pending],
    ["Confirmed", counts.confirmed],
    ["Completed", counts.completed],
    ["Cancelled", counts.cancelled],
  ] as const;

  const actions: { label: string; section: Section; perm: Perm }[] = [
    { label: "Add booking", section: "bookings", perm: "bookings.write" },
    { label: "Add service", section: "services", perm: "services.write" },
    { label: "Add gallery image", section: "gallery", perm: "gallery.write" },
    { label: "Add review", section: "reviews", perm: "reviews.write" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="font-script text-3xl text-primary">Overview</p>
        <h1 className="text-3xl">Salon dashboard</h1>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <article key={label} className="rounded-3xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-3xl">{value}</p>
          </article>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.filter((a) => can(a.perm)).map((a) => (
          <PrimaryButton key={a.label} onClick={() => onJump(a.section)}>{a.label}</PrimaryButton>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-xl">Bookings this week</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend}>
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="bookings" fill="var(--primary)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-xl">Revenue (demo)</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend}>
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area dataKey="revenue" stroke="var(--gold)" fill="var(--accent)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-xl">Bookings per branch</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {byBranch.map((b) => (
              <li key={b.name} className="flex items-center justify-between rounded-2xl bg-accent/50 px-3 py-2">
                <span>{b.name}</span>
                <span className="font-medium">{b.bookings}</span>
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-xl">Most requested services</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {topServices.map(([name, count]) => (
              <li key={name} className="flex items-center justify-between gap-3 rounded-2xl bg-accent/50 px-3 py-2">
                <span>{name}</span>
                <span className="font-medium">{count}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>
      <article className="rounded-3xl border border-border bg-card p-5">
        <h2 className="text-xl">Recent bookings</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-2 font-medium">Customer</th>
                <th className="py-2 font-medium">Service</th>
                <th className="py-2 font-medium">Branch</th>
                <th className="py-2 font-medium">When</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {state.bookings.slice(0, 6).map((b) => (
                <tr key={b.id} className="border-t border-border">
                  <td className="py-3">{b.customerName}</td>
                  <td className="py-3">{b.serviceName}</td>
                  <td className="py-3">{branchName(state.branches, b.branchId)}</td>
                  <td className="py-3">{b.date} · {b.time}</td>
                  <td className="py-3 capitalize">{b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}

function BookingsPanel({ compose, clearCompose }: { compose: boolean; clearCompose: () => void }) {
  const demo = useSalonDemo();
  const { state } = demo;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | BookingStatus>("all");
  const [branchId, setBranchId] = useState("all");
  const [serviceId, setServiceId] = useState("all");
  const [date, setDate] = useState("");
  const [editing, setEditing] = useState<DemoBooking | null>(compose ? blankBooking(state) : null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.bookings.filter((b) => {
      if (status !== "all" && b.status !== status) return false;
      if (branchId !== "all" && b.branchId !== branchId) return false;
      if (serviceId !== "all" && b.serviceId !== serviceId) return false;
      if (date && b.date !== date) return false;
      if (!q) return true;
      return `${b.customerName} ${b.phone}`.toLowerCase().includes(q);
    });
  }, [state.bookings, query, status, branchId, serviceId, date]);

  return (
    <SectionHead title="Bookings" action={demo.can("bookings.write") ? <PrimaryButton onClick={() => setEditing(blankBooking(state))}>Add booking</PrimaryButton> : null}>
      <div className="grid gap-3 md:grid-cols-5">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or phone" className={fieldClass} />
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={fieldClass}>
          <option value="all">All statuses</option>
          {(["pending", "confirmed", "completed", "cancelled"] as const).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={fieldClass}>
          <option value="all">All branches</option>
          {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className={fieldClass}>
          <option value="all">All services</option>
          {state.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
      </div>
      <div className="mt-3">
        <GhostButton onClick={() => exportBookingsCsv(rows, state.branches)}>Export CSV</GhostButton>
      </div>
      <div className="mt-4 space-y-3">
        {rows.map((b) => (
          <article key={b.id} className="rounded-3xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg">{b.customerName}</h3>
                <p className="text-sm text-muted-foreground">{b.phone}{b.email ? ` · ${b.email}` : ""}</p>
                <p className="mt-1 text-sm">{b.serviceName} · {branchName(state.branches, b.branchId)}</p>
                <p className="text-sm text-muted-foreground">{b.date} · {b.time}</p>
                {b.notes ? <p className="mt-2 text-sm">Note: {b.notes}</p> : null}
              </div>
              <span className="rounded-full bg-accent px-3 py-1 text-xs capitalize">{b.status}</span>
            </div>
            {demo.can("bookings.write") ? (
              <div className="mt-3 grid gap-2 md:grid-cols-[1fr_auto]">
                <textarea
                  value={notes[b.id] ?? b.adminNotes}
                  onChange={(e) => setNotes((n) => ({ ...n, [b.id]: e.target.value }))}
                  placeholder="Internal notes"
                  rows={2}
                  className={fieldClass}
                />
                <div className="flex flex-wrap gap-2">
                  <select
                    value={b.status}
                    onChange={(e) => demo.setBookingStatus(b.id, e.target.value as BookingStatus)}
                    className={fieldClass}
                  >
                    {(["pending", "confirmed", "completed", "cancelled"] as const).map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <GhostButton onClick={() => demo.setAdminNotes(b.id, notes[b.id] ?? b.adminNotes)}>Save notes</GhostButton>
                  <GhostButton onClick={() => setEditing(b)}>Edit</GhostButton>
                  {demo.can("bookings.delete") ? <GhostButton onClick={() => setRemoveId(b.id)}>Delete</GhostButton> : null}
                </div>
              </div>
            ) : null}
          </article>
        ))}
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">No bookings match these filters.</p> : null}
      </div>
      {editing ? (
        <BookingForm
          initial={editing}
          onClose={() => {
            setEditing(null);
            clearCompose();
          }}
        />
      ) : null}
      {removeId ? (
        <ConfirmDialog
          label="This booking will be removed from the demo list."
          onCancel={() => setRemoveId(null)}
          onConfirm={() => {
            demo.deleteBooking(removeId);
            setRemoveId(null);
          }}
        />
      ) : null}
    </SectionHead>
  );
}

function blankBooking(state: { branches: Branch[]; services: DemoService[] }): DemoBooking {
  const service = state.services[0];
  return {
    id: newId("b"),
    customerName: "",
    phone: "",
    email: "",
    branchId: state.branches[0]?.id ?? "commercial",
    serviceId: service?.id ?? "",
    serviceName: service?.name ?? "",
    date: new Date().toISOString().slice(0, 10),
    time: "11:30 AM",
    notes: "",
    adminNotes: "",
    status: "pending",
    amount: service?.amount ?? 0,
    createdAt: new Date().toISOString(),
  };
}

function BookingForm({ initial, onClose }: { initial: DemoBooking; onClose: () => void }) {
  const { state, upsertBooking } = useSalonDemo();
  const [form, setForm] = useState(initial);
  return (
    <Modal title="Booking" onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const service = state.services.find((s) => s.id === form.serviceId);
          upsertBooking({
            ...form,
            customerName: form.customerName.trim(),
            phone: form.phone.trim(),
            serviceName: service?.name ?? form.serviceName,
            amount: service?.amount ?? form.amount,
          });
          onClose();
        }}
      >
        <Field label="Customer name"><input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className={fieldClass} /></Field>
        <Field label="Phone"><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldClass} /></Field>
        <Field label="Email (optional)"><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldClass} /></Field>
        <Field label="Branch">
          <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className={fieldClass}>
            {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <Field label="Service">
          <select value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })} className={fieldClass}>
            {state.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date"><input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={fieldClass} /></Field>
          <Field label="Time"><input required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className={fieldClass} /></Field>
        </div>
        <Field label="Notes"><textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={fieldClass} /></Field>
        <Field label="Admin notes"><textarea rows={2} value={form.adminNotes} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} className={fieldClass} /></Field>
        <Field label="Status">
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as BookingStatus })} className={fieldClass}>
            {(["pending", "confirmed", "completed", "cancelled"] as const).map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <PrimaryButton type="submit">Save booking</PrimaryButton>
      </form>
    </Modal>
  );
}

function SectionHead({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl">{title}</h1>
        {action}
      </div>
      {children}
    </section>
  );
}

function BranchesPanel({ compose, clearCompose }: { compose: boolean; clearCompose: () => void }) {
  const demo = useSalonDemo();
  const [editing, setEditing] = useState<Branch | null>(compose ? blankBranch() : null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  return (
    <SectionHead title="Branches" action={demo.can("branches.write") ? <PrimaryButton onClick={() => setEditing(blankBranch())}>Add branch</PrimaryButton> : null}>
      <div className="grid gap-4 md:grid-cols-2">
        {demo.state.branches.map((b) => (
          <article key={b.id} className="overflow-hidden rounded-3xl border border-border bg-card">
            <img src={b.image} alt="" className="h-36 w-full object-cover" />
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-xl">{b.name}</h3>
                <span className="text-xs">{b.active ? "Active" : "Inactive"}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{b.address}</p>
              <p className="mt-1 text-sm">{b.phone} · {b.hours}</p>
              {demo.can("branches.write") ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <GhostButton onClick={() => demo.upsertBranch({ ...b, active: !b.active })}>{b.active ? "Deactivate" : "Activate"}</GhostButton>
                  <GhostButton onClick={() => setEditing(b)}>Edit</GhostButton>
                  <GhostButton onClick={() => setRemoveId(b.id)}>Delete</GhostButton>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      {editing ? (
        <BranchForm initial={editing} onClose={() => { setEditing(null); clearCompose(); }} />
      ) : null}
      {removeId ? (
        <ConfirmDialog label="The branch will disappear from the public website." onCancel={() => setRemoveId(null)} onConfirm={() => { demo.deleteBranch(removeId); setRemoveId(null); }} />
      ) : null}
    </SectionHead>
  );
}

function blankBranch(): Branch {
  return {
    id: newId("br"),
    name: "",
    address: "",
    mapsLink: "https://maps.google.com",
    mapEmbed: "https://www.google.com/maps?q=Rawalpindi&output=embed",
    phone: "",
    whatsapp: "",
    hours: "Daily 10:00 AM – 7:00 PM",
    image: "",
    active: true,
  };
}

function BranchForm({ initial, onClose }: { initial: Branch; onClose: () => void }) {
  const { upsertBranch } = useSalonDemo();
  const [form, setForm] = useState(initial);
  return (
    <Modal title="Branch" onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); upsertBranch(form); onClose(); }}>
        <Field label="Branch name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} /></Field>
        <Field label="Full address"><textarea required rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={fieldClass} /></Field>
        <Field label="Google Maps link"><input required value={form.mapsLink} onChange={(e) => setForm({ ...form, mapsLink: e.target.value })} className={fieldClass} /></Field>
        <Field label="Embedded map URL"><input required value={form.mapEmbed} onChange={(e) => setForm({ ...form, mapEmbed: e.target.value })} className={fieldClass} /></Field>
        <Field label="Phone"><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldClass} /></Field>
        <Field label="WhatsApp number"><input required value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className={fieldClass} placeholder="92333…" /></Field>
        <Field label="Opening hours"><input required value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className={fieldClass} /></Field>
        <ImageField label="Branch image" value={form.image} onChange={(image) => setForm({ ...form, image })} />
        <Toggle label="Active" checked={form.active} onChange={(active) => setForm({ ...form, active })} />
        <PrimaryButton type="submit">Save branch</PrimaryButton>
      </form>
    </Modal>
  );
}

function ServicesPanel({ compose, clearCompose }: { compose: boolean; clearCompose: () => void }) {
  const demo = useSalonDemo();
  const [editing, setEditing] = useState<DemoService | null>(compose ? blankService(demo.state.branches.map((b) => b.id)) : null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  return (
    <SectionHead title="Services" action={demo.can("services.write") ? <PrimaryButton onClick={() => setEditing(blankService(demo.state.branches.map((b) => b.id)))}>Add service</PrimaryButton> : null}>
      <div className="space-y-3">
        {demo.state.services.map((s) => (
          <article key={s.id} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 sm:flex-row">
            <img src={s.image} alt="" className="h-24 w-full rounded-2xl object-cover sm:w-32" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg">{s.name}</h3>
                {s.featured ? <span className="rounded-full bg-accent px-2 py-0.5 text-xs">Featured</span> : null}
                <span className="text-xs text-muted-foreground">{s.active ? "Active" : "Inactive"}</span>
              </div>
              <p className="text-sm text-muted-foreground">{s.category} · {s.priceLabel} · {s.duration}</p>
              <p className="mt-1 line-clamp-2 text-sm">{s.description}</p>
              {demo.can("services.write") ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <GhostButton onClick={() => demo.upsertService({ ...s, active: !s.active })}>{s.active ? "Deactivate" : "Activate"}</GhostButton>
                  <GhostButton onClick={() => setEditing(s)}>Edit</GhostButton>
                  <GhostButton onClick={() => setRemoveId(s.id)}>Delete</GhostButton>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      {editing ? <ServiceForm initial={editing} onClose={() => { setEditing(null); clearCompose(); }} /> : null}
      {removeId ? <ConfirmDialog label="This service will be removed from the website menu." onCancel={() => setRemoveId(null)} onConfirm={() => { demo.deleteService(removeId); setRemoveId(null); }} /> : null}
    </SectionHead>
  );
}

function blankService(branchIds: string[]): DemoService {
  return {
    id: newId("svc"),
    name: "",
    category: "Party & Event Makeup",
    description: "",
    priceLabel: "Rs. 5,000",
    amount: 5000,
    duration: "1 hour",
    branchIds,
    image: "",
    active: true,
    featured: false,
    includes: [],
  };
}

function ServiceForm({ initial, onClose }: { initial: DemoService; onClose: () => void }) {
  const { state, upsertService } = useSalonDemo();
  const [form, setForm] = useState(initial);
  const [includes, setIncludes] = useState(initial.includes.join("\n"));
  return (
    <Modal title="Service" onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          upsertService({
            ...form,
            amount: Number(form.amount) || 0,
            includes: includes.split("\n").map((line) => line.trim()).filter(Boolean),
          });
          onClose();
        }}
      >
        <Field label="Service name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} /></Field>
        <Field label="Category">
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={fieldClass}>
            {SERVICE_CATEGORY_OPTIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Description"><textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={fieldClass} /></Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Starting price"><input required value={form.priceLabel} onChange={(e) => setForm({ ...form, priceLabel: e.target.value })} className={fieldClass} /></Field>
          <Field label="Amount (PKR)"><input type="number" required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className={fieldClass} /></Field>
          <Field label="Duration"><input required value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className={fieldClass} /></Field>
        </div>
        <div className="text-sm">
          <p>Branch availability</p>
          <div className="mt-2 space-y-1">
            {state.branches.map((b) => (
              <label key={b.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.branchIds.includes(b.id)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      branchIds: e.target.checked ? [...form.branchIds, b.id] : form.branchIds.filter((id) => id !== b.id),
                    })
                  }
                />
                {b.name}
              </label>
            ))}
          </div>
        </div>
        <Field label="What's included (one per line)"><textarea rows={4} value={includes} onChange={(e) => setIncludes(e.target.value)} className={fieldClass} /></Field>
        <ImageField label="Image" value={form.image} onChange={(image) => setForm({ ...form, image })} />
        <Toggle label="Active" checked={form.active} onChange={(active) => setForm({ ...form, active })} />
        <Toggle label="Featured service" checked={form.featured} onChange={(featured) => setForm({ ...form, featured })} />
        <PrimaryButton type="submit">Save service</PrimaryButton>
      </form>
    </Modal>
  );
}

function GalleryPanel({ compose, clearCompose }: { compose: boolean; clearCompose: () => void }) {
  const demo = useSalonDemo();
  const [editing, setEditing] = useState<GalleryImage | null>(compose ? blankGallery(demo.state.branches[0]?.id ?? "commercial", demo.state.gallery.length + 1) : null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const images = demo.state.gallery.slice().sort((a, b) => a.order - b.order);
  return (
    <SectionHead title="Gallery" action={demo.can("gallery.write") ? <PrimaryButton onClick={() => setEditing(blankGallery(demo.state.branches[0]?.id ?? "commercial", images.length + 1))}>Add image</PrimaryButton> : null}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {images.map((img) => (
          <article key={img.id} className="overflow-hidden rounded-3xl border border-border bg-card">
            <img src={img.image} alt={img.title} className="h-44 w-full object-cover" />
            <div className="p-4 text-sm">
              <h3 className="text-lg">{img.title}</h3>
              <p className="text-muted-foreground">{img.category} · {branchName(demo.state.branches, img.branchId)} · #{img.order}</p>
              <p className="mt-1 text-xs">{img.active ? "Active" : "Inactive"}</p>
              {demo.can("gallery.write") ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <GhostButton onClick={() => demo.upsertGallery({ ...img, active: !img.active })}>{img.active ? "Hide" : "Show"}</GhostButton>
                  <GhostButton onClick={() => setEditing(img)}>Edit</GhostButton>
                  <GhostButton onClick={() => setRemoveId(img.id)}>Delete</GhostButton>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      {editing ? <GalleryForm initial={editing} onClose={() => { setEditing(null); clearCompose(); }} /> : null}
      {removeId ? <ConfirmDialog label="This photo will leave the public gallery." onCancel={() => setRemoveId(null)} onConfirm={() => { demo.deleteGallery(removeId); setRemoveId(null); }} /> : null}
    </SectionHead>
  );
}

function blankGallery(branchId: string, order: number): GalleryImage {
  return { id: newId("g"), title: "", category: "Bridal", branchId, image: "", order, active: true };
}

function GalleryForm({ initial, onClose }: { initial: GalleryImage; onClose: () => void }) {
  const { state, upsertGallery } = useSalonDemo();
  const [form, setForm] = useState(initial);
  return (
    <Modal title="Gallery image" onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!form.image) return; upsertGallery({ ...form, order: Number(form.order) || 0 }); onClose(); }}>
        <Field label="Title"><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={fieldClass} /></Field>
        <Field label="Category">
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as GalleryImage["category"] })} className={fieldClass}>
            {GALLERY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Branch">
          <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className={fieldClass}>
            {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <Field label="Order"><input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} className={fieldClass} /></Field>
        <ImageField label="Image" value={form.image} onChange={(image) => setForm({ ...form, image })} />
        <Toggle label="Active" checked={form.active} onChange={(active) => setForm({ ...form, active })} />
        <PrimaryButton type="submit">Save image</PrimaryButton>
      </form>
    </Modal>
  );
}

function ReviewsPanel({ compose, clearCompose }: { compose: boolean; clearCompose: () => void }) {
  const demo = useSalonDemo();
  const [editing, setEditing] = useState<Review | null>(compose ? blankReview(demo.state) : null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  return (
    <SectionHead title="Reviews" action={demo.can("reviews.write") ? <PrimaryButton onClick={() => setEditing(blankReview(demo.state))}>Add review</PrimaryButton> : null}>
      <div className="space-y-3">
        {demo.state.reviews.map((r) => (
          <article key={r.id} className="rounded-3xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg">{r.name}</h3>
              <span className="text-sm text-gold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">"{r.text}"</p>
            <p className="mt-2 text-xs text-muted-foreground">{r.service} · {branchName(demo.state.branches, r.branchId)} · {r.date} · {r.status}</p>
            {demo.can("reviews.write") ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <GhostButton onClick={() => demo.upsertReview({ ...r, status: r.status === "published" ? "hidden" : "published" })}>{r.status === "published" ? "Hide" : "Publish"}</GhostButton>
                <GhostButton onClick={() => setEditing(r)}>Edit</GhostButton>
                <GhostButton onClick={() => setRemoveId(r.id)}>Delete</GhostButton>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      {editing ? <ReviewForm initial={editing} onClose={() => { setEditing(null); clearCompose(); }} /> : null}
      {removeId ? <ConfirmDialog label="This review will be removed." onCancel={() => setRemoveId(null)} onConfirm={() => { demo.deleteReview(removeId); setRemoveId(null); }} /> : null}
    </SectionHead>
  );
}

function blankReview(state: { branches: Branch[]; services: DemoService[] }): Review {
  return {
    id: newId("r"),
    name: "",
    rating: 5,
    text: "",
    service: state.services[0]?.name ?? "",
    branchId: state.branches[0]?.id ?? "commercial",
    area: "",
    date: new Date().toISOString().slice(0, 10),
    status: "published",
  };
}

function ReviewForm({ initial, onClose }: { initial: Review; onClose: () => void }) {
  const { state, upsertReview } = useSalonDemo();
  const [form, setForm] = useState(initial);
  return (
    <Modal title="Review" onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const branch = state.branches.find((b) => b.id === form.branchId);
          upsertReview({ ...form, rating: Number(form.rating), area: form.area || branch?.name.split(",")[0] || "" });
          onClose();
        }}
      >
        <Field label="Customer name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} /></Field>
        <Field label="Rating">
          <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} className={fieldClass}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}
          </select>
        </Field>
        <Field label="Review"><textarea required rows={4} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} className={fieldClass} /></Field>
        <Field label="Service">
          <select value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className={fieldClass}>
            {state.services.map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Branch">
          <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className={fieldClass}>
            {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <Field label="Date"><input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={fieldClass} /></Field>
        <Field label="Status">
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Review["status"] })} className={fieldClass}>
            <option value="published">Published</option>
            <option value="hidden">Hidden</option>
          </select>
        </Field>
        <PrimaryButton type="submit">Save review</PrimaryButton>
      </form>
    </Modal>
  );
}

function TeamPanel({ compose, clearCompose }: { compose: boolean; clearCompose: () => void }) {
  const demo = useSalonDemo();
  const [editing, setEditing] = useState<DemoMember | null>(compose ? blankMember(demo.state.branches[0]?.id ?? "commercial") : null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  return (
    <SectionHead title="Team" action={demo.can("team.write") ? <PrimaryButton onClick={() => setEditing(blankMember(demo.state.branches[0]?.id ?? "commercial"))}>Add artist</PrimaryButton> : null}>
      <div className="grid gap-4 sm:grid-cols-2">
        {demo.state.team.map((m) => (
          <article key={m.id} className="overflow-hidden rounded-3xl border border-border bg-card">
            <img src={m.photo} alt="" className="h-48 w-full object-cover" />
            <div className="p-4">
              <h3 className="text-xl">{m.name}</h3>
              <p className="text-sm text-primary">{m.role}</p>
              <p className="text-sm text-muted-foreground">{m.experience} · {branchName(demo.state.branches, m.branchId)} · {m.active ? "Active" : "Inactive"}</p>
              {demo.can("team.write") ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <GhostButton onClick={() => demo.upsertMember({ ...m, active: !m.active })}>{m.active ? "Deactivate" : "Activate"}</GhostButton>
                  <GhostButton onClick={() => setEditing(m)}>Edit</GhostButton>
                  <GhostButton onClick={() => setRemoveId(m.id)}>Delete</GhostButton>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      {editing ? <MemberForm initial={editing} onClose={() => { setEditing(null); clearCompose(); }} /> : null}
      {removeId ? <ConfirmDialog label="This artist will be removed from the About page." onCancel={() => setRemoveId(null)} onConfirm={() => { demo.deleteMember(removeId); setRemoveId(null); }} /> : null}
    </SectionHead>
  );
}

function blankMember(branchId: string): DemoMember {
  return {
    id: newId("tm"),
    name: "",
    role: "Makeup Artist",
    photo: "",
    bio: "",
    experience: "3 years",
    branchId,
    instagram: "",
    facebook: "",
    active: true,
    specialties: [],
    certifications: [],
    languages: "Urdu, English",
    availability: "Daily 10:00 AM – 7:00 PM",
  };
}

function MemberForm({ initial, onClose }: { initial: DemoMember; onClose: () => void }) {
  const { state, upsertMember } = useSalonDemo();
  const [form, setForm] = useState(initial);
  return (
    <Modal title="Team member" onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); upsertMember(form); onClose(); }}>
        <Field label="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} /></Field>
        <Field label="Role"><input required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={fieldClass} placeholder="Makeup Artist, Hairstylist, Beautician" /></Field>
        <Field label="Short bio"><textarea required rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={fieldClass} /></Field>
        <Field label="Experience"><input required value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className={fieldClass} /></Field>
        <Field label="Branch">
          <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className={fieldClass}>
            {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <Field label="Instagram"><input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} className={fieldClass} /></Field>
        <Field label="Facebook"><input value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} className={fieldClass} /></Field>
        <ImageField label="Photo" value={form.photo} onChange={(photo) => setForm({ ...form, photo })} />
        <Toggle label="Active" checked={form.active} onChange={(active) => setForm({ ...form, active })} />
        <PrimaryButton type="submit">Save artist</PrimaryButton>
      </form>
    </Modal>
  );
}

function OffersPanel({ compose, clearCompose }: { compose: boolean; clearCompose: () => void }) {
  const demo = useSalonDemo();
  const [editing, setEditing] = useState<Offer | null>(compose ? blankOffer(demo.state.branches[0]?.id ?? "commercial") : null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  return (
    <SectionHead title="Offers" action={demo.can("offers.write") ? <PrimaryButton onClick={() => setEditing(blankOffer(demo.state.branches[0]?.id ?? "commercial"))}>Add offer</PrimaryButton> : null}>
      <div className="grid gap-4 md:grid-cols-2">
        {demo.state.offers.map((o) => (
          <article key={o.id} className="overflow-hidden rounded-3xl border border-border bg-card">
            <img src={o.image} alt="" className="h-36 w-full object-cover" />
            <div className="p-4">
              <h3 className="text-xl">{o.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{o.description}</p>
              <p className="mt-2 text-sm">{o.priceLabel} · {o.discount}</p>
              <p className="text-xs text-muted-foreground">{o.validFrom} – {o.validTo} · {branchName(demo.state.branches, o.branchId)} · {o.active ? "Active" : "Inactive"}</p>
              {demo.can("offers.write") ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <GhostButton onClick={() => demo.upsertOffer({ ...o, active: !o.active })}>{o.active ? "Deactivate" : "Activate"}</GhostButton>
                  <GhostButton onClick={() => setEditing(o)}>Edit</GhostButton>
                  <GhostButton onClick={() => setRemoveId(o.id)}>Delete</GhostButton>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      {editing ? <OfferForm initial={editing} onClose={() => { setEditing(null); clearCompose(); }} /> : null}
      {removeId ? <ConfirmDialog label="This offer will be removed from the website." onCancel={() => setRemoveId(null)} onConfirm={() => { demo.deleteOffer(removeId); setRemoveId(null); }} /> : null}
    </SectionHead>
  );
}

function blankOffer(branchId: string): Offer {
  return {
    id: newId("off"),
    title: "",
    description: "",
    priceLabel: "",
    discount: "",
    validFrom: new Date().toISOString().slice(0, 10),
    validTo: new Date().toISOString().slice(0, 10),
    branchId,
    image: "",
    active: true,
  };
}

function OfferForm({ initial, onClose }: { initial: Offer; onClose: () => void }) {
  const { state, upsertOffer } = useSalonDemo();
  const [form, setForm] = useState(initial);
  return (
    <Modal title="Offer" onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); upsertOffer(form); onClose(); }}>
        <Field label="Title"><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={fieldClass} /></Field>
        <Field label="Description"><textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={fieldClass} /></Field>
        <Field label="Price"><input required value={form.priceLabel} onChange={(e) => setForm({ ...form, priceLabel: e.target.value })} className={fieldClass} /></Field>
        <Field label="Discount"><input required value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} className={fieldClass} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Valid from"><input type="date" required value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} className={fieldClass} /></Field>
          <Field label="Valid to"><input type="date" required value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} className={fieldClass} /></Field>
        </div>
        <Field label="Branch">
          <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className={fieldClass}>
            {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <ImageField label="Image" value={form.image} onChange={(image) => setForm({ ...form, image })} />
        <Toggle label="Active" checked={form.active} onChange={(active) => setForm({ ...form, active })} />
        <PrimaryButton type="submit">Save offer</PrimaryButton>
      </form>
    </Modal>
  );
}

function ContentPanel() {
  const { state, saveContent, can } = useSalonDemo();
  const [form, setForm] = useState(state.content);
  const [badges, setBadges] = useState(state.content.trustBadges.join("\n"));
  const locked = !can("content");
  return (
    <SectionHead title="Website content">
      <form
        className="grid max-w-3xl gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          saveContent({ ...form, trustBadges: badges.split("\n").map((b) => b.trim()).filter(Boolean) });
        }}
      >
        <Field label="Hero eyebrow"><input disabled={locked} value={form.heroEyebrow} onChange={(e) => setForm({ ...form, heroEyebrow: e.target.value })} className={fieldClass} /></Field>
        <Field label="Hero title"><input disabled={locked} value={form.heroTitleBefore} onChange={(e) => setForm({ ...form, heroTitleBefore: e.target.value })} className={fieldClass} /></Field>
        <Field label="Hero highlight"><input disabled={locked} value={form.heroTitleHighlight} onChange={(e) => setForm({ ...form, heroTitleHighlight: e.target.value })} className={fieldClass} /></Field>
        <Field label="Hero title ending"><input disabled={locked} value={form.heroTitleAfter} onChange={(e) => setForm({ ...form, heroTitleAfter: e.target.value })} className={fieldClass} /></Field>
        <Field label="Hero subtitle"><textarea disabled={locked} rows={4} value={form.heroSubtitle} onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })} className={fieldClass} /></Field>
        <ImageField label="Hero image" value={form.heroImage} onChange={(heroImage) => setForm({ ...form, heroImage })} />
        <Field label="About section"><textarea disabled={locked} rows={5} value={form.aboutText} onChange={(e) => setForm({ ...form, aboutText: e.target.value })} className={fieldClass} /></Field>
        <Field label="Trust badges (one per line)"><textarea disabled={locked} rows={5} value={badges} onChange={(e) => setBadges(e.target.value)} className={fieldClass} /></Field>
        <Field label="Footer text"><textarea disabled={locked} rows={3} value={form.footerText} onChange={(e) => setForm({ ...form, footerText: e.target.value })} className={fieldClass} /></Field>
        <Field label="Footer credit"><input disabled={locked} value={form.footerCredit} onChange={(e) => setForm({ ...form, footerCredit: e.target.value })} className={fieldClass} /></Field>
        {locked ? null : <PrimaryButton type="submit">Save website content</PrimaryButton>}
      </form>
    </SectionHead>
  );
}

function SettingsPanel() {
  const { state, saveSettings, upsertBranch, resetDemo } = useSalonDemo();
  const [form, setForm] = useState(state.settings);
  const [saved, setSaved] = useState(false);
  return (
    <SectionHead title="Settings">
      <form
        className="grid max-w-3xl gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          saveSettings({ ...form, advanceDays: Number(form.advanceDays) || 0 });
          setSaved(true);
        }}
      >
        <Field label="Salon name"><input required value={form.salonName} onChange={(e) => setForm({ ...form, salonName: e.target.value })} className={fieldClass} /></Field>
        <ImageField label="Logo" value={form.logo} onChange={(logo) => setForm({ ...form, logo })} />
        <Field label="Primary phone"><input required value={form.phonePrimary} onChange={(e) => setForm({ ...form, phonePrimary: e.target.value })} className={fieldClass} /></Field>
        <Field label="Secondary phone"><input value={form.phoneSecondary} onChange={(e) => setForm({ ...form, phoneSecondary: e.target.value })} className={fieldClass} /></Field>
        <Field label="WhatsApp number"><input required value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className={fieldClass} /></Field>
        <Field label="Email"><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldClass} /></Field>
        <Field label="Instagram"><input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} className={fieldClass} /></Field>
        <Field label="Facebook"><input value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} className={fieldClass} /></Field>
        <Field label="TikTok"><input value={form.tiktok} onChange={(e) => setForm({ ...form, tiktok: e.target.value })} className={fieldClass} /></Field>
        <Field label="Salon hours label"><input value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className={fieldClass} /></Field>
        <Toggle label="Online booking enabled" checked={form.onlineBooking} onChange={(onlineBooking) => setForm({ ...form, onlineBooking })} />
        <Field label="Booking window (days ahead)"><input type="number" value={form.advanceDays} onChange={(e) => setForm({ ...form, advanceDays: Number(e.target.value) })} className={fieldClass} /></Field>
        <PrimaryButton type="submit">Save settings</PrimaryButton>
        {saved ? <p className="text-sm text-muted-foreground">Saved in this browser.</p> : null}
      </form>
      <div className="mt-8 max-w-3xl space-y-3">
        <h2 className="text-2xl">Opening hours per branch</h2>
        {state.branches.map((b) => (
          <label key={b.id} className="block text-sm">
            {b.name}
            <input
              defaultValue={b.hours}
              onBlur={(e) => upsertBranch({ ...b, hours: e.target.value })}
              className={fieldClass}
            />
          </label>
        ))}
      </div>
      <div className="mt-8">
        <GhostButton onClick={resetDemo}>Reset demo data</GhostButton>
      </div>
    </SectionHead>
  );
}
