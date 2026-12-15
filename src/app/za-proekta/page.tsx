import type { Metadata } from "next";

import { AboutProject } from "@/features/about/components/AboutProject";

export const metadata: Metadata = {
  title: "За проекта — BG Matura",
  description: "Какво е BG Matura, какви принципи спазва и как пази данните ти.",
};

export default function AboutPage() {
  return <AboutProject />;
}
