import * as React from "react";
import { BookOpen, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/reui/badge";

export interface ExamCardProps {
  title: string;
  authority: string;
  stageLabel: string;
  nextDateLabel: string;
  syllabusSummary: string;
  className?: string;
}

export function ExamCard({
  title,
  authority,
  stageLabel,
  nextDateLabel,
  syllabusSummary,
  className,
}: ExamCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="teal">
            <Calendar aria-hidden="true" />
            <span>{stageLabel}</span>
          </Badge>
          <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
            {nextDateLabel}
          </span>
        </div>
        <CardTitle className="pt-1.5">{title}</CardTitle>
        <CardDescription>{authority}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm leading-relaxed text-muted-foreground">
        {syllabusSummary}
      </CardContent>
      <CardFooter className="mt-auto justify-between border-t border-border-subtle pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <BookOpen className="size-3.5" aria-hidden="true" />
          <span>Syllabus &amp; PYQ ready</span>
        </span>
        <Button type="button" size="sm" variant="outline">
          Open prep guide
        </Button>
      </CardFooter>
    </Card>
  );
}
