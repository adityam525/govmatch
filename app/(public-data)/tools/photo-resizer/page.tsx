"use client";

import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Upload,
  Camera,
  PenTool,
  Crop,
  Maximize2,
  FileImage,
  Download,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  X,
  SlidersHorizontal,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";

const PRESETS = [
  {
    value: "custom",
    label: "Custom size",
    w: "",
    h: "",
    min: "",
    max: "",
  },
  {
    value: "photo",
    label: "Photo",
    w: "200",
    h: "230",
    min: "20",
    max: "50",
  },
  {
    value: "sign",
    label: "Signature",
    w: "140",
    h: "60",
    min: "10",
    max: "20",
  },
];

const toBlob = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });

async function padTo(blob: Blob, target: number): Promise<Blob> {
  if (blob.size >= target) return blob;

  const src = new Uint8Array(await blob.arrayBuffer());

  let at = 2;

  if (src[2] === 0xff && src[3] === 0xe0) {
    at = 4 + ((src[4] << 8) | src[5]);
  }

  const parts: Uint8Array[] = [src.slice(0, at)];
  let need = target - src.length;

  while (need > 0) {
    const data = Math.min(65533, Math.max(1, need - 4));
    const seg = new Uint8Array(4 + data);

    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = ((data + 2) >> 8) & 0xff;
    seg[3] = (data + 2) & 0xff;

    parts.push(seg);
    need -= seg.length;
  }

  parts.push(src.slice(at));

  return new Blob(parts as BlobPart[], {
    type: "image/jpeg",
  });
}

interface Result {
  url: string;
  bytes: number;
  width: number;
  height: number;
}

