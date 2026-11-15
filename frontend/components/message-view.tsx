"use client";

import { Check, Copy, ThumbsDown, ThumbsUp, User as UserIcon } from "lucide-react";
import { useState } from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import { CitationBadge } from "@/components/citation-badge";
import { CITE_PROTOCOL, linkifyCitations, sourceIdFromHref } from "@/lib/citations";
import { normalizeMath } from "@/lib/math";
import type { ChatMessage, Citation } from "@/lib/schemas";
import { cn } from "@/lib/utils";

function formatTime(iso: string | null): string {
  if (!iso) return "Baru saja";
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function MessageView({
  message,
  activeSourceId,
  onOpenCitation,
}: {
  message: ChatMessage;
  activeSourceId: string | null;
  onOpenCitation: (message: ChatMessage, citation: Citation) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState<boolean | null>(null);

  function copyText() {
    const textToCopy = message.content
      .replace(/<thinking>[\s\S]*?<\/thinking>/gi, "")
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .trim();
    void navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end gap-1 select-text">
        <div className="flex items-end gap-2 max-w-[85%]">
          <p className="whitespace-pre-wrap rounded-2xl rounded-br-sm bg-black px-4 py-2.5 text-sm font-normal text-white shadow-sm leading-relaxed">
            {message.content}
          </p>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-700">
            <UserIcon className="h-4 w-4" />
          </div>
        </div>
        <span className="pr-9 text-[10px] text-zinc-400">
          {formatTime(message.created_at)}
        </span>
      </div>
    );
  }

  const byId = new Map(message.citations.map((c) => [c.source_id, c]));
  const cleanContent = message.content
    .replace(/<thinking>[\s\S]*?<\/thinking>/gi, "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();
  const withCitations = linkifyCitations(cleanContent, new Set(byId.keys()));
  const markdown = normalizeMath(withCitations);
  const unsupported = message.citations.length === 0;

  return (
    <div className="flex flex-col gap-1.5 select-text">
      <div className="flex items-start gap-2.5 max-w-[95%]">
        {/* Bot Avatar Icon with Knowly Emblem */}
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-950 shadow-sm ring-1 ring-black/10 mt-0.5 overflow-hidden"
          title="Knowly AI"
          aria-label="Knowly AI"
        >
          <div
            className="h-5 w-5 bg-contain bg-center bg-no-repeat transition-transform hover:scale-110"
            style={{ backgroundImage: "url('/knowly-emblem-transparent.png')" }}
            role="img"
            aria-label="Knowly Emblem"
          />
        </div>

        {/* Message Bubble Card */}
        <div className="flex-1 rounded-2xl rounded-tl-sm border border-[#e4e7ec] bg-white p-4 shadow-xs">
          <article
            className={cn(
              "answer-prose max-w-none text-zinc-800 text-sm leading-relaxed",
              unsupported && "text-zinc-600",
            )}
            aria-label="Jawaban"
          >
            <ReactMarkdown
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeKatex]}
              disallowedElements={["img", "script", "iframe"]}
              unwrapDisallowed
              urlTransform={(url) => (url.startsWith(CITE_PROTOCOL) ? url : defaultUrlTransform(url))}
              components={{
                a: ({ href, children }) => {
                  const id = sourceIdFromHref(href);
                  if (id === null) return <span>{children}</span>;
                  const citation = byId.get(id);
                  if (!citation) return null;
                  return (
                    <CitationBadge
                      citation={citation}
                      active={activeSourceId === id}
                      onOpen={() => onOpenCitation(message, citation)}
                    />
                  );
                },
              }}
            >
              {markdown}
            </ReactMarkdown>
          </article>
        </div>
      </div>

      {/* Message Action Bar (Timestamp, Copy, Feedback) */}
      <div className="flex items-center justify-between pl-11 pr-2 text-xs text-zinc-400 select-none">
        <span className="text-[11px] text-zinc-400">
          {formatTime(message.created_at)}
        </span>

        <div className="flex items-center gap-1">
          <span
            tabIndex={0}
            onClick={copyText}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                copyText();
              }
            }}
            title={copied ? "Tersalin!" : "Salin jawaban"}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-zinc-100 hover:text-zinc-700"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </span>
          <span
            tabIndex={0}
            onClick={() => setLiked(liked === true ? null : true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setLiked(liked === true ? null : true);
              }
            }}
            title="Suka jawaban ini"
            className={cn(
              "flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-zinc-100 hover:text-zinc-700",
              liked === true && "text-emerald-600",
            )}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
          </span>
          <span
            tabIndex={0}
            onClick={() => setLiked(liked === false ? null : false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setLiked(liked === false ? null : false);
              }
            }}
            title="Kurang membantu"
            className={cn(
              "flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-zinc-100 hover:text-zinc-700",
              liked === false && "text-red-500",
            )}
          >
            <ThumbsDown className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
}
