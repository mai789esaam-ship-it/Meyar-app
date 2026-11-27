"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Student = { id: string; full_name: string | null; phone: string | null; role: string; is_disabled: boolean; created_at: string; email: string | null; last_sign_in_at: string | null };
type Course = { id: string; title_ar: string; is_published: boolean; price_type: string };
type Enroll = { id: string; student_id: string; status: string; starts_at: string | null; ends_at: string | null; courses: { title_ar: string } | null };
type Expected = { id: string; full_name: string; created_at: string };

function dstr(d: Date) { return d.toISOString().slice(0, 10); }
function addMonths(d: Date, m: number) { const x = new Date(d); const day = x.getDate(); x.setMonth(x.getMonth() + m); if (x.getDate() !== day) x.setDate(0); return x; }
function fmt(t: string | null) { return t ? new Date(t).toLocaleDateString("ar-EG") + " " + new Date(t).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) : "—"; }

export default function Admin() {
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolls, setEnrolls] = useState<Enroll[]>([]);
  const [expected, setExpected] = useState<Expected[]>([]);
  const [newName, setNewName] = useState("");
  const [gStudent, setGStudent] = useState("");
  const [gCourse, setGCourse] = useState("");
  const [gStart, setGStart] = useState(dstr(new Date()));
  const [gEnd, setGEnd] = useState(dstr(addMonths(new Date(), 4)));
  const [msg, setMsg] = useState("");

  async function load() {
    const { data: st } = await supabase.rpc("admin_list_students");
    setStudents((st as Student[]) ?? []);
    const { data: cs } = await supabase.from("courses").select("id,title_ar,is_published,price_type").order("created_at");
    setCourses((cs as Course[]) ?? []);
    const { data: en } = await supabase.from("enrollments").select("id,student_id,status,starts_at,ends_at,courses(title_ar)").order("created_at", { ascending: false });
    setEnrolls((en as any) ?? []);
    const { data: ex } = await supabase.from("expected_students").select("id,full_name,created_at").order("created_at");
    setExpected((ex as Expected[]) ?? []);
  }

  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) { setReady(true); return; }
      const { data: p } = await supabase.from("profiles").select("role").eq("id", s.session.user.id).single();
      if (p?.role === "admin") { setIsAdmin(true); await load(); }
      setReady(true);
    })();
  }, []);

  const registeredNames = useMemo(() => new Set(students.map((s) => (s.full_name ?? "").trim())), [students]);
  const nameOf = (id: string) => students.find((s) => s.id === id)?.full_name ?? id.slice(0, 8);

  async function toggleStudent(s: Student) {
    await supabase.from("profiles").update({ is_disabled: !s.is_disabled }).eq("id", s.id);
    await load();
  }
  async function toggleCourse(c: Course) {
    await supabase.from("courses").update({ is_published: !c.is_published }).eq("id", c.id);
    await load();
  }
  async function addExpected() {
    if (!newName.trim()) return;
    await supabase.from("expected_students").insert({ full_name: newName.trim() });
    setNewName(""); await load();
  }
  async function delExpected(id: string) {
    await supabase.from("expected_students").delete().eq("id", id);
    await load();
  }
  async function grant() {
    if (!gStudent || !gCourse) { setMsg("اختار الطالب والكورس الأول"); return; }
    const { error } = await supabase.from("enrollments").upsert(
      { student_id: gStudent, course_id: gCourse, status: "active", starts_at: new Date(gStart).toISOString(), ends_at: new Date(gEnd).toISOString() },
      { onConflict: "student_id,course_id" }
    );
    setMsg(error ? "حصل خطأ: " + error.message : "اتفعل الاشتراك ✅");
    await load();
  }
  async function revoke(id: string) {
    await supabase.from("enrollments").update({ status: "cancelled" }).eq("id", id);
    await load();
  }

  if (!ready) return <p>...</p>;
  if (!isAdmin) return <p className="py-16 text-center">هذه الصفحة مخصصة لإدارة المنصة فقط.</p>;

  const now = Date.now();
  return (
    <div className="space-y-10 py-6">
      <h1 className="text-2xl font-extrabold text-gold">لوحة الإدارة</h1>

      <section>
        <h2 className="font-bold mb-2">الطلاب المسجلون ({students.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm bg-white rounded border">
            <thead><tr className="border-b text-right">
              <th className="p-2">الاسم</th><th className="p-2">الإيميل</th><th className="p-2">آخر دخول</th><th className="p-2">الحالة</th>
            </tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b">
                  <td className="p-2">{s.full_name || "—"}</td>
                  <td className="p-2" dir="ltr">{s.email ?? "—"}</td>
                  <td className="p-2">{fmt(s.last_sign_in_at)}</td>
                  <td className="p-2">
                    <button className="btn" onClick={() => toggleStudent(s)}>{s.is_disabled ? "موقوف — إعادة تفعيل" : "مفعّل — إيقاف"}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-bold mb-2">الطلاب المتوقعون</h2>
        <div className="flex gap-2 mb-3">
          <input className="border rounded p-2 flex-1" placeholder="اسم الطالب" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button className="btn" onClick={addExpected}>إضافة</button>
        </div>
        <ul className="space-y-1">
          {expected.map((e) => {
            const reg = registeredNames.has(e.full_name.trim());
            return (
              <li key={e.id} className="bg-white rounded border p-2 flex items-center gap-3">
                <span className="flex-1">{e.full_name}</span>
                <span className={reg ? "text-green-700" : "text-red-700"}>{reg ? "سجّل ✅" : "لم يسجّل بعد ❌"}</span>
                <button className="text-red-700 underline" onClick={() => delExpected(e.id)}>حذف</button>
              </li>
            );
          })}
          {expected.length === 0 && <p>لا يوجد طلاب متوقعون بعد.</p>}
        </ul>
      </section>

      <section>
        <h2 className="font-bold mb-2">الاشتراكات</h2>
        <div className="bg-white rounded border p-3 grid sm:grid-cols-2 gap-2 mb-3">
          <select className="border rounded p-2" value={gStudent} onChange={(e) => setGStudent(e.target.value)}>
            <option value="">اختار الطالب</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name || s.email}</option>)}
          </select>
          <select className="border rounded p-2" value={gCourse} onChange={(e) => setGCourse(e.target.value)}>
            <option value="">اختار الكورس</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title_ar}</option>)}
          </select>
          <label className="text-sm">من: <input type="date" className="border rounded p-2" value={gStart} onChange={(e) => setGStart(e.target.value)} /></label>
          <label className="text-sm">إلى: <input type="date" className="border rounded p-2" value={gEnd} onChange={(e) => setGEnd(e.target.value)} /></label>
          <button className="btn sm:col-span-2" onClick={grant}>تفعيل اشتراك ٤ شهور</button>
          {msg && <p className="sm:col-span-2 text-sm">{msg}</p>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm bg-white rounded border">
            <thead><tr className="border-b text-right">
              <th className="p-2">الطالب</th><th className="p-2">الكورس</th><th className="p-2">من</th><th className="p-2">إلى</th><th className="p-2">الحالة</th><th className="p-2"></th>
            </tr></thead>
            <tbody>
              {enrolls.map((e) => {
                const expired = e.ends_at ? new Date(e.ends_at).getTime() < now : false;
                const active = e.status === "active" && !expired;
                return (
                  <tr key={e.id} className="border-b">
                    <td className="p-2">{nameOf(e.student_id)}</td>
                    <td className="p-2">{e.courses?.title_ar ?? "—"}</td>
                    <td className="p-2">{e.starts_at ? fmt(e.starts_at) : "—"}</td>
                    <td className="p-2">{e.ends_at ? fmt(e.ends_at) : "—"}</td>
                    <td className="p-2">{active ? "ساري ✅" : expired ? "منتهي ⌛" : "ملغي"}</td>
                    <td className="p-2">{e.status !== "cancelled" && <button className="text-red-700 underline" onClick={() => revoke(e.id)}>إلغاء</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {enrolls.length === 0 && <p className="mt-2">لا توجد اشتراكات بعد.</p>}
        </div>
      </section>

      <section>
        <h2 className="font-bold mb-2">الكورسات</h2>
        <ul className="space-y-1">
          {courses.map((c) => (
            <li key={c.id} className="bg-white rounded border p-2 flex items-center gap-3">
              <span className="flex-1">{c.title_ar}</span>
              <span>{c.price_type === "free" ? "مجاني" : "مدفوع"}</span>
              <button className="btn" onClick={() => toggleCourse(c)}>{c.is_published ? "ظاهر — إخفاء" : "مخفي — إظهار"}</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