export default function PhotoResizerPage() {
  const [file, setFile] = useState<File | null>(null);

  const [preset, setPreset] = useState("photo");

  const [w, setW] = useState("200");
  const [h, setH] = useState("230");

  const [minKb, setMinKb] = useState("20");
  const [maxKb, setMaxKb] = useState("50");

  const [mode, setMode] = useState("cover");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [result, setResult] = useState<Result | null>(null);
  const [dragging, setDragging] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Safely release generated image URLs.
  useEffect(() => {
    return () => {
      if (result?.url) {
        URL.revokeObjectURL(result.url);
      }
    };
  }, [result?.url]);

  const resetResult = () => {
    setResult(null);
    setError("");
  };

  const handleFile = (selected: File | null) => {
    if (!selected) return;

    resetResult();

    if (!selected.type.startsWith("image/")) {
      setError("Please choose a valid image file.");
      return;
    }

    setFile(selected);
    setError("");
  };

  const pick = (value: string) => {
    setPreset(value);

    const p = PRESETS.find((x) => x.value === value);

    if (p && value !== "custom") {
      setW(p.w);
      setH(p.h);
      setMinKb(p.min);
      setMaxKb(p.max);
    }

    resetResult();
  };

  const run = async () => {
    setError("");
    setResult(null);

    const W = Math.round(Number(w));
    const H = Math.round(Number(h));
    const min = Number(minKb) || 0;
    const max = Number(maxKb);

    if (!file) {
      setError("Choose an image first.");
      return;
    }

    if (!(W >= 20 && W <= 4000 && H >= 20 && H <= 4000)) {
      setError("Width and height must be between 20 and 4000 pixels.");
      return;
    }

    if (
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      min < 0 ||
      !(max > 0) ||
      min > max
    ) {
      setError("Enter valid minimum and maximum file sizes.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("That file is not an image.");
      return;
    }

    setBusy(true);

    try {
      const bmp = await createImageBitmap(file);

      try {
        const canvas = document.createElement("canvas");

        canvas.width = W;
        canvas.height = H;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          setError("Your browser cannot process images.");
          return;
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);

        const scale =
          mode === "cover"
            ? Math.max(W / bmp.width, H / bmp.height)
            : Math.min(W / bmp.width, H / bmp.height);

        const dw = bmp.width * scale;
        const dh = bmp.height * scale;

        ctx.imageSmoothingQuality = "high";

        ctx.drawImage(bmp, (W - dw) / 2, (H - dh) / 2, dw, dh);

        const limit = Math.floor(max * 1024 * 0.99);

        let best = await toBlob(canvas, 1);

        if (best && best.size > limit) {
          const lowest = await toBlob(canvas, 0.05);

          if (!lowest || lowest.size > limit) {
            setError(
              "Even at the lowest quality this image is too large. Try smaller dimensions or a larger limit.",
            );
            return;
          }

          let lo = 0.05;
          let hi = 1;

          best = lowest;

          for (let i = 0; i < 9; i++) {
            const mid = (lo + hi) / 2;
            const b = await toBlob(canvas, mid);

            if (b && b.size <= limit) {
              best = b;
              lo = mid;
            } else {
              hi = mid;
            }
          }
        }

        if (!best) {
          setError("Could not create the image.");
          return;
        }

        const finalBlob =
          min > 0 ? await padTo(best, Math.ceil(min * 1024 * 1.02)) : best;

        if (finalBlob.size > max * 1024 || finalBlob.size < min * 1024) {
          setError(
            "Could not reach the required size range. Adjust the limits and try again.",
          );
          return;
        }

        setResult({
          url: URL.createObjectURL(finalBlob),
          bytes: finalBlob.size,
          width: W,
          height: H,
        });
      } finally {
        bmp.close();
      }
    } catch {
      setError("Could not read that image. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition hover:border-neutral-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-100";

  const label = "mb-1.5 block text-xs font-semibold text-neutral-600";

  return (
    <main className="page-x mx-auto w-full max-w-7xl space-y-6 py-7 sm:py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 via-white to-neutral-0 p-6 sm:p-9">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-white px-3 py-1.5 text-2xs font-bold tracking-wide text-primary-700">
            <Sparkles size={13} />
            FREE ONLINE TOOL
          </span>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            Photo & Signature Resizer
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-neutral-600 sm:text-base">
            Resize your photograph and signature to the exact dimensions and
            file size required for government exam applications and online
            forms.
          </p>

          <div className="mt-6 flex flex-wrap gap-4">
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
              <ShieldCheck size={16} className="text-accent-green" />
              100% browser-based
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
              <ImagePlus size={16} className="text-primary-600" />
              JPG output
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
              <CheckCircle2 size={16} className="text-accent-green" />
              Custom dimensions
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute -right-12 -top-16 hidden h-64 w-64 rounded-full border-[35px] border-primary-100/60 sm:block" />

        <div className="pointer-events-none absolute -bottom-20 right-20 hidden h-48 w-48 rounded-full bg-primary-100/50 blur-2xl sm:block" />
      </section>

      {/* Upload */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-neutral-900">
            Upload your image
          </h2>

          <p className="mt-1 text-xs text-neutral-500">
            Select a photograph or signature from your device.
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0] ?? null);
          }}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Upload an image"
          className={`cursor-pointer rounded-xl border-2 border-dashed p-7 text-center transition sm:p-10 ${
            dragging
              ? "border-primary-500 bg-primary-50"
              : "border-neutral-200 bg-neutral-50/70 hover:border-primary-400 hover:bg-primary-50/40"
          }`}
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-primary-600 shadow-sm">
            <Upload size={25} />
          </div>

          <p className="mt-4 text-sm font-bold text-neutral-800">
            {dragging
              ? "Drop your image here"
              : "Click to upload or drag and drop"}
          </p>

          <p className="mt-2 text-xs text-neutral-500">
            JPG, PNG or WebP supported
          </p>

          <p className="mt-1 text-2xs text-neutral-400">
            Your image stays on your device.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
        </div>

        {file && (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <FileImage size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-neutral-800">
                {file.name}
              </p>

              <p className="mt-0.5 text-xs text-neutral-500">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setFile(null);
                resetResult();
              }}
              className="rounded-lg p-2 text-neutral-400 transition hover:bg-neutral-100 hover:text-danger"
              aria-label="Remove selected image"
            >
              <X size={18} />
            </button>
          </div>
        )}
      </section>

      {/* Presets */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-neutral-900">
            Choose image type
          </h2>

          <p className="mt-1 text-xs text-neutral-500">
            Start with a common preset or enter your own requirements.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              value: "photo",
              title: "Passport photo",
              dimension: "200 × 230 px",
              size: "20–50 KB",
              Icon: Camera,
            },
            {
              value: "sign",
              title: "Signature",
              dimension: "140 × 60 px",
              size: "10–20 KB",
              Icon: PenTool,
            },
            {
              value: "custom",
              title: "Custom size",
              dimension: "Your dimensions",
              size: "Your file limit",
              Icon: SlidersHorizontal,
            },
          ].map(({ value, title, dimension, size, Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => pick(value)}
              className={`rounded-xl border p-4 text-left transition ${
                preset === value
                  ? "border-primary-500 bg-primary-50/60 ring-2 ring-primary-100"
                  : "border-neutral-200 bg-white hover:border-neutral-400"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    preset === value
                      ? "bg-primary-100 text-primary-700"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  <Icon size={19} />
                </div>

                {preset === value && (
                  <CheckCircle2 size={18} className="text-primary-600" />
                )}
              </div>

              <p className="mt-4 text-sm font-bold text-neutral-900">{title}</p>

              <p className="mt-1 text-xs text-neutral-500">{dimension}</p>

              <p className="mt-1 text-xs font-medium text-primary-700">
                {size}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Image settings */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <SlidersHorizontal size={19} />
          </div>

          <div>
            <h2 className="text-base font-bold text-neutral-900">
              Image settings
            </h2>

            <p className="mt-0.5 text-xs text-neutral-500">
              Adjust the output dimensions and file size.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label}>Width (pixels)</label>

            <input
              type="number"
              min={20}
              max={4000}
              value={w}
              onChange={(e) => {
                setW(e.target.value);
                setPreset("custom");
                resetResult();
              }}
              className={field}
              placeholder="200"
            />
          </div>

          <div>
            <label className={label}>Height (pixels)</label>

            <input
              type="number"
              min={20}
              max={4000}
              value={h}
              onChange={(e) => {
                setH(e.target.value);
                setPreset("custom");
                resetResult();
              }}
              className={field}
              placeholder="230"
            />
          </div>

          <div>
            <label className={label}>Minimum file size (KB)</label>

            <input
              type="number"
              min={0}
              value={minKb}
              onChange={(e) => {
                setMinKb(e.target.value);
                setPreset("custom");
                resetResult();
              }}
              className={field}
              placeholder="20"
            />
          </div>

          <div>
            <label className={label}>Maximum file size (KB)</label>

            <input
              type="number"
              min={1}
              value={maxKb}
              onChange={(e) => {
                setMaxKb(e.target.value);
                setPreset("custom");
                resetResult();
              }}
              className={field}
              placeholder="50"
            />
          </div>
        </div>

        {/* Resize mode */}
        <div className="mt-5">
          <label className={label}>Image fitting method</label>

          <Select
            value={mode}
            onChange={(value) => {
              setMode(value);
              resetResult();
            }}
            options={[
              {
                value: "cover",
                label: "Crop to fill the frame",
              },
              {
                value: "contain",
                label: "Keep entire image with white background",
              },
            ]}
          />

          <p className="mt-2 text-xs leading-5 text-neutral-500">
            Crop to fill removes excess edges. Keep entire image preserves the
            complete photograph and adds white space where needed.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-danger/20 bg-red-50 p-3 text-sm text-danger"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Resize button */}
        <div className="mt-6">
          <Button
            type="button"
            variant="primary"
            disabled={busy || !file}
            onClick={run}
          >
            {busy ? (
              <>
                <RefreshCw size={16} className="mr-2 inline animate-spin" />
                Processing image...
              </>
            ) : (
              <>
                <Sparkles size={16} className="mr-2 inline" />
                Resize image
              </>
            )}
          </Button>
        </div>
      </section>

      {/* Result */}
      {result && (
        <section
          className="overflow-hidden rounded-2xl border border-accent-green/30 bg-white shadow-[var(--shadow-card)]"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 border-b border-accent-green/20 bg-green-50/60 p-4 sm:px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-accent-green shadow-sm">
              <CheckCircle2 size={21} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-neutral-900">
                Your image is ready!
              </h2>

              <p className="mt-0.5 text-xs text-neutral-600">
                Successfully resized and checked against your limits.
              </p>
            </div>
          </div>

          <div className="grid gap-6 p-5 sm:grid-cols-[1fr_1.2fr] sm:p-6">
            {/* Preview */}
            <div>
              <p className="mb-3 text-xs font-bold text-neutral-700">
                Image preview
              </p>

              <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={result.url}
                  alt="Resized image preview"
                  width={result.width}
                  height={result.height}
                  className="max-h-64 max-w-full rounded border border-neutral-200 bg-white object-contain"
                  style={{ imageRendering: "auto" }}
                />
              </div>
            </div>

            {/* Details */}
            <div>
              <p className="mb-3 text-xs font-bold text-neutral-700">
                Output information
              </p>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-neutral-50 p-3">
                  <span className="text-xs text-neutral-500">Dimensions</span>

                  <span className="text-sm font-bold text-neutral-900">
                    {result.width} × {result.height} px
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-neutral-50 p-3">
                  <span className="text-xs text-neutral-500">File size</span>

                  <span className="text-sm font-bold text-neutral-900">
                    {(result.bytes / 1024).toFixed(1)} KB
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-neutral-50 p-3">
                  <span className="text-xs text-neutral-500">Format</span>

                  <span className="text-sm font-bold text-neutral-900">
                    JPEG
                  </span>
                </div>
              </div>

              <a
                href={result.url}
                download={
                  "resized-" + result.width + "x" + result.height + ".jpg"
                }
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
              >
                <Download size={17} />
                Download resized image
              </a>
            </div>
          </div>

          <div className="border-t border-neutral-100 px-5 py-3 sm:px-6">
            <p className="text-2xs leading-5 text-neutral-500">
              Some application forms calculate KB using 1000 bytes, while others
              use 1024 bytes. Keep a little room inside your limits if the
              application has strict validation.
            </p>
          </div>
        </section>
      )}

      {/* Privacy information */}
      <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-accent-green" />

        <div>
          <p className="text-xs font-bold text-neutral-800">
            Your privacy is protected
          </p>

          <p className="mt-1 text-xs leading-5 text-neutral-500">
            Image processing happens locally in your browser. Your selected
            photograph or signature is not uploaded to our server.
          </p>
        </div>
      </div>
    </main>
  );
}
