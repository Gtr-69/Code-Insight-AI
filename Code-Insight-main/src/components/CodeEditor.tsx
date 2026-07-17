import Editor from "@monaco-editor/react";
import { useState, useCallback, useRef } from "react";
import { Code2, Upload, Sparkles, Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CodeEditorProps {
  onSubmit: (code: string, language: string) => void;
  isLoading: boolean;
}

const EXT_TO_LANG: Record<string, string> = {
  js: "javascript", jsx: "javascript", ts: "typescript", tsx: "typescript",
  py: "python", java: "java", c: "c", cpp: "cpp", cc: "cpp", cxx: "cpp",
  cs: "csharp", go: "go", rs: "rust", rb: "ruby", php: "php",
  swift: "swift", kt: "kotlin", kts: "kotlin", scala: "scala",
  dart: "dart", lua: "lua", r: "r", m: "objective-c", mm: "objective-c",
  pl: "perl", pm: "perl", sh: "shell", bash: "shell", zsh: "shell",
  ps1: "powershell", sql: "sql", html: "html", htm: "html",
  css: "css", scss: "scss", sass: "scss", less: "less",
  xml: "xml", json: "json", yaml: "yaml", yml: "yaml",
  toml: "toml", md: "markdown", ex: "elixir", exs: "elixir",
  erl: "erlang", hs: "haskell", clj: "clojure", fs: "fsharp",
  vb: "vb", groovy: "groovy", jl: "julia", zig: "zig",
  nim: "nim", v: "v", sol: "solidity", tf: "hcl",
};

type Rule = { patterns: (string | RegExp)[]; score: number };

const LANG_RULES: Record<string, Rule[]> = {
  html: [
    { patterns: ["<!DOCTYPE", "<html", "<head", "<body"], score: 10 },
    { patterns: [/<\w+[^>]*>/], score: 3 },
    { patterns: ["</div>", "</span>", "</p>", "</a>"], score: 5 },
  ],
  css: [
    { patterns: [/[.#][\w-]+\s*\{/, /@media\s/, /@keyframes\s/], score: 8 },
    { patterns: ["font-size:", "margin:", "padding:", "display:"], score: 4 },
  ],
  python: [
    { patterns: [/^def\s+\w+\s*\(/m, /^class\s+\w+.*:/m], score: 10 },
    { patterns: [/^import\s+\w/m, /^from\s+\w+\s+import/m], score: 6 },
    { patterns: ["print(", "self.", "__init__", "elif ", "lambda "], score: 5 },
    { patterns: [/^\s{4}\w/m], score: 2 },
  ],
  java: [
    { patterns: ["public class ", "public static void main"], score: 12 },
    { patterns: ["System.out.println", "System.out.print"], score: 8 },
    { patterns: [/private\s+\w+\s+\w+\s*[;(]/], score: 5 },
    { patterns: ["@Override", "@Autowired", "import java."], score: 6 },
  ],
  javascript: [
    { patterns: ["console.log(", "console.error("], score: 6 },
    { patterns: [/=>\s*[{(]/, "async ", "await "], score: 4 },
    { patterns: ["document.getElementById", "document.querySelector"], score: 7 },
    { patterns: ["require(", "module.exports"], score: 6 },
    { patterns: [/\bfunction\s+\w+\s*\(/], score: 3 },
  ],
  typescript: [
    { patterns: [/:\s*(string|number|boolean|void)\b/], score: 6 },
    { patterns: [/interface\s+\w+\s*\{/, /type\s+\w+\s*=/], score: 8 },
    { patterns: ["<React.", "React.FC", "React.useState"], score: 7 },
    { patterns: [/as\s+(string|number|any)\b/, "readonly "], score: 5 },
  ],
  cpp: [
    { patterns: ["#include <", "#include \""], score: 8 },
    { patterns: ["std::", "cout", "cin", "endl"], score: 6 },
    { patterns: ["int main(", "void main("], score: 5 },
    { patterns: ["printf(", "scanf(", "#define "], score: 4 },
  ],
  c: [
    { patterns: ["#include <stdio.h>", "#include <stdlib.h>"], score: 10 },
    { patterns: ["printf(", "scanf(", "malloc(", "free("], score: 5 },
  ],
  csharp: [
    { patterns: ["using System", "namespace ", "Console.Write"], score: 8 },
    { patterns: [/public\s+(async\s+)?Task/, "var ", "string."], score: 4 },
  ],
  go: [
    { patterns: [/^package\s+\w+/m, /^func\s+\w+/m], score: 10 },
    { patterns: ["fmt.Print", "fmt.Sprintf", ":= "], score: 6 },
  ],
  rust: [
    { patterns: [/^fn\s+\w+/m, /^use\s+\w+/m, "let mut "], score: 8 },
    { patterns: ["println!(", "impl ", "pub fn ", "-> "], score: 6 },
  ],
  ruby: [
    { patterns: [/^require\s+['"]/, "puts ", "end\n"], score: 6 },
    { patterns: [/def\s+\w+/, /do\s*\|/, ".each "], score: 5 },
  ],
  php: [
    { patterns: ["<?php", "echo ", "$_GET", "$_POST", "->"], score: 8 },
    { patterns: [/\$\w+\s*=/, "function ", "namespace "], score: 4 },
  ],
  swift: [
    { patterns: ["import Foundation", "import UIKit", "var body:"], score: 8 },
    { patterns: [/func\s+\w+/, "let ", "guard let", "if let"], score: 5 },
  ],
  kotlin: [
    { patterns: [/fun\s+\w+/, "val ", "var ", "println("], score: 6 },
    { patterns: ["import kotlin.", "data class", "companion object"], score: 7 },
  ],
  sql: [
    { patterns: [/SELECT\s+.+\s+FROM/i, /INSERT\s+INTO/i, /CREATE\s+TABLE/i], score: 10 },
    { patterns: [/ALTER\s+TABLE/i, /DROP\s+TABLE/i, /WHERE\s+/i], score: 6 },
  ],
  shell: [
    { patterns: [/^#!/m, /^\s*if\s+\[/m, "echo ", "fi\n"], score: 6 },
    { patterns: ["#!/bin/bash", "#!/bin/sh", "export "], score: 8 },
  ],
  json: [
    { patterns: [/^\s*\{[\s\S]*"[\w]+"\s*:/m], score: 8 },
  ],
  yaml: [
    { patterns: [/^\w+:\s*$/m, /^\s+-\s+\w/m], score: 5 },
  ],
  markdown: [
    { patterns: [/^#{1,6}\s+/m, /^\*\*\w/m, /^\s*-\s+\[[ x]\]/m], score: 6 },
  ],
};

function detectLanguage(code: string): { language: string; confidence: number } {
  if (!code.trim()) return { language: "plaintext", confidence: 0 };

  const scores: Record<string, number> = {};

  for (const [lang, rules] of Object.entries(LANG_RULES)) {
    let total = 0;
    for (const rule of rules) {
      for (const pattern of rule.patterns) {
        const found = typeof pattern === "string"
          ? code.includes(pattern)
          : pattern.test(code);
        if (found) {
          total += rule.score;
          break; // one match per rule is enough
        }
      }
    }
    if (total > 0) scores[lang] = total;
  }

  // Disambiguate C vs C++
  if (scores.c && scores.cpp) {
    if (scores.cpp > scores.c) delete scores.c;
    else delete scores.cpp;
  }

  // Disambiguate JS vs TS
  if (scores.javascript && scores.typescript) {
    if (scores.typescript >= scores.javascript) delete scores.javascript;
    else delete scores.typescript;
  }

  const entries = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return { language: "plaintext", confidence: 0 };

  const [lang, score] = entries[0];
  const confidence = Math.min(100, Math.round((score / 20) * 100));
  return { language: lang, confidence };
}

const CodeEditor = ({ onSubmit, isLoading }: CodeEditorProps) => {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("plaintext");
  const [autoDetected, setAutoDetected] = useState(false);
  const [confidence, setConfidence] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const runDetection = useCallback((value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const result = detectLanguage(value);
      if (result.confidence > 0) {
        setLanguage(result.language);
        setAutoDetected(true);
        setConfidence(result.confidence);
      }
    }, 400);
  }, []);

  const handleCodeChange = (value: string | undefined) => {
    const v = value || "";
    setCode(v);
    runDetection(v);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      setCode(text);
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (ext && EXT_TO_LANG[ext]) {
        setLanguage(EXT_TO_LANG[ext]);
        setAutoDetected(true);
        setConfidence(100);
      } else {
        runDetection(text);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <Code2 className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-foreground">Code Input</span>
          {autoDetected && language !== "plaintext" ? (
            <div className="flex items-center gap-1.5 bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-medium">
              <Wand2 className="w-3 h-3" />
              {language}
              <span className="text-primary/60 text-[10px]">{confidence}%</span>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded">
              {language}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="cursor-pointer flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-secondary">
            <Upload className="w-3.5 h-3.5" />
            Upload
            <input type="file" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <Editor
          height="100%"
          language={language}
          value={code}
          onChange={handleCodeChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: "'JetBrains Mono', monospace",
            padding: { top: 16 },
            scrollBeyondLastLine: false,
            lineNumbers: "on",
            renderLineHighlight: "line",
            cursorBlinking: "smooth",
          }}
        />
      </div>

      <div className="px-4 py-3 border-t border-border bg-card">
        <Button
          onClick={() => onSubmit(code, language)}
          disabled={!code.trim() || isLoading}
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90 glow-primary font-medium"
        >
          {isLoading ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
          ) : (
            <><Sparkles className="w-4 h-4 mr-2" /> Review Code</>
          )}
        </Button>
      </div>
    </div>
  );
};

export default CodeEditor;
