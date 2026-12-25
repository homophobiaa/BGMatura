"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PaperScene } from "@/features/scenes/components/paper-scene";

// Do not render or log error messages: driver errors can contain private data.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <div className="study-page"><PaperScene scene="wide-lost">
    <h1>Съдържанието не се зареди</h1>
    <p role="alert">Грешката е при нас, не при теб. Опитай отново; ако пак не стане, ела след няколко минути.</p>
    <div className="flex flex-wrap gap-3"><Button type="button" onClick={retry}>Опитай отново</Button>
      <Button asChild variant="secondary"><Link href="/">Към началото</Link></Button></div>
  </PaperScene></div>;
}
