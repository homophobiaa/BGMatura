import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { StudentAuthControl } from "@/features/account/components/student-auth-control";
import { safeReturnPath } from "@/features/account/return-path";
import { getSignedInUser } from "@/features/admin/server/authorization";
import { PaperScene } from "@/features/scenes/components/paper-scene";
import { hasAdminConfiguration, isGoogleSignInConfigured } from "@/features/admin/server/environment";

export const metadata: Metadata = {
  title: "Вход и регистрация",
  description: "Влез с Google, за да запазваш резултатите си. За учене и упражнения не ти трябва профил.",
  robots: { index: false, follow: true },
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const parameters = await searchParams;
  const returnTo = safeReturnPath(parameters.next);
  const configured = hasAdminConfiguration();
  const user = configured ? await getSignedInUser(new Headers(await headers())).catch(() => null) : null;

  return <div className="study-page"><PaperScene scene="wide-language">
    <h1>Вход и регистрация</h1>
    {parameters.error ? <Feedback tone="error">Входът не беше завършен. Опитай отново.</Feedback> : null}

    {user ? <>
      <p className="text-body-lg"><strong>Вече си влязъл</strong> като {user.name}.</p>
      <div className="flex flex-wrap items-start gap-3">
        <Button asChild><Link href={returnTo}>Продължи</Link></Button>
        <StudentAuthControl mode="logout" returnTo="/" />
      </div>
    </> : <>
      <p className="text-body-lg text-ink">Запази резултатите си и ги виж от всяко устройство.</p>
      {configured && isGoogleSignInConfigured()
        ? <StudentAuthControl mode="login" returnTo={returnTo} />
        : <Feedback>Входът още не е пуснат. Всичко останало работи: <Link href="/testove" className="underline underline-offset-4">започни упражнение</Link>.</Feedback>}
      <p className="font-hand text-note text-pen">Не ти трябва профил, за да учиш</p>
    </>}

    <p className="border-t border-hairline pt-4 text-caption text-muted">
      Пазим само името и имейла ти от Google, без парола. Профилът е за ученици на 14 или повече години и се изтрива по всяко време. Виж <Link href="/poveritelnost" className="text-primary underline underline-offset-4">известието за поверителност</Link>.
    </p>
  </PaperScene></div>;
}
