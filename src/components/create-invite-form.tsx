"use client";

import { type CSSProperties, FormEvent, useMemo, useRef, useState } from "react";

type PhotoAspect = "SQUARE" | "PORTRAIT_4_5" | "PORTRAIT_2_3";

const aspectOptions: { label: string; value: PhotoAspect; className: string }[] = [
  { label: "1:1", value: "SQUARE", className: "aspect-square" },
  { label: "4:5", value: "PORTRAIT_4_5", className: "aspect-[4/5]" },
  { label: "2:3", value: "PORTRAIT_2_3", className: "aspect-[2/3]" },
];

const maxFileSize = 5 * 1024 * 1024;
const floatingEmojis = [
  { emoji: "💘", x: "6%", delay: "0s", dur: "8.8s", size: "20px", drift: "14px", start: "90%" },
  { emoji: "🌹", x: "14%", delay: "1.2s", dur: "10.6s", size: "22px", drift: "18px", start: "75%" },
  { emoji: "❤️", x: "23%", delay: "2.1s", dur: "9.8s", size: "18px", drift: "12px", start: "108%" },
  { emoji: "💞", x: "32%", delay: "0.8s", dur: "11.2s", size: "21px", drift: "16px", start: "84%" },
  { emoji: "🌷", x: "41%", delay: "3.3s", dur: "10s", size: "20px", drift: "12px", start: "95%" },
  { emoji: "💕", x: "50%", delay: "2.7s", dur: "9.2s", size: "17px", drift: "10px", start: "102%" },
  { emoji: "🌸", x: "59%", delay: "4.1s", dur: "11.5s", size: "22px", drift: "20px", start: "78%" },
  { emoji: "💖", x: "68%", delay: "1.8s", dur: "9.9s", size: "19px", drift: "14px", start: "112%" },
  { emoji: "🌹", x: "77%", delay: "0.4s", dur: "10.7s", size: "21px", drift: "16px", start: "86%" },
  { emoji: "💘", x: "86%", delay: "2.9s", dur: "9.4s", size: "20px", drift: "13px", start: "96%" },
  { emoji: "❤️", x: "94%", delay: "1.1s", dur: "10.2s", size: "18px", drift: "11px", start: "80%" },
  { emoji: "🌷", x: "10%", delay: "4.8s", dur: "11.6s", size: "21px", drift: "18px", start: "64%" },
];

function aspectClassFromValue(value: PhotoAspect) {
  return aspectOptions.find((option) => option.value === value)?.className ?? "aspect-square";
}

