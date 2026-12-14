import { expect, test } from "../extension.fixture.ts";

test("새 공지를 탭 개수와 점으로 표시하고 보고 나면 지운다", async ({
  extension,
}) => {
  const { context, worker, popupUrl } = extension;

  // 모든 source를 방금 동기화한 상태로 두어 실제 학교 서버를 호출하지 않는다.
  const seed = () =>
    worker.evaluate(async () => {
      const now = Date.now();
      const caches = ["학사", "장학", "국제", "학생", "일반", "취창업", "컴공"].map(
        (category, index) => [
          `publicAlertCacheV1:${category}`,
          {
            fetchedAt: now,
            syncAnchorKeys: [],
            items: ["기존", "새"].map((kind, offset) => ({
              alertId: -(index * 10 + offset + 1),
              title: `${category} ${kind} 공지`,
              content: "",
              category,
              url: `https://www.konkuk.ac.kr/${index}/${offset}`,
              publishedAt: new Date(now).toISOString(),
              isRead: false,
              ...(kind === "새" && ["학사", "컴공"].includes(category)
                ? { firstSeenAt: now }
                : {}),
            })),
          },
        ],
      );
      await chrome.storage.local.set({
        ...Object.fromEntries(caches),
        alertCategory: "학사",
      });
    });
  await seed();

  const popup = await context.newPage();
  await popup.goto(popupUrl);
  const tab = popup.getByRole("tab", { name: /공지사항/u });
  await expect(tab.getByLabel("새 공지 2개")).toBeVisible();

  // 학사만 보면 컴공 하나가 남는다.
  await tab.click();
  const panel = popup.getByRole("tabpanel");
  await expect(panel.getByText("학사 새 공지")).toBeVisible();
  await expect(tab.getByLabel("새 공지 1개")).toBeVisible();
  // 학사 새 카드 + 컴공 칩
  await expect(panel.getByRole("img", { name: "새 공지" })).toHaveCount(2);
  if (process.env.LINKU_E2E_SHOT) {
    await popup.screenshot({ path: process.env.LINKU_E2E_SHOT });
  }

  await panel.getByText("전체", { exact: true }).click();
  await expect(panel.getByText("컴공 새 공지")).toBeVisible();
  await expect(tab.getByLabel(/새 공지/u)).toHaveCount(0);
  await expect(panel.getByRole("img", { name: "새 공지" })).toHaveCount(2);

  await popup.reload();
  await tab.click();
  await expect(panel.getByText("컴공 새 공지")).toBeVisible();
  await expect(panel.getByRole("img", { name: "새 공지" })).toHaveCount(0);
  await expect(tab.getByLabel(/새 공지/u)).toHaveCount(0);
});
