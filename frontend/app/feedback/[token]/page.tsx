"use client";
import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { Star } from "lucide-react";

export default function FeedbackPage() {
  const { token } = useParams<{ token: string }>();
  const [invite, setInvite] = useState<{ clientName: string; clientEmail: string } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [quote, setQuote] = useState("");
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/v1/testimonial-invite/${token}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Invalid link");
        setInvite(data);
        setName(data.clientName || "");
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert("Image must be under 5 MB"); return; }
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("name", name);
      form.append("role", role);
      form.append("company", company);
      form.append("quote", quote);
      form.append("rating", String(rating));
      if (image) form.append("image", image);
      const res = await fetch(`/api/v1/testimonial-invite/${token}/submit`, { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Something went wrong");
      setDone(true);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-red-500/10 flex items-center justify-center">
          <span className="text-red-400 text-2xl">!</span>
        </div>
        <h1 className="text-xl font-semibold text-white mb-2">Link unavailable</h1>
        <p className="text-gray-400">{error}</p>
      </div>
    </div>
  );

  if (done) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center">
          <span className="text-green-400 text-3xl">✓</span>
        </div>
        <h1 className="text-xl font-semibold text-white mb-2">Thank you!</h1>
        <p className="text-gray-400">Your feedback has been submitted. We appreciate you taking the time to share your experience.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">Share your feedback</h1>
          <p className="text-gray-400">
            Hi {invite?.clientName || "there"}, we&apos;d love to hear about your experience working with S3O Labs.
          </p>
        </div>
        <form onSubmit={submit} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col items-center gap-3 mb-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative h-20 w-20 rounded-full bg-gray-800 border-2 border-dashed border-gray-600 hover:border-indigo-500 transition-colors overflow-hidden group"
            >
              {preview ? (
                <img src={preview} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-gray-500 group-hover:text-indigo-400 text-xs">Photo</span>
              )}
            </button>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleImage} />
            <span className="text-xs text-gray-500">Upload your profile photo (optional)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Full name *</label>
              <input
                type="text" required maxLength={200} value={name} onChange={e => setName(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Job title</label>
              <input
                type="text" maxLength={200} value={role} onChange={e => setRole(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                placeholder="e.g. Product Manager"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Company</label>
            <input
              type="text" maxLength={200} value={company} onChange={e => setCompany(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Your rating</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(i => (
                <button
                  key={i} type="button"
                  onClick={() => setRating(i)}
                  onMouseEnter={() => setHoverRating(i)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-0.5"
                >
                  <Star
                    size={28}
                    className={`transition-colors ${i <= (hoverRating || rating) ? "text-amber-400" : "text-gray-600"}`}
                    fill={i <= (hoverRating || rating) ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Your feedback *</label>
            <textarea
              required maxLength={2000} rows={5} value={quote} onChange={e => setQuote(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none"
              placeholder="What was your experience working with us?"
            />
            <span className="text-xs text-gray-500 mt-1 block text-right">{quote.length}/2000</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white font-medium py-3 rounded-lg transition-colors"
          >
            {submitting ? "Submitting…" : "Submit feedback"}
          </button>
          <p className="text-xs text-gray-500 text-center">Your feedback may be featured on our website with your permission.</p>
        </form>
      </div>
    </div>
  );
}
