"use server";

import { gradeTrialAnswer } from "./server/trial-question";

export interface TrialVerdict {
  correct: boolean;
  correctOptionId: string;
  explanation: string;
}

/** Called from the home page. Open to everyone, like a practice: the input is checked in `gradeTrialAnswer`. */
export async function checkTrialAnswer(input: unknown): Promise<TrialVerdict | null> {
  return gradeTrialAnswer(input);
}
