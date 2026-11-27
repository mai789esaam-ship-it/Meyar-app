import Link from "next/link";

export default function Home() {
  return (
    <section className="text-center py-16">
      <img src="/logo.png" alt="مِعيار MEYAR" className="h-24 w-auto mx-auto mb-6" />
      <h1 className="text-4xl font-extrabold text-gold mb-3">مِعيار... طريقك نحو التميز القانوني</h1>
      <p className="mb-6">منصة تعليمية قانونية تجمع بين الدراسة الأكاديمية والتأهيل المهني.</p>
      <Link href="/subjects" className="btn">ابدأ التعلم</Link>
    </section>
  );
}