export function CreateInviteForm() {
  const [senderName, setSenderName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoAspect, setPhotoAspect] = useState<PhotoAspect>("SQUARE");
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const [plainTextLength, setPlainTextLength] = useState(0);

  const canSubmit = useMemo(() => {
    return (
      !isUploading &&
      !isSubmitting &&
      senderName.trim().length >= 2 &&
      recipientName.trim().length >= 2 &&
      senderEmail.trim().length > 5
    );
  }, [isUploading, isSubmitting, recipientName, senderName, senderEmail]);

  const updateMessageLength = () => {
    const text = editorRef.current?.innerText ?? "";
    setPlainTextLength(text.trim().length);
  };

  const runEditorCommand = (command: "bold" | "italic" | "underline") => {
    document.execCommand(command);
    editorRef.current?.focus();
    updateMessageLength();
  };

  const handleUpload = async (file: File) => {
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Only JPG and PNG files are supported.");
      return;
    }

    if (file.size > maxFileSize) {
      setError("Image must be 5MB or smaller.");
      return;
    }

    setError(null);
    setIsUploading(true);

    try {
      const signResponse = await fetch("/api/upload-signature", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mimeType: file.type,
          sizeInBytes: file.size,
        }),
      });

      const signData = await signResponse.json();

      if (!signResponse.ok) {
        throw new Error(signData.error ?? "Unable to request upload signature.");
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", signData.apiKey);
      formData.append("timestamp", String(signData.timestamp));
      formData.append("signature", signData.signature);
      formData.append("folder", signData.folder);

      const uploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${signData.cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadData = await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(uploadData.error?.message ?? "Upload failed.");
      }

      setPhotoUrl(uploadData.secure_url as string);
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Upload failed.";
      setError(message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const messageHtml = editorRef.current?.innerHTML?.trim() || null;

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/valentine/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          senderName,
          recipientName,
          senderEmail,
          messageHtml,
          photoUrl,
          photoAspect,
          honeypot: "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to create invite.");
      }

      setCreatedLink(data.url);
      setExpiresAt(data.expiresAt);
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Failed to create invite.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-10 heart-grid">
      <div className="floating-hearts">
        {floatingEmojis.map((item, index) => (
          <span
            key={`${item.emoji}-${index}`}
            className="emoji"
            style={
              {
                "--x": item.x,
                "--delay": item.delay,
                "--dur": item.dur,
                "--size": item.size,
                "--drift": item.drift,
                "--start": item.start,
              } as CSSProperties
            }
          >
            {item.emoji}
          </span>
        ))}
      </div>

      <main className="glass-card relative z-10 w-full max-w-3xl rounded-3xl p-4 sm:p-6 md:p-10">
        <p className="text-center text-sm font-bold uppercase tracking-[0.3em] text-rose-700">Valentine Link</p>
        <h1 className="mt-3 text-center text-3xl font-bold leading-tight text-rose-900 sm:text-4xl md:text-5xl">
          Create a love link in 30 seconds
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-rose-800 md:text-base">
          Add both names, your email, optional photo, and an optional rich message. Your link expires in 7 days.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-bold text-rose-900">
              Your name
              <input
                required
                maxLength={80}
                value={senderName}
                onChange={(event) => setSenderName(event.target.value)}
                className="rounded-xl border border-rose-200 bg-white/80 px-4 py-3 font-semibold outline-none ring-rose-500 transition focus:ring-2"
                placeholder="e.g. Alex"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-bold text-rose-900">
              Recipient name
              <input
                required
                maxLength={80}
                value={recipientName}
                onChange={(event) => setRecipientName(event.target.value)}
                className="rounded-xl border border-rose-200 bg-white/80 px-4 py-3 font-semibold outline-none ring-rose-500 transition focus:ring-2"
                placeholder="e.g. Sarah"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-bold text-rose-900">
              Your email (for result notification)
              <input
                required
                type="email"
                maxLength={320}
                value={senderEmail}
                onChange={(event) => setSenderEmail(event.target.value)}
                className="rounded-xl border border-rose-200 bg-white/80 px-4 py-3 font-semibold outline-none ring-rose-500 transition focus:ring-2"
                placeholder="you@example.com"
              />
            </label>
          </div>

          <section className="rounded-2xl border border-rose-200/80 bg-white/80 p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold text-rose-900">Optional message (rich text + emojis)</p>
              <p className="text-xs font-semibold text-rose-700">{plainTextLength}/1000</p>
            </div>

            <div className="mb-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => runEditorCommand("bold")}
                className="rounded-md border border-rose-300 px-3 py-1 text-sm font-black text-rose-800 hover:bg-rose-100"
              >
                B
              </button>
              <button
                type="button"
                onClick={() => runEditorCommand("italic")}
                className="rounded-md border border-rose-300 px-3 py-1 text-sm font-black italic text-rose-800 hover:bg-rose-100"
              >
                I
              </button>
              <button
                type="button"
                onClick={() => runEditorCommand("underline")}
                className="rounded-md border border-rose-300 px-3 py-1 text-sm font-black underline text-rose-800 hover:bg-rose-100"
              >
                U
              </button>
            </div>

            <div
              ref={editorRef}
              contentEditable
              onInput={updateMessageLength}
              className="min-h-28 rounded-xl border border-rose-200 bg-white p-3 text-sm text-rose-950 outline-none ring-rose-400 transition focus:ring-2"
              data-placeholder="Type your sweet message here..."
              suppressContentEditableWarning
            />
          </section>

          <section className="space-y-3 rounded-2xl border border-rose-200/80 bg-white/80 p-3 sm:p-4">
            <p className="text-sm font-bold text-rose-900">Optional photo upload (JPG/PNG, max 5MB)</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm font-semibold text-rose-900">
                Photo
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      void handleUpload(file);
                    }
                  }}
                  className="rounded-xl border border-rose-200 bg-white px-3 py-2"
                />
              </label>

              <label className="flex flex-col gap-2 text-sm font-semibold text-rose-900">
                Crop display ratio
                <select
                  value={photoAspect}
                  onChange={(event) => setPhotoAspect(event.target.value as PhotoAspect)}
                  className="rounded-xl border border-rose-200 bg-white px-3 py-2"
                >
                  {aspectOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {isUploading ? <p className="text-sm font-semibold text-rose-700">Uploading image...</p> : null}

            {photoUrl ? (
              <div
                className={`overflow-hidden rounded-2xl border border-rose-200 ${aspectClassFromValue(photoAspect)} w-full max-w-xs`}
              >
                <img src={photoUrl} alt="Uploaded preview" className="h-full w-full object-cover" />
              </div>
            ) : null}
          </section>

          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full rounded-2xl bg-rose-700 px-6 py-4 text-lg font-black text-white shadow-lg shadow-rose-700/30 transition hover:-translate-y-0.5 hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Creating your link..." : "Generate My Valentine Link"}
          </button>
        </form>

        {createdLink ? (
          <section className="mt-6 rounded-2xl border border-rose-300 bg-rose-50 p-4">
            <p className="text-sm font-bold text-rose-800">Your link is ready:</p>
            <a href={createdLink} className="mt-1 block break-all text-sm font-bold text-rose-900 underline sm:text-base">
              {createdLink}
            </a>
            {expiresAt ? (
              <p className="mt-2 text-xs font-semibold text-rose-700">
                Expires on {new Date(expiresAt).toLocaleString()}.
              </p>
            ) : null}
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(createdLink);
              }}
              className="mt-3 rounded-xl bg-rose-700 px-4 py-2 text-sm font-black text-white hover:bg-rose-800"
            >
              Copy Link
            </button>
          </section>
        ) : null}
      </main>
    </div>
  );
}
