"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

type Props = {
  title: string;
  /** When and where to use this link, in plain words. */
  description: string;
  url: string | null;
  /** Shown instead of the QR when the link can't be built. */
  missingMessage?: string;
  /** Downloaded file name, without extension. */
  fileName: string;
  /** Printed under the QR in the PNG, e.g. the event name. */
  eventName: string;
};

const QR_OPTIONS = { errorCorrectionLevel: "M" as const, margin: 1, color: { dark: "#1c1f1d", light: "#ffffff" } };

/** A poster-ready PNG: the QR plus what it's for and the event name underneath. */
async function makePng(url: string, title: string, eventName: string): Promise<Blob> {
  const W = 1200;
  const QR = 1000;
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, url, { ...QR_OPTIONS, width: QR });

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = 1400;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(qrCanvas, (W - QR) / 2, 60, QR, QR);

  ctx.textAlign = "center";
  ctx.fillStyle = "#1b5a3d";
  ctx.font = "600 64px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(title, W / 2, 1160);
  ctx.fillStyle = "#1c1f1d";
  ctx.font = "400 44px system-ui, -apple-system, Segoe UI, sans-serif";
  let name = eventName;
  while (ctx.measureText(name).width > W - 120 && name.length > 4) name = `${name.slice(0, -2)}…`;
  ctx.fillText(name, W / 2, 1240);
  ctx.fillStyle = "#78716c";
  ctx.font = "400 32px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Muslim Society, HKUSTSU", W / 2, 1320);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG failed"))), "image/png"));
}

export function QrLinkCard({ title, description, url, missingMessage, fileName, eventName }: Props) {
  const [svg, setSvg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!url) return;
    QRCode.toString(url, { ...QR_OPTIONS, type: "svg" })
      .then((s) => !cancelled && setSvg(s))
      .catch(() => !cancelled && setError("Couldn't draw the QR code."));
    return () => {
      cancelled = true;
    };
  }, [url]);

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Copy didn't work. Select the link and copy it by hand.");
    }
  }

  async function download() {
    if (!url) return;
    setDownloading(true);
    try {
      const blob = await makePng(url, title, eventName);
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `${fileName}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setError("Couldn't make the PNG. Try again.");
    } finally {
      setDownloading(false);
    }
  }

  const btn =
    "inline-flex min-w-0 items-center justify-center whitespace-nowrap rounded-xl border border-stone-300 bg-white px-2 py-2 text-xs font-medium text-stone-800 transition hover:bg-stone-50 disabled:opacity-60";

  return (
    <div className="@container flex flex-col rounded-2xl border border-stone-200 bg-white p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-0.5 min-h-[2.5rem] text-xs text-stone-500">{description}</p>

      {!url ? (
        <div className="mt-3 flex aspect-square items-center justify-center rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4 text-center text-xs text-amber-900">
          {missingMessage ?? "This link can't be built yet."}
        </div>
      ) : (
        <>
          <div
            className="mx-auto mt-3 aspect-square w-full max-w-[220px] [&>svg]:h-full [&>svg]:w-full"
            role="img"
            aria-label={`QR code for the ${title.toLowerCase()} link`}
            // SVG markup generated locally by the qrcode library from our own URL.
            dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
          />
          <input
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            aria-label={`${title} link`}
            className="mt-3 w-full truncate rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5 font-mono text-[11px] text-stone-600 outline-none focus:border-brand-500"
          />
          {/* Narrow card (4 across on a laptop): Copy + Open, then Download full width. Wide card (phone): one row. */}
          <div className="mt-2 grid grid-cols-2 gap-2 @min-[16rem]:grid-cols-[1fr_1fr_auto]">
            <button type="button" onClick={copy} className={btn}>
              {copied ? "Copied ✓" : "Copy link"}
            </button>
            <button type="button" onClick={download} disabled={downloading} className={`${btn} order-last col-span-2 @min-[16rem]:order-none @min-[16rem]:col-span-1`}>
              {downloading ? "Saving…" : "Download QR"}
            </button>
            <a href={url} target="_blank" rel="noopener noreferrer" className={`${btn} @min-[16rem]:px-3`}>
              Open
            </a>
          </div>
          <div aria-live="polite" className="sr-only">
            {copied ? "Link copied" : ""}
          </div>
        </>
      )}
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}
