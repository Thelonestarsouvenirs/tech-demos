import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Clapperboard, Copy, Download, RotateCcw } from "lucide-react";
import "@hyperframes/player";
import type { HyperframesPlayer } from "@hyperframes/player";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  ASPECTS,
  DEFAULT_DETAILS,
  DURATION,
  THEMES,
  generateCompositionHtml,
  getAspect,
  type AspectId,
  type GigDetails,
  type ThemeId,
} from "@/lib/composition";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "hyperframes-player": React.DetailedHTMLProps<
        React.HTMLAttributes<HyperframesPlayer>,
        HyperframesPlayer
      > & {
        src?: string;
        srcdoc?: string;
        controls?: boolean;
        autoplay?: boolean;
        loop?: boolean;
        muted?: boolean;
        width?: number | string;
        height?: number | string;
      };
    }
  }
}

const THEME_SWATCHES: Record<ThemeId, string> = {
  "speakeasy-gold": "linear-gradient(135deg,#0b0906 0%,#c9a24a 60%,#f7e7b4 100%)",
  "neon-honky-tonk": "linear-gradient(135deg,#07040d 0%,#ff2daa 55%,#00f0ff 100%)",
  "electric-poster": "linear-gradient(135deg,#ffe600 0%,#ffe600 50%,#ff2e2e 50%,#0a0a0a 100%)",
};

const FIELDS: { key: keyof GigDetails; label: string; multiline?: boolean }[] = [
  { key: "bandName", label: "Band name" },
  { key: "venue", label: "Venue" },
  { key: "city", label: "City" },
  { key: "dateTime", label: "Date & time" },
  { key: "lineup", label: "Lineup / details", multiline: true },
  { key: "tagline", label: "Tagline" },
];

function App() {
  const [details, setDetails] = useState<GigDetails>(DEFAULT_DETAILS);
  const [theme, setTheme] = useState<ThemeId>("speakeasy-gold");
  const [aspect, setAspect] = useState<AspectId>("9:16");
  const [copied, setCopied] = useState(false);
  const playerRef = useRef<HyperframesPlayer>(null);

  const html = useMemo(() => generateCompositionHtml(details, theme, aspect), [details, theme, aspect]);
  const { width, height } = getAspect(aspect);

  // Feed the generated composition straight into the player's srcdoc attribute.
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const timer = window.setTimeout(() => player.setAttribute("srcdoc", html), 150);
    return () => window.clearTimeout(timer);
  }, [html]);

  const update = (key: keyof GigDetails, value: string) =>
    setDetails((prev) => ({ ...prev, [key]: value }));

  const copyHtml = async () => {
    await navigator.clipboard.writeText(html);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const downloadHtml = () => {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const portrait = height > width;
  const square = height === width;

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center bg-primary text-primary-foreground">
              <Clapperboard className="size-5" />
            </div>
            <div>
              <h1 className="font-heading text-xl leading-tight">Gig Promo Studio</h1>
              <p className="text-xs text-muted-foreground">Animated show promos, written as HTML</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">HyperFrames</Badge>
            <Badge variant="secondary">{DURATION}s · 3 scenes</Badge>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-6 px-6 py-3 lg:grid-cols-[minmax(360px,440px)_1fr]">
        {/* Left: form */}
        <Card className="gap-3 self-start py-3">
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>Show details</CardTitle>
              <CardDescription>Edit anything — the preview updates live.</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDetails(DEFAULT_DETAILS);
                setTheme("speakeasy-gold");
                setAspect("9:16");
              }}
            >
              <RotateCcw className="size-3.5" /> Reset
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {FIELDS.map((f) => (
                <div key={f.key} className={f.multiline || f.key === "bandName" || f.key === "dateTime" || f.key === "tagline" ? "col-span-2 space-y-1.5" : "space-y-1.5"}>
                  <Label htmlFor={f.key}>{f.label}</Label>
                  {f.multiline ? (
                    <Textarea
                      id={f.key}
                      rows={1}
                      value={details[f.key]}
                      onChange={(e) => update(f.key, e.target.value)}
                    />
                  ) : (
                    <Input
                      id={f.key}
                      value={details[f.key]}
                      onChange={(e) => update(f.key, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor="theme">Visual theme</Label>
              <Select value={theme} onValueChange={(v) => setTheme(v as ThemeId)}>
                <SelectTrigger id="theme" className="w-full" data-testid="theme-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {THEMES.map((t) => (
                    <SelectItem key={t.id} value={t.id} data-testid={`theme-${t.id}`}>
                      <span
                        className="inline-block size-3.5 shrink-0 rounded-full border"
                        style={{ background: THEME_SWATCHES[t.id] }}
                      />
                      <span>{t.name}</span>
                      <span className="text-muted-foreground">— {t.description}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="grid grid-cols-3 gap-2 pt-1">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={theme === t.id}
                    data-testid={`theme-swatch-${t.id}`}
                    onClick={() => setTheme(t.id)}
                    className={`group border p-1.5 text-left transition ${
                      theme === t.id ? "border-foreground" : "border-border hover:border-foreground/40"
                    }`}
                  >
                    <span className="block h-8 w-full" style={{ background: THEME_SWATCHES[t.id] }} />
                    <span className="mt-1.5 block text-[11px] leading-tight">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Aspect ratio</Label>
              <Tabs value={aspect} onValueChange={(v) => setAspect(v as AspectId)}>
                <TabsList className="w-full">
                  {ASPECTS.map((a) => (
                    <TabsTrigger key={a.id} value={a.id} data-testid={`aspect-${a.id.replace(":", "-")}`}>
                      {a.name}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          </CardContent>
        </Card>

        {/* Right: live preview */}
        <Card className="flex flex-col gap-3 py-3">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Live preview</CardTitle>
              <CardDescription>
                Playing in <code className="font-mono text-xs">&lt;hyperframes-player&gt;</code> ·{" "}
                {width}×{height}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={copyHtml} data-testid="copy-html">
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Copied" : "Copy HTML"}
              </Button>
              <Button size="sm" onClick={downloadHtml} data-testid="download-html">
                <Download className="size-3.5" /> Download index.html
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-2">
            <div
              className="flex flex-1 items-center justify-center overflow-hidden border bg-[radial-gradient(circle_at_50%_0%,rgba(0,0,0,0.06),transparent_60%)] p-4"
              style={{ height: "min(600px, calc(100svh - 182px))", minHeight: 420 }}
            >
              <div
                className="relative shadow-2xl"
                style={{
                  aspectRatio: `${width} / ${height}`,
                  height: portrait || square ? "100%" : undefined,
                  width: portrait || square ? undefined : "100%",
                  maxWidth: "100%",
                }}
                data-testid="player-frame"
              >
                <hyperframes-player
                  ref={playerRef}
                  id="preview-player"
                  controls
                  autoplay
                  loop
                  muted
                  width={width}
                  height={height}
                  style={{ display: "block", width: "100%", height: "100%" }}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Download <code className="font-mono">index.html</code> into a folder and run{" "}
              <code className="font-mono">npx hyperframes render</code> to export an MP4.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default App;
