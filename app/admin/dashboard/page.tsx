'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Users, UserCheck, Clock, Mail, Package, DollarSign, ShoppingBag, Calendar,
  Sliders, Briefcase, Compass, Image as ImageIcon, ArrowRight, ArrowUpRight,
  CheckCircle2, Globe, Store, CircleAlert,
} from 'lucide-react';
import {
  students as studentsApi, pricing as pricingApi, inquiries as inquiriesApi,
  orders as ordersApi, products as productsApi, schedule as scheduleApi,
} from '@/lib/api';
import type { Student, PricingPlan, Inquiry, Order, Product, ScheduleDay } from '@/lib/types';

// Same pricing maths as the Students page "Aggregate Income Stream" card.
function parsePriceValue(price?: string): number {
  const value = parseFloat((price || '').replace(/[^0-9.]/g, ''));
  return Number.isNaN(value) ? NaN : value;
}

function planDurationMonths(title: string): number {
  const normalized = title.toLowerCase();
  const yearMatch = normalized.match(/(\d+)\s*years?/);
  if (yearMatch) return parseInt(yearMatch[1], 10) * 12;
  if (/annual|yearly/.test(normalized)) return 12;
  const monthMatch = normalized.match(/(\d+)\s*months?/);
  if (monthMatch) return parseInt(monthMatch[1], 10);
  return 1;
}

