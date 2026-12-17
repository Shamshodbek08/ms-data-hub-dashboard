import "server-only";
import { cookies } from "next/headers";

export const SHOW_TEST_COOKIE = "ms_show_test";

/** Whether this browser wants TEST events shown (hidden by default). */
export async function getShowTest(): Promise<boolean> {
  return (await cookies()).get(SHOW_TEST_COOKIE)?.value === "1";
}
