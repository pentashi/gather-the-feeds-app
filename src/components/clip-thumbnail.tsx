"use client";

import { Camera, Music2, Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Clip } from "@/lib/receipt-model";

export function ClipThumbnail({ platform, thumbnail }: Pick<Clip, "platform" | "thumbnail">) {
  const [failed, setFailed] = useState(false);
  const Icon = platform === "instagram" ? Camera : platform === "tiktok" ? Music2 : Play;
  return <span className={`clip-thumb ${platform}`} aria-hidden>
    <Icon size={17} />
    {thumbnail && !failed && <Image src={thumbnail} alt="" width={48} height={52} unoptimized onError={() => setFailed(true)} />}
  </span>;
}