function readStored<T>(key: string): T[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatDate(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const studentStatusStyle: Record<string, string> = {
  Active: 'bg-[#52fa7c]/10 text-[#2ee159] border-[#2ee159]/30',
  Pending: 'bg-amber-400/10 text-amber-500 border-amber-400/30',
};

const orderStatusStyle: Record<string, string> = {
  Pending: 'bg-amber-400/10 text-amber-500 border-amber-400/30',
  Shipped: 'bg-sky-400/10 text-sky-400 border-sky-400/30',
  Delivered: 'bg-[#52fa7c]/10 text-[#2ee159] border-[#2ee159]/30',
};

function StatusPill({ status, styles }: { status: string; styles: Record<string, string> }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border shrink-0 ${styles[status] || 'bg-neutral-800 text-brand-muted border-brand-border'}`}>
      {status}
    </span>
  );
}

function StatCard({
  icon: Icon, label, value, sub, href, iconClass, valueClass, loading,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub: string;
  href: string;
  iconClass: string;
  valueClass?: string;
  loading: boolean;
}) {
  return (
    <Link
      href={href}
      className="p-5 bg-brand-secondary/40 border border-brand-border/80 rounded-2xl flex items-center gap-4 hover:border-brand-accent/30 hover:shadow-[0_0_20px_rgba(204,255,0,0.02)] transition-all duration-300 group"
    >
      <div className={`p-3 rounded-xl hidden sm:block group-hover:scale-105 transition-transform duration-300 ${iconClass}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[9px] font-mono font-bold text-brand-muted uppercase tracking-widest">{label}</div>
        <div className={`text-xl sm:text-2xl font-display font-black leading-none mt-1 sm:mt-1.5 ${valueClass || 'text-white'}`}>
          {loading ? '—' : value}
        </div>
        <div className="text-[9px] font-mono text-brand-muted mt-1 font-bold truncate">{loading ? 'Loading…' : sub}</div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const [students, setStudents] = React.useState<Student[]>([]);
  const [pricingPlans, setPricingPlans] = React.useState<PricingPlan[]>([]);
  const [inquiries, setInquiries] = React.useState<Inquiry[]>([]);
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [scheduleData, setScheduleData] = React.useState<ScheduleDay[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadAll = async () => {
      // Same pattern as the section pages: API first, localStorage cache as fallback.
      const apply = <T,>(
        result: PromiseSettledResult<{ success: boolean; data?: T[] }>,
        key: string,
        setter: React.Dispatch<React.SetStateAction<T[]>>,
        normalize?: (rows: T[]) => T[],
      ) => {
        if (result.status === 'fulfilled' && result.value.success && Array.isArray(result.value.data)) {
          const rows = normalize ? normalize(result.value.data) : result.value.data;
          setter(rows);
          localStorage.setItem(key, JSON.stringify(result.value.data));
        } else {
          const stored = readStored<T>(key);
          setter(normalize ? normalize(stored) : stored);
        }
      };

      const [studentsRes, pricingRes, inquiriesRes, ordersRes, productsRes, scheduleRes] =
        await Promise.allSettled([
          studentsApi.list(),
          pricingApi.list(),
          inquiriesApi.list(),
          ordersApi.list(),
          productsApi.list(),
          scheduleApi.list(),
        ]);

      apply(studentsRes, 'invictus_students', setStudents, (rows) =>
        rows.map((s) => ({
          ...s,
          enrolledDate: s.enrolledDate || (s as unknown as Record<string, string>).enrolled_date || '',
          courseFee: s.courseFee ?? (s as unknown as Record<string, number | null>).course_fee ?? undefined,
        })),
      );
      apply(pricingRes, 'invictus_pricing', setPricingPlans);
      apply(inquiriesRes, 'invictus_inquiries', setInquiries);
      apply(ordersRes, 'invictus_orders', setOrders);
      apply(productsRes, 'invictus_products', setProducts);
      apply(scheduleRes, 'invictus_schedule', setScheduleData);
      setLoading(false);
    };
    loadAll();
  }, []);

  const activeStudents = students.filter((s) => s.status === 'Active');
  const pendingStudents = students.filter((s) => s.status === 'Pending');
  const unreadInquiries = inquiries.filter((i) => !i.read);
  const pendingOrders = orders.filter((o) => o.status === 'Pending');

  const estimatedIncome = activeStudents.reduce((acc, current) => {
    // A student's own fee (when set) overrides the course's list price.
    if (typeof current.courseFee === 'number' && current.courseFee > 0) {
      return acc + current.courseFee / planDurationMonths(current.course);
    }
    const plan = pricingPlans.find((p) => p.title === current.course);
    const price = plan ? parsePriceValue(plan.price) : NaN;
    if (!Number.isNaN(price) && price > 0) return acc + price / planDurationMonths(current.course);
    if (current.course === 'Monthly Plan') return acc + 3000;
    if (current.course === '3 Months Course') return acc + (8000 / 3);
    return acc;
  }, 0);

  const shopRevenue = orders
    .filter((o) => o.status !== 'Canceled')
    .reduce((acc, o) => acc + (Number(o.totalPrice) || 0), 0);

  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todaysClasses = scheduleData.find((d) => d.day === todayName)?.classes || [];
  const weeklyClassCount = scheduleData.reduce((acc, d) => acc + (d.classes?.length || 0), 0);

  const byDateDesc = (a: string = '', b: string = '') => b.localeCompare(a);
  const recentStudents = [...students].sort((a, b) => byDateDesc(a.enrolledDate, b.enrolledDate)).slice(0, 4);
  const recentInquiries = [...inquiries].sort((a, b) => byDateDesc(a.date, b.date)).slice(0, 4);
  const recentOrders = [...orders].sort((a, b) => byDateDesc(a.date, b.date)).slice(0, 4);

  const attentionItems = [
    pendingStudents.length > 0 && {
      icon: Clock, label: 'Athlete leads awaiting review', count: pendingStudents.length,
      href: '/admin/students', iconClass: 'bg-amber-400/5 border-amber-400/20 text-amber-400',
    },
    unreadInquiries.length > 0 && {
      icon: Mail, label: 'Unread client inquiries', count: unreadInquiries.length,
      href: '/admin/inquiries', iconClass: 'bg-brand-accent/5 border-brand-accent/20 text-brand-accent',
    },
    pendingOrders.length > 0 && {
      icon: Package, label: 'Shop orders to fulfil', count: pendingOrders.length,
      href: '/admin/orders', iconClass: 'bg-sky-400/5 border-sky-400/20 text-sky-400',
    },
  ].filter(Boolean) as { icon: React.ElementType; label: string; count: number; href: string; iconClass: string }[];

  const quickLinks: { icon: React.ElementType; label: string; desc: string; href: string; badge?: string }[] = [
    { icon: Users, label: 'Athlete Leads', desc: 'Enrol, approve & message athletes', href: '/admin/students', badge: pendingStudents.length ? `${pendingStudents.length} pending` : undefined },
    { icon: Calendar, label: 'Weekly Schedule', desc: `Edit classes · ${weeklyClassCount} sessions/week`, href: '/admin/schedule' },
    { icon: Sliders, label: 'Configure Plans', desc: 'Course pricing & packages', href: '/admin/pricing', badge: pricingPlans.length ? `${pricingPlans.length} plans` : undefined },
    { icon: Mail, label: 'Client Inbox', desc: 'Website contact inquiries', href: '/admin/inquiries', badge: unreadInquiries.length ? `${unreadInquiries.length} unread` : undefined },
    { icon: ShoppingBag, label: 'Manage Shop', desc: 'Products, prices & photos', href: '/admin/products', badge: products.length ? `${products.length} products` : undefined },
    { icon: Package, label: 'Shop Orders', desc: 'Fulfil & track deliveries', href: '/admin/orders', badge: pendingOrders.length ? `${pendingOrders.length} pending` : undefined },
    { icon: Briefcase, label: 'Experience Timeline', desc: 'Career milestones on the site', href: '/admin/experience' },
    { icon: Compass, label: 'Hero & About CMS', desc: 'Homepage headline & about copy', href: '/admin/content' },
    { icon: ImageIcon, label: 'Gallery', desc: 'Training photos showcase', href: '/admin/gallery' },
    { icon: Globe, label: 'View Public Site', desc: 'See the live homepage', href: '/' },
    { icon: Store, label: 'Online Shop', desc: 'Public storefront', href: '/shop' },
    { icon: ImageIcon, label: 'Public Gallery', desc: 'Gallery as visitors see it', href: '/gallery' },
  ];

  return (
    <main className="flex-1 p-4 sm:p-8 space-y-8 max-w-7xl w-full mx-auto">
      <header className="hidden md:flex items-center justify-between p-7 bg-brand-secondary/30 border-b border-brand-border/40 -mx-8 -mt-8 mb-8">
        <div>
          <h1 className="text-sm font-black uppercase tracking-wider text-white">📊 Overview Dashboard</h1>
          <p className="text-xs text-brand-muted mt-0.5 font-sans">Active directory synchronized directly to client modules.</p>
        </div>
        <div className="flex items-center gap-3 select-none">
          <span className="w-2.5 h-2.5 rounded-full bg-[#52fa7c] animate-ping shrink-0" />
          <span className="text-[10px] font-mono text-brand-muted uppercase tracking-wider">BMMAA ACTIVE SYSTEM</span>
        </div>
      </header>

      {/* Key stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          icon={Users} label="Total Athletes" loading={loading}
          value={students.length.toLocaleString()}
          sub={`${activeStudents.length} active · ${students.filter((s) => s.status === 'Canceled').length} canceled`}
          href="/admin/students"
          iconClass="bg-brand-accent/5 border border-brand-accent/20 text-brand-accent"
        />
        <StatCard
          icon={UserCheck} label="Pending Leads" loading={loading}
          value={pendingStudents.length.toLocaleString()}
          sub="Awaiting review"
          href="/admin/students"
          iconClass="bg-amber-400/5 border border-amber-400/20 text-amber-400"
          valueClass={pendingStudents.length ? 'text-amber-400' : 'text-white'}
        />
        <StatCard
          icon={Mail} label="Unread Inquiries" loading={loading}
          value={unreadInquiries.length.toLocaleString()}
          sub={`of ${inquiries.length} total messages`}
          href="/admin/inquiries"
          iconClass="bg-brand-accent/5 border border-brand-accent/20 text-brand-accent"
          valueClass={unreadInquiries.length ? 'text-brand-accent' : 'text-white'}
        />
        <StatCard
          icon={Package} label="Pending Orders" loading={loading}
          value={pendingOrders.length.toLocaleString()}
          sub={`of ${orders.length} shop orders`}
          href="/admin/orders"
          iconClass="bg-sky-400/5 border border-sky-400/20 text-sky-400"
          valueClass={pendingOrders.length ? 'text-sky-400' : 'text-white'}
        />
        <StatCard
          icon={DollarSign} label="Est. Monthly Income" loading={loading}
          value={`৳${Math.round(estimatedIncome).toLocaleString()}`}
          sub={`From ${activeStudents.length} active athletes`}
          href="/admin/students"
          iconClass="bg-[#ccff00]/5 border border-[#ccff00]/20 text-brand-accent"
          valueClass="text-brand-accent"
        />
        <StatCard
          icon={ShoppingBag} label="Shop Revenue" loading={loading}
          value={`৳${shopRevenue.toLocaleString()}`}
          sub="Excluding canceled orders"
          href="/admin/orders"
          iconClass="bg-[#52fa7c]/5 border border-[#52fa7c]/20 text-[#52fa7c]"
          valueClass="text-[#52fa7c]"
        />
        <StatCard
          icon={Sliders} label="Pricing Plans" loading={loading}
          value={pricingPlans.length.toLocaleString()}
          sub={pricingPlans.length ? pricingPlans.map((p) => p.title).join(' · ') : 'None configured'}
          href="/admin/pricing"
          iconClass="bg-brand-secondary border border-brand-border text-white"
        />
        <StatCard
          icon={Calendar} label="Classes This Week" loading={loading}
          value={weeklyClassCount.toLocaleString()}
          sub={`${todaysClasses.length} scheduled today (${todayName})`}
          href="/admin/schedule"
          iconClass="bg-brand-secondary border border-brand-border text-white"
        />
      </section>

      {/* Needs attention + today's classes */}
      <section className="grid lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="p-5 sm:p-6 bg-brand-secondary/40 border border-brand-border/80 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-mono font-black text-white uppercase tracking-widest flex items-center gap-2">
              <CircleAlert className="w-4 h-4 text-brand-accent" /> Needs Attention
            </h3>
            {attentionItems.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-brand-accent text-black text-[10px] font-black">
                {attentionItems.length} item{attentionItems.length === 1 ? '' : 's'}
              </span>
            )}
          </div>
          {loading ? (
            <p className="text-xs text-brand-muted font-mono py-6 text-center animate-pulse">Loading overview…</p>
          ) : attentionItems.length === 0 ? (
            <div className="flex items-center gap-3 py-6 justify-center text-center">
              <CheckCircle2 className="w-5 h-5 text-[#52fa7c] shrink-0" />
              <p className="text-xs text-brand-muted font-mono">All caught up — no pending leads, unread messages or orders.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {attentionItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 p-3.5 bg-brand-primary/60 border border-brand-border/60 rounded-xl hover:border-brand-accent/40 transition-colors group"
                  >
                    <span className={`p-2 rounded-lg border shrink-0 ${item.iconClass}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="flex-1 text-xs font-bold text-white truncate">{item.label}</span>
                    <span className="px-2 py-0.5 rounded-full bg-brand-accent text-black text-[10px] font-black shrink-0">{item.count}</span>
                    <ArrowRight className="w-4 h-4 text-brand-muted group-hover:text-brand-accent group-hover:translate-x-0.5 transition-all shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 bg-brand-secondary/40 border border-brand-border/80 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-mono font-black text-white uppercase tracking-widest flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand-accent" /> Today&apos;s Classes
            </h3>
            <span className="text-[10px] font-mono font-bold text-brand-muted uppercase">{todayName}</span>
          </div>
          {loading ? (
            <p className="text-xs text-brand-muted font-mono py-6 text-center animate-pulse">Loading schedule…</p>
          ) : todaysClasses.length === 0 ? (
            <p className="text-xs text-brand-muted font-mono py-6 text-center">Rest day — no classes scheduled today.</p>
          ) : (
            <ul className="space-y-2.5">
              {todaysClasses.map((cls) => (
                <li key={cls.id} className="flex items-center gap-3 p-3.5 bg-brand-primary/60 border border-brand-border/60 rounded-xl">
                  <span className="text-[10px] font-mono font-black text-brand-accent bg-brand-accent/10 border border-brand-accent/20 px-2.5 py-1.5 rounded-lg shrink-0 min-w-[92px] text-center">
                    {cls.time}
                  </span>
                  <span className="text-xs font-bold text-white truncate">{cls.activity}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/schedule" className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-brand-muted hover:text-brand-accent uppercase tracking-wider transition-colors">
            Manage schedule <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Recent activity */}
      <section className="grid md:grid-cols-3 gap-4 sm:gap-5">
        <div className="p-5 bg-brand-secondary/40 border border-brand-border/80 rounded-2xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-brand-border/40">
            <h3 className="text-[10px] font-mono font-black text-white uppercase tracking-widest">Recent Athletes</h3>
            <Link href="/admin/students" className="text-[10px] font-mono font-bold text-brand-muted hover:text-brand-accent uppercase transition-colors">View all</Link>
          </div>
          {loading ? <p className="text-xs text-brand-muted font-mono py-4 text-center animate-pulse">Loading…</p>
            : recentStudents.length === 0 ? <p className="text-xs text-brand-muted font-mono py-4 text-center">No athletes yet.</p>
            : recentStudents.map((s) => (
              <Link key={s.id} href={`/admin/students/${s.id}`} className="flex items-center gap-2.5 py-1 group">
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-bold text-white truncate group-hover:text-brand-accent transition-colors">{s.name}</span>
                  <span className="block text-[10px] text-brand-muted font-mono truncate">{s.course} · {formatDate(s.enrolledDate)}</span>
                </span>
                <StatusPill status={s.status} styles={studentStatusStyle} />
              </Link>
            ))}
        </div>

        <div className="p-5 bg-brand-secondary/40 border border-brand-border/80 rounded-2xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-brand-border/40">
            <h3 className="text-[10px] font-mono font-black text-white uppercase tracking-widest">Latest Inquiries</h3>
            <Link href="/admin/inquiries" className="text-[10px] font-mono font-bold text-brand-muted hover:text-brand-accent uppercase transition-colors">View all</Link>
          </div>
          {loading ? <p className="text-xs text-brand-muted font-mono py-4 text-center animate-pulse">Loading…</p>
            : recentInquiries.length === 0 ? <p className="text-xs text-brand-muted font-mono py-4 text-center">No inquiries yet.</p>
            : recentInquiries.map((inq) => (
              <Link key={inq.id} href="/admin/inquiries" className="block py-1 group">
                <span className="flex items-center gap-2">
                  <span className={`text-xs font-bold truncate group-hover:text-brand-accent transition-colors ${inq.read ? 'text-white/80' : 'text-white'}`}>{inq.name}</span>
                  {!inq.read && <span className="w-1.5 h-1.5 rounded-full bg-brand-accent shrink-0" />}
                  <span className="text-[10px] text-brand-muted font-mono ml-auto shrink-0">{formatDate(inq.date)}</span>
                </span>
                <span className="block text-[11px] text-brand-muted truncate mt-0.5">{inq.message}</span>
              </Link>
            ))}
        </div>

        <div className="p-5 bg-brand-secondary/40 border border-brand-border/80 rounded-2xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-brand-border/40">
            <h3 className="text-[10px] font-mono font-black text-white uppercase tracking-widest">Latest Orders</h3>
            <Link href="/admin/orders" className="text-[10px] font-mono font-bold text-brand-muted hover:text-brand-accent uppercase transition-colors">View all</Link>
          </div>
          {loading ? <p className="text-xs text-brand-muted font-mono py-4 text-center animate-pulse">Loading…</p>
            : recentOrders.length === 0 ? <p className="text-xs text-brand-muted font-mono py-4 text-center">No orders yet.</p>
            : recentOrders.map((o) => (
              <Link key={o.id} href="/admin/orders" className="flex items-center gap-2.5 py-1 group">
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-bold text-white truncate group-hover:text-brand-accent transition-colors">{o.athleteName}</span>
                  <span className="block text-[10px] text-brand-muted font-mono truncate">৳{(Number(o.totalPrice) || 0).toLocaleString()} · {formatDate(o.date)}</span>
                </span>
                <StatusPill status={o.status} styles={orderStatusStyle} />
              </Link>
            ))}
        </div>
      </section>

      {/* Quick links */}
      <section className="space-y-4">
        <h3 className="text-[10px] font-mono font-black text-white uppercase tracking-widest flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-accent shrink-0" /> Quick Links
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href + link.label}
                href={link.href}
                className="p-5 bg-brand-secondary/40 border border-brand-border/80 rounded-2xl hover:border-brand-accent/40 hover:shadow-[0_0_20px_rgba(204,255,0,0.03)] transition-all duration-300 group relative"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="p-2.5 bg-brand-accent/5 border border-brand-accent/20 text-brand-accent rounded-xl group-hover:scale-105 transition-transform duration-300">
                    <Icon className="w-5 h-5" />
                  </span>
                  {link.badge ? (
                    <span className="px-2 py-0.5 rounded-full bg-brand-accent text-black text-[9px] font-black uppercase tracking-wide shrink-0">{link.badge}</span>
                  ) : (
                    <ArrowUpRight className="w-4 h-4 text-brand-muted group-hover:text-brand-accent transition-colors shrink-0" />
                  )}
                </div>
                <div className="mt-3.5 text-sm font-display font-black text-white uppercase tracking-tight group-hover:text-brand-accent transition-colors">
                  {link.label}
                </div>
                <p className="text-[11px] text-brand-muted mt-1 truncate">{loading && link.badge ? '—' : link.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
