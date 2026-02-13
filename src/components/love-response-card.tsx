"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

type PhotoAspect = "SQUARE" | "PORTRAIT_4_5" | "PORTRAIT_2_3" | null;

function aspectClassFromValue(value: PhotoAspect) {
  if (value === "PORTRAIT_4_5") return "aspect-[4/5]";
  if (value === "PORTRAIT_2_3") return "aspect-[2/3]";
  return "aspect-square";
}

const floatingEmojis = [
  { emoji: "💘", x: "4%", delay: "0.6s", dur: "8.7s", size: "20px", drift: "14px", start: "88%" },
  { emoji: "🌹", x: "12%", delay: "1.7s", dur: "10.1s", size: "22px", drift: "18px", start: "70%" },
  { emoji: "❤️", x: "20%", delay: "0.4s", dur: "9.3s", size: "18px", drift: "11px", start: "105%" },
  { emoji: "💞", x: "28%", delay: "2.2s", dur: "10.9s", size: "20px", drift: "16px", start: "93%" },
  { emoji: "🌷", x: "36%", delay: "3.1s", dur: "11.4s", size: "22px", drift: "17px", start: "76%" },
  { emoji: "💕", x: "44%", delay: "1.2s", dur: "9.7s", size: "17px", drift: "12px", start: "109%" },
  { emoji: "🌸", x: "52%", delay: "4s", dur: "11.8s", size: "22px", drift: "20px", start: "83%" },
  { emoji: "💖", x: "60%", delay: "2.8s", dur: "9.9s", size: "19px", drift: "14px", start: "98%" },
  { emoji: "🌹", x: "68%", delay: "0.8s", dur: "10.5s", size: "21px", drift: "17px", start: "112%" },
  { emoji: "💘", x: "76%", delay: "1.9s", dur: "9.5s", size: "20px", drift: "13px", start: "86%" },
  { emoji: "❤️", x: "84%", delay: "3.4s", dur: "10.8s", size: "18px", drift: "12px", start: "74%" },
  { emoji: "🌷", x: "92%", delay: "2.5s", dur: "11.1s", size: "21px", drift: "16px", start: "104%" },
];

