"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Uni = { id: string; name_ar: string };
type Fac = { id: string; name_ar: string; university_id: string };
type Named = { id: string; name_ar: string };
type SubjectRow = { id: string; name_ar: string; courses: { description: string | null; is_published: boolean }[] | null };

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10 text-gold">
      {children}
    </svg>
  );
}
const ScalesIcon = () => (
  <Icon>
    <path d="M12 4v16" /><path d="M8 20h8" /><path d="M4 7h16" />
    <path d="M7 7l-2.5 5a2.9 2.9 0 0 0 5 0L7 7z" /><path d="M17 7l-2.5 5a2.9 2.9 0 0 0 5 0L17 7z" />
  </Icon>
);
const HouseIcon = () => (
  <Icon>
    <path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" />
  </Icon>
);
const LandmarkIcon = () => (
  <Icon>
    <path d="M3 21h18" /><path d="M5 21v-9" /><path d="M9.5 21v-9" /><path d="M14.5 21v-9" /><path d="M19 21v-9" />
    <path d="M3 12h18" /><path d="M12 3l9 6H3l9-6z" />
  </Icon>
);
const GlobeIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17" /><path d="M12 3.5c2.6 2.3 4 5.2 4 8.5s-1.4 6.2-4 8.5c-2.6-2.3-4-5.2-4-8.5s1.4-6.2 4-8.5z" />
  </Icon>
);
const GavelIcon = () => (
  <Icon>
    <path d="M13 6l5 5" /><path d="M11 8l5-5 3 3-5 5-3-3z" />
    <path d="M12.5 11.5L5 19" /><path d="M3 21h9" />
  </Icon>
);
const ReceiptIcon = () => (
  <Icon>
    <path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" />
    <path d="M9 8l6 6" /><path d="M9.5 8.5h.01" /><path d="M14.5 13.5h.01" />
  </Icon>
);
const TranslateIcon = () => (
  <Icon>
    <path d="M4 6h8" /><path d="M8 4v2c0 3.5-2 6.5-4.5 8" /><path d="M5 10c1.5 2 3.5 3.5 6 4" />
    <path d="M12.5 20l3.5-8 3.5 8" /><path d="M13.8 17h4.4" />
  </Icon>
);
const BookIcon = () => (
  <Icon>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5a2.5 2.5 0 0 0-2.5 2.5v-15z" />
    <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20" />
  </Icon>
);

function subjectIcon(name: string) {
  if (name.includes("مدخل")) return <ScalesIcon />;
  if (name.includes("ملكية") || name.includes("عقار") || name.includes("تأمين")) return <HouseIcon />;
  if (name.includes("مدني") || name.includes("دستوري") || name.includes("مرافعات")) return <LandmarkIcon />;
  if (name.includes("دولي")) return <GlobeIcon />;
  if (name.includes("جنائي") || name.includes("جنائية") || name.includes("إجرام") || name.includes("عقاب")) return <GavelIcon />;
  if (name.includes("ضريب")) return <ReceiptIcon />;
  if (name.includes("لغة") || name.includes("أجنبية")) return <TranslateIcon />;
  return <BookIcon />;
}

function lectureLabel(n: number) {
  if (n === 1) return "محاضرة واحدة";
  if (n === 2) return "محاضرتان";
  if (n <= 10) return `${n} محاضرات`;
  return `${n} محاضرة`;
}

export default function Subjects() {
  const [unis, setUnis] = useState<Uni[]>([]);
  const [facs, setFacs] = useState<Fac[]>([]);
  const [yrs, setYrs] = useState<Named[]>([]);
  const [sem, setSem] = useState<Named[]>([]);
  const [u, setU] = useState(""); const [f, setF] = useState(""); const [y, setY] = useState(""); const [s, setS] = useState("");
  const [rows, setRows] = useState<SubjectRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const [a, b, c, d, lc] = await Promise.all([
        supabase.from("universities").select("id,name_ar").order("name_ar"),
        supabase.from("faculties").select("id,name_ar,university_id"),
        supabase.from("academic_years").select("id,name_ar").order("year_no"),
        supabase.from("semesters").select("id,name_ar").order("semester_no"),
        supabase.rpc("public_lecture_counts"),
      ]);
      if (a.error) { setErr(a.error.message); return; }
      setUnis(a.data ?? []); setFacs(b.data ?? []); setYrs(c.data ?? []); setSem(d.data ?? []);
      const map: Record<string, number> = {};
      for (const r of (lc.data as { subject_id: string; n: number }[] | null) ?? []) map[r.subject_id] = Number(r.n);
      setCounts(map);
    })();
  }, []);

  const facOptions = useMemo(() => facs.filter((x) => !u || x.university_id === u), [facs, u]);

  useEffect(() => {
    if (!f || !y || !s) { setRows([]); return; }
    supabase.from("subjects").select("id,name_ar,courses(description,is_published)")
      .eq("faculty_id", f).eq("academic_year_id", y).eq("semester_id", s).order("name_ar")
      .then(({ data, error }) => { if (error) setErr(error.message); setRows((data as SubjectRow[] | null) ?? []); });
  }, [f, y, s]);

  const yearName = yrs.find((x) => x.id === y)?.name_ar;

  function descOf(r: SubjectRow) {
    const d = (r.courses ?? []).filter((c) => c.is_published && c.description)[0]?.description;
    return d && d.trim() ? d : "المحاضرات والملخصات";
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-3">المواد الجامعية</h1>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        <select className="inp" value={u} onChange={(e) => { setU(e.target.value); setF(""); }}>
          <option value="">الجامعة</option>
          {unis.map((x) => <option key={x.id} value={x.id}>{x.name_ar}</option>)}
        </select>
        <select className="inp" value={f} onChange={(e) => setF(e.target.value)}>
          <option value="">الكلية</option>
          {facOptions.map((x) => <option key={x.id} value={x.id}>{x.name_ar}</option>)}
        </select>
        <select className="inp" value={y} onChange={(e) => setY(e.target.value)}>
          <option value="">الفرقة</option>
          {yrs.map((x) => <option key={x.id} value={x.id}>{x.name_ar}</option>)}
        </select>
        <select className="inp" value={s} onChange={(e) => setS(e.target.value)}>
          <option value="">الفصل</option>
          {sem.map((x) => <option key={x.id} value={x.id}>{x.name_ar}</option>)}
        </select>
      </div>
      {err && <p className="text-red-700">{err}</p>}
      {f && y && s && (
        <>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold">المواد الدراسية</h2>
            {yearName && <span className="bg-emerald-100 text-emerald-800 text-sm font-bold rounded-full px-3 py-1">{yearName}</span>}
          </div>
          {rows.length === 0 && <p>لا توجد مواد مضافة بعد. تضيفها من لوحة الإدارة.</p>}
          <div className="grid grid-cols-2 gap-3">
            {rows.map((r) => (
              <Link key={r.id} href={`/subjects/${r.id}`}
                className="bg-white border border-gold/30 rounded-2xl p-4 flex flex-col items-center text-center gap-2 shadow-sm hover:shadow-md transition">
                {subjectIcon(r.name_ar)}
                <b className="text-navy leading-snug">{r.name_ar}</b>
                <span className="text-xs text-navy/50">{descOf(r)}</span>
                {(counts[r.id] ?? 0) > 0 && <span className="text-xs text-gold font-bold">{lectureLabel(counts[r.id])}</span>}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
