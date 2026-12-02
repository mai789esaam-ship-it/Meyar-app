"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import ProtectedVideo from "@/components/ProtectedVideo";
import { coverFor } from "@/lib/covers";

export default function Course() {
  const { id } = useParams<{ id: string }>();
  const [course, setCourse] = useState<any>(null);
  const [lectures, setLectures] = useState<any[]>([]);
  const [enrolled, setEnrolled] = useState(false);
  const [logged, setLogged] = useState(false);
  const [msg, setMsg] = useState("");
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [wm, setWm] = useState("");

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    setLogged(!!s.session);
    setWm(s.session?.user?.email ?? "");
    const { data: c } = await supabase.from("courses").select("*").eq("id", id).single();
    setCourse(c);
    if (s.session) {
      // filter by own id: admins can read every enrollment, so an unfiltered query returns many rows
      const { data: e } = await supabase.from("enrollments").select("id").eq("course_id", id).eq("student_id", s.session.user.id).limit(1).maybeSingle();
      setEnrolled(!!e);
    }
    // RLS returns lectures only for enrolled students
    const { data: l } = await supabase.from("lectures").select("*").eq("course_id", id).order("position");
    setLectures(l ?? []);
    // Private files: video_url holds the path inside the private "materials" bucket
    // (folder = course id). Public links (http...) are used as-is, e.g. the intro preview.
    const resolved: Record<string, string> = {};
    for (const lec of l ?? []) {
      if (!lec.video_url) continue;
      if (/^https?:\/\//.test(lec.video_url)) {
        resolved[lec.id] = lec.video_url;
      } else {
        const { data } = await supabase.storage.from("materials").createSignedUrl(lec.video_url, 1800);
        if (data?.signedUrl) resolved[lec.id] = data.signedUrl;
      }
    }
    setUrls(resolved);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function refreshUrl(path: string): Promise<string | null> {
    if (/^https?:\/\//.test(path)) return null;
    const { data } = await supabase.storage.from("materials").createSignedUrl(path, 1800);
    return data?.signedUrl ?? null;
  }

  async function enroll() {
    setMsg("");
    if (course.price_type === "free") {
      const { error } = await supabase.rpc("enroll_free", { cid: id });
      if (error) setMsg(error.message); else load();
    } else {
      const { error } = await supabase.rpc("create_order", { cid: id });
      setMsg(error ? error.message : "تم إنشاء طلب بحالة «معلّق». الدفع الإلكتروني لم يُفعَّل بعد، وسيُفتح الكورس بعد تأكيد الدفع.");
    }
  }

  if (!course) return <p>...</p>;
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{course.title_ar}</h1>
      <p>{course.description}</p>
      <p className="font-bold">{course.price_type === "free" ? "مجاني" : `${course.price_egp} جنيه`}</p>
      {!logged ? <Link href="/auth" className="btn inline-block">سجّل الدخول للالتحاق</Link>
        : enrolled ? <p className="text-green-800 font-bold">أنت ملتحق بهذا الكورس</p>
        : <button className="btn" onClick={enroll}>{course.price_type === "free" ? "التحق مجاناً" : "اطلب الكورس"}</button>}
      {msg && <p className="text-sm">{msg}</p>}
      {enrolled && (
        <ul className="space-y-2">
          {lectures.map((l) => (
            <li key={l.id} className="card">
              <b>{l.title}</b>
              <div className="flex gap-3 text-sm underline">
                {l.video_url && urls[l.id] && <ProtectedVideo src={urls[l.id]} label={wm} poster={coverFor(l.title ?? "")} onExpired={() => refreshUrl(l.video_url)} />}
                {l.zoom_url && <a href={l.zoom_url} target="_blank" rel="noreferrer">Zoom</a>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