export function LoveResponseCard(props: {
  inviteId: string;
  senderName: string;
  recipientName: string;
  messageHtml: string | null;
  photoUrl: string | null;
  photoAspect: PhotoAspect;
  initiallyAccepted: boolean;
  initialResponderMessage: string | null;
}) {
  const [accepted, setAccepted] = useState(props.initiallyAccepted);
  const [responderMessage, setResponderMessage] = useState(props.initialResponderMessage ?? "");
  const [savedResponderMessage, setSavedResponderMessage] = useState(props.initialResponderMessage);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noPos, setNoPos] = useState({ x: 190, y: 6 });
  const [musicOn, setMusicOn] = useState(true);
  const [musicBlocked, setMusicBlocked] = useState(false);
  const buttonArenaRef = useRef<HTMLDivElement>(null);
  const noButtonRef = useRef<HTMLButtonElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicUrl = process.env.NEXT_PUBLIC_BG_MUSIC_URL || "/audio/love-theme.mp3";
  const soundCloudEmbedUrl = process.env.NEXT_PUBLIC_SOUNDCLOUD_EMBED_URL;
  const usingSoundCloudEmbed = Boolean(soundCloudEmbedUrl);

  useEffect(() => {
    if (usingSoundCloudEmbed) {
      return;
    }

    const audio = new Audio(musicUrl);
    audio.loop = true;
    audio.volume = 0.35;
    audioRef.current = audio;

    if (!musicOn) {
      return () => {
        audio.pause();
        audioRef.current = null;
      };
    }

    audio
      .play()
      .then(() => setMusicBlocked(false))
      .catch(() => setMusicBlocked(true));

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [musicOn, musicUrl, usingSoundCloudEmbed]);

  const toggleMusic = async () => {
    const audio = audioRef.current;
    if (!audio) {
      setMusicOn((prev) => !prev);
      return;
    }

    if (musicOn) {
      audio.pause();
      setMusicOn(false);
      return;
    }

    try {
      await audio.play();
      setMusicBlocked(false);
      setMusicOn(true);
    } catch {
      setMusicBlocked(true);
    }
  };

  const moveNoButton = () => {
    const arena = buttonArenaRef.current;
    const noButton = noButtonRef.current;
    if (!arena || !noButton) {
      return;
    }

    const arenaRect = arena.getBoundingClientRect();
    const buttonRect = noButton.getBoundingClientRect();
    const maxX = Math.max(arenaRect.width - buttonRect.width, 0);
    const maxY = Math.max(arenaRect.height - buttonRect.height, 0);
    const minY = Math.min(8, maxY);

    setNoPos({
      x: Math.floor(Math.random() * (maxX + 1)),
      y: minY + Math.floor(Math.random() * Math.max(maxY - minY + 1, 1)),
    });
  };

  const submitYes = async () => {
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/valentine/${props.inviteId}/respond`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          responderMessage: responderMessage.trim().length ? responderMessage.trim() : null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to submit response.");
      }

      setAccepted(true);
      setSavedResponderMessage(data.responderMessage ?? null);
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Unable to submit response.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center px-4 py-10 heart-grid">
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

      <section className="glass-card relative z-10 w-full max-w-2xl rounded-3xl p-4 sm:p-5 md:p-8">
        {!usingSoundCloudEmbed ? (
          <button
            type="button"
            onClick={() => void toggleMusic()}
            className="absolute right-4 top-4 rounded-lg border border-rose-300 bg-white/90 px-3 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            {musicOn ? "Music: On" : "Music: Off"}
          </button>
        ) : null}

        <p className="text-center text-xs font-black tracking-[0.26em] text-rose-700">YOU RECEIVED A LOVE LINK</p>
        <h1 className="mt-3 text-center text-4xl font-bold leading-tight text-rose-900 md:text-5xl">
          Will you be my Valentine{props.recipientName ? `, ${props.recipientName}` : ""}?
        </h1>
        <p className="mt-3 text-center text-base font-semibold text-rose-800">From {props.senderName} 💌</p>

        {props.photoUrl ? (
          <div
            className={`mx-auto mt-6 w-full max-w-sm overflow-hidden rounded-3xl border border-rose-200 ${aspectClassFromValue(props.photoAspect)}`}
          >
            <img src={props.photoUrl} alt="Valentine" className="h-full w-full object-cover" />
          </div>
        ) : null}

        {props.messageHtml ? (
          <section className="mt-5 rounded-2xl border border-rose-200 bg-white/90 p-4">
            <article
              className="prose prose-rose max-w-none text-rose-950"
              dangerouslySetInnerHTML={{ __html: props.messageHtml }}
            />
            <p className="mt-4 text-right text-sm font-semibold italic text-rose-700">- {props.senderName}</p>
          </section>
        ) : null}

        {accepted ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
            <div className="celebrate-burst">
              <span style={{ "--i": 0, "--tx": "-120px", "--ty": "-82px" } as CSSProperties}>💖</span>
              <span style={{ "--i": 1, "--tx": "-74px", "--ty": "-98px" } as CSSProperties}>🎉</span>
              <span style={{ "--i": 2, "--tx": "-26px", "--ty": "-110px" } as CSSProperties}>💘</span>
              <span style={{ "--i": 3, "--tx": "26px", "--ty": "-112px" } as CSSProperties}>🌹</span>
              <span style={{ "--i": 4, "--tx": "76px", "--ty": "-96px" } as CSSProperties}>✨</span>
              <span style={{ "--i": 5, "--tx": "120px", "--ty": "-80px" } as CSSProperties}>❤️</span>
            </div>
            <p className="text-2xl font-black text-emerald-700">Happy Valentines! 💘🌹❤️</p>
            {savedResponderMessage ? (
              <p className="mx-auto mt-3 max-w-md rounded-lg bg-white/80 px-3 py-2 text-sm text-emerald-800">
                Your reply: {savedResponderMessage}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mt-6">
            <label className="mb-3 block text-sm font-semibold text-rose-800">
              Optional message back
              <textarea
                value={responderMessage}
                onChange={(event) => setResponderMessage(event.target.value.slice(0, 300))}
                rows={3}
                maxLength={300}
                className="mt-2 w-full rounded-xl border border-rose-200 bg-white/90 px-3 py-2 text-sm text-rose-900 outline-none ring-rose-400 transition focus:ring-2"
                placeholder="Aww yes! I'd love to 💖"
              />
              <span className="mt-1 block text-right text-xs text-rose-700">{responderMessage.length}/300</span>
            </label>

            <div ref={buttonArenaRef} className="relative mx-auto h-40 w-full max-w-md sm:h-36">
              <button
                type="button"
                onClick={submitYes}
                disabled={submitting}
                className="absolute left-0 top-0 rounded-xl bg-rose-700 px-6 py-3 text-base font-black text-white shadow-lg shadow-rose-800/30 transition hover:-translate-y-0.5 hover:bg-rose-800 sm:px-8 sm:text-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Sending..." : "YES 💖"}
              </button>

              <button
                ref={noButtonRef}
                type="button"
                onMouseEnter={moveNoButton}
                onFocus={moveNoButton}
                onClick={(event) => {
                  event.preventDefault();
                  moveNoButton();
                }}
                className="absolute rounded-xl border-2 border-rose-300 bg-white/90 px-6 py-3 text-base font-black text-rose-700 transition-all duration-300 ease-out sm:px-8 sm:text-lg"
                style={{
                  left: `${noPos.x}px`,
                  top: `${noPos.y}px`,
                }}
                aria-label="No button moves away"
              >
                NO 😅
              </button>
            </div>
          </div>
        )}

        {error ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>
        ) : null}

        {musicBlocked && !usingSoundCloudEmbed ? (
          <p className="mt-2 text-center text-xs font-semibold text-rose-700">
            Tap the music toggle once to enable playback on this browser.
          </p>
        ) : null}
      </section>

      {usingSoundCloudEmbed ? (
        <div className="pointer-events-auto z-20 mt-4 w-full max-w-[340px] overflow-hidden rounded-xl border border-rose-200 bg-white/90 shadow-xl md:fixed md:bottom-4 md:right-4 md:mt-0 md:max-w-[340px]">
          <iframe
            title="Valentine music player"
            width="100%"
            height="110"
            scrolling="no"
            frameBorder="no"
            allow="autoplay"
            src={soundCloudEmbedUrl}
          />
        </div>
      ) : null}
    </main>
  );
}
