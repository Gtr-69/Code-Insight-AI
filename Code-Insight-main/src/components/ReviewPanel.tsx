import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle, Shield, Zap, Code2, Copy, Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export interface ReviewResult {
  summary: string;
  errors: string[];
  quality_issues: string[];
  performance_suggestions: string[];
  security_issues: string[];
  best_practices: string[];
  improved_code: string;
  language: string;
  score: number;
}

interface ReviewPanelProps {
  result: ReviewResult | null;
  isLoading: boolean;
}

const ScoreBadge = ({ score }: { score: number }) => {
  const color = score >= 80 ? "text-success" : score >= 50 ? "text-warning" : "text-destructive";
  const bg = score >= 80 ? "bg-success/10" : score >= 50 ? "bg-warning/10" : "bg-destructive/10";
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${bg}`}>
      <span className={`text-2xl font-bold font-mono ${color}`}>{score}</span>
      <span className="text-xs text-muted-foreground">/100</span>
    </div>
  );
};

const Section = ({ icon: Icon, title, items, color }: {
  icon: React.ElementType; title: string; items: string[]; color: string;
}) => {
  if (!items.length) return null;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 ${color}`} />
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <span className="text-xs bg-secondary text-muted-foreground px-1.5 py-0.5 rounded">{items.length}</span>
      </div>
      <ul className="space-y-1.5 pl-6">
        {items.map((item, i) => (
          <li key={i} className="text-sm text-secondary-foreground list-disc marker:text-muted-foreground">{item}</li>
        ))}
      </ul>
    </motion.div>
  );
};

const ReviewPanel = ({ result, isLoading }: ReviewPanelProps) => {
  const copyReport = () => {
    if (!result) return;
    const text = `Code Review Report\n\nScore: ${result.score}/100\n\nSummary: ${result.summary}\n\nErrors:\n${result.errors.map(e => `- ${e}`).join("\n")}\n\nQuality Issues:\n${result.quality_issues.map(q => `- ${q}`).join("\n")}\n\nPerformance:\n${result.performance_suggestions.map(p => `- ${p}`).join("\n")}\n\nSecurity:\n${result.security_issues.map(s => `- ${s}`).join("\n")}\n\nBest Practices:\n${result.best_practices.map(b => `- ${b}`).join("\n")}\n\nImproved Code:\n${result.improved_code}`;
    navigator.clipboard.writeText(text);
    toast.success("Report copied to clipboard");
  };

  const downloadReport = () => {
    if (!result) return;
    const text = JSON.stringify(result, null, 2);
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "code-review-report.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="relative">
          <div className="w-16 h-16 border-2 border-primary/20 rounded-full" />
          <div className="absolute inset-0 w-16 h-16 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sm text-muted-foreground animate-pulse-glow">Analyzing your code...</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 px-8 text-center">
        <FileText className="w-12 h-12 text-muted-foreground/30" />
        <p className="text-muted-foreground text-sm">Paste your code and click <span className="text-primary font-medium">Review Code</span> to get started</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <CheckCircle className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-foreground">Review Results</span>
          <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded font-mono">{result.language}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={copyReport} className="text-muted-foreground hover:text-foreground">
            <Copy className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={downloadReport} className="text-muted-foreground hover:text-foreground">
            <Download className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        <AnimatePresence>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-4 p-4 bg-secondary/50 rounded-lg border border-border">
            <ScoreBadge score={result.score} />
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Summary</h3>
              <p className="text-sm text-secondary-foreground leading-relaxed">{result.summary}</p>
            </div>
          </motion.div>

          <Section icon={AlertTriangle} title="Errors & Bugs" items={result.errors} color="text-destructive" />
          <Section icon={Code2} title="Code Quality" items={result.quality_issues} color="text-warning" />
          <Section icon={Zap} title="Performance" items={result.performance_suggestions} color="text-info" />
          <Section icon={Shield} title="Security Issues" items={result.security_issues} color="text-destructive" />
          <Section icon={CheckCircle} title="Best Practices" items={result.best_practices} color="text-success" />

          {result.improved_code && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Improved Code</h3>
                </div>
                <Button
                  variant="ghost" size="sm"
                  onClick={() => { navigator.clipboard.writeText(result.improved_code); toast.success("Code copied"); }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Copy className="w-3.5 h-3.5 mr-1" /> Copy
                </Button>
              </div>
              <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs font-mono text-foreground leading-relaxed border border-border">
                {result.improved_code}
              </pre>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ReviewPanel;
