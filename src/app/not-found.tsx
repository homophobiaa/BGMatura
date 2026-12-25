import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PaperScene } from "@/features/scenes/components/paper-scene";

export default function NotFound() {
  return <div className="study-page"><PaperScene scene="wide-lost">
    <p className="font-hand text-note text-pen">Тук пътят свършва</p>
    <h1>Страницата не е намерена</h1>
    <p>Адресът е сгрешен или материалът вече не е публикуван.</p>
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <Button asChild><Link href="/uchi">Към учебните материали</Link></Button>
      <Link href="/tarsene" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Потърси я</Link>
    </div>
  </PaperScene></div>;
}
