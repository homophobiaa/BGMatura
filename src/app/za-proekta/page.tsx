import type { Metadata } from "next";

import { AboutProject } from "@/features/about/components/AboutProject";
import { brandName } from "@/lib/brand";

export const metadata: Metadata = {
  title: "За проекта",
  description: `Какво е ${brandName}, какви принципи спазва и как пази данните ти.`,
};

export default function AboutPage() {
  return <AboutProject />;
}
